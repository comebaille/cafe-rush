import { DAYS, UPGRADES } from "./config.js";
import { CafeRushGame } from "./game.js";
import { clearSave, loadSave, writeSave } from "./storage.js";
import {
  clearTutorialHighlight,
  getScreenRoot,
  hideModal,
  pulseScreen,
  renderGame,
  renderHome,
  showCountdown,
  showDayIntro,
  showEnding,
  showInstallHelp,
  showPause,
  showResetConfirm,
  showResult,
  showSettings,
  showShop,
  showToast,
  showTutorial,
} from "./ui.js";

let save = loadSave();
let selectedDay = save.selectedDay;
let game = null;
let lastResult = null;
let currentScreen = "home";
let tutorialStep = 0;
let installPrompt = null;
let countdownTimer = null;
let shopReturnTo = "home";
let settingsReturnTo = "home";

function persist() {
  save.selectedDay = selectedDay;
  save = writeSave(save);
}

function renderHomeScreen() {
  currentScreen = "home";
  game?.destroy();
  game = null;
  hideModal();
  renderHome(save, selectedDay, { installAvailable: Boolean(installPrompt) });
}

function launchDay() {
  game?.destroy();
  currentScreen = "game";
  lastResult = null;
  hideModal();
  const shouldShowTutorial = !save.settings.tutorialSeen;
  game = new CafeRushGame({
    dayNumber: selectedDay,
    save,
    onUpdate: (state) => renderGame(state, save),
    onEvent: handleGameEvent,
    onEnd: handleDayEnd,
  });
  game.start({ paused: shouldShowTutorial });
  if (shouldShowTutorial) {
    tutorialStep = 0;
    showTutorial(tutorialStep);
  }
}

function handleGameEvent(event) {
  switch (event.type) {
    case "correct":
      vibrate(8);
      break;
    case "recipe-complete":
      vibrate(16);
      showToast("Recette prête : sers-la !", "success");
      pulseScreen("success");
      break;
    case "served":
      vibrate(event.perfect ? [12, 30, 12] : 14);
      showToast(`+${event.amount} €${event.perfect ? " · service parfait" : ""}`, "success");
      pulseScreen("success");
      break;
    case "mistake":
      vibrate([35, 35, 35]);
      showToast(event.message || "Mauvais ingrédient : le plateau est vidé.", "error");
      pulseScreen("error");
      break;
    case "missed":
      vibrate([55, 45, 55]);
      showToast(event.message, "error");
      pulseScreen("error");
      break;
    case "closing":
      vibrate([20, 40, 20]);
      showToast(event.message, "info");
      break;
    case "info":
      showToast(event.message, "info");
      break;
    default:
      break;
  }
}

function handleDayEnd(result) {
  const previousStars = save.stars[result.dayNumber - 1];
  save.coins += result.reward;
  if (result.success) {
    save.stars[result.dayNumber - 1] = Math.max(previousStars, result.stars);
    if (result.dayNumber < DAYS.length) {
      save.maxDay = Math.max(save.maxDay, result.dayNumber + 1);
      selectedDay = result.dayNumber + 1;
    } else {
      save.completed = true;
      selectedDay = DAYS.length;
    }
  } else {
    selectedDay = result.dayNumber;
  }
  persist();
  lastResult = {
    ...result,
    newBest: result.stars > previousStars,
  };
  window.setTimeout(() => showResult(lastResult, save), 300);
}

function openShop(returnTo = "home") {
  shopReturnTo = returnTo;
  showShop(save, returnTo);
}

function openSettings(returnTo = "home") {
  settingsReturnTo = returnTo;
  showSettings(save, returnTo);
}

function completeTutorial() {
  save.settings.tutorialSeen = true;
  persist();
  clearTutorialHighlight();
  startCountdown(() => game?.resume());
}

function startCountdown(onDone) {
  window.clearInterval(countdownTimer);
  let value = 3;
  showCountdown(value);
  countdownTimer = window.setInterval(() => {
    value -= 1;
    if (value > 0) {
      showCountdown(value);
      return;
    }
    window.clearInterval(countdownTimer);
    countdownTimer = null;
    hideModal();
    onDone?.();
  }, 700);
}

function vibrate(pattern) {
  if (!save.settings.haptics || typeof navigator.vibrate !== "function") return;
  navigator.vibrate(pattern);
}

