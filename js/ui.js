import {
  DAYS,
  INGREDIENTS,
  RECIPES,
  UPGRADES,
  getAvailableIngredients,
  getComboMultiplier,
  getDay,
} from "./config.js";

const screenRoot = document.querySelector("#screen-root");
const modalRoot = document.querySelector("#modal-root");
const toastRoot = document.querySelector("#toast-root");
let toastTimer = null;

function ingredientImage(ingredientId, className = "recipe-icon", alt = "") {
  const ingredient = INGREDIENTS[ingredientId];
  return `<img class="${className}" src="${ingredient.image}" alt="${alt}" draggable="false">`;
}

function recipeSequence(recipe, completed = 0) {
  return recipe.steps.map((ingredientId, index) => {
    const state = index < completed ? "is-done" : index === completed ? "is-current" : "";
    return `
      <span class="recipe-step ${state}" title="${INGREDIENTS[ingredientId].name}">
        ${ingredientImage(ingredientId, "recipe-icon", "")}
        <span class="sr-only">${INGREDIENTS[ingredientId].name}</span>
      </span>
    `;
  }).join("");
}

function starsMarkup(count, total = 3) {
  return Array.from({ length: total }, (_, index) => (
    `<span class="star ${index < count ? "is-earned" : ""}" aria-hidden="true">★</span>`
  )).join("");
}

function heartsMarkup(count) {
  return Array.from({ length: 3 }, (_, index) => (
    `<span class="heart ${index < count ? "is-full" : ""}" aria-hidden="true">${index < count ? "♥" : "♡"}</span>`
  )).join("");
}

export function renderHome(save, selectedDay, { installAvailable = false } = {}) {
  const day = getDay(selectedDay);
  const totalStars = save.stars.reduce((sum, value) => sum + value, 0);
  const continueLabel = save.completed
    ? `Rejouer le jour ${selectedDay}`
    : selectedDay === save.maxDay && save.maxDay > 1
      ? `Continuer — jour ${selectedDay}`
      : `Jouer le jour ${selectedDay}`;

  screenRoot.innerHTML = `
    <main class="home-screen" aria-labelledby="game-title">
      <header class="home-topbar">
        <div class="brand-mini" aria-label="Café Rush">CR</div>
        <div class="home-wallet"><span>${save.coins}</span> pièces</div>
        <button class="icon-button" type="button" data-action="open-settings" aria-label="Ouvrir les réglages">
          <span aria-hidden="true">•••</span>
        </button>
      </header>

      <section class="hero-card">
        <div class="hero-copy">
          <p class="eyebrow">Une semaine pour briller</p>
          <h1 id="game-title">Café <span>Rush</span></h1>
          <p>Prépare, sers et transforme le petit Café Moka en adresse préférée du quartier.</p>
        </div>
        <div class="hero-scene" aria-hidden="true">
          <span class="hero-steam steam-one"></span>
          <span class="hero-steam steam-two"></span>
          <div class="hero-cup"><span></span></div>
          <img class="hero-character hero-character-left" src="./assets/characters/maya.png" alt="">
          <img class="hero-character hero-character-right" src="./assets/characters/rob.png" alt="">
          <div class="hero-counter"></div>
        </div>
      </section>

      <section class="week-card" aria-labelledby="week-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">Ta progression</p>
            <h2 id="week-title">La semaine du café</h2>
          </div>
          <span class="total-stars" aria-label="${totalStars} étoiles sur 21">${totalStars}<span aria-hidden="true">★</span> / 21</span>
        </div>
        <div class="day-picker" role="list" aria-label="Choisir une journée">
          ${DAYS.map((item, index) => {
            const unlocked = item.number <= save.maxDay;
            const active = item.number === selectedDay;
            return `
              <button
                class="day-button ${active ? "is-active" : ""} ${unlocked ? "" : "is-locked"}"
                type="button"
                role="listitem"
                data-action="select-day"
                data-day="${item.number}"
                ${unlocked ? "" : "disabled"}
                aria-label="Jour ${item.number}${unlocked ? `, ${save.stars[index]} étoile${save.stars[index] > 1 ? "s" : ""}` : ", verrouillé"}"
                aria-pressed="${active}"
              >
                <span class="day-number">${item.number}</span>
                <span class="day-stars" aria-hidden="true">${unlocked ? starsMarkup(save.stars[index]) : "—"}</span>
              </button>
            `;
          }).join("")}
        </div>
        <div class="selected-day-summary">
          <div>
            <span>Jour ${day.number}</span>
            <strong>${day.title}</strong>
          </div>
          <div>
            <span>Objectif</span>
            <strong>${day.target} €</strong>
          </div>
        </div>
      </section>

      <div class="home-actions">
        <button class="primary-button wide-button" type="button" data-action="play-day">
          ${continueLabel}
          <span class="button-arrow" aria-hidden="true">→</span>
        </button>
        <button class="text-button" type="button" data-action="open-shop">Améliorer le café</button>
        <button class="text-button install-button ${installAvailable ? "is-ready" : ""}" type="button" data-action="install-app">
          Installer sur ce téléphone
        </button>
      </div>
    </main>
  `;
}

