import { existsSync, readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DAYS, INGREDIENTS, RECIPES } from "../js/config.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const required = [
  "index.html",
  "styles.css",
  "manifest.webmanifest",
  "sw.js",
  "js/main.js",
  "js/config.js",
  "js/game.js",
  "js/storage.js",
  "js/ui.js",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-512.png",
  "assets/icons/apple-touch-icon.png",
];

const failures = [];
for (const relativePath of required) {
  if (!existsSync(join(root, relativePath))) failures.push(`Fichier manquant : ${relativePath}`);
}

const manifest = JSON.parse(readFileSync(join(root, "manifest.webmanifest"), "utf8"));
if (manifest.display !== "standalone") failures.push("Le manifeste doit utiliser display=standalone.");
if (manifest.start_url !== "./" || manifest.scope !== "./") failures.push("Le manifeste doit rester compatible avec un sous-chemin GitHub Pages.");

const sourceFiles = ["index.html", "styles.css", "sw.js", ...readdirSync(join(root, "js")).filter((name) => name.endsWith(".js")).map((name) => `js/${name}`)];
const assetPattern = /\.\/assets\/[a-zA-Z0-9_./-]+\.(?:png|svg)/g;
for (const sourceFile of sourceFiles) {
  const text = readFileSync(join(root, sourceFile), "utf8");
  for (const match of text.matchAll(assetPattern)) {
    const asset = match[0].replace(/^\.\//, "");
    if (!existsSync(join(root, asset))) failures.push(`Asset référencé mais absent : ${asset} (${sourceFile})`);
  }
}

const jsFiles = ["sw.js", ...readdirSync(join(root, "js")).filter((name) => name.endsWith(".js")).map((name) => `js/${name}`)];
for (const jsFile of jsFiles) {
  const result = spawnSync(process.execPath, ["--check", join(root, jsFile)], { encoding: "utf8" });
  if (result.status !== 0) failures.push(`Syntaxe invalide dans ${jsFile}: ${result.stderr.trim()}`);
}

if (DAYS.length !== 7) failures.push("La campagne doit contenir exactement 7 journées.");
if (Object.keys(RECIPES).length < 7) failures.push("La campagne doit proposer au moins 7 recettes.");
for (const recipe of Object.values(RECIPES)) {
  if (!recipe.steps.length) failures.push(`Recette vide : ${recipe.id}`);
  recipe.steps.forEach((ingredientId) => {
    if (!INGREDIENTS[ingredientId]) failures.push(`Ingrédient inconnu dans ${recipe.id} : ${ingredientId}`);
  });
}

const forbiddenAudio = readdirSync(join(root, "assets"), { recursive: true })
  .filter((name) => /\.(mp3|wav|ogg|m4a)$/i.test(String(name)));
if (forbiddenAudio.length) failures.push(`Audio présent alors que le jeu est silencieux : ${forbiddenAudio.join(", ")}`);

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log(`Café Rush vérifié : ${DAYS.length} jours, ${Object.keys(RECIPES).length} recettes, ${Object.keys(INGREDIENTS).length} ingrédients, PWA complète et aucun audio.`);
