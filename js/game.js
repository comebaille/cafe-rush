import {
  CUSTOMERS,
  INGREDIENTS,
  RECIPES,
  getComboMultiplier,
  getComfortMultiplier,
  getDay,
  getMistakePenalty,
  getTipMultiplier,
} from "./config.js";

const TICK_RATE = 100;

export class CafeRushGame {
  constructor({ dayNumber, save, onUpdate, onEvent, onEnd }) {
    this.day = getDay(dayNumber);
    this.save = save;
    this.onUpdate = onUpdate;
    this.onEvent = onEvent;
    this.onEnd = onEnd;
    this.timer = null;
    this.customerSequence = 0;
    this.lastCustomerId = null;

    const relaxedFactor = save.settings.relaxed ? 1.25 : 1;
    this.state = {
      status: "ready",
      paused: true,
      dayNumber,
      timeLeft: this.day.duration * relaxedFactor,
      closing: false,
      closingTime: 10,
      revenue: 0,
      target: this.day.target,
      hearts: 3,
      combo: 0,
      maxCombo: 0,
      served: 0,
      missed: 0,
      mistakes: 0,
      queue: [],
      selectedCustomerId: null,
      tray: [],
      nextSpawn: 0,
      lastTick: performance.now(),
    };
  }

  start({ paused = false } = {}) {
    if (this.state.status !== "ready") return;
    this.state.status = "running";
    this.state.paused = paused;
    this.spawnCustomer(this.day.newRecipe || this.day.recipes[0]);
    while (this.state.queue.length < Math.min(2, this.day.maxQueue)) {
      this.spawnCustomer();
    }
    this.state.nextSpawn = this.randomSpawnDelay();
    this.state.lastTick = performance.now();
    this.timer = window.setInterval(() => this.tick(), TICK_RATE);
    this.emitUpdate();
  }

  destroy() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  pause() {
    if (this.state.status !== "running" || this.state.paused) return;
    this.state.paused = true;
    this.emitUpdate();
  }

  resume() {
    if (this.state.status !== "running" || !this.state.paused) return;
    this.state.lastTick = performance.now();
    this.state.paused = false;
    this.emitUpdate();
  }

  selectCustomer(customerId) {
    if (!this.canPlay()) return;
    if (!this.state.queue.some((customer) => customer.id === customerId)) return;
    this.state.selectedCustomerId = customerId;
    this.state.tray = [];
    this.onEvent?.({ type: "select" });
    this.emitUpdate();
  }

  addIngredient(ingredientId) {
    if (!this.canPlay()) return;
    const customer = this.selectedCustomer;
    if (!customer) {
      this.onEvent?.({ type: "info", message: "Choisis d’abord une commande." });
      return;
    }

    const recipe = RECIPES[customer.recipeId];
    if (this.state.tray.length >= recipe.steps.length) {
      this.onEvent?.({ type: "info", message: "La commande est prête : tu peux la servir." });
      return;
    }
    const expected = recipe.steps[this.state.tray.length];
    if (ingredientId === expected) {
      this.state.tray.push(ingredientId);
      const complete = this.state.tray.length === recipe.steps.length;
      this.onEvent?.({ type: complete ? "recipe-complete" : "correct" });
      this.emitUpdate();
      return;
    }

    this.state.mistakes += 1;
    this.state.combo = 0;
    customer.patience -= customer.maxPatience * getMistakePenalty(this.save.upgrades.apron);
    this.state.tray = [];
    this.onEvent?.({
      type: "mistake",
      message: `Oups : il fallait ajouter ${INGREDIENTS[expected].name.toLowerCase()}.`,
    });
    if (customer.patience <= 0) this.removeMissedCustomers();
    this.emitUpdate();
  }

  serveSelected() {
    if (!this.canPlay()) return;
    const customer = this.selectedCustomer;
    if (!customer) return;
    const recipe = RECIPES[customer.recipeId];
    if (this.state.tray.length !== recipe.steps.length) {
      this.onEvent?.({ type: "info", message: "Termine la recette avant de servir." });
      return;
    }

    const patienceRatio = Math.max(0, customer.patience / customer.maxPatience);
    const comboMultiplier = getComboMultiplier(this.state.combo);
    const tipMultiplier = getTipMultiplier(this.save.upgrades.tips);
    const perfectTip = patienceRatio >= 0.75 ? 2 : 0;
    const earned = Math.round((recipe.value * comboMultiplier + perfectTip) * tipMultiplier);

    this.state.revenue += earned;
    this.state.served += 1;
    if (patienceRatio >= 0.5) {
      this.state.combo = Math.min(5, this.state.combo + 1);
      this.state.maxCombo = Math.max(this.state.maxCombo, this.state.combo);
    } else {
      this.state.combo = 0;
    }

    this.state.queue = this.state.queue.filter((item) => item.id !== customer.id);
    this.state.selectedCustomerId = this.state.queue[0]?.id ?? null;
    this.state.tray = [];
    this.onEvent?.({
      type: "served",
      amount: earned,
      perfect: patienceRatio >= 0.75,
      customerName: customer.name,
    });

    if (this.state.closing && this.state.queue.length === 0) {
      this.finish("time");
      return;
    }

    if (!this.state.closing && this.state.queue.length === 0) {
      this.state.nextSpawn = Math.min(this.state.nextSpawn, 0.7);
    }
    this.emitUpdate();
  }

