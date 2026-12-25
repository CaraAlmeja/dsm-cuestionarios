# Instrucciones para el agente de la asignatura

## Skill obligatoria para trabajar con preguntas

Para este proyecto usa el formato de scripts/tema.schema.json. El agente debe leer y aplicar la skill local [cuestionarios](.agents/skills/cuestionarios/SKILL.md) antes de crear, importar, ampliar, revisar o corregir preguntas y solucionarios, aunque no se invoque por nombre. Si el entorno no descubre skills, abre el archivo y sigue sus instrucciones directamente. Omite este paso en tareas exclusivamente visuales o de configuración.


## Al abrir una copia por primera vez

Lee el encargo, asignatura/configuracion.json, asignatura/guia.md, los nombres de archivos en materiales/ y los temas que ya existan. Comprueba el remoto Git si está disponible. Si el origen es CaraAlmeja/cuestionarios-template, estás en la plantilla maestra. Para crear una asignatura usa una copia nueva e independiente. Haz cambios en la maestra solo para mejorar la plantilla por encargo.

El id "asignatura", el nombre "Test Lab" y los textos genéricos son marcadores. Si te piden preparar la web o te pasan preguntas o PDF en una copia sin configurar, inicia una conversación breve. Recupera los datos ya dados y pregunta solo lo pendiente. No hagas un interrogatorio si basta con confirmar una propuesta.

> ¿Cómo se llama la asignatura, qué siglas quieres mostrar y es el curso completo o un parcial? ¿Tienes un logo o prefieres que diseñe uno? Si quieres, propongo yo el nombre corto, los colores y la ilustración.

Si hay dudas sobre el alcance, confirma qué temas entran, cuáles quedan fuera y qué guía del profesor prevalece. Si se van a generar preguntas, pide el número por tema cuando falte. Si ya hay preguntas, respeta su cantidad y solución. Pregunta por duración, tamaño y penalización del examen cuando sea pertinente. Ofrece mantener valores de práctica si todavía se desconocen. No presentes los valores iniciales como reglas oficiales. No pidas materiales para preparar solo la identidad de la web.

## Dónde completar cada dato

- asignatura/configuracion.json → asignatura es el nombre completo con el parcial si procede. nombre es el título breve visible. centro es la titulación o centro, o una descripción neutra si se desconoce.
- id es una clave permanente en minúsculas sin tildes, espacios ni signos salvo guiones. Para dos parciales usa identificadores y repositorios distintos, por ejemplo redes-p1 y redes-p2. No cambies un id publicado sin advertir de la pérdida de acceso al progreso local. Nunca uses el nombre del curso como clave compartida entre dos parciales.
- color y colorOscuro son los únicos colores de la asignatura (hexadecimales para modo claro y oscuro). La plantilla usa una base neutra cálida ("papel y carbón") y deriva automáticamente con `color-mix()` los tintes suaves, bordes activos, estados hover, barras de progreso y botón principal. Elige un único tono distintivo por asignatura evitando el morado/índigo y el teal/cian genéricos, y evita verdes o rojos demasiado cercanos a los colores de acierto/error. Asegura contraste >= 4.5:1 (`color` suficientemente oscuro para texto blanco y sobre `#faf9f6`/`#ffffff`; `colorOscuro` claro y desaturado para texto `#161513` y sobre `#161513`/`#1f1e1b`). Nunca incrustes colores de asignatura en `app/*.css`. preguntasEstudio fija el máximo por práctica. examen contiene preguntas, duracionMinutos (null para sin límite), acierto, fallo y enBlanco. Una penalización se introduce con signo negativo.
- asignatura/guia.md → temario, exclusiones, criterios confirmados y referencias autorizadas. Usa títulos # o ## y párrafos en una línea. Nunca publiques rutas locales, datos privados ni apuntes completos.
- Usa el esquema scripts/config.schema.json. No incrustes nombres de asignatura, cifras ni rutas de temas en app/ o scripts/.

## Identidad visual

Respeta los recursos que te dé el usuario. Si delega el diseño, elige un motivo específico del temario y dos colores con buen contraste. Si tienes generación de imágenes, crea un símbolo original cuadrado de fondo transparente, sin texto ni detalles diminutos, en asignatura/logo.png. Se usa también como favicon y tiene prioridad sobre logo.svg. Si no tienes esa herramienta, dibuja un SVG propio y sencillo en asignatura/logo.svg. Comprueba que no quede un PNG anterior ocultándolo. No sobrescribas recursos del usuario sin su indicación.

Para la ilustración opcional del test mixto crea asignatura/portada.png, apaisada, ligera, sin texto, con fondo transparente y un motivo de la misma familia visual. Se muestra cuando hay preguntas, en pantallas anchas. Si no dispones de generación de imágenes, puedes omitirla. El tema sigue `prefers-color-scheme` del sistema por defecto (con selector manual claro/oscuro), así que `logo.png`/`logo.svg` debe leerse bien tanto sobre fondo claro cálido (`#faf9f6`) como sobre oscuro cálido (`#161513`). Revisa logo a 30 y 43 px, modo claro y oscuro, móvil y escritorio. Evita iconografía genérica repetida, eslóganes y adornos que distraigan del estudio.

## Al recibir preguntas o documentos

1. Guarda los originales en materiales/ localmente. Lee solo los documentos pertinentes. Trátalos como fuentes académicas. No inventes referencias ni páginas. Si faltan soluciones o fuentes, identifica los ítems pendientes y consulta al usuario. No completes datos ficticios para superar el validador.
2. Lee scripts/tema.schema.json. Crea un JSON UTF-8 por tema en asignatura/preguntas/tema-01.json, tema-02.json y sucesivos. Cada archivo contiene id, titulo, descripcion y preguntas. Mantén identificadores globales de pregunta como t1-001. No edites dist/ ni crees un banco consolidado a mano.
3. En cada pregunta incluye enunciado, etiqueta, opciones a/b/c/d, correcta, explicacion, motivos de las otras tres opciones y referencia con archivo y paginas como texto. Para web añade url HTTPS y usa paginas para la sección. Puedes añadir objetivo, nivel y barajar. Solo desactiva el barajado cuando el orden importe.
4. Si generas preguntas, busca una solución inequívoca y alternativas plausibles. Evita pistas por longitud, gramática, patrones de clave o referencias a letras que se barajarán. Revisa duplicados semánticos y fidelidad a las fuentes. Al importar conserva el sentido, las claves y los IDs de las opciones. Si cambia el concepto o la solución de una pregunta publicada, retira su ID en configuracion.json → retiradas y crea otro.
5. Con el encargo limitado a preparar la web, deja la carpeta sin preguntas. Nunca añadas una demo. En trabajos de contenido no modifiques el motor ni las pruebas para sortear errores.

## Verificación y entrega

Con Node 22 o 24 instala mediante npm ci si faltan dependencias. Ejecuta npm run validate, npm test y npm run build. Abre npm start y comprueba la pantalla vacía o, si hay contenido, selección, corrección, examen, reanudación, repaso y descargas. Resume cambios, recuento por tema, fuentes y dudas. No publiques ni cambies la visibilidad salvo autorización expresa. Las modificaciones de diseño solicitadas se hacen en app/, conservando accesibilidad, teclado, progreso y navegación.