async function installApp() {
  if (!installPrompt) {
    showInstallHelp();
    return;
  }
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  if (currentScreen === "home") renderHome(save, selectedDay, { installAvailable: false });
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const action = button.dataset.action;

  switch (action) {
    case "select-day":
      selectedDay = Number(button.dataset.day);
      persist();
      renderHome(save, selectedDay, { installAvailable: Boolean(installPrompt) });
      break;

    case "play-day":
      showDayIntro(selectedDay, save);
      break;

    case "cancel-day-intro":
      renderHomeScreen();
      break;

    case "begin-day":
      launchDay();
      break;

    case "select-customer":
      game?.selectCustomer(button.dataset.customerId);
      break;

    case "add-ingredient":
      game?.addIngredient(button.dataset.ingredientId);
      break;

    case "serve-order":
      game?.serveSelected();
      break;

    case "pause-day":
      game?.pause();
      showPause();
      break;

    case "resume-day":
      startCountdown(() => game?.resume());
      break;

    case "restart-day":
      game?.destroy();
      game = null;
      showDayIntro(selectedDay, save);
      break;

    case "quit-day":
      renderHomeScreen();
      break;

    case "tutorial-next":
      tutorialStep = Number(button.dataset.step) + 1;
      if (tutorialStep >= 4) completeTutorial();
      else showTutorial(tutorialStep);
      break;

    case "skip-tutorial":
      completeTutorial();
      break;

    case "result-home":
      lastResult = null;
      renderHomeScreen();
      break;

    case "result-shop":
      openShop("result");
      break;

    case "result-continue":
      if (lastResult?.success && lastResult.dayNumber === DAYS.length) {
        showEnding(save);
      } else {
        game = null;
        showDayIntro(selectedDay, save);
      }
      break;

    case "open-shop":
      openShop("home");
      break;

    case "buy-upgrade": {
      const upgradeId = button.dataset.upgradeId;
      const upgrade = UPGRADES[upgradeId];
      const level = save.upgrades[upgradeId];
      const cost = upgrade?.costs[level];
      if (!upgrade || cost === undefined || save.coins < cost) break;
      save.coins -= cost;
      save.upgrades[upgradeId] += 1;
      persist();
      vibrate(18);
      showToast(`${upgrade.name} amélioré !`, "success");
      showShop(save, shopReturnTo);
      break;
    }

    case "close-shop":
      if (button.dataset.returnTo === "result" && lastResult) showResult(lastResult, save);
      else renderHomeScreen();
      break;

    case "open-settings":
      openSettings("home");
      break;

    case "toggle-relaxed":
      save.settings.relaxed = !save.settings.relaxed;
      persist();
      showSettings(save, settingsReturnTo);
      break;

    case "toggle-haptics":
      save.settings.haptics = !save.settings.haptics;
      persist();
      vibrate(18);
      showSettings(save, settingsReturnTo);
      break;

    case "replay-tutorial":
      save.settings.tutorialSeen = false;
      persist();
      showToast("Le tutoriel apparaîtra au prochain service.", "info");
      if (settingsReturnTo === "pause") showPause();
      else renderHomeScreen();
      break;

    case "confirm-reset":
      showResetConfirm(settingsReturnTo);
      break;

    case "cancel-reset":
      showSettings(save, button.dataset.returnTo || "home");
      break;

    case "reset-progress":
      save = clearSave();
      selectedDay = 1;
      lastResult = null;
      renderHomeScreen();
      showToast("Progression effacée.", "info");
      break;

    case "close-settings":
      if (button.dataset.returnTo === "pause") showPause();
      else renderHomeScreen();
      break;

    case "install-app":
      installApp();
      break;

    case "close-install-help":
      hideModal();
      break;

    case "ending-home":
      lastResult = null;
      renderHomeScreen();
      break;

    case "ending-replay":
      selectedDay = DAYS.length;
      persist();
      lastResult = null;
      showDayIntro(selectedDay, save);
      break;

    default:
      break;
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && game?.canPlay()) {
    game.pause();
    showPause();
  }
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  if (currentScreen === "home") renderHome(save, selectedDay, { installAvailable: true });
});

window.addEventListener("appinstalled", () => {
  installPrompt = null;
  showToast("Café Rush est installé.", "success");
});

if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.warn("Le mode hors connexion n’a pas pu être activé.", error);
    });
  });
}

window.__CAFE_RUSH__ = {
  getSave: () => JSON.parse(JSON.stringify(save)),
  getState: () => game ? JSON.parse(JSON.stringify(game.state)) : null,
  version: "1.0.0",
};

renderHomeScreen();
