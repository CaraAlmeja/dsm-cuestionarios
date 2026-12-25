import test from "node:test";
import assert from "node:assert/strict";
import {
  readFileSync,
  mkdtempSync,
  mkdirSync,
  cpSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compile, loadBank, downloads, root } from "../scripts/banco.mjs";
import { points, storageKey } from "../app/core.js";
import { topic, fixture } from "./fixtures.mjs";
const config = fixture().config;
test("la plantilla vacía admite su primer tema", (t) => {
  const base = mkdtempSync(join(tmpdir(), "cuestionarios-"));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const folder = join(base, "asignatura");
  mkdirSync(join(folder, "preguntas"), { recursive: true });
  for (const name of ["guia.md", "configuracion.json"])
    cpSync(join(root, "asignatura", name), join(folder, name));
  assert.equal(loadBank(base).questions.length, 0);
  const real = topic();
  real.id = "tema-real";
  real.preguntas = [{ ...real.preguntas[0], id: "real-001" }];
  writeFileSync(join(folder, "preguntas", "tema.json"), JSON.stringify(real));
  const bank = loadBank(base);

  assert.equal(bank.questions.length, 1);
  assert.equal(bank.course, config.id);
});
test("exportaciones separadas con claves y explicaciones", () => {
  const bank = fixture();
  for (const b of bank.blocks) {
    const files = downloads(bank, b);
    for (const q of bank.questions.filter((q) => q.block === b.id)) {
      assert.ok(files["test.txt"].includes(q.stem));
      assert.ok(!files["test.txt"].includes(q.explanation));
      assert.ok(
        files["soluciones.txt"].includes(
          "Solución " +
            q.correct_option_id.toUpperCase() +
            " · " +
            q.explanation,
        ),
      );
    }
  }
});
test("puntuación configurable", () =>
  assert.equal(
    points(
      { correct: 5, wrong: 2, blank: 1 },
      { acierto: 1, fallo: -0.33, enBlanco: 0 },
    ),
    4.34,
  ));
for (const [label, change] of Object.entries({
  "clave desconocida": (q) => (q.correcta = "e"),
  "motivo ausente": (q) => delete q.motivos.b,
  "cuatro opciones distintas": (q) => (q.opciones.a = q.opciones.b),
  "sin fuente": (q) => delete q.referencia,
  "enlace inseguro": (q) => (q.referencia.url = "javascript:void(0)"),
  "id repetido": (q, b) => (q.id = b.id),
  "enunciado repetido": (q, b) => (q.enunciado = b.enunciado.toUpperCase()),
  "propiedad desconocida": (q) => (q.extra = true),
}))
  test("rechaza " + label, () => {
    const t = topic();
    change(...t.preguntas);
    assert.throws(() => compile(config, [["archivo.json", t]]), /archivo.json/);
  });
test("no reutiliza identificadores retirados", () => {
  const t = topic();
  assert.throws(
    () => compile({ ...config, retiradas: [t.preguntas[0].id] }, [["tema", t]]),
    /retirado/,
  );
});
