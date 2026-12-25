---
name: cuestionarios
description: Crea, revisa y corrige cuestionarios tipo test con el número de preguntas solicitado, distractores plausibles y control de pistas de longitud, repetición y posición de la clave. Úsala para tests, exámenes y bancos de preguntas con respuestas correctas; no para encuestas de opinión sin clave.
---

# Cuestionarios

Produce preguntas que evalúen el conocimiento solicitado sin revelar la solución por su forma. Por defecto: español, cuatro alternativas y una única respuesta correcta o inequívocamente mejor. Respeta otros formatos explícitos. Estas pautas reducen defectos; no acreditan validez psicométrica.

## Uso en esta web

Aplica las reglas editoriales de esta skill. Para archivos de tema, este flujo sustituye los comandos genéricos del apartado de entrega. Ejecuta desde la raíz con Python 3, sin dependencias externas.

- Usa scripts/tema.schema.json. Incluye objetivo cuando esté disponible. La auditoría usa etiqueta como alternativa. Las claves a–d son identificadores en la web y la propiedad barajar corresponde a shuffle_options.
- Para un tema completamente nuevo, guarda el borrador en work/ y prepara una copia nueva. Sustituye 20 por el total solicitado y ajusta las rutas. Crea antes la carpeta work/ si falta.

~~~sh
python -B .agents/skills/cuestionarios/scripts/tema.py work/borrador.json 20 --preparar work/revisado.json
~~~

- El adaptador audita antes y después de preparar. Revisa las alertas, la solución y los motivos por contenido antes de incorporar el resultado a asignatura/preguntas/. En ampliaciones prepara únicamente el lote nuevo antes de integrarlo. Conserva claves oficiales e IDs publicados. Para revisiones o importaciones con orden fijado, omite la preparación.
- Audita cada archivo final con el total previsto para ese archivo, incluyendo los ítems anteriores. Si no se pidió una cantidad, conserva el recuento de origen. Ejecuta también los controles del repositorio. La compilación genera test y solucionario en dist/exports/ desde el mismo JSON.

~~~sh
python -B .agents/skills/cuestionarios/scripts/tema.py asignatura/preguntas/tema-01.json 20
npm run validate
npm test
npm run build
~~~

Si falta Python, realiza la revisión manual descrita en esta skill e indica la limitación. No conviertas los archivos de asignatura al formato interno del helper.


## Definir el encargo

- Recupera del contexto tema/material, público o nivel, número de preguntas N, alternativas K y objetivo. Pregunta solo por datos imprescindibles ausentes, especialmente tema/material y N; agrúpalos. No inventes el contenido de documentos inaccesibles.
- Conserva N y K solicitados. Si faltan contenido o distractores defendibles, explica la limitación y pide ampliar el material o ajustar el alcance; no rellenes con paráfrasis ni reduzcas K silenciosamente.
- Sin formato indicado, entrega un cuestionario legible y el solucionario separado. No publiques ni crees formularios en servicios externos por el mero uso de esta skill.
- Al revisar, conserva objetivos y dificultad. No redistribuyas una clave oficial sin solicitud; informa del sesgo cuando corresponda.

## Construcción y comprobación del contenido

1. Reparte N entre objetivos/subtemas y niveles cognitivos apropiados. Evita preguntar varias veces el mismo dato con distinto enunciado. La dificultad debe venir del conocimiento o razonamiento, no de ambigüedades.
2. Determina primero la solución por su contenido, sin letra. Compruébala con el material y guarda referencia localizable (sección/página o URL y apartado). Recalcula operaciones. Consulta fuentes primarias actuales ante contenido cambiante, especializado o dudoso; no inventes fuentes ni ocultes contradicciones.
3. Redacta un enunciado autocontenido que permita anticipar una respuesta sin ver las opciones. Incluye condiciones que hagan única la solución. Si pides la «mejor», explicita el criterio. Evita negaciones; si son necesarias, resalta NO/EXCEPTO y verifica su lógica.
4. Basa cada distractor en un error concreto: confusión conceptual, regla mal aplicada, signo/unidad equivocados u omisión de un paso. Guarda un motivo breve de por qué es incorrecto en este caso. La semejanza semántica con la clave no basta.
5. Resuelve de nuevo sin apoyarte en la letra guardada y contrasta todas las opciones. Si otra resulta defendible, reescribe. No basta con que la explicación afirme que la clave es correcta.

