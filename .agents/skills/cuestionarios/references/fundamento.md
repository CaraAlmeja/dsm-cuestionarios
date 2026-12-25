# Fundamento y límites

Investigación breve consultada el 25 de octubre de 2026. Las fuentes orientan decisiones editoriales; no demuestran que cualquier test generado sea válido.

## Diseño de preguntas

- [Carnegie Mellon University — Creating Exams](https://www.cmu.edu/teaching/assessment/assesslearning/creatingexams.html). Guía institucional: una única mejor respuesta, distractores plausibles basados en errores habituales, longitudes comparables, ausencia de pistas gramaticales y variación de la posición correcta. Sustenta revisión individual y alineación con objetivos.
- [University of Waterloo — Designing Multiple-Choice Questions](https://uwaterloo.ca/centre-for-teaching-excellence/catalogs/tip-sheets/designing-multiple-choice-questions). Guía institucional: enunciados claros, alternativas homogéneas, sin solapamientos ni ecos verbales reveladores; recomienda distribución aproximadamente uniforme de claves y orden lógico cuando proceda. Advierte sobre absolutos y «todas/ninguna de las anteriores».

Son defectos clásicos de construcción de ítems, no exclusivos de la IA.

## Evidencia específica sobre modelos

- Tang, Duan y Cai (2026), [Do Large Language Models Plan Answer Positions? Position Bias in Multiple-Choice Question Generation](https://arxiv.org/abs/2605.01846). Prepublicación arXiv, versión 1, 3 de mayo de 2026; se consultó el resumen, sin verificar separadamente todos los experimentos. Informa de sesgos al generar preguntas en 10 modelos de lenguaje y 5 de visión y lenguaje. No prueba preferencia universal por A/B ni caracteriza necesariamente el modelo de esta sesión.
- Pezeshkpour y Hruschka (2024), [Large Language Models Sensitivity to The Order of Options in Multiple-Choice Questions](https://aclanthology.org/2024.findings-naacl.130/), Findings of NAACL. Estudia cambios cuando los modelos **responden** a opciones reordenadas. No demuestra por sí solo sesgo al generar tests. Coincidencia de un modelo y una clave no equivale a validar el contenido.
- Zengaffinen y colaboradores (2026), [Can LLMs Model Incorrect Student Reasoning? A Case Study on Distractor Generation for Multiple-Choice Questions](https://aclanthology.org/2026.findings-emnlp.2382/), Findings of EMNLP. Se consultó el resumen. Describe estrategias diferentes en matemáticas y ciencias y fallos al obtener la solución o elegir distractores. Apoya comprobar primero la solución y basar alternativas en errores interpretables. Resultados dependientes de tareas y modelos estudiados.

## Decisiones de implementación

Barajar con cuotas aproximadas, mantener IDs y exportar desde una sola representación son decisiones de ingeniería para reducir errores de posición y transcripción, no intervenciones cuya eficacia psicométrica se haya probado aquí.

Los umbrales del helper son heurísticas locales con falsos positivos y negativos posibles. No igualar longitudes artificialmente, eliminar rachas legítimas ni cambiar el sentido para cuadrar letras. La revisión editorial identifica defectos; un pilotaje permite estudiar comportamiento real de los ítems.
