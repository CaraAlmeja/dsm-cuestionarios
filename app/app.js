import {
  storageKey,
  points,
  emptyState,
  selectQuestions,
  createSession,
  recordAnswer,
  failedIds,
  summarize,
  gradeSession,
  validateState,
} from "./core.js";
import { createQuizShortcuts } from "./shortcuts.js";
import { renderGuide } from "./guide.js";

const paths = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  layers: "m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5",
  refresh:
    "M20 7v5h-5 M4 17v-5h5 M6 7a7 7 0 0 1 12-2l2 3 M18 17a7 7 0 0 1-12 2l-2-3",
  chart: "M4 20h17 M7 16V9 M12 16V4 M17 16v-5",
  help: "M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4 M12 17h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  check: "m5 12 4 4L19 6",
  clock: "M12 7v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  download: "M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5",
  upload: "M12 16V4 M7 9l5-5 5 5 M4 16v5h16v-5",
  trash: "M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7",
  chevron: "m6 9 6 6 6-6",
  close: "m6 6 12 12 M18 6 6 18",
};
const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.layers}"/></svg>`;
const escape = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const main = document.querySelector("main");
let STORAGE_KEY,
  data,
  bank,
  blocks,
  byId,
  state,
  mode = "study",
  resultFilter = "all",
  mapOpen = false;
let storageAvailable = true,
  toastTimer;
