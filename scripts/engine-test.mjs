globalThis.window = {
  setInterval: () => 1,
  clearInterval: () => {},
};

const { CafeRushGame } = await import("../js/game.js");
const { RECIPES } = await import("../js/config.js");
const { DEFAULT_SAVE } = await import("../js/storage.js");

function cloneSave() {
  return JSON.parse(JSON.stringify(DEFAULT_SAVE));
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

let successResult = null;
const successGame = new CafeRushGame({
  dayNumber: 1,
  save: cloneSave(),
  onEnd: (result) => { successResult = result; },
});

successGame.start();
assert(successGame.state.queue.length === 2, "Le jour 1 doit commencer avec deux clients.");
const timeBeforePause = successGame.state.timeLeft;
successGame.pause();
successGame.tick();
assert(successGame.state.timeLeft === timeBeforePause, "Le chronomètre doit rester figé en pause.");
successGame.resume();

let guard = 0;
while (successGame.state.revenue < successGame.state.target * 1.31 && guard < 60) {
  if (!successGame.selectedCustomer) successGame.spawnCustomer();
  const recipe = RECIPES[successGame.selectedCustomer.recipeId];
  for (const ingredientId of recipe.steps) successGame.addIngredient(ingredientId);
  successGame.serveSelected();
  guard += 1;
}
successGame.finish("engine-test");
assert(successResult?.success === true, "Un service au-dessus de l’objectif doit réussir.");
assert(successResult?.stars === 3, "Un service parfait à 130 % doit donner trois étoiles.");
assert(successResult?.reward > 0, "Un service doit toujours attribuer des pièces.");

const mistakeSave = cloneSave();
let mistakeEvent = null;
const mistakeGame = new CafeRushGame({
  dayNumber: 1,
  save: mistakeSave,
  onEvent: (event) => { mistakeEvent = event; },
});
mistakeGame.start();
const patienceBeforeMistake = mistakeGame.selectedCustomer.patience;
mistakeGame.addIngredient("donut");
assert(mistakeGame.state.mistakes === 1, "Un mauvais ingrédient doit compter comme une erreur.");
assert(mistakeGame.state.tray.length === 0, "Une erreur doit vider le plateau.");
assert(mistakeGame.selectedCustomer.patience < patienceBeforeMistake, "Une erreur doit réduire la patience.");
assert(mistakeEvent?.type === "mistake", "Une erreur doit produire un retour visuel exploitable.");
mistakeGame.destroy();

console.log(`Moteur vérifié : victoire ${successResult.stars} étoiles, ${successResult.served} commandes servies, erreur et pause conformes.`);
