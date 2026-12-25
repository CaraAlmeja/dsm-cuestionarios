# Plantilla de cuestionarios

Crea una web independiente por asignatura o parcial. La plantilla arranca vacía. No incluye PDF, temas, preguntas ni material de demostración.

## Empezar

1. Abre [la plantilla en GitHub](https://github.com/CaraAlmeja/cuestionarios-template) y elige **Use this template → Create a new repository**. Elige nombre y visibilidad de la copia.
2. Clona el nuevo repositorio y abre su carpeta con tu agente. Para el segundo parcial crea otra copia con otro id.
3. Puedes empezar con este mensaje.

> Lee AGENTS.md y prepara esta copia para mi asignatura. Pregúntame solo lo que te falte. Propón la identidad visual y deja la web lista para recibir mis materiales.

## Archivos que cambian en cada copia

| Archivo | Función |
| --- | --- |
| [asignatura/configuracion.json](asignatura/configuracion.json) | Identidad, colores, número de preguntas, duración y puntuación |
| asignatura/logo.svg o logo.png | Icono y favicon. El PNG tiene prioridad |
| asignatura/portada.png | Ilustración opcional en el test mixto de escritorio |
| [asignatura/guia.md](asignatura/guia.md) | Títulos con # o ## y párrafos simples |
| [asignatura/preguntas/](asignatura/preguntas/) | Un JSON por tema, en orden alfabético |
| materiales/ | Fuentes locales ignoradas por Git |

Usa un id único y estable por web. El progreso se guarda en el navegador. Las copias exportadas incluyen estadísticas e historial, sin sesiones. El tiempo de examen sigue corriendo al salir. Los valores iniciales son de práctica.

## Probar localmente

Con Node.js 22 o 24 ejecuta en la raíz

~~~sh
npm ci
npm run validate
npm test
npm start
~~~

Abre http://127.0.0.1:4173. Para actualizar la vista, ejecuta npm run build en otra terminal y recarga. El servidor sirve solo dist/. El validador comprueba estructura, claves, motivos, referencias y duplicados. Revisa aparte el contenido académico. Las pruebas generan datos temporales en memoria que no se publican.

## Publicación opcional

En la plantilla, Pages queda desactivado. En una copia con la identidad configurada y preguntas reales, comprueba npm run build -- --publish. Para desplegar si tu repositorio admite Pages, selecciona GitHub Actions en Settings → Pages y crea la variable de repositorio PUBLICAR_PAGES con valor true en Settings → Secrets and variables → Actions → Variables. Ejecuta el flujo en Actions o sube cambios a main.

Solo se despliega dist/. Las soluciones, la guía y las referencias estarán accesibles a los visitantes. Verifica quién puede ver la web antes de publicar. Mantén PDF y datos personales fuera del repositorio. Los cambios futuros de la plantilla no se propagan a las copias.

## Mantenimiento

Las vistas están en app/app.js y app/guide.js. El diseño se ajusta en app/identidad.css. La lógica de sesiones está en app/core.js. scripts/banco.mjs valida y combina el contenido según [el esquema de tema](scripts/tema.schema.json). scripts/build.mjs genera la web y las descargas de test y solucionario por separado.