export function renderGame(state, save) {
  const previousTrack = screenRoot.querySelector(".customer-track");
  const previousScroll = previousTrack?.scrollLeft ?? 0;
  const day = getDay(state.dayNumber);
  const selected = state.queue.find((customer) => customer.id === state.selectedCustomerId) ?? null;
  const selectedRecipe = selected ? RECIPES[selected.recipeId] : null;
  const recipeComplete = Boolean(selectedRecipe && state.tray.length === selectedRecipe.steps.length);
  const ingredients = getAvailableIngredients(state.dayNumber);
  const comboMultiplier = getComboMultiplier(Math.max(0, state.combo - 1)).toFixed(1);
  const clock = state.closing ? Math.ceil(state.closingTime) : Math.ceil(state.timeLeft);

  screenRoot.innerHTML = `
    <main class="game-screen ${state.closing ? "is-closing" : ""}" aria-label="Service du jour ${state.dayNumber}">
      <header class="game-header">
        <div class="game-day-label">
          <span>Jour ${state.dayNumber} / 7</span>
          <strong>${state.closing ? "Dernières commandes" : day.title}</strong>
        </div>
        <button class="pause-button" type="button" data-action="pause-day" aria-label="Mettre le jeu en pause">
          <span aria-hidden="true"></span><span aria-hidden="true"></span>
        </button>
      </header>

      <section class="hud-strip" aria-label="État du service">
        <div class="hud-item hud-clock ${state.closing ? "is-alert" : ""}">
          <span>${state.closing ? "Clôture" : "Temps"}</span>
          <strong>${clock} s</strong>
        </div>
        <div class="hud-item hud-money">
          <span>Objectif</span>
          <strong>${state.revenue} / ${state.target} €</strong>
          <div class="goal-progress" aria-hidden="true"><span style="width:${Math.min(100, state.revenue / state.target * 100)}%"></span></div>
        </div>
        <div class="hud-item hud-hearts" aria-label="Réputation ${state.hearts} sur 3">
          <span>Réputation</span>
          <strong>${heartsMarkup(state.hearts)}</strong>
        </div>
      </section>

      <section class="queue-section" data-tour="queue" aria-labelledby="queue-title">
        <div class="queue-heading">
          <div>
            <span class="eyebrow">File d’attente</span>
            <h2 id="queue-title">Choisis une commande</h2>
          </div>
          <div class="combo-pill ${state.combo > 1 ? "is-active" : ""}">
            Combo ${state.combo > 0 ? `×${comboMultiplier}` : "—"}
          </div>
        </div>
        <div class="customer-track" role="list" aria-label="Clients en attente">
          ${state.queue.length ? state.queue.map((customer) => {
            const recipe = RECIPES[customer.recipeId];
            const ratio = Math.max(0, customer.patience / customer.maxPatience);
            const urgent = ratio <= 0.3;
            return `
              <button
                class="customer-card ${customer.id === state.selectedCustomerId ? "is-selected" : ""} ${urgent ? "is-urgent" : ""}"
                type="button"
                role="listitem"
                data-action="select-customer"
                data-customer-id="${customer.id}"
                aria-label="${customer.name} commande ${recipe.name}, patience ${Math.ceil(ratio * 100)} pour cent"
                aria-pressed="${customer.id === state.selectedCustomerId}"
              >
                <img class="customer-avatar" src="${customer.image}" alt="" draggable="false">
                <span class="customer-ticket">
                  <strong>${recipe.name}</strong>
                  <span>${recipeSequence(recipe)}</span>
                </span>
                <span class="patience-row">
                  <span class="patience-copy">${urgent ? "Pressé" : customer.name}</span>
                  <span class="patience-value">${Math.ceil(ratio * 100)} %</span>
                </span>
                <span class="patience-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.ceil(ratio * 100)}">
                  <span style="width:${ratio * 100}%"></span>
                </span>
              </button>
            `;
          }).join("") : `<p class="empty-queue">Le comptoir respire un instant…</p>`}
        </div>
      </section>

      <section class="prep-section" aria-labelledby="prep-title">
        <div class="active-order" data-tour="recipe">
          ${selectedRecipe ? `
            <div class="active-order-copy">
              <span>Commande de ${selected.name}</span>
              <h2 id="prep-title">${selectedRecipe.name}</h2>
            </div>
            <div class="large-recipe" aria-label="Recette : ${selectedRecipe.steps.map((id) => INGREDIENTS[id].name).join(", ")}">
              ${recipeSequence(selectedRecipe, state.tray.length)}
            </div>
          ` : `
            <div class="active-order-copy">
              <span>Comptoir libre</span>
              <h2 id="prep-title">En attente d’un client</h2>
            </div>
          `}
        </div>

        <div class="ingredient-pad" data-tour="ingredients" aria-label="Ingrédients disponibles">
          ${ingredients.map((ingredient) => `
            <button
              class="ingredient-button"
              type="button"
              data-action="add-ingredient"
              data-ingredient-id="${ingredient.id}"
              aria-label="Ajouter ${ingredient.name}"
              ${selected && !recipeComplete ? "" : "disabled"}
            >
              <span class="ingredient-visual">${ingredientImage(ingredient.id, "ingredient-image", "")}</span>
              <span>${ingredient.shortName}</span>
            </button>
          `).join("")}
        </div>

        <button
          class="serve-button"
          type="button"
          data-action="serve-order"
          data-tour="serve"
          ${recipeComplete ? "" : "disabled"}
        >
          <span>${recipeComplete ? "Commande prête" : "Prépare la recette"}</span>
          <strong>Servir</strong>
        </button>
      </section>
    </main>
  `;

  const track = screenRoot.querySelector(".customer-track");
  if (track) track.scrollLeft = previousScroll;
}

