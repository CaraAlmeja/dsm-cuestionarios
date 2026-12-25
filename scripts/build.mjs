import { mkdir, rm, writeFile, readFile, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { root, loadBank, downloads } from "./banco.mjs";
const bank = loadBank();
const { config, blocks, questions } = bank;
if (!questions.length) console.log("Plantilla vacía");
if (
  process.argv.includes("--publish") &&
  (!questions.length ||
    config.id === "asignatura" ||
    config.nombre === "Test Lab" ||
    config.asignatura === "Asignatura")
)
  throw Error("Configura la asignatura y añade preguntas antes de publicar");
for (const b of blocks)
  console.log(b.title, questions.filter((q) => q.block === b.id).length);
console.log("Total", questions.length, "· Claves", bank.positions);
for (const warning of bank.warnings) console.warn(warning);
const out = resolve(root, "dist");
const image = (name) => resolve(root, "asignatura", name);
const logoName = existsSync(image("logo.png")) ? "logo.png" : "logo.svg";
const logo = await readFile(image(logoName));
bank.cover = existsSync(image("portada.png"));
if (!process.argv.includes("--check")) {
  await rm(out, { recursive: true, force: true });
  await mkdir(resolve(out, "data"), { recursive: true });
  const put = (file, text) => writeFile(resolve(out, file), text);
  await put("data/questions.json", JSON.stringify(bank));
  await put(logoName, logo);
  if (bank.cover)
    await copyFile(image("portada.png"), resolve(out, "portada.png"));
  const escape = (s) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  for (const f of [
    "index.html",
    "theme.js",
    "identidad.css",
    "styles.css",
    "responsive.css",
    "readability.css",
    "theme.css",
    "shortcuts.js",
    "guide.js",
    "app.js",
    "core.js",
  ]) {
    const input = resolve(root, "app", f);
    if (["index.html", "theme.js", "identidad.css"].includes(f)) {
      const source = await readFile(input, "utf8");
      await put(
        f,
        source
          .replaceAll("icon.svg", logoName)
          .replace(
            "image/svg+xml",
            logoName.endsWith(".png") ? "image/png" : "image/svg+xml",
          )
          .replace(/\{\{(\w+)\}\}/g, (_, k) => escape(config[k])),
      );
    } else await copyFile(input, resolve(out, f));
  }
  for (const b of blocks) {
    const path = "exports/" + b.id;
    await mkdir(resolve(out, path), { recursive: true });
    for (const [name, text] of Object.entries(downloads(bank, b)))
      await put(path + "/" + name, text);
  }
  console.log("Web lista en dist/");
}