  tick() {
    const now = performance.now();
    const delta = Math.min(0.5, (now - this.state.lastTick) / 1000);
    this.state.lastTick = now;
    if (!this.canPlay()) return;

    if (!this.state.closing) {
      this.state.timeLeft = Math.max(0, this.state.timeLeft - delta);
      this.state.nextSpawn -= delta;

      if (this.state.timeLeft <= 0) {
        this.state.closing = true;
        this.state.closingTime = 10;
        this.onEvent?.({ type: "closing", message: "Dernières commandes !" });
        if (this.state.queue.length === 0) {
          this.finish("time");
          return;
        }
      } else if (this.state.nextSpawn <= 0) {
        if (this.state.queue.length < this.day.maxQueue) {
          this.spawnCustomer();
          this.state.nextSpawn = this.randomSpawnDelay();
        } else {
          this.state.nextSpawn = 0.8;
        }
      }
    } else {
      this.state.closingTime = Math.max(0, this.state.closingTime - delta);
      if (this.state.closingTime <= 0) {
        const abandoned = this.state.queue.length;
        this.state.missed += abandoned;
        this.state.hearts = Math.max(0, this.state.hearts - abandoned);
        this.state.queue = [];
        this.finish("time");
        return;
      }
    }

    this.state.queue.forEach((customer) => {
      customer.patience -= delta;
    });
    this.removeMissedCustomers();
    if (this.state.hearts <= 0) {
      this.finish("reputation");
      return;
    }
    this.emitUpdate();
  }

  spawnCustomer(forcedRecipeId = null) {
    if (this.state.queue.length >= this.day.maxQueue) return;
    const recipeId = forcedRecipeId && this.day.recipes.includes(forcedRecipeId)
      ? forcedRecipeId
      : this.pickWeightedRecipe();
    const recipe = RECIPES[recipeId];
    const character = this.pickCharacter();
    const comfort = getComfortMultiplier(this.save.upgrades.comfort);
    const relaxed = this.save.settings.relaxed ? 1.4 : 1;
    const variation = 0.9 + Math.random() * 0.2;
    const maxPatience = (this.day.patience + (recipe.steps.length - 1) * 2.5)
      * comfort
      * relaxed
      * variation;

    this.state.queue.push({
      id: `customer-${++this.customerSequence}`,
      characterId: character.id,
      name: character.name,
      image: character.image,
      recipeId,
      maxPatience,
      patience: maxPatience,
    });
    if (!this.state.selectedCustomerId) {
      this.state.selectedCustomerId = this.state.queue[0].id;
    }
  }

  removeMissedCustomers() {
    const missed = this.state.queue.filter((customer) => customer.patience <= 0);
    if (!missed.length) return;
    const missedIds = new Set(missed.map((customer) => customer.id));
    this.state.queue = this.state.queue.filter((customer) => !missedIds.has(customer.id));
    this.state.missed += missed.length;
    this.state.hearts = Math.max(0, this.state.hearts - missed.length);
    this.state.combo = 0;
    if (missedIds.has(this.state.selectedCustomerId)) {
      this.state.selectedCustomerId = this.state.queue[0]?.id ?? null;
      this.state.tray = [];
    }
    missed.forEach((customer) => {
      this.onEvent?.({ type: "missed", message: `${customer.name} est parti sans sa commande.` });
    });
  }

  finish(reason) {
    if (this.state.status === "ended") return;
    this.state.status = "ended";
    this.state.paused = true;
    this.destroy();
    const success = this.state.revenue >= this.state.target && this.state.hearts > 0;
    let stars = 0;
    if (success) {
      stars = 1;
      if (this.state.revenue >= this.state.target * 1.15 && this.state.missed <= 1) stars = 2;
      if (this.state.revenue >= this.state.target * 1.3 && this.state.missed === 0) stars = 3;
    }
    const reward = Math.max(5, Math.floor(this.state.revenue * 0.22)) + (success ? stars * 5 : 0);
    const result = {
      reason,
      success,
      stars,
      reward,
      dayNumber: this.state.dayNumber,
      revenue: this.state.revenue,
      target: this.state.target,
      served: this.state.served,
      missed: this.state.missed,
      mistakes: this.state.mistakes,
      maxCombo: this.state.maxCombo,
    };
    this.emitUpdate();
    this.onEnd?.(result);
  }

  get selectedCustomer() {
    return this.state.queue.find((customer) => customer.id === this.state.selectedCustomerId) ?? null;
  }

  canPlay() {
    return this.state.status === "running" && !this.state.paused;
  }

  pickWeightedRecipe() {
    const total = Object.values(this.day.weights).reduce((sum, weight) => sum + weight, 0);
    let roll = Math.random() * total;
    for (const [recipeId, weight] of Object.entries(this.day.weights)) {
      roll -= weight;
      if (roll <= 0) return recipeId;
    }
    return this.day.recipes[0];
  }

  pickCharacter() {
    let choices = CUSTOMERS.filter((customer) => customer.id !== this.lastCustomerId);
    if (!choices.length) choices = [...CUSTOMERS];
    const character = choices[Math.floor(Math.random() * choices.length)];
    this.lastCustomerId = character.id;
    return character;
  }

  randomSpawnDelay() {
    const [min, max] = this.day.spawn;
    return min + Math.random() * (max - min);
  }

  emitUpdate() {
    this.onUpdate?.(this.state);
  }
}