function showModal({ eyebrow = "Café Rush", title, body, actions = "", className = "" }) {
  modalRoot.innerHTML = `
    <div class="modal-backdrop ${className}" role="presentation">
      <section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div class="modal-scroll">
          <p class="eyebrow">${eyebrow}</p>
          <h2 id="modal-title">${title}</h2>
          ${body}
        </div>
        ${actions ? `<div class="modal-actions">${actions}</div>` : ""}
      </section>
    </div>
  `;
  const firstButton = modalRoot.querySelector("button");
  window.setTimeout(() => firstButton?.focus({ preventScroll: true }), 0);
}

export function hideModal() {
  modalRoot.innerHTML = "";
}

export function showDayIntro(dayNumber, save) {
  const day = getDay(dayNumber);
  const newRecipe = day.newRecipe ? RECIPES[day.newRecipe] : null;
  showModal({
    eyebrow: `Jour ${day.number} sur 7`,
    title: day.title,
    body: `
      <p class="modal-lead">${day.note}</p>
      <div class="day-goal-card">
        <div><span>Objectif</span><strong>${day.target} €</strong></div>
        <div><span>Service</span><strong>${Math.round(day.duration * (save.settings.relaxed ? 1.25 : 1))} s</strong></div>
        <div><span>File max.</span><strong>${day.maxQueue} clients</strong></div>
      </div>
      ${newRecipe ? `
        <div class="unlock-card">
          <span class="unlock-label">${day.number === 1 ? "Première recette" : "Nouvelle recette"}</span>
          <div class="unlock-content">
            <div class="unlock-icons">${recipeSequence(newRecipe)}</div>
            <div><strong>${newRecipe.name}</strong><span>Rapporte ${newRecipe.value} € avant bonus</span></div>
          </div>
        </div>
      ` : `
        <div class="unlock-card finale-card">
          <span class="unlock-label">Finale</span>
          <strong>Toute la carte est au menu.</strong>
        </div>
      `}
      ${save.settings.relaxed ? `<p class="relaxed-note">Mode détente actif : plus de temps et de patience.</p>` : ""}
    `,
    actions: `
      <button class="text-button" type="button" data-action="cancel-day-intro">Retour</button>
      <button class="primary-button" type="button" data-action="begin-day">Ouvrir le café <span aria-hidden="true">→</span></button>
    `,
  });
}

