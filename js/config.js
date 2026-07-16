export const INGREDIENTS = Object.freeze({
  cafe: {
    id: "cafe",
    name: "Café",
    shortName: "Café",
    image: "./assets/ingredients/cafe.png",
  },
  lait: {
    id: "lait",
    name: "Lait moussé",
    shortName: "Lait",
    image: "./assets/ingredients/lait.png",
  },
  cacao: {
    id: "cacao",
    name: "Cacao",
    shortName: "Cacao",
    image: "./assets/ingredients/cacao.png",
  },
  matcha: {
    id: "matcha",
    name: "Matcha",
    shortName: "Matcha",
    image: "./assets/ingredients/matcha.png",
  },
  donut: {
    id: "donut",
    name: "Donut",
    shortName: "Donut",
    image: "./assets/ingredients/donut.png",
  },
  sandwich: {
    id: "sandwich",
    name: "Sandwich",
    shortName: "Club",
    image: "./assets/ingredients/sandwich.png",
  },
});

export const RECIPES = Object.freeze({
  espresso: {
    id: "espresso",
    name: "Espresso",
    steps: ["cafe"],
    value: 8,
    unlockDay: 1,
    tone: "coffee",
  },
  latte: {
    id: "latte",
    name: "Café latte",
    steps: ["cafe", "lait"],
    value: 12,
    unlockDay: 1,
    tone: "cream",
  },
  donut_rose: {
    id: "donut_rose",
    name: "Donut rose",
    steps: ["donut"],
    value: 7,
    unlockDay: 1,
    tone: "rose",
  },
  mocha: {
    id: "mocha",
    name: "Mocha",
    steps: ["cafe", "cacao", "lait"],
    value: 17,
    unlockDay: 2,
    tone: "cocoa",
  },
  matcha_latte: {
    id: "matcha_latte",
    name: "Matcha latte",
    steps: ["matcha", "lait"],
    value: 14,
    unlockDay: 3,
    tone: "matcha",
  },
  club: {
    id: "club",
    name: "Formule club",
    steps: ["sandwich", "cafe"],
    value: 19,
    unlockDay: 4,
    tone: "toast",
  },
  donut_choco: {
    id: "donut_choco",
    name: "Donut choco",
    steps: ["donut", "cacao"],
    value: 12,
    unlockDay: 5,
    tone: "cocoa",
  },
  cappuccino: {
    id: "cappuccino",
    name: "Cappuccino double",
    steps: ["cafe", "lait", "cafe"],
    value: 18,
    unlockDay: 6,
    tone: "cream",
  },
});

