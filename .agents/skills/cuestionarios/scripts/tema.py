"""Aplica la skill al JSON de un tema. Nunca modifica el archivo de entrada."""
import argparse
import json
from pathlib import Path
import quiz

LETTERS = "abcd"


def convert(topic, expected):
    questions = []
    for q in topic["preguntas"]:
        ref = q["referencia"]
        if set(q["opciones"]) != set(LETTERS):
            raise ValueError(f"{q['id']} requiere opciones a, b, c y d")
        questions.append({
            "id": q["id"], "stem": q["enunciado"],
            "objective": q.get("objetivo", q["etiqueta"]),
            "options": [{"id": k, "text": q["opciones"][k]} for k in LETTERS],
            "correct_option_id": q["correcta"],
            "explanation": q["explicacion"],
            "distractor_rationales": q["motivos"],
            "source": " · ".join(filter(None, [ref["archivo"], ref["paginas"], ref.get("url")])),
            "shuffle_options": q.get("barajar", True),
        })
    return {"title": topic["titulo"], "expected_questions": expected,
            "options_per_question": 4, "questions": questions}


def check(data):
    report = quiz.audit(data)
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if report["errors"]:
        raise SystemExit(1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tema", type=Path)
    parser.add_argument("cantidad", type=int, help="Total solicitado para el archivo")
    parser.add_argument("--preparar", type=Path, help="Solo para contenido nuevo. Destino sin crear.")
    args = parser.parse_args()
    try:
        topic = json.loads(args.tema.read_text(encoding="utf-8-sig"))
        data = convert(topic, args.cantidad)
        check(data)
        if args.preparar:
            for q, ordered in zip(topic["preguntas"], quiz.prepare(data)["questions"]):
                # La web exporta siempre en orden a–d. Traslada también motivos y clave.
                mapping = dict(zip(LETTERS, ordered["options"]))
                q["opciones"] = {k: o["text"] for k, o in mapping.items()}
                q["correcta"] = next(k for k, o in mapping.items()
                                     if o["id"] == ordered["correct_option_id"])
                q["motivos"] = {k: q["motivos"][o["id"]] for k, o in mapping.items()
                                if k != q["correcta"]}
            check(convert(topic, args.cantidad))
            with args.preparar.open("x", encoding="utf-8") as out:
                json.dump(topic, out, ensure_ascii=False, indent=2)
                out.write("\n")
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