const TUTORIAL_STEPS = [
  {
    title: "1. Choisis une commande",
    text: "Touche une fiche client. Commence par la jauge de patience la plus basse.",
    target: "queue",
  },
  {
    title: "2. Lis la recette",
    text: "Les ingrédients sont affichés dans l’ordre. La prochaine étape pulse au comptoir.",
    target: "recipe",
  },
  {
    title: "3. Prépare par taps",
    text: "Touche chaque ingrédient. Une erreur vide le plateau et coûte un peu de patience.",
    target: "ingredients",
  },
  {
    title: "4. Sers sans attendre",
    text: "Quand tout est prêt, le bouton Servir s’allume. Les services rapides créent un combo.",
    target: "serve",
  },
];

export function showTutorial(stepIndex) {
  const step = TUTORIAL_STEPS[Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, stepIndex))];
  document.querySelectorAll("[data-tour]").forEach((element) => element.classList.remove("tour-highlight"));
  document.querySelector(`[data-tour="${step.target}"]`)?.classList.add("tour-highlight");
  showModal({
    eyebrow: `Tutoriel ${stepIndex + 1} / ${TUTORIAL_STEPS.length}`,
    title: step.title,
    body: `
      <p class="modal-lead">${step.text}</p>
      <div class="tutorial-dots" aria-hidden="true">
        ${TUTORIAL_STEPS.map((_, index) => `<span class="${index === stepIndex ? "is-active" : ""}"></span>`).join("")}
      </div>
    `,
    actions: `
      <button class="text-button" type="button" data-action="skip-tutorial">Passer</button>
      <button class="primary-button" type="button" data-action="tutorial-next" data-step="${stepIndex}">
        ${stepIndex === TUTORIAL_STEPS.length - 1 ? "Jouer" : "Suivant"}
      </button>
    `,
    className: "tutorial-modal",
  });
}

export function clearTutorialHighlight() {
  document.querySelectorAll(".tour-highlight").forEach((element) => element.classList.remove("tour-highlight"));
}

export function showPause() {
  showModal({
    eyebrow: "Service en pause",
    title: "Le café attend",
    body: `<p class="modal-lead">Les clients et le chronomètre sont figés. Reprends quand tu veux.</p>`,
    actions: `
      <button class="text-button" type="button" data-action="quit-day">Quitter</button>
      <button class="text-button" type="button" data-action="restart-day">Recommencer</button>
      <button class="primary-button" type="button" data-action="resume-day">Continuer</button>
    `,
  });
}

