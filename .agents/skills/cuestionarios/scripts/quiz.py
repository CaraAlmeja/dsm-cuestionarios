"""Structural checks, stable-ID option placement, and separate Markdown exports."""
import argparse
import copy
import itertools
import json
import random
import re
import statistics
import string
import sys
import unicodedata
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from pathlib import Path


def norm(value):
    value = unicodedata.normalize('NFKC', value).casefold()
    # Signs, decimal separators and operators can change the answer's meaning.
    return ' '.join(value.split())


def nonempty(value):
    return isinstance(value, str) and bool(value.strip())


def audit(data):
    errors, warnings = [], []
    report = {'status': 'errores_estructurales', 'errors': errors, 'warnings': warnings,
              'semantic_review': 'No realizada por el script'}
    if not isinstance(data, dict):
        errors.append('La raíz debe ser un objeto JSON.')
        return report
    if not nonempty(data.get('title')):
        errors.append('Falta title.')
    n = data.get('expected_questions')
    if type(n) is not int or n < 1:
        errors.append('expected_questions debe ser un entero positivo.')
    k = data.get('options_per_question')
    if k is not None and (type(k) is not int or not 2 <= k <= 26):
        errors.append('options_per_question debe estar entre 2 y 26.')
    questions = data.get('questions')
    if not isinstance(questions, list) or not questions:
        errors.append('questions debe ser una lista no vacía.')
        return report
    if len(questions) != n:
        errors.append(f'Cantidad solicitada {n}; cantidad presente {len(questions)}.')
    seen_ids, stems = set(), []
    for index, q in enumerate(questions, 1):
        label = f'Pregunta {index}'
        if not isinstance(q, dict):
            errors.append(f'{label}: debe ser objeto.')
            continue
        qid = q.get('id')
        if not nonempty(qid):
            errors.append(f'{label}: ID vacío o inválido.')
        elif qid in seen_ids:
            errors.append(f'{label}: ID duplicado {qid}.')
        else:
            seen_ids.add(qid)
        for field in ('stem', 'objective', 'explanation', 'source'):
            if not nonempty(q.get(field)):
                errors.append(f'{label}: falta {field}.')
        if nonempty(q.get('stem')):
            current = norm(q['stem'])
            for other_id, previous in stems:
                if current == previous:
                    errors.append(f'{label}: enunciado duplicado con {other_id}.')
                elif SequenceMatcher(None, current, previous).ratio() >= .87:
                    warnings.append(f'{label}: enunciado similar a {other_id}; revisar significado.')
            stems.append((index, current))
        if type(q.get('shuffle_options', True)) is not bool:
            errors.append(f'{label}: shuffle_options debe ser booleano.')
        options = q.get('options')
        if not isinstance(options, list) or not 2 <= len(options) <= 26:
            errors.append(f'{label}: se requieren entre 2 y 26 opciones.')
            continue
        if k is not None and len(options) != k:
            errors.append(f'{label}: se solicitaron {k} opciones; hay {len(options)}.')
        option_ids, texts = set(), set()
        for option in options:
            if not isinstance(option, dict):
                errors.append(f'{label}: opción no es objeto.')
                continue
            oid, text = option.get('id'), option.get('text')
            if not nonempty(oid):
                errors.append(f'{label}: ID de opción inválido.')
            elif oid in option_ids:
                errors.append(f'{label}: ID de opción duplicado {oid}.')
            else:
                option_ids.add(oid)
            if not nonempty(text):
                errors.append(f'{label}: texto de opción vacío.')
            else:
                normalized = norm(text)
                if normalized in texts:
                    errors.append(f'{label}: opciones textualmente duplicadas.')
                texts.add(normalized)
                if re.search(r'\b(todas|ninguna)\s+(las\s+)?(anteriores|opciones)|\b(all|none) of the above\b', text, re.I):
                    warnings.append(f'{label}: opción global todas/ninguna; revisar.')
        correct = q.get('correct_option_id')
        if not nonempty(correct) or correct not in option_ids:
            errors.append(f'{label}: la clave no identifica una opción válida.')
        rationales = q.get('distractor_rationales')
        needed = option_ids - ({correct} if isinstance(correct, str) else set())
        if not isinstance(rationales, dict) or set(rationales) != needed:
            errors.append(f'{label}: distractor_rationales debe cubrir solo todos los distractores.')
        elif not all(nonempty(x) for x in rationales.values()):
            errors.append(f'{label}: hay motivos de distractores vacíos.')
    if errors:
        report['status'] = 'errores_estructurales'
        return report

    distributions = defaultdict(Counter)
    repeated_correct = Counter()
    longest = Counter()
    sequence = []
    for index, q in enumerate(questions, 1):
        options = q['options']
        position = next(i for i, o in enumerate(options) if o['id'] == q['correct_option_id'])
        letter = string.ascii_uppercase[position]
        distributions[len(options)][letter] += 1
        sequence.append((len(options), letter))
        lengths = [len(o['text'].strip()) for o in options]
        other = [length for i, length in enumerate(lengths) if i != position]
        median = statistics.median(other)
        if lengths[position] >= 1.5 * median and lengths[position] - median >= 15:
            warnings.append(f'Pregunta {index}: clave más larga que los distractores; revisar sin rellenar.')
        if lengths.count(max(lengths)) == 1 and lengths[position] == max(lengths):
            longest[len(options)] += 1
        repeated_correct[norm(options[position]['text'])] += 1
    for count, dist in distributions.items():
        values = [dist[string.ascii_uppercase[i]] for i in range(count)]
        if max(values) - min(values) > 1:
            warnings.append(f'Claves con {count} opciones desequilibradas; comprobar restricciones de orden.')
        total = sum(values)
        if total >= 8 and longest[count] / total > .65:
            warnings.append(f'La clave es la única más larga en {longest[count]}/{total} ítems con {count} opciones.')
    for text, total in repeated_correct.items():
        if total >= max(3, len(questions) * .3):
            warnings.append(f'Respuesta correcta repetida {total} veces: {text[:80]}; revisar contexto.')
    for (count, letter), group in itertools.groupby(sequence):
        run = len(list(group))
        if run >= 4:
            warnings.append(f'Racha de {run} claves {letter} ({count} opciones): revisar; puede ser azar legítimo.')
    report.update(status='requiere_revision' if warnings else 'sin_alertas_automaticas',
                  question_count=len(questions),
                  key_distribution={str(count): {string.ascii_uppercase[i]: dist[string.ascii_uppercase[i]]
                                                for i in range(count)}
                                    for count, dist in distributions.items()})
    return report


