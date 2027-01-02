# DSM · Cuestionarios de Diseño de Sistemas Multimedia

Web de estudio y simulacro de examen tipo test para **Diseño de Sistemas Multimedia** (Ingeniería Multimedia · EPSA, UA).

- **Web publicada:** [https://caraalmeja.github.io/dsm-cuestionarios/](https://caraalmeja.github.io/dsm-cuestionarios/)
- **Repositorio:** [CaraAlmeja/dsm-cuestionarios](https://github.com/CaraAlmeja/dsm-cuestionarios)

## Contenido y estructura

| Ruta | Función |
| --- | --- |
| [asignatura/configuracion.json](asignatura/configuracion.json) | Identidad, colores, número de preguntas, duración y puntuación |
| [asignatura/logo.png](asignatura/logo.png) | Icono y favicon de la asignatura |
| [asignatura/portada.png](asignatura/portada.png) | Ilustración en el test mixto de escritorio |
| [asignatura/guia.md](asignatura/guia.md) | Temario, criterio de fuentes y notas de uso |
| [asignatura/preguntas/](asignatura/preguntas/) | Un JSON por tema (`tema-01.json` a `tema-10.json`), con 225 preguntas en total |
| materiales/ | Fuentes locales ignoradas por Git |

El progreso se guarda localmente en el navegador bajo el identificador permanente `dsm`. Desde **Mi progreso** se pueden exportar e importar estadísticas e historial.

## Probar localmente

Con Node.js 22 o 24 ejecuta en la raíz:

~~~sh
npm ci
npm run validate
npm test
npm start
~~~

Abre http://127.0.0.1:4173. Para actualizar la vista tras editar contenido, ejecuta `npm run build` en otra terminal y recarga. El servidor sirve solo `dist/`. El validador comprueba estructura, claves, motivos, referencias y duplicados.

## Publicación en GitHub Pages

El despliegue se realiza automáticamente mediante GitHub Actions al subir cambios a `main` (con `PUBLICAR_PAGES=true` en las variables del repositorio). Solo se publica `dist/`. Mantén los PDFs originales y datos personales fuera del repositorio.

## Mantenimiento

Las vistas están en `app/app.js` y `app/guide.js`. El diseño se ajusta en `app/identidad.css`. La lógica de sesiones está en `app/core.js`. `scripts/banco.mjs` valida y combina el contenido según [el esquema de tema](scripts/tema.schema.json). `scripts/build.mjs` genera la web y las descargas de test y solucionario por separado.