export function showCountdown(value) {
  modalRoot.innerHTML = `
    <div class="countdown-backdrop" role="status" aria-live="assertive">
      <span>${value}</span>
      <p>${value === 1 ? "C’est parti !" : "Prépare-toi"}</p>
    </div>
  `;
}

export function showResult(result, save) {
  const title = result.success ? "Service réussi !" : "On retente ?";
  const message = result.success
    ? `Tu as atteint l’objectif du jour ${result.dayNumber}.`
    : result.reason === "reputation"
      ? "Trois clients sont partis : la réputation du café est à reconstruire."
      : `Il manquait ${Math.max(0, result.target - result.revenue)} € pour atteindre l’objectif.`;
  const nextLabel = result.success && result.dayNumber < 7 ? "Jour suivant" : result.success ? "Voir la finale" : "Réessayer";
  showModal({
    eyebrow: result.success ? "Bravo, barista" : "Fin du service",
    title,
    body: `
      <div class="result-stars" aria-label="${result.stars} étoiles sur 3">${starsMarkup(result.stars)}</div>
      <p class="modal-lead">${message}</p>
      <div class="result-grid">
        <div><span>Recette</span><strong>${result.revenue} / ${result.target} €</strong></div>
        <div><span>Servis</span><strong>${result.served}</strong></div>
        <div><span>Partis</span><strong>${result.missed}</strong></div>
        <div><span>Meilleur combo</span><strong>${result.maxCombo || "—"}</strong></div>
      </div>
      <div class="reward-banner"><span>Gain du service</span><strong>+${result.reward} pièces</strong></div>
      <p class="wallet-line">Cagnotte : <strong>${save.coins} pièces</strong></p>
    `,
    actions: `
      <button class="text-button" type="button" data-action="result-home">Accueil</button>
      <button class="secondary-button" type="button" data-action="result-shop">Améliorer</button>
      <button class="primary-button" type="button" data-action="result-continue">${nextLabel}</button>
    `,
    className: "result-modal",
  });
}

export function showShop(save, returnTo = "home") {
  showModal({
    eyebrow: "Atelier du café",
    title: "Améliorations",
    body: `
      <div class="shop-wallet"><span>Ta cagnotte</span><strong>${save.coins} pièces</strong></div>
      <div class="upgrade-list">
        ${Object.values(UPGRADES).map((upgrade) => {
          const level = save.upgrades[upgrade.id];
          const maxed = level >= upgrade.costs.length;
          const cost = upgrade.costs[level];
          return `
            <article class="upgrade-card">
              <div class="upgrade-topline">
                <div>
                  <h3>${upgrade.name}</h3>
                  <span>Niveau ${level} / ${upgrade.costs.length}</span>
                </div>
                <span class="level-pips" aria-hidden="true">
                  ${upgrade.costs.map((_, index) => `<i class="${index < level ? "is-filled" : ""}"></i>`).join("")}
                </span>
              </div>
              <p>${upgrade.description}</p>
              <div class="upgrade-action">
                <span>${maxed ? "Amélioration terminée" : upgrade.effects[level]}</span>
                <button
                  class="small-buy-button"
                  type="button"
                  data-action="buy-upgrade"
                  data-upgrade-id="${upgrade.id}"
                  ${maxed || save.coins < cost ? "disabled" : ""}
                >${maxed ? "Max" : `${cost} pièces`}</button>
              </div>
            </article>
          `;
        }).join("")}
      </div>
    `,
    actions: `<button class="primary-button wide-button" type="button" data-action="close-shop" data-return-to="${returnTo}">Terminé</button>`,
    className: "shop-modal",
  });
}