Consulta [references/fundamento.md](references/fundamento.md) para justificar reglas, fuentes y límites.

## Revisión de pistas involuntarias

Revisa cada pregunta y el conjunto:

- **Longitud y detalle:** alternativas de granularidad, sintaxis y registro comparables. La clave no debe ser sistemáticamente la más extensa, precisa, matizada o técnica. Traslada contexto compartido al enunciado. No añadas relleno ni pierdas precisión para igualar palabras.
- **Plausibilidad:** evita respuestas absurdas o de otra categoría; no uses sistemáticamente absolutos en los distractores y matices en la clave. «Siempre»/«nunca» son válidos cuando el contenido lo justifica.
- **Gramática y eco léxico:** todas las alternativas deben encajar en el enunciado. Comprueba que solo la clave no repita sus términos distintivos. Conserva vocabulario técnico necesario.
- **Exclusividad:** opciones distintas, no solapadas ni equivalentes mediante sinónimos. Evita «todas/ninguna de las anteriores», «A y C» y referencias a letras, salvo necesidad explícita: pueden romperse al reordenar.
- **Repeticiones y filtraciones:** busca enunciados equivalentes, reutilización mecánica de distractores o de la misma respuesta correcta y preguntas que revelen soluciones de otras. Repetir una unidad o categoría común puede ser legítimo; revisa el significado antes de cambiarla.
- **Pistas visuales:** mismo estilo para todas las opciones; sin negritas, asteriscos, enlaces o comentarios que distingan la clave. Las explicaciones y fuentes por ítem van en el solucionario.

## Ordenar opciones y verificar la clave

Asigna posiciones al final. Usa IDs estables: la clave apunta a un ID, nunca a una letra que pueda quedar obsoleta.

- Con opciones intercambiables, usa distribución aproximadamente equilibrada por K y orden aleatorio. En un conjunto totalmente reordenable, la diferencia entre frecuencias será como máximo 1. Es una decisión operativa de esta skill, no prueba de calidad.
- No uses ciclos ABCD, cuotas por bloques de cuatro ni alternancias obligatorias. Las rachas pueden aparecer por azar; revisarlas no implica prohibir dos claves seguidas iguales. No anuncies cuotas al alumnado.
- Conserva orden numérico, cronológico o conceptual cuando facilite la lectura: `shuffle_options: false`. No deformes contenido para cuadrar letras; informa de excepciones al equilibrio.
- Si una plataforma baraja opciones, verifica cómo mantiene la clave por contenido/ID; una letra fija podría quedar obsoleta.

Para respuesta única, usa [scripts/quiz.py](scripts/quiz.py), Python 3 sin dependencias. Lee [references/formato.md](references/formato.md) para JSON y comandos. El helper prepara la distribución, detecta errores estructurales y genera versiones del alumno y docente desde la misma clave. No comprueba veracidad ni plausibilidad.

En respuesta múltiple o formatos mixtos, aplica controles adecuados sin pasar esos ítems por el helper de respuesta única ni fingir que su informe los valida.

## Entrega y cierre

1. Guarda borrador estructurado en el área de trabajo con fuentes, explicaciones y motivos de distractores. Ejecuta `audit`; corrige errores y revisa alertas.
2. En una creación, ejecuta `prepare`. En revisiones que preserven orden, omítelo. Ejecuta `audit` sobre el JSON final.
3. Revisa semánticamente el resultado ordenado y resuelve alertas o documenta excepciones legítimas. Renderiza desde ese JSON; cruza letra, texto correcto y explicación. Tras cualquier edición vuelve a auditar y renderizar.
4. Entrega copia del alumno y solucionario claramente separado. Si solo se solicita copia del alumno, conserva la clave en el área de trabajo sin adjuntarla. El informe para el docente puede indicar N/K, frecuencias, correcciones, excepciones y comprobaciones realmente realizadas; nunca lo incrustes en la copia del alumno.

Si no puedes ejecutar el helper, cuenta y cruza manualmente e indica esa limitación. No digas «validado» solo por no recibir alertas. Los umbrales son heurísticas, no estándares psicométricos. La revisión propia no equivale a evaluación independiente.

Con respuestas reales de estudiantes y petición de análisis, examina dificultad observada, discriminación y selección de distractores considerando el tamaño de muestra. Sin datos, habla de dificultad prevista y revisión editorial; no inventes fiabilidad ni índices estadísticos.

