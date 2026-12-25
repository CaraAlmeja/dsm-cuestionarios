# Helper de respuesta única

Python 3, biblioteca estándar. `<skill>` es la ruta absoluta de esta carpeta.

```text
python "<skill>/scripts/quiz.py" audit "borrador.json"
python "<skill>/scripts/quiz.py" prepare "borrador.json" "final.json"
python "<skill>/scripts/quiz.py" audit "final.json"
python "<skill>/scripts/quiz.py" render "final.json" "entrega"
```

`prepare --seed 73` reproduce una mezcla para pruebas; omitir en uso normal. No reordena preguntas; respeta `shuffle_options: false`. Equilibra por número de opciones teniendo en cuenta posiciones bloqueadas; si impiden la cuota, audit lo advierte. No corrige contenido.

`render` genera `cuestionario.md`, `solucionario.md` e `informe-automatico.json` sin sobrescribir archivos existentes. `audit` imprime JSON; salida 0 sin errores estructurales (puede haber alertas), 1 con errores estructurales, 2 fallo de lectura/argumentos/escritura. Ningún resultado acredita revisión semántica.

## Ejemplo de esquema

```json
{
  "title": "Sumas",
  "expected_questions": 1,
  "options_per_question": 4,
  "questions": [{
    "id": "q01",
    "objective": "Sumar enteros positivos",
    "stem": "¿Cuánto es 3 + 5?",
    "options": [
      {"id": "o1", "text": "7"},
      {"id": "o2", "text": "8"},
      {"id": "o3", "text": "9"},
      {"id": "o4", "text": "15"}
    ],
    "correct_option_id": "o2",
    "explanation": "Tres y cinco unidades suman ocho.",
    "distractor_rationales": {
      "o1": "Cuenta una unidad menos.",
      "o3": "Cuenta una unidad de más.",
      "o4": "Multiplica en lugar de sumar."
    },
    "source": "Cálculo directo: 3 + 5 = 8.",
    "shuffle_options": false
  }]
}
```

IDs de pregunta únicos; IDs de opción únicos en cada pregunta e independientes de la letra. `correct_option_id` señala una opción. `expected_questions` copia N solicitado, no la cantidad que terminó generándose. `options_per_question` copia K solicitado; omitir solo si se desean cantidades variables. Entre 2 y 26 opciones por ítem.

`objective`, `explanation`, `source` y `distractor_rationales` son metadatos docentes. El helper comprueba presencia, no veracidad. En `source`, guardar página/sección del material o URL y apartado; en cálculos simples basta comprobación reproducible. Las justificaciones usan IDs, no letras.

La copia del alumno incluye únicamente título, enunciados y opciones. El solucionario incluye letra y texto correcto, explicación, fuentes y motivos de distractores. Revisar también el texto: un enunciado puede filtrar una solución aunque el esquema sea válido.
