import { compile, loadBank } from "../scripts/banco.mjs";
// Datos efímeros para probar el motor sin crear un banco de contenido.
export function topic(i = 0) {
  return {
    id: "t" + i,
    titulo: "T" + i,
    descripcion: "Test",
    preguntas: [0, 1].map((j) => {
      const n = i * 2 + j;
      const opciones = { a: "A", b: "B", c: "C", d: "D" };
      const correcta = Object.keys(opciones)[n];
      const motivos = Object.fromEntries(
        Object.keys(opciones)
          .filter((k) => k !== correcta)
          .map((k) => [k, "Motivo " + k]),
      );
      return {
        id: "q" + n,
        etiqueta: "Etiqueta " + n,
        enunciado: "Ítem " + n,
        opciones,
        correcta,
        explicacion: "Explicación " + n,
        motivos,
        referencia: { archivo: "Test", paginas: "1" },
      };
    }),
  };
}
export const fixture = () =>
  compile({ ...loadBank().config, retiradas: [] }, [
    ["a", topic()],
    ["b", topic(1)],
  ]);