def prepare(data, seed=None):
    result = copy.deepcopy(data)
    rng = random.Random(seed)
    groups = defaultdict(list)
    for q in result['questions']:
        groups[len(q['options'])].append(q)
    for k, questions in groups.items():
        counts = [0] * k
        movable = []
        for q in questions:
            if q.get('shuffle_options', True):
                movable.append(q)
            else:
                position = next(i for i, o in enumerate(q['options']) if o['id'] == q['correct_option_id'])
                counts[position] += 1
        targets = []
        for _ in movable:
            minimum = min(counts)
            position = rng.choice([i for i, value in enumerate(counts) if value == minimum])
            counts[position] += 1
            targets.append(position)
        # Shuffle the entire allocation: no per-block quotas or forced alternation.
        rng.shuffle(targets)
        for q, position in zip(movable, targets):
            correct = next(o for o in q['options'] if o['id'] == q['correct_option_id'])
            others = [o for o in q['options'] if o['id'] != q['correct_option_id']]
            rng.shuffle(others)
            others.insert(position, correct)
            q['options'] = others
    return result


def render(data, directory):
    directory = Path(directory)
    paths = [directory / name for name in ('cuestionario.md', 'solucionario.md', 'informe-automatico.json')]
    if any(p.exists() for p in paths):
        raise FileExistsError('La carpeta contiene archivos de entrega; usa otra carpeta.')
    student = [f"# {data['title']}", '', 'Elige una única respuesta por pregunta.', '']
    teacher = [f"# Solucionario: {data['title']}", '']
    for index, q in enumerate(data['questions'], 1):
        student += [f"{index}. {q['stem']}", '']
        for i, option in enumerate(q['options']):
            letter = string.ascii_uppercase[i]
            # Preserve plain text and ensure no option-specific correctness styling.
            student.append(f"   {letter}) {option['text']}")
        student.append('')
        pos, correct = next((i, o) for i, o in enumerate(q['options']) if o['id'] == q['correct_option_id'])
        teacher += [f"## {index}. {string.ascii_uppercase[pos]}) {correct['text']}", '',
                    q['explanation'], '', f"Fuente: {q['source']}", '', 'Distractores:', '']
        teacher += [f"- {string.ascii_uppercase[i]}) {q['distractor_rationales'][o['id']]}"
                    for i, o in enumerate(q['options']) if o['id'] != q['correct_option_id']]
        teacher.append('')
    directory.mkdir(parents=True, exist_ok=True)
    contents = ['\n'.join(student), '\n'.join(teacher), json.dumps(audit(data), ensure_ascii=False, indent=2)]
    for path, content in zip(paths, contents):
        with path.open('x', encoding='utf-8') as handle:
            handle.write(content + '\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    subs = parser.add_subparsers(dest='command', required=True)
    for name in ('audit', 'prepare', 'render'):
        sub = subs.add_parser(name)
        sub.add_argument('input', type=Path)
        if name != 'audit':
            sub.add_argument('output', type=Path)
        if name == 'prepare':
            sub.add_argument('--seed', type=int)
    args = parser.parse_args()
    try:
        data = json.loads(args.input.read_text(encoding='utf-8-sig'))
        report = audit(data)
        if args.command == 'audit' or report['errors']:
            print(json.dumps(report, ensure_ascii=False, indent=2))
        if report['errors']:
            return 1
        if args.command == 'prepare':
            final = prepare(data, args.seed)
            with args.output.open('x', encoding='utf-8') as handle:
                json.dump(final, handle, ensure_ascii=False, indent=2)
                handle.write('\n')
            print(json.dumps(audit(final), ensure_ascii=False, indent=2))
        elif args.command == 'render':
            render(data, args.output)
            print(f'Entregas creadas en {args.output.resolve()}')
        return 0
    except (OSError, ValueError) as error:
        print(f'Error: {error}', file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
