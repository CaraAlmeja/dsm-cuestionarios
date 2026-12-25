export function renderGuide({ data, bank, blocks, heading, escape }) {
  const content = data.guide
    .split(/\r?\n/)
    .map((line) => {
      const tag = /^#{1,2} /.test(line) ? "h2" : "p";
      return line.trim()
        ? `<${tag}>${escape(line.replace(/^#{1,2} /, ""))}</${tag}>`
        : "";
    })
    .join("");
  return (
    heading(
      escape(data.config.asignatura),
      blocks.length ? "Guía de estudio y descargas" : "Guía de estudio",
    ) +
    `<section class="guide-panel">${content}</section>
<section class="guide-panel"><h2>${blocks.length ? "Cuestionarios por tema" : "Descargas"}</h2>
${
  blocks.length
    ? blocks
        .map(
          (
            b,
          ) => `<article><h3>${b.code} · ${escape(b.title)} (${bank.filter((q) => q.block === b.id).length})</h3>
<a href="./exports/${b.id}/test.txt" download="${b.id}-test.txt">Test sin respuestas</a>
<a href="./exports/${b.id}/soluciones.txt" download="${b.id}-soluciones.txt">Solucionario</a></article>`,
        )
        .join("")
    : "<p>Aún no hay cuestionarios disponibles.</p>"
}</section>`
  );
}