export function showSettings(save, returnTo = "home") {
  showModal({
    eyebrow: "Café Rush",
    title: "Réglages",
    body: `
      <div class="settings-list">
        <div class="setting-row">
          <div><strong>Mode détente</strong><span>+25 % de temps et +40 % de patience.</span></div>
          <button class="switch-button" type="button" role="switch" aria-checked="${save.settings.relaxed}" data-action="toggle-relaxed">
            <span></span><b>${save.settings.relaxed ? "Activé" : "Désactivé"}</b>
          </button>
        </div>
        <div class="setting-row">
          <div><strong>Vibrations légères</strong><span>Petit retour tactile, jamais indispensable.</span></div>
          <button class="switch-button" type="button" role="switch" aria-checked="${save.settings.haptics}" data-action="toggle-haptics">
            <span></span><b>${save.settings.haptics ? "Activées" : "Désactivées"}</b>
          </button>
        </div>
      </div>
      <div class="settings-links">
        <button class="text-button" type="button" data-action="replay-tutorial">Rejouer le tutoriel</button>
        <button class="text-button danger-text" type="button" data-action="confirm-reset">Effacer la progression</button>
      </div>
      <p class="settings-note">Le jeu est conçu sans musique ni effets sonores. La partie est sauvegardée automatiquement sur cet appareil.</p>
    `,
    actions: `<button class="primary-button wide-button" type="button" data-action="close-settings" data-return-to="${returnTo}">Fermer</button>`,
  });
}

export function showResetConfirm(returnTo = "home") {
  showModal({
    eyebrow: "Attention",
    title: "Repartir du jour 1 ?",
    body: `<p class="modal-lead">Les étoiles, les pièces et les améliorations seront effacées sur cet appareil.</p>`,
    actions: `
      <button class="text-button" type="button" data-action="cancel-reset" data-return-to="${returnTo}">Annuler</button>
      <button class="danger-button" type="button" data-action="reset-progress">Tout effacer</button>
    `,
  });
}

export function showInstallHelp() {
  showModal({
    eyebrow: "Application mobile",
    title: "Installer Café Rush",
    body: `
      <div class="install-steps">
        <div><span>iPhone / iPad</span><strong>Safari → Partager → Sur l’écran d’accueil</strong></div>
        <div><span>Android</span><strong>Chrome → menu → Installer l’application</strong></div>
      </div>
      <p class="settings-note">Une fois installé, le jeu s’ouvre plein écran et fonctionne aussi hors connexion.</p>
    `,
    actions: `<button class="primary-button wide-button" type="button" data-action="close-install-help">Compris</button>`,
  });
}

export function showEnding(save) {
  const totalStars = save.stars.reduce((sum, value) => sum + value, 0);
  showModal({
    eyebrow: "Semaine terminée",
    title: "Le Café Moka est sauvé !",
    body: `
      <div class="ending-scene" aria-hidden="true">
        <img src="./assets/characters/lina.png" alt="">
        <div class="ending-cup"><span></span></div>
        <img src="./assets/characters/noe.png" alt="">
      </div>
      <p class="modal-lead">Le quartier a trouvé son nouveau rendez-vous. Tu peux maintenant rejouer chaque journée pour décrocher les 21 étoiles.</p>
      <div class="mastery-card"><span>Maîtrise de la semaine</span><strong>${totalStars} / 21 <span aria-hidden="true">★</span></strong></div>
    `,
    actions: `
      <button class="text-button" type="button" data-action="ending-home">Voir la semaine</button>
      <button class="primary-button" type="button" data-action="ending-replay">Rejouer la finale</button>
    `,
    className: "ending-modal",
  });
}

export function showToast(message, type = "info") {
  window.clearTimeout(toastTimer);
  toastRoot.textContent = message;
  toastRoot.className = `toast is-visible toast-${type}`;
  toastTimer = window.setTimeout(() => {
    toastRoot.className = "toast";
  }, 1800);
}

export function pulseScreen(type = "success") {
  screenRoot.classList.remove("pulse-success", "pulse-error");
  void screenRoot.offsetWidth;
  screenRoot.classList.add(type === "error" ? "pulse-error" : "pulse-success");
  window.setTimeout(() => screenRoot.classList.remove("pulse-success", "pulse-error"), 420);
}

export function getScreenRoot() {
  return screenRoot;
}
