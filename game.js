/* =========================================================
   Aura Farming Simulator — Core Game Logic
   Plain Vanilla JS + Web Audio API (no external assets)
   ========================================================= */

(() => {
  "use strict";

  // -----------------------------
  // Configuration Constants
  // -----------------------------
  const AURA_FLOOR = -500; // Game over if aura drops strictly below -500
  const MAX_STRIKES = 3;
  const TIMEOUT_PENALTY = -150;
  const BASE_TIMER_MS = 3500;
  const MIN_TIMER_MS = 1650;
  const ENTRY_GRACE_MS = 140;
  const SWIPE_THRESHOLD_RATIO = 0.24; // fraction of card width
  const SWIPE_THRESHOLD_MIN = 72;
  const STORAGE_KEY_BEST = "aura_farming_best_peak_v1";

  // -----------------------------
  // 30 Distinct Scenario Cards
  // -----------------------------
  const SCENARIOS = [
    {
      category: "SOCIAL",
      emoji: "👋",
      prompt: "Someone waves — it wasn't for you.",
      abortLabel: "Smooth your hair",
      farmLabel: "Wave back bigger",
      correct: "abort",
      abortDelta: 150,
      farmDelta: -400,
      abortQuip: "Seamless recovery. Nobody saw.",
      farmQuip: "Now you live in the woods.",
    },
    {
      category: "STREET",
      emoji: "🧊",
      prompt: "Iced coffee in hand, zero eye contact.",
      abortLabel: "Check phone nervously",
      farmLabel: "Glide straight ahead",
      correct: "farm",
      farmDelta: 200,
      abortDelta: -150,
      farmQuip: "Effortless side-profile energy.",
      abortQuip: "Doom-scrolling a weather app?",
    },
    {
      category: "CRUSH",
      emoji: "🏃",
      prompt: "Trip on flat ground in front of your crush.",
      abortLabel: "Pretend to jog it off",
      farmLabel: "Stare at the sidewalk",
      correct: "abort",
      abortDelta: 100,
      farmDelta: -600,
      abortQuip: "Spontaneous cardio saved your life.",
      farmQuip: "Blaming gravity won't save you.",
    },
    {
      category: "HALLWAY",
      emoji: "🚪",
      prompt: "Hold the door for someone 10 feet away.",
      abortLabel: "Keep walking smooth",
      farmLabel: "Stand & wait awkwardly",
      correct: "abort",
      abortDelta: 150,
      farmDelta: -250,
      abortQuip: "Dodged the awkward light jog.",
      farmQuip: "They started speed-walking. Pain.",
    },
    {
      category: "CAFE",
      emoji: "🍽️",
      prompt: "Waiter says \"enjoy your meal\" — you reply \"you too.\"",
      abortLabel: "Own it, deadpan",
      farmLabel: "Apologize 4 times",
      correct: "abort",
      abortDelta: 150,
      farmDelta: -350,
      abortQuip: "Ice cold composure. Respected.",
      farmQuip: "Tipping 40% out of pure shame.",
    },
    {
      category: "MUSIC",
      emoji: "🎧",
      prompt: "AirPods on, nothing playing, ignoring everyone.",
      abortLabel: "Take one out politely",
      farmLabel: "Keep the mystique",
      correct: "farm",
      farmDelta: 200,
      abortDelta: -100,
      farmQuip: "Unreachable CEO aura unlocked.",
      abortQuip: "Gave up the silent movie vibe.",
    },
    {
      category: "SIDEWALK",
      emoji: "🕺",
      prompt: "Accidental 3-step sidewalk dance dodging a stranger.",
      abortLabel: "Lock a lane, go",
      farmLabel: "Say \"oop, cha-cha!\"",
      correct: "abort",
      abortDelta: 150,
      farmDelta: -300,
      abortQuip: "Crisp cut. D1 footwork.",
      farmQuip: "Never say \"cha-cha\" in public.",
    },
    {
      category: "STYLE",
      emoji: "🕶️",
      prompt: "Walking away after saying something cold.",
      abortLabel: "Glance back to check",
      farmLabel: "Never look back",
      correct: "farm",
      farmDelta: 250,
      abortDelta: -300,
      farmQuip: "Explosion behind you energy.",
      abortQuip: "Ruined the whole movie scene.",
    },
    {
      category: "TEXTING",
      emoji: "💬",
      prompt: "They took 6 hours to reply \"k\".",
      abortLabel: "Leave on seen",
      farmLabel: "Write a paragraph",
      correct: "abort",
      abortDelta: 200,
      farmDelta: -450,
      abortQuip: "Silence spoke volumes.",
      farmQuip: "Sending a thesis to \"k\" is wild.",
    },
    {
      category: "TRANSIT",
      emoji: "🚌",
      prompt: "Miss the bus by 2 seconds in full view.",
      abortLabel: "Pretend it wasn't yours",
      farmLabel: "Sprint flapping arms",
      correct: "abort",
      abortDelta: 150,
      farmDelta: -400,
      abortQuip: "\"I was just stretching my calves.\"",
      farmQuip: "Driver locked eyes in the mirror.",
    },
    {
      category: "WEATHER",
      emoji: "☔",
      prompt: "Light rain starts — everyone sprints.",
      abortLabel: "Run holding a tote bag",
      farmLabel: "Walk slow, unbothered",
      correct: "farm",
      farmDelta: 250,
      abortDelta: -200,
      farmQuip: "Pure anime ending-credits aura.",
      abortQuip: "The tote bag didn't block a drop.",
    },
    {
      category: "ELEVATOR",
      emoji: "🛗",
      prompt: "Elevator doors close right before a stranger.",
      abortLabel: "Look at the floor numbers",
      farmLabel: "Make full eye contact",
      correct: "abort",
      abortDelta: 150,
      farmDelta: -250,
      abortQuip: "Floor 7 suddenly got fascinating.",
      farmQuip: "You held that gaze like a villain.",
    },
    {
      category: "GYM",
      emoji: "🏋️",
      prompt: "Catch your own reflection locking in at the gym.",
      abortLabel: "Smile awkwardly at mirror",
      farmLabel: "Subtle nod, next set",
      correct: "farm",
      farmDelta: 200,
      abortDelta: -200,
      farmQuip: "Locked in. Zero distractions.",
      abortQuip: "Who are you winking at, bro?",
    },
    {
      category: "SCHOOL",
      emoji: "🎤",
      prompt: "Voice cracks mid-presentation.",
      abortLabel: "Laugh nervously & pause",
      farmLabel: "Keep talking like nothing",
      correct: "farm",
      farmDelta: 200,
      abortDelta: -300,
      farmQuip: "Confidence gaslit the whole room.",
      abortQuip: "Everybody locked onto that squeak.",
    },
    {
      category: "SOCIAL",
      emoji: "🤝",
      prompt: "Friend goes for dap, you go for a fist bump.",
      abortLabel: "Re-try 3 awkward times",
      farmLabel: "Transition to shoulder tap",
      correct: "farm",
      farmDelta: 200,
      abortDelta: -350,
      farmQuip: "Fluid veteran-level save.",
      farmQuip: "You just made a handshake casserole.",
    },
    {
      category: "PUBLIC",
      emoji: "🚪",
      prompt: "Push a clearly labeled PULL door.",
      abortLabel: "Look at the sign baffled",
      farmLabel: "Smoothly pull, stride in",
      correct: "farm",
      farmDelta: 150,
      abortDelta: -300,
      farmQuip: "Like you tested the hinges on purpose.",
      abortQuip: "The glass reflected your soul leaving.",
    },
    {
      category: "PHONE",
      emoji: "📸",
      prompt: "Accidental flash goes off photographing a stranger.",
      abortLabel: "Bolt out the door",
      farmLabel: "Frame the ceiling & nod",
      correct: "farm",
      farmDelta: 200,
      abortDelta: -500,
      farmQuip: "\"Nice lighting in here.\" Legend.",
      farmQuip: "You're on a neighborhood watch app now.",
    },
    {
      category: "FASHION",
      emoji: "🧥",
      prompt: "Enter a room quietly wearing a clean all-black fit.",
      abortLabel: "Announce \"hey guys!\"",
      farmLabel: "Head nod & find a corner",
      correct: "farm",
      farmDelta: 200,
      abortDelta: -150,
      farmQuip: "Whole room wondered who you are.",
      abortQuip: "Killed the Batman entrance instantly.",
    },
    {
      category: "STREET",
      emoji: "🐕",
      prompt: "Random golden retriever locks onto you happily.",
      abortLabel: "Ignore the good boy",
      farmLabel: "One cool chin scratch",
      correct: "farm",
      farmDelta: 250,
      abortDelta: -350,
      farmQuip: "Dog-approved aura is unbeatable.",
      abortQuip: "Ignoring a dog is a moral felony.",
    },
    {
      category: "TEXTING",
      emoji: "👀",
      prompt: "Stalking crush's 2019 post — thumb hovers on like.",
      abortLabel: "Back out immediately",
      farmLabel: "Double-tap & hope",
      correct: "abort",
      abortDelta: 200,
      farmDelta: -550,
      abortQuip: "Hands off the radioactive button.",
      farmQuip: "Notification sent. Change your name.",
    },
    {
      category: "PUBLIC",
      emoji: "🗣️",
      prompt: "Someone says \"what?\" for the third time in a row.",
      abortLabel: "Laugh & say \"yeah true\"",
      farmLabel: "Repeat louder 5 times",
      correct: "abort",
      abortDelta: 150,
      farmDelta: -250,
      abortQuip: "Classic peace treaty achieved.",
      farmQuip: "Now you're just yelling fun facts.",
    },
    {
      category: "SCHOOL",
      emoji: "🪑",
      prompt: "Chair squeaks suspiciously loud in silence.",
      abortLabel: "Recreate the squeak once",
      farmLabel: "Blush and go silent",
      correct: "abort",
      abortDelta: 200,
      farmDelta: -400,
      abortQuip: "Peer-reviewed proof it was the chair.",
      farmQuip: "Your silence confessed to everything.",
    },
    {
      category: "MALL",
      emoji: "🧴",
      prompt: "Kiosk seller calls out \"excuse me, boss!\"",
      abortLabel: "Keep pace, polite hand up",
      farmLabel: "Stop to hear the whole pitch",
      correct: "abort",
      abortDelta: 150,
      farmDelta: -250,
      abortQuip: "Untouchable mall navigation.",
      farmQuip: "You just bought $60 sea-salt lotion.",
    },
    {
      category: "CHECKOUT",
      emoji: "💳",
      prompt: "Card declines loudly at the coffee shop.",
      abortLabel: "Swap cards, stay calm",
      farmLabel: "Whisper \"let me transfer\"",
      correct: "abort",
      abortDelta: 150,
      farmDelta: -350,
      abortQuip: "Smooth backup card save.",
      farmQuip: "Line behind you went dead silent.",
    },
    {
      category: "PARTY",
      emoji: "🎉",
      prompt: "You tell a banger joke and nobody hears it.",
      abortLabel: "Let it vanish with grace",
      farmLabel: "Repeat it louder twice",
      correct: "abort",
      abortDelta: 200,
      farmDelta: -350,
      abortQuip: "Reserved for the elite ears only.",
      farmQuip: "Crickets filed a noise complaint.",
    },
    {
      category: "CLASS",
      emoji: "🎒",
      prompt: "Drop your water bottle in a dead-silent library.",
      abortLabel: "Pick up slowly, straight face",
      farmLabel: "Say \"my bad everybody!\"",
      correct: "abort",
      abortDelta: 150,
      farmDelta: -300,
      abortQuip: "Own the thunderclap. Zero panic.",
      farmQuip: "Broke the Geneva quiet treaty.",
    },
    {
      category: "SOCIAL",
      emoji: "🚶",
      prompt: "Say \"bye\" then walk the exact same direction.",
      abortLabel: "Fake phone call, cross street",
      farmLabel: "Walk silently 2 inches away",
      correct: "abort",
      abortDelta: 150,
      farmDelta: -350,
      abortQuip: "Tactical detour saved both souls.",
      farmQuip: "Ten agonizing blocks of breathing.",
    },
    {
      category: "CAFE",
      emoji: "☕",
      prompt: "Barista yells a completely wrong version of your name.",
      abortLabel: "Grab it, no correction",
      farmLabel: "Spell it out dramatically",
      correct: "abort",
      abortDelta: 150,
      farmDelta: -200,
      farmQuip: "You are \"Greggory\" now. Embrace it.",
      farmQuip: "Holding up the morning espresso line.",
    },
    {
      category: "STREET",
      emoji: "💨",
      prompt: "Wind blows your hair back at a crosswalk.",
      abortLabel: "Panic & flatten it down",
      farmLabel: "Hold steady at the red light",
      correct: "farm",
      farmDelta: 200,
      abortDelta: -150,
      farmQuip: "Free perfume commercial shoot.",
      abortQuip: "Fighting the breeze never looks cool.",
    },
    {
      category: "SPORTS",
      emoji: "🏀",
      prompt: "Loose ball rolls right to your feet.",
      abortLabel: "Punt it into a bush",
      farmLabel: "Clean chest pass, walk off",
      correct: "farm",
      farmDelta: 250,
      abortDelta: -450,
      farmQuip: "Instant neighborhood respect.",
      abortQuip: "Now you're jogging into the hedges.",
    },
  ];

  // -----------------------------
  // Rank Titles based on Peak Aura
  // -----------------------------
  const RANKS = [
    { min: 3500, emoji: "👑", title: "Final Boss Aura", sub: "Streetlights turn green just to avoid slowing you down.", tier: "high" },
    { min: 2500, emoji: "⚡", title: "Certified Aura Farmer", sub: "Your side profile should legally require a permit.", tier: "high" },
    { min: 1800, emoji: "🕶️", title: "Main Character", sub: "Lo-fi beats spontaneously play when you enter a cafe.", tier: "high" },
    { min: 1200, emoji: "🧊", title: "Lowkey Nonchalant", sub: "Unbothered. Moisturized. Zero wasted eye contact.", tier: "mid" },
    { min: 700, emoji: "🌫️", title: "Mildly Mysterious", sub: "People definitely noticed you, mostly in a good way.", tier: "mid" },
    { min: 300, emoji: "🚶", title: "Sidewalk Extra", sub: "You survived public life with minimal second-hand cringe.", tier: "mid" },
    { min: 0, emoji: "🫠", title: "Cooked NPC", sub: "Even the automatic sliding doors hesitated for you.", tier: "low" },
  ];

  function getRank(peak) {
    for (const r of RANKS) {
      if (peak >= r.min) return r;
    }
    return RANKS[RANKS.length - 1];
  }

  // -----------------------------
  // Web Audio Synthesizer Engine
  // -----------------------------
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastTickBucket = -1;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    _tone({ freq, endFreq, type = "sine", dur = 0.14, gain = 0.12, delay = 0 }) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const vol = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      }
      vol.gain.setValueAtTime(0.0001, now);
      vol.gain.linearRampToValueAtTime(gain, now + 0.012);
      vol.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(vol);
      vol.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    playStart() {
      this.unlock();
      this._tone({ freq: 330, endFreq: 494, type: "triangle", dur: 0.12, gain: 0.11, delay: 0 });
      this._tone({ freq: 494, endFreq: 659, type: "triangle", dur: 0.16, gain: 0.12, delay: 0.06 });
      this._tone({ freq: 659, endFreq: 988, type: "sine", dur: 0.24, gain: 0.1, delay: 0.12 });
    }

    playGood(streak) {
      this.unlock();
      // Subtle pitch escalation with streak (capped so it stays pleasant)
      const shift = Math.min(streak - 1, 8) * 28;
      // Snappy pop
      this._tone({ freq: 240 + shift * 0.4, endFreq: 540 + shift, type: "sine", dur: 0.075, gain: 0.12 });
      // Bright chime pair
      this._tone({ freq: 587 + shift, type: "triangle", dur: 0.16, gain: 0.11, delay: 0.03 });
      this._tone({ freq: 880 + shift * 1.25, type: "sine", dur: 0.22, gain: 0.09, delay: 0.075 });
    }

    playBad(heavy = false) {
      this.unlock();
      const base = heavy ? 140 : 175;
      this._tone({ freq: base, endFreq: 68, type: "sawtooth", dur: 0.24, gain: 0.11 });
      this._tone({ freq: base * 0.96, endFreq: 58, type: "square", dur: 0.22, gain: 0.055, delay: 0.02 });
    }

    playTimeout() {
      this.unlock();
      this._tone({ freq: 420, type: "square", dur: 0.08, gain: 0.065, delay: 0 });
      this._tone({ freq: 310, type: "square", dur: 0.12, gain: 0.07, delay: 0.09 });
      this._tone({ freq: 130, endFreq: 62, type: "sawtooth", dur: 0.28, gain: 0.1, delay: 0.14 });
    }

    playTick() {
      if (this.muted || !this.ctx) return;
      this._tone({ freq: 820, endFreq: 620, type: "sine", dur: 0.035, gain: 0.03 });
    }

    playDragCross() {
      if (this.muted || !this.ctx) return;
      this._tone({ freq: 320, endFreq: 420, type: "sine", dur: 0.04, gain: 0.035 });
    }

    playGameOver(peak) {
      this.unlock();
      if (peak >= 1200) {
        this._tone({ freq: 440, type: "triangle", dur: 0.2, gain: 0.1, delay: 0 });
        this._tone({ freq: 554, type: "triangle", dur: 0.2, gain: 0.1, delay: 0.1 });
        this._tone({ freq: 659, type: "triangle", dur: 0.3, gain: 0.11, delay: 0.2 });
        this._tone({ freq: 880, type: "sine", dur: 0.48, gain: 0.1, delay: 0.3 });
      } else {
        this._tone({ freq: 260, endFreq: 190, type: "sawtooth", dur: 0.18, gain: 0.08, delay: 0 });
        this._tone({ freq: 190, endFreq: 120, type: "sawtooth", dur: 0.22, gain: 0.085, delay: 0.15 });
        this._tone({ freq: 120, endFreq: 55, type: "triangle", dur: 0.42, gain: 0.12, delay: 0.32 });
      }
    }
  }

  const audio = new AudioEngine();

  function vibrate(pattern) {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(pattern);
      } catch (_) {}
    }
  }

  // -----------------------------
  // DOM References
  // -----------------------------
  const el = {
    app: document.getElementById("app"),
    bgGlow: document.getElementById("bgGlow"),
    dangerVignette: document.getElementById("dangerVignette"),
    fxLayer: document.getElementById("fxLayer"),

    startScreen: document.getElementById("startScreen"),
    playScreen: document.getElementById("playScreen"),
    gameOverScreen: document.getElementById("gameOverScreen"),

    startBestChip: document.getElementById("startBestChip"),
    startBestValue: document.getElementById("startBestValue"),
    startBtn: document.getElementById("startBtn"),
    muteBtnStart: document.getElementById("muteBtnStart"),
    muteBtnPlay: document.getElementById("muteBtnPlay"),

    strikesBar: document.getElementById("strikesBar"),
    peakHudValue: document.getElementById("peakHudValue"),
    auraValue: document.getElementById("auraValue"),
    streakBadge: document.getElementById("streakBadge"),
    dangerMeter: document.getElementById("dangerMeter"),
    dangerMeterFill: document.getElementById("dangerMeterFill"),

    cardCounter: document.getElementById("cardCounter"),
    speedBadge: document.getElementById("speedBadge"),
    timerFill: document.getElementById("timerFill"),

    hintLeft: document.getElementById("hintLeft"),
    hintRight: document.getElementById("hintRight"),
    quipToast: document.getElementById("quipToast"),

    activeCard: document.getElementById("activeCard"),
    nextCard: document.getElementById("nextCard"),
    stampFarm: document.getElementById("stampFarm"),
    stampAbort: document.getElementById("stampAbort"),

    cardCategory: document.getElementById("cardCategory"),
    cardIndexTag: document.getElementById("cardIndexTag"),
    cardEmoji: document.getElementById("cardEmoji"),
    cardPrompt: document.getElementById("cardPrompt"),
    cardAbortLabel: document.getElementById("cardAbortLabel"),
    cardFarmLabel: document.getElementById("cardFarmLabel"),

    nextCategory: document.getElementById("nextCategory"),
    nextEmoji: document.getElementById("nextEmoji"),
    nextPrompt: document.getElementById("nextPrompt"),
    nextAbortLabel: document.getElementById("nextAbortLabel"),
    nextFarmLabel: document.getElementById("nextFarmLabel"),

    abortBtn: document.getElementById("abortBtn"),
    farmBtn: document.getElementById("farmBtn"),

    gameoverReason: document.getElementById("gameoverReason"),
    rankBadge: document.getElementById("rankBadge"),
    rankEmoji: document.getElementById("rankEmoji"),
    rankTitle: document.getElementById("rankTitle"),
    rankSub: document.getElementById("rankSub"),
    newBestBadge: document.getElementById("newBestBadge"),
    peakFinalValue: document.getElementById("peakFinalValue"),
    statCleared: document.getElementById("statCleared"),
    statMaxStreak: document.getElementById("statMaxStreak"),
    statBestEver: document.getElementById("statBestEver"),
    highlightBox: document.getElementById("highlightBox"),
    highlightLabel: document.getElementById("highlightLabel"),
    highlightText: document.getElementById("highlightText"),
    playAgainBtn: document.getElementById("playAgainBtn"),
    homeBtn: document.getElementById("homeBtn"),
  };

  // -----------------------------
  // Game State
  // -----------------------------
  const state = {
    screen: "start", // "start" | "play" | "gameover"
    aura: 0,
    displayedAura: 0,
    peakAura: 0,
    bestEver: loadBestPeak(),
    strikesLeft: MAX_STRIKES,
    streak: 0,
    maxStreak: 0,
    cardsPlayed: 0,
    deck: [],
    deckPos: 0,
    currentCard: null,
    nextCardData: null,

    // Timer
    timerDuration: BASE_TIMER_MS,
    timerRemaining: BASE_TIMER_MS,
    timerGrace: 0,
    timerRunning: false,
    rafId: null,
    lastFrameTime: 0,

    // Input / animation lock
    cardLocked: false,
    dragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    dragX: 0,
    dragY: 0,
    lastMoveX: 0,
    lastMoveTime: 0,
    velocityX: 0,
    crossedThresholdSide: null,

    // Highlight tracking for game over screen
    biggestFumble: null, // { prompt, delta }
    bestMoment: null, // { prompt, delta }
    quipTimeout: null,
    auraAnimRaf: null,
  };

  // -----------------------------
  // Persistence Helpers
  // -----------------------------
  function loadBestPeak() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_BEST);
      const parsed = raw !== null ? parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) ? parsed : 0;
    } catch (_) {
      return 0;
    }
  }

  function saveBestPeak(val) {
    try {
      localStorage.setItem(STORAGE_KEY_BEST, String(val));
    } catch (_) {}
  }

  function refreshStartBest() {
    if (state.bestEver > 0) {
      el.startBestValue.textContent = formatAura(state.bestEver);
      el.startBestChip.classList.remove("hidden");
    } else {
      el.startBestChip.classList.add("hidden");
    }
  }

  function formatAura(n) {
    return Math.round(n).toLocaleString("en-US");
  }

  function formatSigned(n) {
    return n > 0 ? `+${n}` : `${n}`;
  }

  // -----------------------------
  // Deck Shuffle (Fisher-Yates)
  // -----------------------------
  function buildShuffledDeck(avoidFirstPrompt = null) {
    const copy = SCENARIOS.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    if (avoidFirstPrompt && copy.length > 1 && copy[0].prompt === avoidFirstPrompt) {
      const swapIdx = 1 + Math.floor(Math.random() * (copy.length - 1));
      [copy[0], copy[swapIdx]] = [copy[swapIdx], copy[0]];
    }
    return copy;
  }

  function pullFromDeck() {
    if (state.deckPos >= state.deck.length) {
      const prevPrompt = state.currentCard ? state.currentCard.prompt : null;
      state.deck = buildShuffledDeck(prevPrompt);
      state.deckPos = 0;
    }
    return state.deck[state.deckPos++];
  }

  // -----------------------------
  // Difficulty / Timer Scaling
  // -----------------------------
  function computeTimerDuration() {
    // Gets slightly faster as score (peakAura) and cards played rise
    const progressByScore = Math.max(0, state.peakAura) * 0.42;
    const progressByCount = state.cardsPlayed * 52;
    const ms = BASE_TIMER_MS - progressByScore - progressByCount;
    return Math.round(Math.max(MIN_TIMER_MS, Math.min(BASE_TIMER_MS, ms)));
  }

  // -----------------------------
  // Screen Switching
  // -----------------------------
  function showScreen(name) {
    state.screen = name;
    el.startScreen.classList.toggle("active", name === "start");
    el.playScreen.classList.toggle("active", name === "play");
    el.gameOverScreen.classList.toggle("active", name === "gameover");

    if (name !== "play") {
      stopLoop();
      el.dangerVignette.style.opacity = "0";
      el.bgGlow.classList.remove("is-negative", "is-hot");
    }
  }

  // -----------------------------
  // Mute Sync
  // -----------------------------
  function syncMuteIcons() {
    document.querySelectorAll(".icon-sound-on").forEach((svg) => {
      svg.classList.toggle("hidden", audio.muted);
    });
    document.querySelectorAll(".icon-sound-off").forEach((svg) => {
      svg.classList.toggle("hidden", !audio.muted);
    });
  }

  function handleMuteToggle() {
    audio.unlock();
    audio.toggleMute();
    syncMuteIcons();
  }

  // -----------------------------
  // Game Lifecycle
  // -----------------------------
  function startGame() {
    audio.playStart();
    vibrate(15);

    state.aura = 0;
    state.displayedAura = 0;
    state.peakAura = 0;
    state.strikesLeft = MAX_STRIKES;
    state.streak = 0;
    state.maxStreak = 0;
    state.cardsPlayed = 0;
    state.biggestFumble = null;
    state.bestMoment = null;

    state.deck = buildShuffledDeck();
    state.deckPos = 0;
    state.currentCard = pullFromDeck();
    state.nextCardData = pullFromDeck();

    state.cardLocked = false;
    state.dragging = false;
    state.pointerId = null;

    resetStrikesUI();
    renderAuraHUD(0, true);
    hideQuip();
    renderActiveCard(state.currentCard, false);
    renderNextCard(state.nextCardData);
    updateEdgeHints(true);
    prepareCardTimer();

    showScreen("play");
    startLoop();
  }

  function endGame(reason) {
    stopLoop();
    state.timerRunning = false;
    state.cardLocked = true;

    const isNewBest = state.peakAura > state.bestEver;
    if (isNewBest) {
      state.bestEver = state.peakAura;
      saveBestPeak(state.bestEver);
    }

    audio.playGameOver(state.peakAura);
    vibrate([45, 35, 70]);

    const rank = getRank(state.peakAura);
    el.gameoverReason.textContent =
      reason === "strikes"
        ? "3 STRIKES • TOO SLOW"
        : "AURA COLLAPSED • BELOW -500";

    el.rankEmoji.textContent = rank.emoji;
    el.rankTitle.textContent = rank.title;
    el.rankSub.textContent = rank.sub;
    el.rankBadge.classList.remove("tier-low", "tier-high");
    if (rank.tier === "low") el.rankBadge.classList.add("tier-low");
    if (rank.tier === "high") el.rankBadge.classList.add("tier-high");

    el.newBestBadge.classList.toggle("hidden", !isNewBest);
    el.statCleared.textContent = String(state.cardsPlayed);
    el.statMaxStreak.textContent = String(state.maxStreak);
    el.statBestEver.textContent = formatAura(state.bestEver);

    // Highlight snippet (fumble if any, else best moment)
    el.highlightBox.classList.remove("is-good");
    if (state.biggestFumble) {
      el.highlightLabel.textContent = `BIGGEST FUMBLE (${state.biggestFumble.delta})`;
      el.highlightText.textContent = `"${state.biggestFumble.prompt}"`;
      el.highlightBox.classList.remove("hidden");
    } else if (state.bestMoment) {
      el.highlightLabel.textContent = `PEAK PLAY (+${state.bestMoment.delta})`;
      el.highlightText.textContent = `"${state.bestMoment.prompt}"`;
      el.highlightBox.classList.add("is-good");
      el.highlightBox.classList.remove("hidden");
    } else {
      el.highlightBox.classList.add("hidden");
    }

    showScreen("gameover");
    animatePeakCount(state.peakAura);
    refreshStartBest();

    if (isNewBest && state.peakAura > 0) {
      setTimeout(() => spawnParticles(window.innerWidth * 0.5, window.innerHeight * 0.38, "good", 20), 220);
    }
  }

  function animatePeakCount(target) {
    const startTime = performance.now();
    const duration = 680;
    const step = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.peakFinalValue.textContent = formatAura(target * eased);
      if (t < 1 && state.screen === "gameover") {
        requestAnimationFrame(step);
      } else {
        el.peakFinalValue.textContent = formatAura(target);
      }
    };
    requestAnimationFrame(step);
  }

  // -----------------------------
  // Rendering
  // -----------------------------
  function renderActiveCard(card, animateIn) {
    const c = el.activeCard;
    c.classList.remove("dragging", "snap-back", "flying", "intent-farm", "intent-abort", "entering");
    c.style.transform = "";
    c.style.opacity = "";
    el.stampFarm.style.opacity = "0";
    el.stampAbort.style.opacity = "0";

    el.cardCategory.textContent = card.category;
    el.cardIndexTag.textContent = `#${String(state.cardsPlayed + 1).padStart(2, "0")}`;
    el.cardEmoji.textContent = card.emoji;
    el.cardPrompt.textContent = card.prompt;
    el.cardAbortLabel.textContent = card.abortLabel;
    el.cardFarmLabel.textContent = card.farmLabel;
    el.cardCounter.textContent = `CARD ${state.cardsPlayed + 1}`;

    if (animateIn) {
      void c.offsetWidth; // trigger reflow for restartable animation
      c.classList.add("entering");
    }
  }

  function renderNextCard(card, instantReset = false) {
    if (instantReset) {
      el.nextCard.style.transition = "none";
      el.nextCard.classList.remove("promoting");
      void el.nextCard.offsetWidth;
      el.nextCard.style.transition = "";
    } else {
      el.nextCard.classList.remove("promoting");
    }
    el.nextCategory.textContent = card.category;
    el.nextEmoji.textContent = card.emoji;
    el.nextPrompt.textContent = card.prompt;
    el.nextAbortLabel.textContent = card.abortLabel;
    el.nextFarmLabel.textContent = card.farmLabel;
  }

  function updateEdgeHints(show) {
    el.hintLeft.classList.toggle("visible", show);
    el.hintRight.classList.toggle("visible", show);
  }

  function resetStrikesUI() {
    el.strikesBar.querySelectorAll(".strike-orb").forEach((orb) => {
      orb.classList.remove("lost", "breaking");
      orb.classList.add("active");
    });
  }

  function markStrikeLost() {
    const orbs = el.strikesBar.querySelectorAll(".strike-orb");
    const lostIndex = state.strikesLeft; // after decrementing: 2, 1, 0
    if (orbs[lostIndex]) {
      orbs[lostIndex].classList.remove("active");
      orbs[lostIndex].classList.add("lost", "breaking");
    }
  }

  function renderAuraHUD(delta = 0, instant = false) {
    const val = state.aura;
    el.peakHudValue.textContent = formatAura(state.peakAura);

    // Streak badge
    if (state.streak >= 2) {
      el.streakBadge.textContent = `🔥 ${state.streak}`;
      el.streakBadge.classList.remove("hidden");
    } else {
      el.streakBadge.classList.add("hidden");
    }

    // Color state
    el.auraValue.classList.remove("neutral", "negative", "bump-good", "bump-bad");
    if (val > 0) {
      // neon green (default)
    } else if (val === 0) {
      el.auraValue.classList.add("neutral");
    } else {
      el.auraValue.classList.add("negative");
    }

    if (!instant && delta !== 0) {
      void el.auraValue.offsetWidth;
      el.auraValue.classList.add(delta > 0 ? "bump-good" : "bump-bad");
    }

    // Ambient glow & danger vignette
    el.bgGlow.classList.toggle("is-negative", val < 0);
    el.bgGlow.classList.toggle("is-hot", state.streak >= 4 && val >= 400);

    if (val < 0) {
      const dangerRatio = Math.min(1, Math.abs(val) / Math.abs(AURA_FLOOR));
      el.dangerMeter.classList.remove("hidden");
      el.dangerMeterFill.style.width = `${Math.round(dangerRatio * 100)}%`;
      el.dangerVignette.style.opacity = String(0.18 + dangerRatio * 0.62);
    } else {
      el.dangerMeter.classList.add("hidden");
      el.dangerVignette.style.opacity = "0";
    }

    // Smooth numeric roll
    if (instant) {
      if (state.auraAnimRaf) cancelAnimationFrame(state.auraAnimRaf);
      state.displayedAura = val;
      el.auraValue.textContent = formatAura(val);
      return;
    }

    if (state.auraAnimRaf) cancelAnimationFrame(state.auraAnimRaf);
    const from = state.displayedAura;
    const to = val;
    const start = performance.now();
    const dur = 240;

    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const cur = from + (to - from) * eased;
      state.displayedAura = cur;
      el.auraValue.textContent = formatAura(cur);
      if (p < 1) {
        state.auraAnimRaf = requestAnimationFrame(tick);
      } else {
        state.displayedAura = to;
        el.auraValue.textContent = formatAura(to);
      }
    };
    state.auraAnimRaf = requestAnimationFrame(tick);
  }

  function showQuip(text, isGood) {
    if (state.quipTimeout) clearTimeout(state.quipTimeout);
    el.quipToast.textContent = text;
    el.quipToast.classList.remove("good", "bad", "show");
    void el.quipToast.offsetWidth;
    el.quipToast.classList.add(isGood ? "good" : "bad", "show");

    state.quipTimeout = setTimeout(() => {
      el.quipToast.classList.remove("show");
    }, 1250);
  }

  function hideQuip() {
    if (state.quipTimeout) clearTimeout(state.quipTimeout);
    el.quipToast.classList.remove("show", "good", "bad");
  }

  // -----------------------------
  // Juice FX (Popups, Shake, Particles)
  // -----------------------------
  function spawnFloatingPopup(delta, subText = "") {
    const node = document.createElement("div");
    node.className = `floating-popup ${delta >= 0 ? "good" : "bad"}`;
    const rot = (Math.random() * 14 - 7).toFixed(1);
    const offsetX = Math.round(Math.random() * 44 - 22);
    node.style.setProperty("--pop-rot", `${rot}deg`);
    node.style.left = `calc(50% + ${offsetX}px)`;
    node.innerHTML = `${formatSigned(delta)}${subText ? `<span class="popup-sub">${subText}</span>` : ""}`;
    el.fxLayer.appendChild(node);
    setTimeout(() => node.remove(), 980);
  }

  function triggerFlash(isGood) {
    const flash = document.createElement("div");
    flash.className = `flash-hit ${isGood ? "good" : "bad"}`;
    el.fxLayer.appendChild(flash);
    setTimeout(() => flash.remove(), 360);
  }

  function triggerShake(heavy = false) {
    el.app.classList.remove("shake-sm", "shake-lg");
    void el.app.offsetWidth;
    el.app.classList.add(heavy ? "shake-lg" : "shake-sm");
    setTimeout(() => el.app.classList.remove("shake-sm", "shake-lg"), heavy ? 440 : 300);
  }

  function spawnParticles(originX, originY, kind = "good", count = 12) {
    const rect = el.fxLayer.getBoundingClientRect();
    const x = originX - rect.left;
    const y = originY - rect.top;
    const palette =
      kind === "good"
        ? ["#00f59b", "#22d3ee", "#a6ffde", "#ffd166"]
        : ["#ff3366", "#ff6b8f", "#ff9e7d", "#ffffff"];

    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "particle";
      const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.5 - 0.25);
      const dist = 54 + Math.random() * 88;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 14;
      const size = 5 + Math.random() * 5;
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.background = palette[Math.floor(Math.random() * palette.length)];
      p.style.setProperty("--dx", `${dx.toFixed(1)}px`);
      p.style.setProperty("--dy", `${dy.toFixed(1)}px`);
      p.style.setProperty("--dur", `${(0.42 + Math.random() * 0.28).toFixed(2)}s`);
      el.fxLayer.appendChild(p);
      setTimeout(() => p.remove(), 750);
    }
  }

  // -----------------------------
  // Timer Loop
  // -----------------------------
  function prepareCardTimer() {
    state.timerDuration = computeTimerDuration();
    state.timerRemaining = state.timerDuration;
    state.timerGrace = ENTRY_GRACE_MS;
    state.timerRunning = true;
    audio.lastTickBucket = -1;

    el.speedBadge.textContent = `${(state.timerDuration / 1000).toFixed(1)}s`;
    el.timerFill.style.transform = "scaleX(1)";
    el.timerFill.classList.remove("warn", "urgent");
  }

  function startLoop() {
    stopLoop();
    state.lastFrameTime = performance.now();
    const loop = (now) => {
      const dt = Math.min(80, Math.max(0, now - state.lastFrameTime));
      state.lastFrameTime = now;

      if (state.screen === "play" && state.timerRunning && !state.cardLocked) {
        if (state.timerGrace > 0) {
          state.timerGrace = Math.max(0, state.timerGrace - dt);
        } else {
          state.timerRemaining = Math.max(0, state.timerRemaining - dt);
        }

        const ratio = state.timerRemaining / state.timerDuration;
        el.timerFill.style.transform = `scaleX(${ratio.toFixed(4)})`;

        if (ratio <= 0.28) {
          el.timerFill.classList.add("urgent");
          el.timerFill.classList.remove("warn");
          const bucket = Math.floor(state.timerRemaining / 280);
          if (bucket !== audio.lastTickBucket && state.timerRemaining > 0) {
            audio.lastTickBucket = bucket;
            audio.playTick();
          }
        } else if (ratio <= 0.56) {
          el.timerFill.classList.add("warn");
          el.timerFill.classList.remove("urgent");
        } else {
          el.timerFill.classList.remove("warn", "urgent");
        }

        if (state.timerRemaining <= 0) {
          handleTimeout();
        }
      }

      state.rafId = requestAnimationFrame(loop);
    };
    state.rafId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (state.rafId !== null) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  // -----------------------------
  // Resolve Choice / Timeout
  // -----------------------------
  function commitChoice(action, throwVelocity = 0) {
    if (state.screen !== "play" || state.cardLocked || !state.currentCard) return;

    audio.unlock();
    state.cardLocked = true;
    state.timerRunning = false;
    state.dragging = false;
    state.pointerId = null;
    updateEdgeHints(false);

    const card = state.currentCard;
    const isFarm = action === "farm";
    const isCorrect = action === card.correct;
    let delta = isFarm ? card.farmDelta : card.abortDelta;
    const quip = isFarm ? card.farmQuip : card.abortQuip;
    let bonusLabel = "";

    if (isCorrect) {
      state.streak += 1;
      if (state.streak > state.maxStreak) state.maxStreak = state.streak;

      // Subtle streak bonus keeps numbers juicy (e.g. +250, +300)
      if (state.streak >= 6) {
        delta += 100;
        bonusLabel = `🔥 ${state.streak} STREAK +100`;
      } else if (state.streak >= 3) {
        delta += 50;
        bonusLabel = `🔥 ${state.streak} STREAK +50`;
      }
      if (!state.bestMoment || delta > state.bestMoment.delta) {
        state.bestMoment = { prompt: card.prompt, delta };
      }
      audio.playGood(state.streak);
      vibrate(14);
      triggerFlash(true);
    } else {
      state.streak = 0;
      if (!state.biggestFumble || delta < state.biggestFumble.delta) {
        state.biggestFumble = { prompt: card.prompt, delta };
      }
      const heavy = delta <= -400;
      audio.playBad(heavy);
      vibrate(heavy ? [40, 28, 55] : 35);
      triggerFlash(false);
      triggerShake(heavy);
    }

    state.aura += delta;
    if (state.aura > state.peakAura) state.peakAura = state.aura;
    state.cardsPlayed += 1;

    renderAuraHUD(delta);
    spawnFloatingPopup(delta, bonusLabel);
    showQuip(quip, isCorrect);

    // Burst particles from card center
    const cardRect = el.activeCard.getBoundingClientRect();
    spawnParticles(
      cardRect.left + cardRect.width * 0.5,
      cardRect.top + cardRect.height * 0.45,
      isCorrect ? "good" : "bad",
      isCorrect ? 14 : 10
    );

    // Animate card flying off
    const dir = isFarm ? 1 : -1;
    const flyX = dir * Math.max(window.innerWidth * 0.95, 420) + throwVelocity * 110;
    const flyY = state.dragY * 0.65 + (Math.random() * 34 - 17);
    const flyRot = dir * 24;

    el.activeCard.classList.remove("dragging", "snap-back", "entering");
    el.activeCard.classList.add("flying");
    el.stampFarm.style.opacity = isFarm ? "1" : "0";
    el.stampAbort.style.opacity = !isFarm ? "1" : "0";
    el.activeCard.style.transform = `translate3d(${flyX}px, ${flyY}px, 0) rotate(${flyRot}deg)`;
    el.activeCard.style.opacity = "0";
    el.nextCard.classList.add("promoting");

    const gameOverByAura = state.aura < AURA_FLOOR;

    setTimeout(() => {
      if (state.screen !== "play") return;
      if (gameOverByAura) {
        endGame("aura");
        return;
      }
      advanceToNextCard();
    }, 265);
  }

  function handleTimeout() {
    if (state.screen !== "play" || state.cardLocked) return;

    state.cardLocked = true;
    state.timerRunning = false;
    state.dragging = false;
    state.pointerId = null;
    updateEdgeHints(false);

    state.streak = 0;
    state.strikesLeft -= 1;
    state.aura += TIMEOUT_PENALTY;
    state.cardsPlayed += 1;

    if (!state.biggestFumble || TIMEOUT_PENALTY < state.biggestFumble.delta) {
      state.biggestFumble = {
        prompt: `${state.currentCard.prompt} (froze!)`,
        delta: TIMEOUT_PENALTY,
      };
    }

    audio.playTimeout();
    vibrate([45, 30, 45]);
    triggerFlash(false);
    triggerShake(true);
    markStrikeLost();
    renderAuraHUD(TIMEOUT_PENALTY);
    spawnFloatingPopup(TIMEOUT_PENALTY, `FROZE! ${state.strikesLeft} LEFT`);
    showQuip("Too slow — brain buffered in public.", false);

    // Drop card downward
    el.activeCard.classList.remove("dragging", "snap-back", "entering");
    el.activeCard.classList.add("flying");
    el.activeCard.style.transform = "translate3d(0, 180px, 0) rotate(-6deg) scale(0.88)";
    el.activeCard.style.opacity = "0";
    el.nextCard.classList.add("promoting");

    const outOfStrikes = state.strikesLeft <= 0;
    const outOfAura = state.aura < AURA_FLOOR;

    setTimeout(() => {
      if (state.screen !== "play") return;
      if (outOfStrikes) {
        endGame("strikes");
      } else if (outOfAura) {
        endGame("aura");
      } else {
        advanceToNextCard();
      }
    }, 340);
  }

  function advanceToNextCard() {
    state.currentCard = state.nextCardData;
    state.nextCardData = pullFromDeck();
    state.dragX = 0;
    state.dragY = 0;
    state.velocityX = 0;
    state.crossedThresholdSide = null;

    renderActiveCard(state.currentCard, false);
    renderNextCard(state.nextCardData, true);
    prepareCardTimer();
    state.cardLocked = false;
  }

  // -----------------------------
  // Smooth Touch / Pointer Drag Tilt Physics
  // -----------------------------
  function getSwipeThreshold() {
    const w = el.activeCard.getBoundingClientRect().width || 320;
    return Math.max(SWIPE_THRESHOLD_MIN, w * SWIPE_THRESHOLD_RATIO);
  }

  function onPointerDown(e) {
    if (state.screen !== "play" || state.cardLocked) return;
    if (e.button !== undefined && e.button !== 0) return;

    audio.unlock();
    state.dragging = true;
    state.pointerId = e.pointerId;
    state.startX = e.clientX;
    state.startY = e.clientY;
    state.dragX = 0;
    state.dragY = 0;
    state.lastMoveX = e.clientX;
    state.lastMoveTime = performance.now();
    state.velocityX = 0;
    state.crossedThresholdSide = null;

    el.activeCard.classList.remove("snap-back", "entering");
    el.activeCard.classList.add("dragging");
    if (el.activeCard.setPointerCapture) {
      try {
        el.activeCard.setPointerCapture(e.pointerId);
      } catch (_) {}
    }
  }

  function onPointerMove(e) {
    if (!state.dragging || e.pointerId !== state.pointerId || state.cardLocked) return;

    const now = performance.now();
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    const dt = Math.max(1, now - state.lastMoveTime);

    state.velocityX = (e.clientX - state.lastMoveX) / dt;
    state.lastMoveX = e.clientX;
    state.lastMoveTime = now;
    state.dragX = dx;
    state.dragY = dy * 0.28; // dampen vertical drift for clean card feel

    const threshold = getSwipeThreshold();
    const progress = dx / threshold; // -1..+1
    const absProg = Math.min(1, Math.abs(progress));

    // Organic tilt physics (slight lift + rotation proportional to drag)
    const rot = Math.max(-22, Math.min(22, dx * 0.068));
    const scale = 1 + absProg * 0.02;
    el.activeCard.style.transform = `translate3d(${dx.toFixed(1)}px, ${state.dragY.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

    // Fade in action stamps & glowing border
    if (dx > 0) {
      el.stampFarm.style.opacity = String(Math.min(1, (dx - 16) / (threshold * 0.72)));
      el.stampAbort.style.opacity = "0";
      el.activeCard.classList.toggle("intent-farm", dx >= threshold * 0.55);
      el.activeCard.classList.remove("intent-abort");
    } else {
      el.stampAbort.style.opacity = String(Math.min(1, (-dx - 16) / (threshold * 0.72)));
      el.stampFarm.style.opacity = "0";
      el.activeCard.classList.toggle("intent-abort", -dx >= threshold * 0.55);
      el.activeCard.classList.remove("intent-farm");
    }

    // Subtle tactile tick when crossing commit threshold
    const side = Math.abs(dx) >= threshold ? (dx > 0 ? "farm" : "abort") : null;
    if (side && side !== state.crossedThresholdSide) {
      audio.playDragCross();
      vibrate(8);
    }
    state.crossedThresholdSide = side;
  }

  function onPointerUp(e) {
    if (!state.dragging || e.pointerId !== state.pointerId) return;

    state.dragging = false;
    state.pointerId = null;
    el.activeCard.classList.remove("dragging");

    if (state.cardLocked) return;

    const threshold = getSwipeThreshold();
    const fastFlick = Math.abs(state.velocityX) > 0.58 && Math.abs(state.dragX) > 36;

    if (state.dragX >= threshold || (fastFlick && state.velocityX > 0 && state.dragX > 0)) {
      commitChoice("farm", Math.max(0, state.velocityX));
    } else if (state.dragX <= -threshold || (fastFlick && state.velocityX < 0 && state.dragX < 0)) {
      commitChoice("abort", Math.min(0, state.velocityX));
    } else {
      // Smooth spring snap-back
      state.dragX = 0;
      state.dragY = 0;
      state.crossedThresholdSide = null;
      el.activeCard.classList.remove("intent-farm", "intent-abort");
      el.activeCard.classList.add("snap-back");
      el.activeCard.style.transform = "";
      el.stampFarm.style.opacity = "0";
      el.stampAbort.style.opacity = "0";
    }
  }

  // -----------------------------
  // Event Listeners
  // -----------------------------
  el.startBtn.addEventListener("click", startGame);
  el.playAgainBtn.addEventListener("click", startGame);
  el.homeBtn.addEventListener("click", () => {
    audio.unlock();
    refreshStartBest();
    showScreen("start");
  });

  el.muteBtnStart.addEventListener("click", handleMuteToggle);
  el.muteBtnPlay.addEventListener("click", handleMuteToggle);

  el.abortBtn.addEventListener("click", () => commitChoice("abort", 0));
  el.farmBtn.addEventListener("click", () => commitChoice("farm", 0));

  el.activeCard.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  // Keyboard shortcuts for desktop testing/play
  window.addEventListener("keydown", (e) => {
    if (state.screen === "play") {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
        e.preventDefault();
        commitChoice("abort", 0);
      } else if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
        e.preventDefault();
        commitChoice("farm", 0);
      }
    } else if (e.key === "Enter" || e.key === " ") {
      if (state.screen === "start" || state.screen === "gameover") {
        e.preventDefault();
        startGame();
      }
    }
  });

  // Prevent accidental pinch-zoom or double-tap zoom on mobile
  document.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });

  // -----------------------------
  // Initialize
  // -----------------------------
  syncMuteIcons();
  refreshStartBest();
})();