export const DAYS = Object.freeze([
  {
    number: 1,
    title: "Premiers cafés",
    duration: 55,
    target: 75,
    spawn: [5.1, 5.9],
    patience: 22,
    maxQueue: 2,
    recipes: ["espresso", "latte", "donut_rose"],
    weights: { espresso: 44, latte: 31, donut_rose: 25 },
    newRecipe: "espresso",
    note: "Prends le rythme et enchaîne tes premières commandes.",
  },
  {
    number: 2,
    title: "Nuage de cacao",
    duration: 60,
    target: 110,
    spawn: [4.7, 5.4],
    patience: 21,
    maxQueue: 3,
    recipes: ["espresso", "latte", "donut_rose", "mocha"],
    weights: { espresso: 32, latte: 27, donut_rose: 23, mocha: 18 },
    newRecipe: "mocha",
    note: "Le mocha arrive : respecte bien l’ordre des trois ingrédients.",
  },
  {
    number: 3,
    title: "Mercredi matcha",
    duration: 65,
    target: 145,
    spawn: [4.3, 5],
    patience: 20,
    maxQueue: 3,
    recipes: ["espresso", "latte", "donut_rose", "mocha", "matcha_latte"],
    weights: { espresso: 26, latte: 23, donut_rose: 20, mocha: 16, matcha_latte: 15 },
    newRecipe: "matcha_latte",
    note: "Les clients arrivent plus vite. Garde un œil sur les jauges.",
  },
  {
    number: 4,
    title: "Pause déjeuner",
    duration: 70,
    target: 185,
    spawn: [4, 4.7],
    patience: 19,
    maxQueue: 3,
    recipes: ["espresso", "latte", "donut_rose", "mocha", "matcha_latte", "club"],
    weights: { espresso: 22, latte: 20, donut_rose: 17, mocha: 14, matcha_latte: 13, club: 14 },
    newRecipe: "club",
    note: "La formule club vaut cher, mais elle demande deux gestes différents.",
  },
  {
    number: 5,
    title: "Vendredi gourmand",
    duration: 75,
    target: 235,
    spawn: [3.7, 4.3],
    patience: 18.5,
    maxQueue: 4,
    recipes: ["espresso", "latte", "donut_rose", "mocha", "matcha_latte", "club", "donut_choco"],
    weights: { espresso: 19, latte: 18, donut_rose: 15, mocha: 14, matcha_latte: 12, club: 12, donut_choco: 10 },
    newRecipe: "donut_choco",
    note: "La file peut compter quatre clients : sers d’abord les plus pressés.",
  },
  {
    number: 6,
    title: "Le grand rush",
    duration: 80,
    target: 295,
    spawn: [3.4, 4],
    patience: 18,
    maxQueue: 4,
    recipes: ["espresso", "latte", "donut_rose", "mocha", "matcha_latte", "club", "donut_choco", "cappuccino"],
    weights: { espresso: 17, latte: 17, donut_rose: 13, mocha: 13, matcha_latte: 11, club: 11, donut_choco: 8, cappuccino: 10 },
    newRecipe: "cappuccino",
    note: "Les longues recettes récompensent les meilleurs combos.",
  },
  {
    number: 7,
    title: "Brunch de quartier",
    duration: 90,
    target: 380,
    spawn: [3.1, 3.7],
    patience: 17.5,
    maxQueue: 4,
    recipes: ["espresso", "latte", "donut_rose", "mocha", "matcha_latte", "club", "donut_choco", "cappuccino"],
    weights: { espresso: 15, latte: 16, donut_rose: 11, mocha: 14, matcha_latte: 11, club: 13, donut_choco: 8, cappuccino: 12 },
    newRecipe: null,
    note: "Dernier service : toute la carte est demandée, sans répit.",
  },
]);

export const CUSTOMERS = Object.freeze([
  { id: "maya", name: "Maya", image: "./assets/characters/maya.png" },
  { id: "noe", name: "Noé", image: "./assets/characters/noe.png" },
  { id: "lina", name: "Lina", image: "./assets/characters/lina.png" },
  { id: "sacha", name: "Sacha", image: "./assets/characters/sacha.png" },
  { id: "rob", name: "Rob", image: "./assets/characters/rob.png" },
  { id: "zaza", name: "Zaza", image: "./assets/characters/zaza.png" },
]);

export const UPGRADES = Object.freeze({
  comfort: {
    id: "comfort",
    name: "Fauteuils moelleux",
    description: "Les clients restent patients plus longtemps.",
    costs: [45, 85, 140],
    effects: ["+15 % de patience", "+30 % de patience", "+45 % de patience"],
  },
  tips: {
    id: "tips",
    name: "Joli pot à pourboires",
    description: "Chaque commande rapporte un peu plus.",
    costs: [50, 95, 160],
    effects: ["+8 % de revenus", "+16 % de revenus", "+25 % de revenus"],
  },
  apron: {
    id: "apron",
    name: "Tablier anti-tache",
    description: "Une erreur réduit moins la patience.",
    costs: [40, 80],
    effects: ["Pénalité réduite à 8 %", "Pénalité réduite à 4 %"],
  },
});

export function getDay(number) {
  return DAYS[Math.max(0, Math.min(DAYS.length - 1, number - 1))];
}

export function getComfortMultiplier(level) {
  return 1 + Math.max(0, Math.min(3, level)) * 0.15;
}

export function getTipMultiplier(level) {
  return [1, 1.08, 1.16, 1.25][Math.max(0, Math.min(3, level))];
}

export function getMistakePenalty(level) {
  return [0.12, 0.08, 0.04][Math.max(0, Math.min(2, level))];
}

export function getComboMultiplier(combo) {
  return 1 + Math.min(Math.max(0, combo), 4) * 0.1;
}

export function getAvailableIngredients(dayNumber) {
  const ids = new Set();
  getDay(dayNumber).recipes.forEach((recipeId) => {
    RECIPES[recipeId].steps.forEach((ingredientId) => ids.add(ingredientId));
  });
  return [...ids].map((id) => INGREDIENTS[id]);
}
