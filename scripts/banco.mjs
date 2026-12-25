import Ajv from "ajv";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
export const root = fileURLToPath(new URL("../", import.meta.url));
function read(path) {
  return readFileSync(path, "utf8").replace(/^\uFEFF/, "");
}
function json(path) {
  try {
    return JSON.parse(read(path));
  } catch (e) {
    throw Error(path + " · " + e.message);
  }
}
const ajv = new Ajv({ allErrors: true });
const schema = (name) =>
  ajv.compile(json(resolve(root, "scripts", name + ".schema.json")));
const configuration = schema("config"),
  topic = schema("tema");
function check(test, value, path) {
  if (!test(value)) throw Error(path + " · " + ajv.errorsText(test.errors));
}
const normalize = (s) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s\p{P}]+/gu, " ")
    .trim() || s.trim();
export function compile(config, topics, guide = "") {
  check(configuration, config, "configuracion.json");
  const ids = new Set(config.retiradas),
    stems = new Map(),
    blocks = [],
    questions = [],
    warnings = [];
  const positions = { a: 0, b: 0, c: 0, d: 0 };
  for (const [file, t] of topics) {
    check(topic, t, file);
    if (blocks.some((b) => b.id === t.id))
      throw Error(file + " · tema duplicado");
    const i = blocks.length;
    blocks.push({
      id: t.id,
      title: t.titulo,
      subtitle: t.descripcion,
      code: "TEMA " + (i + 1),
      color: ["blue", "green", "orange", "purple"][i % 4],
      icon: ["grid", "layers", "book", "target"][i % 4],
    });
    for (const q of t.preguntas) {
      const fail = (msg) => {
        throw Error(file + " · " + q.id + " · " + msg);
      };
      if (ids.has(q.id)) fail("ID duplicado o retirado");
      ids.add(q.id);
      const stem = normalize(q.enunciado);
      if (stems.has(stem)) fail("Enunciado duplicado con " + stems.get(stem));
      stems.set(stem, q.id);
      if (Object.hasOwn(q.motivos, q.correcta))
        fail("Los motivos deben explicar solo los tres distractores");
      const options = Object.keys(positions).map((id) => ({
        id,
        text: q.opciones[id],
      }));
      if (new Set(options.map((o) => normalize(o.text))).size !== 4)
        fail("Opciones repetidas");
      const ref = q.referencia;
      if (ref.url) {
        try {
          new URL(ref.url);
        } catch {
          fail("URL inválida");
        }
      }
      positions[q.correcta]++;
      if (
        q.opciones[q.correcta].length >
        1.6 *
          Math.max(...Object.keys(q.motivos).map((k) => q.opciones[k].length))
      )
        warnings.push(q.id + " · posible pista por longitud");
      questions.push({
        id: q.id,
        block: t.id,
        tag: q.etiqueta,
        stem: q.enunciado,
        options,
        correct_option_id: q.correcta,
        explanation: q.explicacion,
        distractor_rationales: q.motivos,
        source_file: ref.archivo,
        source_pages: ref.paginas,
        reference_url: ref.url,
        shuffle_options: q.barajar ?? true,
        objective: q.objetivo,
        cognitive_level: q.nivel,
      });
    }
  }
  if (
    questions.length >= 12 &&
    Math.max(...Object.values(positions)) > questions.length * 0.45
  )
    warnings.push("Revisa la distribución de claves en las descargas");
  return {
    config,
    blocks,
    questions,
    guide,
    course: config.id,
    retired_question_ids: config.retiradas,
    warnings,
    positions,
  };
}
export function loadBank(base = root) {
  const folder = resolve(base, "asignatura");
  const files = (dir) =>
    readdirSync(dir)
      .filter((f) => /\.json$/i.test(f))
      .sort()
      .map((f) => [f, json(resolve(dir, f))]);
  const topics = files(resolve(folder, "preguntas"));
  return compile(
    json(resolve(folder, "configuracion.json")),
    topics,
    read(resolve(folder, "guia.md")),
  );
}
export function downloads(bank, b) {
  const items = bank.questions.filter((q) => q.block === b.id);
  const format = (key) =>
    [
      b.title,
      ...items.map((q, i) => {
        const lines = [
          i + 1 + ". " + q.stem,
          ...q.options.map((o) => o.id.toUpperCase() + ") " + o.text),
        ];
        if (key)
          lines.push(
            "Solución " +
              q.correct_option_id.toUpperCase() +
              " · " +
              q.explanation,
            ...Object.entries(q.distractor_rationales).map(
              ([id, text]) => id.toUpperCase() + " · " + text,
            ),
            [q.source_file, q.source_pages, q.reference_url]
              .filter(Boolean)
              .join(" · "),
          );
        return lines.join("\n");
      }),
    ].join("\n\n");
  return { "test.txt": format(false), "soluciones.txt": format(true) };
}