function toast(message) {
  const el = document.querySelector("#toast");
  el.textContent = message;
  el.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("visible"), 5000);
}
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    storageAvailable = false;
    toast(
      "Este navegador no permite guardar el progreso. Puedes exportarlo desde Mi progreso.",
    );
  }
  updateCounts();
}
function updateCounts() {
  document.querySelector("#error-count").textContent = failedIds(state).length;
}
function date(value) {
  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
function navigate(hash) {
  if (location.hash === `#${hash}`) render();
  else location.hash = hash;
}
function confirmAction(title, text, label = "Confirmar") {
  const dialog = document.querySelector("#confirm-dialog");
  document.querySelector("#dialog-title").textContent = title;
  document.querySelector("#dialog-text").textContent = text;
  document.querySelector("#dialog-confirm").textContent = label;
  dialog.returnValue = "";
  dialog.showModal();
  return new Promise((resolve) =>
    dialog.addEventListener(
      "close",
      () => resolve(dialog.returnValue === "confirm"),
      { once: true },
    ),
  );
}
function statsHTML() {
  const s = summarize(state, bank);
  return `<div class="stats-grid">
  <article class="stat-card"><strong>${bank.length}</strong><p>Preguntas</p></article>
  <article class="stat-card"><strong>${s.seen}<small>/${bank.length}</small></strong><p>Practicadas</p></article>
  <article class="stat-card"><strong>${s.accuracy}<small>%</small></strong><p>Aciertos</p></article>
  <article class="stat-card"><strong>${s.failed}</strong><p>Fallos pendientes</p></article></div>`;
}
function limit() {
  return mode === "exam"
    ? data.config.examen.preguntas
    : data.config.preguntasEstudio;
}
function modeHTML() {
  return `<div class="mode-panel"><span class="mode-label">Modo</span><div class="segmented" role="group" aria-label="Modo de cuestionario"><button data-action="mode" data-mode="study" aria-pressed="${mode === "study"}">Estudio</button><button data-action="mode" data-mode="exam" aria-pressed="${mode === "exam"}">Examen</button></div><p class="mode-description">${mode === "study" ? "Corrige cada pregunta al momento." : `${data.config.examen.duracionMinutos ? data.config.examen.duracionMinutos + " min" : "Sin límite de tiempo"} · Acierto ${data.config.examen.acierto} · Fallo ${data.config.examen.fallo} · Blanco ${data.config.examen.enBlanco}`}</p></div>`;
}
function topicHTML(b) {
  const qs = bank.filter((q) => q.block === b.id),
    s = summarize(state, qs);
  return `<article class="topic-card"><span class="topic-code">${b.code}</span><h3>${escape(b.title)}</h3><p>${escape(b.subtitle)}</p><div class="topic-meta"><span>${qs.length} ${qs.length === 1 ? "pregunta" : "preguntas"}</span>${qs.length > limit() ? `<span>Test de ${limit()}</span>` : ""}</div>${s.seen ? `<div class="progress-track"><span style="width:${(s.mastered / qs.length) * 100}%"></span></div>` : ""}<div class="topic-bottom"><span class="topic-status">${s.seen ? `${s.mastered}/${qs.length} ${qs.length === 1 ? "acertada" : "acertadas"}` : "Sin practicar"}</span><button class="text-action" data-action="start" data-source="${b.id}">Practicar</button></div></article>`;
}
function mixedCard() {
  return `<article class="topic-card mix-card"><h3>Test mixto</h3><p>Preguntas repartidas entre todos los temas.</p><div class="topic-meta"><span>${Math.min(limit(), bank.length)} preguntas</span></div><div class="topic-bottom"><span class="topic-status">Selección aleatoria</span><button class="text-action" data-action="start" data-source="mixed">Mezclar temas</button></div></article>`;
}
function heading(title, subtitle = "", extra = "") {
  return `<div class="heading-row"><div><h1>${title}</h1>${subtitle ? `<p class="page-subtitle">${subtitle}</p>` : ""}</div>${extra}</div>`;
}
function resumeHTML() {
  const a = state.active;
  if (!a) return "";
  const n =
    a.mode === "study" ? a.submitted.length : Object.keys(a.answers).length;
  return `<div class="resume-banner"><p>Sesión en curso: <strong>${escape(a.title)}</strong><br>${n} de ${a.items.length} ${a.items.length === 1 ? "pregunta" : "preguntas"} ${a.mode === "study" ? (a.items.length === 1 ? "comprobada" : "comprobadas") : a.items.length === 1 ? "respondida" : "respondidas"}.</p><button class="text-action" data-action="resume">Continuar</button></div>`;
}
function dashboard() {
  return `${heading(escape(data.config.nombre))}
  ${resumeHTML()}<section class="hero">${data.cover ? '<img class="cover" src="./portada.png" alt="">' : ""}<div class="hero-copy"><h2>Test mixto</h2><p>${Math.min(limit(), bank.length)} preguntas repartidas entre todos los temas.</p><button class="button hero-cta" data-action="start" data-source="mixed">Empezar</button></div></section>
  ${statsHTML()}<section><div class="section-heading"><div><h2>Temas</h2></div><a class="text-action" href="#temas">Ver cuestionarios</a></div><div class="topic-grid">${blocks.map(topicHTML).join("")}${mixedCard()}</div></section>
  <div class="study-strip"><div><h3>Repaso de fallos</h3><p>Las preguntas falladas se guardan aquí hasta que las aciertas.</p></div><a href="#fallos">Ver fallos</a></div>`;
}
function topics() {
  return `${heading("Cuestionarios")}${resumeHTML()}${modeHTML()}<div class="topic-grid">${blocks.map(topicHTML).join("")}${mixedCard()}</div><div class="study-strip"><div><h3>Temario completo</h3><p>Incluye las ${bank.length} preguntas. Puedes guardar y continuar después.</p></div><button class="text-action" data-action="start" data-source="all">Test de ${bank.length}</button></div>`;
}
function empty(title, text, button = "Elegir un tema", hash = "temas") {
  return `<div class="empty-state"><h2>${title}</h2><p>${text}</p><a class="button primary" href="#${hash}">${button}</a></div>`;
}
function failures() {
  const ids = failedIds(state),
    qs = bank.filter((q) => ids.includes(q.id));
  return `${heading("Mis fallos", "Preguntas falladas en su último intento. Salen de la lista al acertarlas.", qs.length ? `<button class="button primary" data-action="start" data-source="errors">Repasar ${Math.min(limit(), qs.length)} ${qs.length === 1 ? "fallo" : "fallos"}</button>` : "")}${
    qs.length
      ? `${modeHTML()}<div class="error-list">${qs
          .map((q) => {
            const b = blocks.find((b) => b.id === q.block);
            return `<article class="error-item"><div><h3>${escape(q.stem)}</h3><p>${b.code} · ${escape(q.tag)} · ${state.stats[q.id].wrong} ${state.stats[q.id].wrong === 1 ? "fallo" : "fallos"}</p></div><button class="text-action" data-action="single" data-id="${q.id}">Intentar de nuevo</button></article>`;
          })
          .join("")}</div>`
      : empty(
          "No tienes fallos pendientes",
          "Las preguntas que falles aparecerán aquí para repasarlas.",
        )
  }`;
}
function progress() {
  const s = summarize(state, bank);
  return `${heading("Mi progreso")}${statsHTML()}<section class="progress-panel"><h2>Progreso por tema</h2>${blocks
    .map((b) => {
      const qs = bank.filter((q) => q.block === b.id),
        bs = summarize(state, qs);
      return `<div class="progress-row"><div><h3>${b.code} · ${escape(b.title)}</h3><p>${bs.seen}/${qs.length} ${qs.length === 1 ? "practicada" : "practicadas"} · ${bs.mastered} ${bs.mastered === 1 ? "acertada" : "acertadas"} · ${bs.failed} ${bs.failed === 1 ? "fallo" : "fallos"}</p><div class="progress-track"><span style="width:${Math.round((bs.mastered / qs.length) * 100)}%"></span></div></div><span class="progress-number">${Math.round((bs.mastered / qs.length) * 100)}<small>%</small></span></div>`;
    })
    .join(
      "",
    )}</section><section class="progress-panel"><h2>Últimas sesiones</h2>${
    state.history.length
      ? [...state.history]
          .reverse()
          .slice(0, 10)
          .map(
            (h) =>
              `<div class="history-row"><div>${escape(h.title)}<small>${date(h.finishedAt)} · Modo ${h.mode === "exam" ? "examen" : "estudio"}${h.blank ? ` · ${h.blank} sin responder` : ""}</small></div><strong>${h.correct}<span class="section-overline">/${h.total}</span></strong></div>`,
          )
          .join("")
      : `<p class="data-note">Aún no has completado ningún cuestionario.</p>`
  }</section><section class="progress-panel"><h2>Copia de seguridad</h2><p class="data-note">Los datos se guardan solo en este navegador y no se sincronizan entre dispositivos. Exporta una copia para conservarlos o trasladarlos.${!storageAvailable ? " El guardado está bloqueado en este navegador." : ""}</p><div class="data-actions"><button class="button secondary" data-action="export">${icon("download")}Exportar progreso</button><input type="file" id="import-file" class="file-input" accept="application/json,.json"><label for="import-file" class="button secondary" tabindex="0">${icon("upload")}Importar copia</label><button class="button ghost danger" data-action="reset">${icon("trash")}Borrar mi progreso</button></div><p class="data-note data-note-spaced">Los aciertos acumulados (${s.correct} de ${s.attempts} intentos) incluyen repeticiones. El progreso por tema cuenta preguntas acertadas en su último intento. Los porcentajes son orientativos.</p></section>`;
}
function guide() {
  return renderGuide({ data, bank, blocks, heading, escape, icon });
}
function sourceHTML(q) {
  return `<div class="source">${escape(q.source_file)} · ${escape(q.source_pages)}${q.reference_url ? ` · <a href="${escape(q.reference_url)}" target="_blank" rel="noopener noreferrer">Fuente</a>` : ""}</div>`;
}
function feedbackHTML(q, answer, order = q.options.map((o) => o.id)) {
  const correct = answer === q.correct_option_id;
  const alternatives = order
    .filter((id) => id !== q.correct_option_id)
    .map((id) => q.options.find((o) => o.id === id));
  return `<section class="feedback ${correct ? "positive" : ""}" aria-live="polite"><h3>${correct ? icon("check") : answer ? icon("close") : ""}${correct ? "Respuesta correcta" : answer ? "Respuesta incorrecta" : "Para tu próximo intento"}</h3>${answer && !correct ? `<p class="rationale"><strong>Por qué tu respuesta no encaja:</strong> ${escape(q.distractor_rationales[answer])}</p>` : ""}<p><strong>Por qué esta es la respuesta correcta:</strong> ${escape(q.explanation)}</p><details class="alternative-feedback"><summary>Por qué las otras opciones son incorrectas</summary><ul class="alternative-list">${alternatives.map((o) => `<li><p><strong>${escape(o.text)}</strong>${answer === o.id ? ' <span class="alternative-chosen">(Tu respuesta)</span>' : ""}</p><p>${escape(q.distractor_rationales[o.id])}</p></li>`).join("")}</ul></details>${sourceHTML(q)}</section>`;
}
function quiz() {
  const s = state.active;
  if (!s)
    return empty(
      "No hay una sesión en curso.",
      "Elige un bloque o un test mixto para empezar.",
    );
  const item = s.items[s.index],
    q = byId[item.id],
    answer = s.answers[q.id],
    submitted = s.submitted.includes(q.id),
    show = s.mode === "study" && submitted,
    n = s.mode === "study" ? s.submitted.length : Object.keys(s.answers).length;
  return `<div class="quiz-header"><div><p class="quiz-meta">Modo ${s.mode === "study" ? "estudio" : "examen"}${remaining(s) === null ? "" : ' · <span id="timer">' + clock(s) + "</span>"}</p><h1>${escape(s.title)}</h1>${s.mode === "exam" ? '<p class="page-subtitle">Las soluciones se muestran al terminar.</p>' : ""}</div><a href="#temas" class="button secondary">Guardar y salir</a></div><div class="quiz-layout"><section class="quiz-card"><div class="question-top"><span>Pregunta ${s.index + 1} de ${s.items.length}</span><span class="tag">${blocks.find((b) => b.id === q.block).code}${show ? ` · ${escape(q.tag)}` : ""}</span></div><div class="quiz-progress" role="progressbar" aria-label="${s.mode === "study" ? "Preguntas comprobadas" : "Preguntas respondidas"}" aria-valuemin="0" aria-valuemax="${s.items.length}" aria-valuenow="${n}"><span style="width:${(n / s.items.length) * 100}%"></span></div><h2 class="question-stem" id="question-stem">${escape(q.stem)}</h2><div class="options" role="radiogroup" aria-labelledby="question-stem">${item.order
    .map((id, i) => {
      const o = q.options.find((o) => o.id === id),
        good = show && id === q.correct_option_id,
        bad = show && answer === id && !good;
      return `<button class="option ${answer === id ? "selected" : ""} ${good ? "correct" : ""} ${bad ? "wrong" : ""}" type="button" role="radio" data-action="answer" data-id="${id}" data-index="${i}" aria-checked="${answer === id}" tabindex="${answer === id || (!answer && i === 0) ? 0 : -1}" ${show ? "disabled" : ""}><span class="option-letter">${String.fromCharCode(65 + i)}</span><span>${escape(o.text)}</span>${answer === id && !show ? '<span class="selection-label">Elegida</span>' : ""}${good || bad ? `<span class="end-icon">${icon(good ? "check" : "close")}</span>` : ""}</button>`;
    })
    .join(
      "",
    )}</div>${show ? feedbackHTML(q, answer, item.order) : ""}<div class="quiz-actions"><button class="button secondary" data-action="previous" ${s.index === 0 ? "disabled" : ""}>Anterior</button>${s.mode === "study" && !submitted ? `<button class="button primary" data-action="check" ${!answer ? "disabled" : ""}>Comprobar</button>` : `<button class="button primary" data-action="next">${s.index === s.items.length - 1 ? "Terminar cuestionario" : s.mode === "exam" ? "Guardar y continuar" : "Siguiente pregunta"}</button>`}${s.mode === "study" && !submitted ? `<button class="button ghost" data-action="next">${s.index === s.items.length - 1 ? "Terminar sin responder" : "Dejar para después"}</button>` : ""}</div></section><button class="map-fab ${mapOpen ? "hidden" : ""}" type="button" data-action="open-map" aria-expanded="${mapOpen}" aria-controls="quiz-aside" aria-label="Abrir mapa del test (${n} de ${s.items.length})">${icon("grid")}<span>${n}/${s.items.length}</span></button><div class="map-backdrop ${mapOpen ? "open" : ""}" data-action="close-map" aria-hidden="true"></div><aside id="quiz-aside" class="quiz-aside ${mapOpen ? "open" : ""}" aria-label="Navegación del cuestionario"><div class="map-drawer-head"><h2>Mapa del test <span class="map-count">${n}/${s.items.length}</span></h2><button class="map-close" type="button" data-action="close-map" aria-label="Cerrar mapa del test">${icon("close")}</button></div><details class="quiz-map" ${mapOpen || matchMedia("(min-width: 901px)").matches ? "open" : ""}><summary>Mapa del test <span class="map-count">${n}/${s.items.length}</span>${icon("chevron")}</summary><div class="question-grid">${s.items
    .map((item, i) => {
      const a = s.answers[item.id],
        done = s.submitted.includes(item.id),
        reveal = s.mode === "study" && done;
      return `<button class="${i === s.index ? "current" : ""} ${a ? "answered" : ""} ${reveal ? (a === byId[item.id].correct_option_id ? "good" : "bad") : ""}" data-action="jump" data-index="${i}" aria-label="Pregunta ${i + 1}${reveal ? (a === byId[item.id].correct_option_id ? ", correcta" : ", incorrecta") : done ? ", corregida" : a ? (s.mode === "study" ? ", seleccionada, pendiente de comprobar" : ", respondida") : ", sin responder"}" ${i === s.index ? 'aria-current="step"' : ""}>${i + 1}${reveal ? `<span class="map-status" aria-hidden="true">${a === byId[item.id].correct_option_id ? "✓" : "×"}</span>` : ""}</button>`;
    })
    .join(
      "",
    )}</div><p class="aside-note">${s.mode === "study" ? "Las selecciones cuentan al comprobarlas. Puedes volver a las pendientes." : "Puedes cambiar tus respuestas antes de terminar."}</p></details><button class="button secondary" data-action="finish">Terminar test</button><p class="kbd-hint"><kbd>1</kbd>–<kbd>4</kbd> elegir respuesta<br><kbd>Espacio</kbd> / <kbd>Enter</kbd> comprobar o continuar</p></aside></div>`;
}
function results() {
  const s = state.lastResult;
  if (!s)
    return empty(
      "No hay resultados todavía",
      "Termina un cuestionario para ver tu resultado aquí.",
    );
  const g = gradeSession(s, byId);
  const incorrect = s.items.filter(
    (i) => s.answers[i.id] !== byId[i.id].correct_option_id,
  );
  const visible = s.items.filter(
    (i) =>
      resultFilter === "all" ||
      (resultFilter === "wrong" &&
        s.answers[i.id] &&
        s.answers[i.id] !== byId[i.id].correct_option_id) ||
      (resultFilter === "blank" && !s.answers[i.id]),
  );
  return `${heading("Resultado")}<section class="result-hero"><div class="result-ring" style="--score:${g.percent}"><div><strong>${g.percent}%</strong><small>aciertos</small>${s.mode === "exam" ? `<small>${points(g, data.config.examen)} puntos</small>` : ""}</div></div><div><p class="result-meta">Modo ${s.mode === "study" ? "estudio" : "examen"}</p><h2>${escape(s.title)}</h2><div class="result-counts"><span><strong>${g.correct}</strong> ${g.correct === 1 ? "acierto" : "aciertos"}</span><span><strong>${g.wrong}</strong> ${g.wrong === 1 ? "error" : "errores"}</span><span><strong>${g.blank}</strong> sin responder</span></div><div class="data-actions">${incorrect.length ? `<button class="button primary" data-action="retry">Repasar ${incorrect.length} ${incorrect.length === 1 ? "pendiente" : "pendientes"}</button>` : ""}<button class="button secondary" data-action="again">Repetir test</button><a class="button ghost" href="#temas">Elegir tema</a></div></div></section><div class="filter-row"><h2>Revisión</h2><select id="result-filter" aria-label="Filtrar revisión"><option value="all" ${resultFilter === "all" ? "selected" : ""}>Todas (${g.total})</option><option value="wrong" ${resultFilter === "wrong" ? "selected" : ""}>Errores (${g.wrong})</option><option value="blank" ${resultFilter === "blank" ? "selected" : ""}>Sin responder (${g.blank})</option></select></div>${
    visible.length
      ? visible
          .map((item) => {
            const q = byId[item.id],
              a = s.answers[q.id],
              correct = a === q.correct_option_id;
            return `<details class="review-item ${a ? (correct ? "good" : "bad") : ""}"><summary><span class="review-status">${icon(correct ? "check" : a ? "close" : "clock")}</span><span>${escape(q.stem)}</span>${icon("chevron")}</summary><p class="review-answer"><strong>Tu respuesta:</strong> ${a ? escape(q.options.find((o) => o.id === a).text) : "Sin responder"}<br><strong>Respuesta correcta:</strong> ${escape(q.options.find((o) => o.id === q.correct_option_id).text)}</p>${feedbackHTML(q, a, item.order)}</details>`;
          })
          .join("")
      : `<p class="data-note">No hay preguntas en este grupo.</p>`
  }`;
}
function render() {
  if (!state) return;
  const hash = location.hash.slice(1) || "inicio";
  const route = hash === "quiz" && !state.active ? "temas" : hash;
  if (route !== "quiz") mapOpen = false;
  document.body.dataset.page = route;
  document.body.dataset.mapOpen = mapOpen ? "true" : "false";
  const titles = {
    inicio: "Vista general",
    temas: "Cuestionarios",
    fallos: "Mis fallos",
    progreso: "Mi progreso",
    guia: "Guía y materiales",
    quiz: "Sesión en curso",
    resultado: "Resultado",
  };
  document.querySelector("#breadcrumb").textContent =
    titles[route] || titles.inicio;
  document.title =
    route === "inicio"
      ? data.config.nombre
      : `${titles[route] || titles.inicio} - ${data.config.nombre}`;
  document.querySelectorAll("[data-nav]").forEach((el) => {
    const active =
      el.dataset.nav === route ||
      (route === "quiz" && el.dataset.nav === "temas");
    el.classList.toggle("active", active);
    if (active) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  const pages = {
    inicio: dashboard,
    temas: topics,
    fallos: failures,
    progreso: progress,
    guia: guide,
    quiz,
    resultado: results,
  };
  main.innerHTML =
    !bank.length && route !== "guia"
      ? heading(escape(data.config.nombre), escape(data.config.asignatura)) +
        '<section class="guide-panel"><h2>Temario en preparación</h2><p>Aún no hay preguntas disponibles.</p><a href="#guia">Guía y materiales</a></section>'
      : (Object.hasOwn(pages, route) ? pages[route] : dashboard)();
  updateCounts();
}
async function start(source, explicitIds) {
  if (
    state.active &&
    !(await confirmAction(
      "¿Empezar una sesión nueva?",
      "Se sustituirá la sesión que tienes en curso. Las respuestas ya corregidas seguirán en tu progreso.",
      "Empezar nueva",
    ))
  )
    return;
  let ids = explicitIds;
  if (source === "errors" && !ids) ids = failedIds(state);
  const count =
    source === "all" ? bank.length : explicitIds ? explicitIds.length : limit();
  const chosen = selectQuestions(bank, source, count, ids);
  if (!chosen.length) {
    toast("Todavía no hay preguntas pendientes para este repaso.");
    return;
  }
  const title =
    blocks.find((b) => b.id === source)?.title ||
    {
      mixed: "Test mixto",
      all: "Todo el temario",
      errors: "Repaso de fallos",
      retry: "Repaso de pendientes",
      single: "Repaso de pregunta",
    }[source] ||
    "Cuestionario";
  state.active = createSession(chosen, { source, mode, title });
  save();
  navigate("quiz");
  window.scrollTo(0, 0);
}
async function finish(expired = false) {
  const s = state.active;
  if (!s) return;
  const pending = s.items.filter(
    (i) =>
      !s.answers[i.id] || (s.mode === "study" && !s.submitted.includes(i.id)),
  );
  if (
    !expired &&
    pending.length &&
    !(await confirmAction(
      "¿Terminar este cuestionario?",
      `Quedan ${pending.length} preguntas sin ${s.mode === "study" ? "corregir" : "responder"}. Se mostrarán como pendientes en el resultado. Puedes volver y completarlas antes de terminar.`,
      "Terminar test",
    ))
  )
    return;
  if (state.active !== s) return;
  if (s.mode === "study") for (const item of pending) delete s.answers[item.id];
  for (const item of s.items) {
    const a = s.answers[item.id];
    if (a && !s.recorded.includes(item.id)) {
      recordAnswer(state, byId[item.id], a);
      s.recorded.push(item.id);
    }
  }
  const g = gradeSession(s, byId);
  state.history.push({
    id: s.id,
    title: s.title,
    source: s.source,
    mode: s.mode,
    ...g,
    finishedAt: new Date().toISOString(),
  });
  state.history = state.history.slice(-200);
  state.lastResult = s;
  state.active = null;
  resultFilter = "all";
  save();
  navigate("resultado");
  window.scrollTo(0, 0);
}
const actions = {
  mode: (el) => {
    mode = el.dataset.mode;
    render();
  },
  start: (el) => start(el.dataset.source),
  single: (el) => start("single", [el.dataset.id]),
  resume: () => navigate("quiz"),
  answer: (el) => {
    const s = state.active;
    if (!s) return;
    if (remaining(s) === 0) return tick();
    const item = s.items[s.index];
    if (s.mode === "study" && s.submitted.includes(item.id)) return;
    s.answers[item.id] = el.dataset.id;
    save();
    render();
    main
      .querySelector(`[data-action="answer"][data-id="${el.dataset.id}"]`)
      ?.focus({ preventScroll: true });
  },
  check: () => {
    const s = state.active;
    if (!s) return;
    const q = byId[s.items[s.index].id],
      a = s.answers[q.id];
    if (!a || s.submitted.includes(q.id)) return;
    s.submitted.push(q.id);
    if (!s.recorded.includes(q.id)) {
      recordAnswer(state, q, a);
      s.recorded.push(q.id);
    }
    save();
    render();
    main.querySelector('[data-action="next"]')?.focus({ preventScroll: true });
  },
  next: async () => {
    const s = state.active;
    if (!s) return;
    if (s.index === s.items.length - 1) return finish();
    s.index++;
    save();
    render();
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  },
  previous: () => {
    const s = state.active;
    if (!s || !s.index) return;
    s.index--;
    save();
    render();
    main.focus({ preventScroll: true });
  },
  "open-map": () => {
    mapOpen = true;
    render();
    main.querySelector(".map-close")?.focus({ preventScroll: true });
  },
  "close-map": () => {
    mapOpen = false;
    render();
    main.querySelector(".map-fab")?.focus({ preventScroll: true });
  },
  jump: (el) => {
    if (!state.active) return;
    mapOpen = false;
    state.active.index = Number(el.dataset.index);
    save();
    render();
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  },
  finish: () => {
    mapOpen = false;
    return finish();
  },
  retry: () => {
    const s = state.lastResult;
    return start(
      "retry",
      s.items
        .filter((i) => s.answers[i.id] !== byId[i.id].correct_option_id)
        .map((i) => i.id),
    );
  },
  again: () => {
    const s = state.lastResult;
    mode = s.mode;
    return start(
      s.source,
      s.items.map((i) => i.id),
    );
  },
  export: () => {
    const blob = new Blob(
      [
        JSON.stringify(
          { ...state, course: data.course, active: null, lastResult: null },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = `${data.course.replace(":", "-")}-progreso-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Copia de progreso exportada.");
  },
  reset: async () => {
    if (
      !(await confirmAction(
        "¿Borrar tu progreso?",
        "Se eliminarán tus intentos, fallos, historial y sesión en curso de este navegador. Puedes exportar antes una copia.",
        "Borrar progreso",
      ))
    )
      return;
    state = emptyState();
    save();
    render();
    toast("Tu progreso se ha borrado. Puedes empezar de nuevo.");
  },
};
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-action]");
  if (!el || el.disabled) return;
  try {
    await actions[el.dataset.action]?.(el);
  } catch (error) {
    console.error(error);
    toast("No se ha podido completar la acción. Inténtalo de nuevo.");
  }
});
document.addEventListener("change", async (e) => {
  if (e.target.id === "result-filter") {
    resultFilter = e.target.value;
    render();
    return;
  }
  if (e.target.id !== "import-file") return;
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 2_000_000)
      throw new Error("La copia supera el límite de 2 MB");
    const raw = JSON.parse(await file.text());
    if (raw.course !== data.course)
      throw new Error("La copia no pertenece a esta asignatura");
    const imported = validateState(raw, bank, { includeSessions: false });
    if (
      !(await confirmAction(
        "¿Restaurar esta copia?",
        `La copia contiene ${Object.keys(imported.stats).length} preguntas practicadas. Sustituirá el progreso y la sesión actual de este navegador.`,
        "Restaurar copia",
      ))
    )
      return;
    state = imported;
    save();
    render();
    toast("Progreso restaurado.");
  } catch (error) {
    toast(
      error instanceof SyntaxError
        ? "El archivo no contiene un JSON válido."
        : error.message,
    );
  } finally {
    e.target.value = "";
  }
});
const shortcuts = createQuizShortcuts({
  getContext: () => {
    const s = state?.active;
    if (location.hash !== "#quiz" || !s) return null;
    const id = s.items[s.index].id;
    return {
      mode: s.mode,
      submitted: s.submitted.includes(id),
      hasAnswer: Boolean(s.answers[id]),
    };
  },
  selectOption: (index) => {
    const el = main.querySelectorAll('[data-action="answer"]')[index];
    if (el && !el.disabled) actions.answer(el);
  },
  check: actions.check,
  next: actions.next,
  isDialogOpen: () => Boolean(document.querySelector("dialog[open]")) || mapOpen,
  onError: (error) => {
    console.error(error);
    toast("No se ha podido completar la acción. Inténtalo de nuevo.");
  },
});
document.addEventListener(
  "keydown",
  (e) => {
    if (e.key === "Escape" && mapOpen) {
      e.preventDefault();
      actions["close-map"]();
      return;
    }
    if (
      !document.querySelector("dialog[open]") &&
      e.target.matches('label[for="import-file"]') &&
      (e.key === "Enter" || e.key === " ")
    ) {
      e.preventDefault();
      document.querySelector("#import-file").click();
      return;
    }
    shortcuts.keydown(e);
  },
  true,
);
document.addEventListener("keyup", shortcuts.keyup, true);
window.addEventListener("blur", shortcuts.reset);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) shortcuts.reset();
});
window.addEventListener("hashchange", () => {
  render();
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
});
window.addEventListener("storage", (e) => {
  if (e.key !== STORAGE_KEY) return;
  try {
    state = e.newValue
      ? validateState(JSON.parse(e.newValue), bank, {
          retiredIds: data.retired_question_ids,
        })
      : emptyState();
    render();
    toast("Progreso actualizado desde otra pestaña.");
  } catch {
    toast("No se pudo leer el cambio de otra pestaña.");
  }
});
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
document.querySelector(".skip-link").addEventListener("click", (e) => {
  e.preventDefault();
  main.focus();
  main.scrollIntoView({ block: "start" });
});
try {
  const response = await fetch(
    new URL("./data/questions.json", import.meta.url),
    { cache: "no-cache" },
  );
  if (!response.ok) throw new Error("No se pudo cargar el banco de preguntas");
  data = await response.json();
  STORAGE_KEY = storageKey(data.course);
  bank = data.questions;
  blocks = data.blocks;
  document.querySelector("#topic-count").textContent = blocks.length;
  byId = Object.fromEntries(bank.map((q) => [q.id, q]));
  state = emptyState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw)
      state = validateState(JSON.parse(raw), bank, {
        retiredIds: data.retired_question_ids,
      });
    if (state.active) mode = state.active.mode;
  } catch {
    toast(
      "No se ha podido recuperar el progreso guardado. Puedes importar una copia.",
    );
  }
  render();
  if (data.config.examen.duracionMinutos) {
    tick();
    setInterval(tick, 1000);
  }
} catch (error) {
  main.innerHTML = empty(
    "No se pudo abrir el material.",
    "Comprueba tu conexión y recarga la página. Si abriste el archivo directamente, utiliza la web publicada o el servidor local.",
    "Volver a intentar",
    "inicio",
  );
  main.querySelector("a").addEventListener("click", () => location.reload());
  console.error(error);
}

function remaining(s) {
  const minutes = data.config.examen.duracionMinutos;
  if (!minutes || s?.mode !== "exam") return null;
  return Math.max(
    0,
    Math.ceil((Date.parse(s.startedAt) + minutes * 60000 - Date.now()) / 1000),
  );
}
function clock(s) {
  const seconds = remaining(s);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
function tick() {
  const s = state.active;
  if (remaining(s) === null) return;
  if (remaining(s) === 0) {
    const dialog = document.querySelector("#confirm-dialog");
    if (dialog.open) dialog.close("cancel");
    finish(true);
    return;
  }
  const timer = document.querySelector("#timer");
  if (timer) timer.textContent = clock(s);
}
