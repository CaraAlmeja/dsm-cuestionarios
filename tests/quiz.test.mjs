import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  storageKey,
  emptyState,
  selectQuestions,
  createSession,
  recordAnswer,
  failedIds,
  summarize,
  gradeSession,
  validateState,
} from "../app/core.js";
import { fixture } from "./fixtures.mjs";
const data = fixture();
data.config.examen.duracionMinutos = null;
const { questions: bank, blocks } = data;
const byId = Object.fromEntries(bank.map((q) => [q.id, q]));
test("mixto equilibrado y sin duplicados", () => {
  const selected = selectQuestions(bank, "mixed", 2);
  assert.equal(new Set(selected.map((q) => q.block)).size, 2);
  assert.equal(selectQuestions(bank, "all").length, bank.length);
});
test("barajar conserva la clave por ID sin mutar el banco", () => {
  const snapshot = JSON.stringify(bank);
  for (let i = 0; i < 12; i++) {
    const s = createSession(selectQuestions(bank, "mixed"), {
        source: "mixed",
      }),
      counts = [0, 0, 0, 0];
    for (const item of s.items) {
      const q = byId[item.id];
      assert.equal(new Set(item.order).size, 4);
      counts[item.order.indexOf(q.correct_option_id)]++;
      s.answers[item.id] = q.correct_option_id;
    }
    assert.deepEqual(counts, [1, 1, 1, 1]);
    assert.equal(gradeSession(s, byId).correct, 4);
  }
  assert.equal(JSON.stringify(bank), snapshot);
});
test("opciones con orden lógico fijo se conservan al preparar sesión", () => {
  const ordered = { ...bank[0], shuffle_options: false };
  const session = createSession([ordered], { source: "single" });
  assert.deepEqual(
    session.items[0].order,
    ordered.options.map((o) => o.id),
  );
});
test("un fallo entra en repaso y un acierto posterior lo retira conservando intentos", () => {
  const state = emptyState(),
    q = bank[0],
    wrong = q.options.find((o) => o.id !== q.correct_option_id).id;
  recordAnswer(state, q, wrong);
  assert.deepEqual(failedIds(state), [q.id]);
  recordAnswer(state, q, q.correct_option_id);
  assert.deepEqual(failedIds(state), []);
  assert.equal(state.stats[q.id].attempts, 2);
  assert.equal(state.stats[q.id].wrong, 1);
  assert.equal(summarize(state, bank).accuracy, 50);
  assert.throws(() => recordAnswer(state, q, "unknown"));
});
test("sesiones de una pregunta no fijan la clave en una posición", () => {
  const first = createSession([bank[0]], { source: "single" }, () => 0),
    last = createSession([bank[0]], { source: "single" }, () => 0.999);
  assert.notEqual(
    first.items[0].order.indexOf(bank[0].correct_option_id),
    last.items[0].order.indexOf(bank[0].correct_option_id),
  );
});
test("examen separa aciertos, errores y blancos sin registrar antes de terminar", () => {
  const state = emptyState(),
    s = createSession(bank.slice(0, 3), { source: "t1", mode: "exam" });
  s.answers[s.items[0].id] = byId[s.items[0].id].correct_option_id;
  s.answers[s.items[1].id] = byId[s.items[1].id].options.find(
    (o) => o.id !== byId[s.items[1].id].correct_option_id,
  ).id;
  assert.deepEqual(s.submitted, []);
  assert.deepEqual(state.stats, {});
  assert.deepEqual(gradeSession(s, byId), {
    correct: 1,
    wrong: 1,
    blank: 1,
    total: 3,
    percent: 33,
  });
});
test("recupera sesión, selección, orden, corrección y resultado de una copia válida", () => {
  const state = emptyState(),
    q = bank[0];
  state.active = createSession(bank.slice(0, 4), { source: "t1" });
  state.active.answers[q.id] = q.correct_option_id;
  state.active.submitted.push(q.id);
  state.active.recorded.push(q.id);
  recordAnswer(state, q, q.correct_option_id);
  state.lastResult = structuredClone(state.active);
  assert.deepEqual(
    validateState(JSON.parse(JSON.stringify(state)), bank),
    state,
  );
});
test("importación rechaza estadísticas corruptas, sesiones ajenas y claves inexistentes", () => {
  assert.notEqual(storageKey("a"), storageKey("b"));
  assert.throws(() => validateState({}, bank));
  const state = emptyState();
  recordAnswer(state, bank[0], bank[0].correct_option_id);
  state.stats[bank[0].id].attempts = -1;
  assert.throws(() => validateState(state, bank));
  state.stats = {};
  state.active = createSession(bank.slice(0, 2), { source: "t1" });
  state.active.items[0].order = ["bad"];
  assert.equal(validateState(state, bank).active, null);
  state.active = createSession(bank.slice(0, 2), { source: "t1" });
  state.active.answers["unknown-id"] = "key";
  assert.equal(validateState(state, bank).active, null);
});
test("exportación sin sesiones conserva estadísticas e historial mediante validación", () => {
  const state = emptyState(),
    q = bank[0];
  recordAnswer(state, q, q.correct_option_id);
  state.active = createSession([q], { source: "single" });
  const restored = validateState(state, bank, { includeSessions: false });
  assert.equal(restored.active, null);
  assert.deepEqual(restored.stats, state.stats);
});
test("repaso selecciona solo los fallos indicados y admite listas cortas y vacías", () => {
  const ids = [bank[3].id, bank[1].id];
  assert.deepEqual(
    selectQuestions(bank, "errors", 20, ids)
      .map((q) => q.id)
      .sort(),
    [...ids].sort(),
  );
  assert.deepEqual(selectQuestions(bank, "errors", 20, []), []);
});
test("añadir preguntas conserva sesiones y retirar explícitamente migra las válidas", () => {
  const state = emptyState();
  state.active = createSession(bank.slice(0, 3), { source: "t1" });
  state.active.index = 1;
  const q = bank[0];
  state.active.answers[q.id] = q.correct_option_id;
  recordAnswer(state, q, q.correct_option_id);
  const expanded = [...bank, { ...q, id: "future-id" }];
  assert.deepEqual(validateState(state, expanded), state);
  const reduced = bank.filter((item) => item.id !== q.id),
    restored = validateState(state, reduced, { retiredIds: [q.id] });
  assert.equal(restored.active.items.length, 2);
  assert.equal(
    restored.active.items[restored.active.index].id,
    state.active.items[1].id,
  );
  assert.equal(restored.stats[q.id], undefined);
});
