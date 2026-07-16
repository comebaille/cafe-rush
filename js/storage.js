const STORAGE_KEY = "cafe-rush-save-v1";

export const DEFAULT_SAVE = Object.freeze({
  version: 1,
  maxDay: 1,
  selectedDay: 1,
  stars: [0, 0, 0, 0, 0, 0, 0],
  coins: 0,
  upgrades: {
    comfort: 0,
    tips: 0,
    apron: 0,
  },
  settings: {
    relaxed: false,
    haptics: true,
    tutorialSeen: false,
  },
  completed: false,
});

function freshSave() {
  return JSON.parse(JSON.stringify(DEFAULT_SAVE));
}

function normalize(raw) {
  const save = freshSave();
  if (!raw || typeof raw !== "object") return save;

  save.maxDay = clampInteger(raw.maxDay, 1, 7, 1);
  save.selectedDay = clampInteger(raw.selectedDay, 1, save.maxDay, save.maxDay);
  save.coins = clampInteger(raw.coins, 0, 999999, 0);
  save.completed = Boolean(raw.completed);

  if (Array.isArray(raw.stars)) {
    save.stars = save.stars.map((_, index) => clampInteger(raw.stars[index], 0, 3, 0));
  }

  save.upgrades.comfort = clampInteger(raw.upgrades?.comfort, 0, 3, 0);
  save.upgrades.tips = clampInteger(raw.upgrades?.tips, 0, 3, 0);
  save.upgrades.apron = clampInteger(raw.upgrades?.apron, 0, 2, 0);

  save.settings.relaxed = Boolean(raw.settings?.relaxed);
  save.settings.haptics = raw.settings?.haptics !== false;
  save.settings.tutorialSeen = Boolean(raw.settings?.tutorialSeen);
  return save;
}

function clampInteger(value, min, max, fallback) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, number));
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalize(JSON.parse(raw)) : freshSave();
  } catch (error) {
    console.warn("Sauvegarde de Café Rush illisible, une nouvelle partie est créée.", error);
    return freshSave();
  }
}

export function writeSave(save) {
  const normalized = normalize(save);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export function clearSave() {
  localStorage.removeItem(STORAGE_KEY);
  return freshSave();
}
