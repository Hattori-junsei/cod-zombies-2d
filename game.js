(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const overlayEl = document.getElementById("overlay");
  const gameoverEl = document.getElementById("gameover");
  const startBtn = document.getElementById("start-btn");
  const restartBtn = document.getElementById("restart-btn");
  const menuBtn = document.getElementById("menu-btn");
  const mapButtons = document.querySelectorAll(".map-btn");
  const goRoundEl = document.getElementById("go-round");
  const goKillsEl = document.getElementById("go-kills");
  const goPointsEl = document.getElementById("go-points");

  // ---------- Audio (Web Audio API, no external files) ----------
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioCtx = new AudioContext();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playTone(freq, duration, type = "square", gainVal = 0.08, endFreq = null) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playNoise(duration, gainVal = 0.12, filterFreq = 1200, filterType = "bandpass") {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const bufSize = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
    const buffer = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(now);
  }

  const sfx = {
    shoot(weapon) {
      if (weapon.id === "raygun") {
        playTone(880, 0.18, "sawtooth", 0.09, 140);
        playTone(440, 0.14, "sine", 0.06, 90);
      } else if (weapon.pellets > 1) {
        playNoise(0.2, 0.22, 650, "lowpass");
        playTone(110, 0.14, "triangle", 0.12, 38);
      } else if (weapon.id === "m1911" || weapon.id === "deagle") {
        playNoise(0.09, 0.14, 1500, "bandpass");
        playTone(weapon.id === "deagle" ? 160 : 210, 0.08, "triangle", 0.09, 60);
      } else {
        playNoise(0.075, 0.12, 1300, "bandpass");
        playTone(155, 0.06, "sawtooth", 0.06, 55);
      }
    },
    dry() { playTone(520, 0.04, "square", 0.04, 260); },
    reload() { playTone(380, 0.07, "square", 0.05, 580); },
    knife() { playNoise(0.08, 0.1, 2200, "highpass"); },
    buy() {
      playTone(587, 0.09, "triangle", 0.09);
      setTimeout(() => playTone(880, 0.16, "triangle", 0.09), 70);
    },
    perk() {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.18, "triangle", 0.08), i * 80);
      });
    },
    door() {
      playNoise(0.35, 0.18, 420, "lowpass");
      playTone(120, 0.35, "sawtooth", 0.08, 45);
    },
    repair() {
      playTone(220, 0.07, "triangle", 0.09, 130);
      playNoise(0.06, 0.07, 900, "bandpass");
    },
    tear() {
      playNoise(0.11, 0.11, 520, "lowpass");
      playTone(130, 0.08, "sawtooth", 0.05, 70);
    },
    hit() { playTone(160, 0.05, "sawtooth", 0.05, 80); },
    hurt() {
      playNoise(0.18, 0.18, 400, "lowpass");
      playTone(110, 0.22, "sawtooth", 0.12, 48);
    },
    roundStart() {
      playTone(146, 0.65, "sawtooth", 0.07, 138);
      setTimeout(() => playTone(110, 0.85, "sawtooth", 0.07, 98), 260);
    },
    powerup() {
      [440, 660, 880].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.2, "sine", 0.09), i * 65);
      });
    },
    nuke() {
      playNoise(0.85, 0.25, 280, "lowpass");
      playTone(90, 0.8, "sawtooth", 0.14, 28);
    },
    thundergun() {
      playNoise(0.45, 0.3, 320, "lowpass");
      playTone(135, 0.38, "sawtooth", 0.16, 28);
      playTone(72, 0.42, "triangle", 0.14, 24);
    },
    lightning() {
      playNoise(0.22, 0.16, 2400, "highpass");
      playTone(1240, 0.16, "sawtooth", 0.08, 190);
      setTimeout(() => playTone(880, 0.14, "square", 0.05, 160), 40);
    },
    revive() {
      [523, 659, 784, 1047, 1318].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.24, "sine", 0.09), i * 70);
      });
    },
    cryo() {
      playNoise(0.28, 0.16, 2600, "bandpass");
      playTone(980, 0.25, "sine", 0.09, 320);
      playTone(1480, 0.18, "triangle", 0.05, 520);
    },
    pickup() {
      playTone(659, 0.09, "triangle", 0.09);
      setTimeout(() => playTone(988, 0.14, "triangle", 0.09), 70);
    },
    pap() {
      [330, 440, 554, 659, 880, 1108].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.22, "sawtooth", 0.065), i * 65);
      });
    },
    boxTick() { playTone(420 + Math.random() * 260, 0.05, "square", 0.04); },
  };

  // ---------- Weapons ----------
  const WEAPON_DEFS = {
    m1911: {
      id: "m1911", name: "M1911", damage: 24, fireRate: 0.22, auto: false,
      magSize: 8, maxReserve: 80, reloadTime: 1.15, pellets: 1, spread: 0.03,
      bulletSpeed: 980, color: "#ffe08a", range: 760,
    },
    mp5k: {
      id: "mp5k", name: "MP5K", damage: 28, fireRate: 0.088, auto: true,
      magSize: 30, maxReserve: 180, reloadTime: 1.35, pellets: 1, spread: 0.075,
      bulletSpeed: 1020, color: "#ffd875", range: 700,
    },
    m870: {
      id: "m870", name: "M870 SHOTGUN", damage: 26, fireRate: 0.68, auto: false,
      magSize: 6, maxReserve: 48, reloadTime: 1.65, pellets: 6, spread: 0.22,
      bulletSpeed: 880, color: "#ffbd59", range: 360,
    },
    ak47: {
      id: "ak47", name: "AK-47", damage: 46, fireRate: 0.115, auto: true,
      magSize: 30, maxReserve: 210, reloadTime: 1.55, pellets: 1, spread: 0.055,
      bulletSpeed: 1120, color: "#ffdf7e", range: 920,
    },
    thompson: {
      id: "thompson", name: "THOMPSON", damage: 36, fireRate: 0.072, auto: true,
      magSize: 40, maxReserve: 240, reloadTime: 1.5, pellets: 1, spread: 0.09,
      bulletSpeed: 1000, color: "#ffcf66", range: 720,
    },
    deagle: {
      id: "deagle", name: "DESERT EAGLE", damage: 95, fireRate: 0.3, auto: false,
      magSize: 7, maxReserve: 63, reloadTime: 1.35, pellets: 1, spread: 0.025,
      bulletSpeed: 1180, color: "#fff0b0", range: 860,
    },
    mg42: {
      id: "mg42", name: "MG-42", damage: 42, fireRate: 0.068, auto: true,
      magSize: 75, maxReserve: 300, reloadTime: 2.35, pellets: 1, spread: 0.085,
      bulletSpeed: 1080, color: "#ffd966", range: 880,
    },
    raygun: {
      id: "raygun", name: "RAY GUN", damage: 240, fireRate: 0.26, auto: true,
      magSize: 20, maxReserve: 120, reloadTime: 1.75, pellets: 1, spread: 0.02,
      bulletSpeed: 840, color: "#4dff88", range: 920, splash: 92, wonder: true,
    },
    thundergun: {
      id: "thundergun", name: "THUNDERGUN", damage: 1200, fireRate: 0.85, auto: false,
      magSize: 2, maxReserve: 12, reloadTime: 2.2, pellets: 1, spread: 0,
      bulletSpeed: 0, color: "#a8e6ff", range: 290, wonder: true, isThunder: true,
    },
    wunderwaffe: {
      id: "wunderwaffe", name: "WUNDERWAFFE DG-2", damage: 950, fireRate: 0.72, auto: false,
      magSize: 3, maxReserve: 15, reloadTime: 2.35, pellets: 1, spread: 0.015,
      bulletSpeed: 980, color: "#5be7ff", range: 940, wonder: true, isTesla: true,
    },
    cryo: {
      id: "cryo", name: "CRYO CANNON", damage: 190, fireRate: 0.34, auto: true,
      magSize: 12, maxReserve: 72, reloadTime: 1.85, pellets: 1, spread: 0.04,
      bulletSpeed: 760, color: "#9bf2ff", range: 740, splash: 118, wonder: true, isCryo: true,
    },
  };

  const PAP_NAMES = {
    m1911: "MUSTANG & SALLY",
    mp5k: "MP115 COLLIDER",
    m870: "LONE SURVIVOR",
    ak47: "REZURRECTION",
    thompson: "GIBSBUTCHER",
    deagle: "ANNIHILATOR",
    mg42: "BARRACUDA FU-A11",
    raygun: "PORTER'S X2 RAY GUN",
    thundergun: "ZEUS CANNON",
    wunderwaffe: "DG-3 JZ",
    cryo: "WINTER'S FURY",
  };

  const BOX_POOL = ["thompson", "m870", "ak47", "deagle", "mg42", "raygun", "thundergun", "wunderwaffe"];
  const WONDER_POOL = ["raygun", "thundergun", "wunderwaffe"];

  const AAT_DEFS = {
    deadwire: { id: "deadwire", name: "DEAD WIRE", color: "#5be7ff", cd: 6.0 },
    blast: { id: "blast", name: "BLAST FURNACE", color: "#ff723b", cd: 7.5 },
    cryo: { id: "cryo", name: "CRYO FREEZE", color: "#9bf2ff", cd: 5.0 },
    thunder: { id: "thunder", name: "THUNDER WALL", color: "#d4f4ff", cd: 6.5 },
  };
  const AAT_LIST = Object.keys(AAT_DEFS);

  function rollAAT(exclude = null) {
    const pool = exclude ? AAT_LIST.filter((k) => k !== exclude) : AAT_LIST;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function getWeaponStats(inst) {
    const base = WEAPON_DEFS[inst.id];
    if (!inst.pap) return { ...base, pap: false, aat: null };
    return {
      ...base,
      pap: true,
      aat: inst.aat || null,
      name: PAP_NAMES[inst.id] || `${base.name} Mk.II`,
      damage: Math.round(base.damage * 2.2),
      magSize: Math.max(base.magSize + 1, Math.round(base.magSize * 1.6)),
      maxReserve: Math.round(base.maxReserve * 1.5),
      reloadTime: base.reloadTime * 0.85,
      color: inst.aat ? AAT_DEFS[inst.aat].color : "#ff66ef",
      splash: base.splash ? Math.round(base.splash * 1.25) : 0,
      range: Math.round(base.range * 1.15),
    };
  }

  function createWeaponInstance(id, pap = false, aat = null) {
    const inst = { id, mag: 0, reserve: 0, pap, aat };
    const stats = getWeaponStats(inst);
    inst.mag = stats.magSize;
    inst.reserve = stats.maxReserve;
    return inst;
  }

  // ---------- Asymmetric Multi-Room Map Architecture ----------
  const WORLD = { w: 2200, h: 1480 };
  const PLAYABLE_BOUNDS = { minX: 160, maxX: 2040, minY: 160, maxY: 1320 };

  let selectedMapId = "bunker";
  let ROOMS = {};
  let ROOM_IDS = [];
  let DOORS = [];
  let STATIC_WALLS = [];
  let OUTER_WALLS = [];
  let TRAPS = [];
  let WALL_BUYS = [];
  let PERK_MACHINES = [];
  let MYSTERY_BOX = { x: 1860, y: 1180, w: 100, h: 52, cost: 950 };
  let WORKBENCH = { x: 965, y: 200, w: 80, h: 62 };
  let PAP_MACHINE = { x: 1920, y: 980, w: 78, h: 72, cost: 5000, repackCost: 2500 };
  let currentMapDef = null;

  function makeSharedOuterWalls() {
    return [
      // North (gaps at 540..660, 1520..1640)
      { x: 120, y: 120, w: 420, h: 40 },
      { x: 660, y: 120, w: 860, h: 40 },
      { x: 1640, y: 120, w: 440, h: 40 },
      // South (gaps at 540..660, 1520..1640)
      { x: 120, y: 1320, w: 420, h: 40 },
      { x: 660, y: 1320, w: 860, h: 40 },
      { x: 1640, y: 1320, w: 440, h: 40 },
      // West (gaps at 380..500, 980..1100)
      { x: 120, y: 160, w: 40, h: 220 },
      { x: 120, y: 500, w: 40, h: 480 },
      { x: 120, y: 1100, w: 40, h: 220 },
      // East (gaps at 260..380, 900..1020)
      { x: 2040, y: 160, w: 40, h: 100 },
      { x: 2040, y: 380, w: 40, h: 520 },
      { x: 2040, y: 1020, w: 40, h: 300 },
    ];
  }

  function makeSharedBarricades() {
    return [
      { id: "n1", room: "A", x: 540, y: 120, w: 120, h: 40, horiz: true, spawnX: 600, spawnY: 60, winX: 600, winY: 118, inX: 600, inY: 205, boards: 5, maxBoards: 5, tearTimer: 0 },
      { id: "w1", room: "A", x: 120, y: 380, w: 40, h: 120, horiz: false, spawnX: 60, spawnY: 440, winX: 118, winY: 440, inX: 205, inY: 440, boards: 5, maxBoards: 5, tearTimer: 0 },
      { id: "n2", room: "B", x: 1520, y: 120, w: 120, h: 40, horiz: true, spawnX: 1580, spawnY: 60, winX: 1580, winY: 118, inX: 1580, inY: 205, boards: 5, maxBoards: 5, tearTimer: 0 },
      { id: "e1", room: "B", x: 2040, y: 260, w: 40, h: 120, horiz: false, spawnX: 2140, spawnY: 320, winX: 2082, winY: 320, inX: 1995, inY: 320, boards: 5, maxBoards: 5, tearTimer: 0 },
      { id: "s1", room: "C", x: 540, y: 1320, w: 120, h: 40, horiz: true, spawnX: 600, spawnY: 1420, winX: 600, winY: 1362, inX: 600, inY: 1275, boards: 5, maxBoards: 5, tearTimer: 0 },
      { id: "w2", room: "C", x: 120, y: 980, w: 40, h: 120, horiz: false, spawnX: 60, spawnY: 1040, winX: 118, winY: 1040, inX: 205, inY: 1040, boards: 5, maxBoards: 5, tearTimer: 0 },
      { id: "s2", room: "D", x: 1520, y: 1320, w: 120, h: 40, horiz: true, spawnX: 1580, spawnY: 1420, winX: 1580, winY: 1362, inX: 1580, inY: 1275, boards: 5, maxBoards: 5, tearTimer: 0 },
      { id: "e2", room: "D", x: 2040, y: 900, w: 40, h: 120, horiz: false, spawnX: 2140, spawnY: 960, winX: 2082, winY: 960, inX: 1995, inY: 960, boards: 5, maxBoards: 5, tearTimer: 0 },
    ];
  }

  const MAP_DEFS = {
    // BUNKER: Square command room + WIDE LONG hallway (B) + compact bunker (C) + HUGE Reactor arena (D)
    bunker: {
      id: "bunker",
      rooms: {
        A: { id: "A", x: 160, y: 160, w: 680, h: 600 },   // Command
        B: { id: "B", x: 880, y: 160, w: 1160, h: 320 },  // WIDE LONG HALLWAY!
        C: { id: "C", x: 160, y: 800, w: 680, h: 520 },   // Bunker Cell
        D: { id: "D", x: 880, y: 520, w: 1160, h: 800 },  // HUGE Reactor Hall!
      },
      labels: { A: "COMMAND", B: "LONG CORRIDOR", C: "ARMORY", D: "REACTOR HALL" },
      floors: { A: "#2b2520", B: "#2f333a", C: "#272b28", D: "#242830" },
      lockedFloor: "#16181c",
      barricadeRoomOverrides: { w2: "C", s1: "C" },
      playerSpawn: { x: 400, y: 450 },
      interiorWalls: [
        // Vertical x:840..880 (doors: y 240..400 A<->B, y 560..700 A<->D, y 960..1120 C<->D)
        { x: 840, y: 160, w: 40, h: 80 },
        { x: 840, y: 400, w: 40, h: 160 },
        { x: 840, y: 700, w: 40, h: 260 },
        { x: 840, y: 1120, w: 40, h: 200 },
        // Horizontal left y:760..800 (door: x 420..580 A<->C)
        { x: 160, y: 760, w: 260, h: 40 },
        { x: 580, y: 760, w: 260, h: 40 },
        // Horizontal right y:480..520 (door: x 1500..1680 B<->D)
        { x: 880, y: 480, w: 620, h: 40 },
        { x: 1680, y: 480, w: 360, h: 40 },
        // Cover props / Reactor pillars (spaced for looping!)
        { x: 440, y: 410, w: 66, h: 86 },
        { x: 1210, y: 280, w: 90, h: 52 },
        { x: 450, y: 1010, w: 80, h: 72 },
        { x: 1260, y: 790, w: 120, h: 120 },
        { x: 1660, y: 800, w: 72, h: 100 },
      ],
      doors: [
        { id: "ab", from: "A", to: "B", x: 840, y: 240, w: 40, h: 160, cx: 860, cy: 320, cost: 750, open: false },
        { id: "ac", from: "A", to: "C", x: 420, y: 760, w: 160, h: 40, cx: 500, cy: 780, cost: 750, open: false },
        { id: "ad", from: "A", to: "D", x: 840, y: 560, w: 40, h: 140, cx: 860, cy: 630, cost: 1250, open: false },
        { id: "bd", from: "B", to: "D", x: 1500, y: 480, w: 180, h: 40, cx: 1590, cy: 500, cost: 1000, open: false },
        { id: "cd", from: "C", to: "D", x: 840, y: 960, w: 40, h: 160, cx: 860, cy: 1040, cost: 1000, open: false },
      ],
      wallBuys: [
        { weaponId: "mp5k", x: 720, y: 162, nx: 0, ny: 1, cost: 1000, ammoCost: 500 },
        { weaponId: "m870", x: 280, y: 758, nx: 0, ny: -1, cost: 1250, ammoCost: 625 },
        { weaponId: "ak47", x: 1280, y: 162, nx: 0, ny: 1, cost: 1500, ammoCost: 750 },
        { weaponId: "thompson", x: 310, y: 1318, nx: 0, ny: -1, cost: 1500, ammoCost: 750 },
      ],
      perks: [
        { id: "qrev", short: "QR", name: "QUICK REVIVE", desc: "ダウン時 自動蘇生", cost: 500, color: "#4dc9ff", x: 200, y: 182, w: 62, h: 42 },
        { id: "speed", short: "SC", name: "SPEED COLA", desc: "リロード2倍", cost: 2000, color: "#2fd16b", x: 1920, y: 178, w: 62, h: 42 },
        { id: "echerry", short: "EC", name: "ELECTRIC CHERRY", desc: "リロード時 電撃スタン", cost: 2000, color: "#9a66ff", x: 195, y: 825, w: 62, h: 42 },
        { id: "jugg", short: "JG", name: "JUGGERNOG", desc: "最大HP 2.5倍", cost: 2500, color: "#e0413a", x: 1060, y: 545, w: 62, h: 42 },
        { id: "dtap", short: "DT", name: "DOUBLE TAP", desc: "連射＆威力UP", cost: 2000, color: "#e8a82e", x: 740, y: 1245, w: 62, h: 42 },
        { id: "stam", short: "SU", name: "STAMIN-UP", desc: "移動速度UP", cost: 2000, color: "#f0d848", x: 1000, y: 398, w: 62, h: 42 },
        { id: "mule", short: "MK", name: "MULE KICK", desc: "武器スロット3枠", cost: 3000, color: "#54b848", x: 1930, y: 560, w: 62, h: 42 },
      ],
      mysteryBox: { x: 1810, y: 1200, w: 100, h: 52, cost: 950 },
      workbench: { x: 200, y: 665, w: 78, h: 62 },
      pap: { x: 1860, y: 740, w: 78, h: 72, cost: 5000, repackCost: 2500 },
      traps: () => [
        { id: "elec1", kind: "electric", name: "電撃トラップ", x: 840, y: 245, w: 40, h: 150, swX: 820, swY: 230, cost: 1000, active: 0, cd: 0, tick: 0 },
        { id: "fire1", kind: "fire", name: "火炎トラップ", x: 1500, y: 485, w: 180, h: 36, swX: 1470, swY: 465, cost: 1000, active: 0, cd: 0, tick: 0 },
      ],
      parts: () => [
        { id: "s1", room: "A", kind: "shield", label: "盾フレーム", color: "#57d1ff", x: 700, y: 640, picked: false },
        { id: "s2", room: "C", kind: "shield", label: "盾プレート", color: "#57d1ff", x: 690, y: 1090, picked: false },
        { id: "p1", room: "B", kind: "pap", label: "電源コアA", color: "#ff66ef", x: 1760, y: 310, picked: false },
        { id: "p2", room: "D", kind: "pap", label: "電源コアB", color: "#ff66ef", x: 1120, y: 1110, picked: false },
        { id: "c1", room: "B", kind: "cryo", label: "冷却コア", color: "#8ff5ff", x: 1100, y: 240, picked: false },
        { id: "c2", room: "D", kind: "cryo", label: "凍結ノズル", color: "#8ff5ff", x: 1490, y: 1180, picked: false },
      ],
    },
    // THEATER: TALL VERTICAL FOYER (A) + WIDE GALLERY (B) + VIP LOUNGE (C) + GRAND STAGE (D)
    theater: {
      id: "theater",
      hasCarpet: true,
      rooms: {
        A: { id: "A", x: 160, y: 160, w: 400, h: 1160 },  // ULTRA TALL VERTICAL FOYER!
        B: { id: "B", x: 600, y: 160, w: 1440, h: 500 },  // WIDE LONG GALLERY!
        C: { id: "C", x: 600, y: 700, w: 580, h: 620 },   // VIP Lounge
        D: { id: "D", x: 1220, y: 700, w: 820, h: 620 },  // MAIN STAGE!
      },
      labels: { A: "FOYER", B: "UPPER GALLERY", C: "LOUNGE", D: "MAIN STAGE" },
      floors: { A: "#3c1f26", B: "#2f242c", C: "#2d2328", D: "#3b3022" },
      lockedFloor: "#1b1416",
      barricadeRoomOverrides: { n1: "B", s1: "C", w2: "A" },
      playerSpawn: { x: 350, y: 720 },
      interiorWalls: [
        // Vertical x:560..600 (doors: y 320..480 A<->B, y 920..1080 A<->C)
        { x: 560, y: 160, w: 40, h: 160 },
        { x: 560, y: 480, w: 40, h: 440 },
        { x: 560, y: 1080, w: 40, h: 240 },
        // Horizontal y:660..700 (doors: x 800..960 B<->C, x 1540..1720 B<->D)
        { x: 600, y: 660, w: 200, h: 40 },
        { x: 960, y: 660, w: 580, h: 40 },
        { x: 1720, y: 660, w: 320, h: 40 },
        // Vertical x:1180..1220 (door: y 920..1100 C<->D)
        { x: 1180, y: 700, w: 40, h: 220 },
        { x: 1180, y: 1100, w: 40, h: 220 },
        // Theater pillars / booths
        { x: 330, y: 540, w: 56, h: 56 },
        { x: 980, y: 360, w: 72, h: 72 },
        { x: 1520, y: 360, w: 72, h: 72 },
        { x: 850, y: 980, w: 76, h: 60 },
        { x: 1530, y: 950, w: 66, h: 66 },
      ],
      doors: [
        { id: "ab", from: "A", to: "B", x: 560, y: 320, w: 40, h: 160, cx: 580, cy: 400, cost: 750, open: false },
        { id: "ac", from: "A", to: "C", x: 560, y: 920, w: 40, h: 160, cx: 580, cy: 1000, cost: 750, open: false },
        { id: "bc", from: "B", to: "C", x: 800, y: 660, w: 160, h: 40, cx: 880, cy: 680, cost: 1000, open: false },
        { id: "bd", from: "B", to: "D", x: 1540, y: 660, w: 180, h: 40, cx: 1630, cy: 680, cost: 1250, open: false },
        { id: "cd", from: "C", to: "D", x: 1180, y: 920, w: 40, h: 180, cx: 1200, cy: 1010, cost: 1000, open: false },
      ],
      wallBuys: [
        { weaponId: "mp5k", x: 195, y: 690, nx: 1, ny: 0, cost: 1000, ammoCost: 500 },
        { weaponId: "m870", x: 350, y: 1280, nx: 0, ny: -1, cost: 1250, ammoCost: 625 },
        { weaponId: "ak47", x: 1180, y: 162, nx: 0, ny: 1, cost: 1500, ammoCost: 750 },
        { weaponId: "thompson", x: 880, y: 1280, nx: 0, ny: -1, cost: 1500, ammoCost: 750 },
      ],
      perks: [
        { id: "qrev", short: "QR", name: "QUICK REVIVE", desc: "ダウン時 自動蘇生", cost: 500, color: "#4dc9ff", x: 205, y: 182, w: 62, h: 42 },
        { id: "speed", short: "SC", name: "SPEED COLA", desc: "リロード2倍", cost: 2000, color: "#2fd16b", x: 1920, y: 182, w: 62, h: 42 },
        { id: "echerry", short: "EC", name: "ELECTRIC CHERRY", desc: "リロード時 電撃スタン", cost: 2000, color: "#9a66ff", x: 205, y: 1245, w: 62, h: 42 },
        { id: "jugg", short: "JG", name: "JUGGERNOG", desc: "最大HP 2.5倍", cost: 2500, color: "#e0413a", x: 640, y: 1245, w: 62, h: 42 },
        { id: "dtap", short: "DT", name: "DOUBLE TAP", desc: "連射＆威力UP", cost: 2000, color: "#e8a82e", x: 1260, y: 1245, w: 62, h: 42 },
        { id: "stam", short: "SU", name: "STAMIN-UP", desc: "移動速度UP", cost: 2000, color: "#f0d848", x: 640, y: 182, w: 62, h: 42 },
        { id: "mule", short: "MK", name: "MULE KICK", desc: "武器スロット3枠", cost: 3000, color: "#54b848", x: 1930, y: 740, w: 62, h: 42 },
      ],
      mysteryBox: { x: 1830, y: 1200, w: 100, h: 52, cost: 950 },
      workbench: { x: 455, y: 710, w: 72, h: 66 },
      pap: { x: 1820, y: 970, w: 78, h: 72, cost: 5000, repackCost: 2500 },
      traps: () => [
        { id: "telec1", kind: "electric", name: "電撃トラップ", x: 560, y: 325, w: 40, h: 150, swX: 540, swY: 310, cost: 1000, active: 0, cd: 0, tick: 0 },
        { id: "tfire1", kind: "fire", name: "火炎トラップ", x: 1545, y: 662, w: 170, h: 36, swX: 1515, swY: 645, cost: 1000, active: 0, cd: 0, tick: 0 },
      ],
      parts: () => [
        { id: "ts1", room: "A", kind: "shield", label: "盾フレーム", color: "#57d1ff", x: 350, y: 280, picked: false },
        { id: "ts2", room: "B", kind: "shield", label: "盾プレート", color: "#57d1ff", x: 1760, y: 310, picked: false },
        { id: "tp1", room: "C", kind: "pap", label: "電源コアA", color: "#ff66ef", x: 1050, y: 1180, picked: false },
        { id: "tp2", room: "D", kind: "pap", label: "電源コアB", color: "#ff66ef", x: 1350, y: 810, picked: false },
        { id: "tc1", room: "B", kind: "cryo", label: "冷却コア", color: "#8ff5ff", x: 1250, y: 490, picked: false },
        { id: "tc2", room: "C", kind: "cryo", label: "凍結ノズル", color: "#8ff5ff", x: 690, y: 810, picked: false },
      ],
    },
    // FACTORY: 5-ROOM H-SHAPED HUB! (2 tall wings + wide north catwalk + central courtyard + wide foundry)
    factory: {
      id: "factory",
      startRoom: "M",
      rooms: {
        W: { id: "W", x: 160, y: 160, w: 380, h: 1160 },   // Tall West Dock
        E: { id: "E", x: 1660, y: 160, w: 380, h: 1160 },  // Tall East Turbine
        N: { id: "N", x: 580, y: 160, w: 1040, h: 300 },   // Wide North Catwalk
        M: { id: "M", x: 580, y: 500, w: 1040, h: 460 },   // Central Courtyard Hub (START!)
        S: { id: "S", x: 580, y: 1000, w: 1040, h: 320 },  // Wide South Foundry
      },
      labels: { W: "WEST DOCK", E: "TURBINE", N: "CATWALK", M: "COURTYARD", S: "FOUNDRY" },
      floors: { W: "#292c30", E: "#252930", N: "#303338", M: "#2d2a24", S: "#332620" },
      lockedFloor: "#15171b",
      barricadeRoomOverrides: { n1: "N", n2: "N", s1: "S", s2: "S", w1: "W", w2: "W", e1: "E", e2: "E" },
      playerSpawn: { x: 1100, y: 730 },
      interiorWalls: [
        // Vertical west x:540..580 (doors: y 240..380 W<->N, y 650..810 W<->M, y 1080..1220 W<->S)
        { x: 540, y: 160, w: 40, h: 80 },
        { x: 540, y: 380, w: 40, h: 270 },
        { x: 540, y: 810, w: 40, h: 270 },
        { x: 540, y: 1220, w: 40, h: 100 },
        // Vertical east x:1620..1660 (doors: y 240..380 E<->N, y 650..810 E<->M, y 1080..1220 E<->S)
        { x: 1620, y: 160, w: 40, h: 80 },
        { x: 1620, y: 380, w: 40, h: 270 },
        { x: 1620, y: 810, w: 40, h: 270 },
        { x: 1620, y: 1220, w: 40, h: 100 },
        // Horizontal N|M (solid!) y:460..500
        { x: 580, y: 460, w: 1040, h: 40 },
        // Horizontal M|S (solid!) y:960..1000
        { x: 580, y: 960, w: 1040, h: 40 },
        // Hub pillars
        { x: 820, y: 690, w: 72, h: 72 },
        { x: 1308, y: 690, w: 72, h: 72 },
      ],
      doors: [
        { id: "wm", from: "M", to: "W", x: 540, y: 650, w: 40, h: 160, cx: 560, cy: 730, cost: 750, open: false },
        { id: "em", from: "M", to: "E", x: 1620, y: 650, w: 40, h: 160, cx: 1640, cy: 730, cost: 750, open: false },
        { id: "wn", from: "W", to: "N", x: 540, y: 240, w: 40, h: 140, cx: 560, cy: 310, cost: 1000, open: false },
        { id: "en", from: "E", to: "N", x: 1620, y: 240, w: 40, h: 140, cx: 1640, cy: 310, cost: 1000, open: false },
        { id: "ws", from: "W", to: "S", x: 540, y: 1080, w: 40, h: 140, cx: 560, cy: 1150, cost: 1250, open: false },
        { id: "es", from: "E", to: "S", x: 1620, y: 1080, w: 40, h: 140, cx: 1640, cy: 1150, cost: 1250, open: false },
      ],
      wallBuys: [
        { weaponId: "mp5k", x: 1040, y: 502, nx: 0, ny: 1, cost: 1000, ammoCost: 500 },
        { weaponId: "m870", x: 1160, y: 958, nx: 0, ny: -1, cost: 1250, ammoCost: 625 },
        { weaponId: "ak47", x: 1100, y: 162, nx: 0, ny: 1, cost: 1500, ammoCost: 750 },
        { weaponId: "thompson", x: 1100, y: 1318, nx: 0, ny: -1, cost: 1500, ammoCost: 750 },
      ],
      perks: [
        { id: "qrev", short: "QR", name: "QUICK REVIVE", desc: "ダウン時 自動蘇生", cost: 500, color: "#4dc9ff", x: 615, y: 520, w: 62, h: 42 },
        { id: "speed", short: "SC", name: "SPEED COLA", desc: "リロード2倍", cost: 2000, color: "#2fd16b", x: 1920, y: 185, w: 62, h: 42 },
        { id: "echerry", short: "EC", name: "ELECTRIC CHERRY", desc: "リロード時 電撃スタン", cost: 2000, color: "#9a66ff", x: 205, y: 1245, w: 62, h: 42 },
        { id: "jugg", short: "JG", name: "JUGGERNOG", desc: "最大HP 2.5倍", cost: 2500, color: "#e0413a", x: 615, y: 185, w: 62, h: 42 },
        { id: "dtap", short: "DT", name: "DOUBLE TAP", desc: "連射＆威力UP", cost: 2000, color: "#e8a82e", x: 1920, y: 1245, w: 62, h: 42 },
        { id: "stam", short: "SU", name: "STAMIN-UP", desc: "移動速度UP", cost: 2000, color: "#f0d848", x: 205, y: 185, w: 62, h: 42 },
        { id: "mule", short: "MK", name: "MULE KICK", desc: "武器スロット3枠", cost: 3000, color: "#54b848", x: 1520, y: 520, w: 62, h: 42 },
      ],
      mysteryBox: { x: 1050, y: 260, w: 100, h: 52, cost: 950 },
      workbench: { x: 1060, y: 865, w: 80, h: 62 },
      pap: { x: 1060, y: 1120, w: 78, h: 72, cost: 5000, repackCost: 2500 },
      traps: () => [
        { id: "felec1", kind: "electric", name: "電撃トラップ", x: 540, y: 655, w: 40, h: 150, swX: 590, swY: 640, cost: 1000, active: 0, cd: 0, tick: 0 },
        { id: "ffire1", kind: "fire", name: "火炎トラップ", x: 1620, y: 655, w: 40, h: 150, swX: 1595, swY: 640, cost: 1000, active: 0, cd: 0, tick: 0 },
      ],
      parts: () => [
        { id: "fs1", room: "M", kind: "shield", label: "盾フレーム", color: "#57d1ff", x: 700, y: 860, picked: false },
        { id: "fs2", room: "W", kind: "shield", label: "盾プレート", color: "#57d1ff", x: 350, y: 600, picked: false },
        { id: "fp1", room: "N", kind: "pap", label: "電源コアA", color: "#ff66ef", x: 1380, y: 290, picked: false },
        { id: "fp2", room: "E", kind: "pap", label: "電源コアB", color: "#ff66ef", x: 1840, y: 740, picked: false },
        { id: "fc1", room: "S", kind: "cryo", label: "冷却コア", color: "#8ff5ff", x: 760, y: 1160, picked: false },
        { id: "fc2", room: "S", kind: "cryo", label: "凍結ノズル", color: "#8ff5ff", x: 1440, y: 1160, picked: false },
      ],
    },
  };

  function applyMap(mapId) {
    currentMapDef = MAP_DEFS[mapId] || MAP_DEFS.bunker;
    selectedMapId = currentMapDef.id;
    ROOMS = currentMapDef.rooms;
    ROOM_IDS = Object.keys(ROOMS);
    OUTER_WALLS = makeSharedOuterWalls();
    DOORS = currentMapDef.doors.map((d) => ({ ...d }));
    STATIC_WALLS = currentMapDef.interiorWalls.map((w) => ({ ...w }));
    TRAPS = currentMapDef.traps ? currentMapDef.traps() : [];
    WALL_BUYS = currentMapDef.wallBuys.map((w) => ({ ...w }));
    PERK_MACHINES = currentMapDef.perks.map((p) => ({ ...p }));
    MYSTERY_BOX = { ...currentMapDef.mysteryBox };
    WORKBENCH = { ...currentMapDef.workbench };
    PAP_MACHINE = { ...currentMapDef.pap };
  }

  function roomOf(x, y) {
    for (const id of ROOM_IDS) {
      const rm = ROOMS[id];
      if (rm && x >= rm.x && x <= rm.x + rm.w && y >= rm.y && y <= rm.y + rm.h) return id;
    }
    let best = ROOM_IDS[0] || "A";
    let bestD = Infinity;
    for (const id of ROOM_IDS) {
      const rm = ROOMS[id];
      const d = Math.hypot(x - (rm.x + rm.w / 2), y - (rm.y + rm.h / 2));
      if (d < bestD) { bestD = d; best = id; }
    }
    return best;
  }

  function computeUnlockedRooms() {
    const startId = (currentMapDef && currentMapDef.startRoom) || ROOM_IDS[0] || "A";
    const unlocked = new Set([startId]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const d of DOORS) {
        if (!d.open) continue;
        if (unlocked.has(d.from) && !unlocked.has(d.to)) { unlocked.add(d.to); changed = true; }
        if (unlocked.has(d.to) && !unlocked.has(d.from)) { unlocked.add(d.from); changed = true; }
      }
    }
    return unlocked;
  }

  function getFirstDoorToward(fromRoom, toRoom) {
    if (fromRoom === toRoom) return null;
    const queue = [[fromRoom, null]];
    const seen = new Set([fromRoom]);
    while (queue.length > 0) {
      const [cur, firstDoor] = queue.shift();
      for (const d of DOORS) {
        if (!d.open) continue;
        const next = d.from === cur ? d.to : d.to === cur ? d.from : null;
        if (!next || seen.has(next)) continue;
        const chosen = firstDoor || d;
        if (next === toRoom) return chosen;
        seen.add(next);
        queue.push([next, chosen]);
      }
    }
    return null;
  }

  // ---------- Game State ----------
  let mode = "title"; // title | playing | gameover
  let rafId = 0;
  let lastTime = 0;
  let dpr = 1;
  let viewW = 1280;
  let viewH = 720;

  const keys = new Set();
  const mouse = { sx: 0, sy: 0, wx: 0, wy: 0, down: false };

  let player;
  let zombies;
  let bullets;
  let particles;
  let decals;
  let popups;
  let powerups;
  let fxArcs;
  let fxWaves;
  let barricades;
  let mapParts;
  let partsCollected;
  let shieldCrafted;
  let cryoCrafted;
  let papUnlocked;
  let unlockedRooms;
  let aatCooldown;
  let isHoundRound;
  let comboCount;
  let comboTimer;
  let round;
  let roundState; // "active" | "intermission"
  let roundTimer;
  let zombiesToSpawn;
  let spawnTimer;
  let repairPointsThisRound;
  let totalKills;
  let totalPointsEarned;
  let screenShake;
  let flashAlpha;
  let hitMarkerTimer;
  let activePrompt;
  let boxState; // { phase: "idle"|"rolling"|"ready", timer, shownWeapon }
  let buffs; // { instakill, doublePoints }
  let camera = { x: 540, y: 540 };
  let repairCooldown = 0;

  function resetGame() {
    applyMap(selectedMapId);
    player = {
      x: currentMapDef.playerSpawn.x, y: currentMapDef.playerSpawn.y, radius: 17, angle: 0,
      hp: 100, maxHp: 100,
      shieldHp: 0, maxShieldHp: 150,
      regenDelay: 0, hitInvuln: 0,
      points: 500,
      weapons: [createWeaponInstance("m1911")],
      slot: 0,
      fireCooldown: 0,
      reloading: false,
      reloadTimer: 0,
      reloadDuration: 0,
      knifeCooldown: 0,
      knifeSwing: 0,
      perks: { qrev: false, jugg: false, speed: false, dtap: false, stam: false, mule: false, echerry: false },
      quickRevivePurchases: 0,
      muzzleFlash: 0,
      walkPhase: 0,
    };
    zombies = [];
    bullets = [];
    particles = [];
    decals = [];
    popups = [];
    powerups = [];
    fxArcs = [];
    fxWaves = [];
    barricades = makeSharedBarricades();
    if (currentMapDef.barricadeRoomOverrides) {
      for (const b of barricades) {
        if (currentMapDef.barricadeRoomOverrides[b.id]) {
          b.room = currentMapDef.barricadeRoomOverrides[b.id];
        }
      }
    }
    mapParts = currentMapDef.parts();
    partsCollected = { shield: 0, pap: 0, cryo: 0 };
    shieldCrafted = false;
    cryoCrafted = false;
    papUnlocked = false;
    unlockedRooms = computeUnlockedRooms();
    aatCooldown = 0;
    isHoundRound = false;
    comboCount = 0;
    comboTimer = 0;
    round = 1;
    roundState = "active";
    roundTimer = 0;
    zombiesToSpawn = 6;
    spawnTimer = 0.8;
    repairPointsThisRound = 0;
    totalKills = 0;
    totalPointsEarned = 500;
    screenShake = 0;
    flashAlpha = 0;
    hitMarkerTimer = 0;
    activePrompt = null;
    boxState = { phase: "idle", timer: 0, shownWeapon: "raygun" };
    buffs = { instakill: 0, doublePoints: 0 };
    camera.x = player.x;
    camera.y = player.y;
    sfx.roundStart();
  }

  // ---------- Helpers ----------
  function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }
  function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
  function rand(min, max) { return min + Math.random() * (max - min); }

  function addPoints(amount, x, y, show = true) {
    const mult = buffs.doublePoints > 0 ? 2 : 1;
    const finalAmt = Math.round(amount * mult);
    player.points += finalAmt;
    totalPointsEarned += finalAmt;
    if (show && x !== undefined) {
      popups.push({
        x: x + rand(-14, 14), y: y + rand(-10, 6),
        text: `+${finalAmt}`,
        color: buffs.doublePoints > 0 ? "#6bf7ff" : "#f7d458",
        life: 0.9, maxLife: 0.9, vy: -38,
      });
    }
  }

  function addPopup(text, x, y, color = "#fff") {
    popups.push({ x, y, text, color, life: 1.0, maxLife: 1.0, vy: -34 });
  }

  function spawnBlood(x, y, dirAngle, count = 8, big = false) {
    for (let i = 0; i < count; i++) {
      const a = dirAngle + rand(-0.9, 0.9);
      const spd = rand(50, big ? 260 : 180);
      particles.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: rand(0.18, 0.42), maxLife: 0.42,
        size: rand(2, big ? 5.5 : 4),
        color: Math.random() < 0.3 ? "#6b1111" : "#a81d1d",
      });
    }
    if (decals.length < 180) {
      decals.push({
        x: x + rand(-6, 6), y: y + rand(-6, 6),
        r: rand(big ? 10 : 5, big ? 18 : 11),
        alpha: rand(0.35, 0.65),
      });
    }
  }

  function spawnSparks(x, y, color = "#ffd97a", count = 5) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const spd = rand(60, 220);
      particles.push({
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: rand(0.1, 0.25), maxLife: 0.25,
        size: rand(1.5, 3.2), color,
      });
    }
  }

  function circleRectResolve(ent, rect) {
    const closestX = clamp(ent.x, rect.x, rect.x + rect.w);
    const closestY = clamp(ent.y, rect.y, rect.y + rect.h);
    const dx = ent.x - closestX;
    const dy = ent.y - closestY;
    const dSq = dx * dx + dy * dy;
    if (dSq < ent.radius * ent.radius) {
      if (dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = ent.radius - d;
        ent.x += (dx / d) * push;
        ent.y += (dy / d) * push;
      } else {
        ent.x -= ent.radius;
      }
    }
  }

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  function currentWeaponInst() { return player.weapons[player.slot]; }
  function currentWeaponDef() { return getWeaponStats(player.weapons[player.slot]); }

  // ---------- Round Logic ----------
  function startNextRound() {
    round += 1;
    roundState = "active";
    isHoundRound = round % 4 === 0;
    zombiesToSpawn = isHoundRound
      ? Math.floor(7 + round * 1.4)
      : Math.floor(6 + round * 3.2);
    spawnTimer = 0.6;
    repairPointsThisRound = 0;
    sfx.roundStart();
    if (isHoundRound) {
      flashAlpha = 0.32;
      addPopup("HELLHOUND ROUND!", player.x, player.y - 44, "#ff5b42");
    }
  }

  function spawnZombie() {
    if (isHoundRound) {
      const unlockedList = Array.from(unlockedRooms);
      const rmId = unlockedList[Math.floor(Math.random() * unlockedList.length)];
      const rm = ROOMS[rmId];
      const hx = clamp(rm.x + rand(80, rm.w - 80), rm.x + 60, rm.x + rm.w - 60);
      const hy = clamp(rm.y + rand(80, rm.h - 80), rm.y + 60, rm.y + rm.h - 60);
      const hp = Math.round(45 + round * 16);
      spawnSparks(hx, hy, "#ff5b36", 12);
      zombies.push({
        x: hx, y: hy, radius: 14, angle: 0,
        hp, maxHp: hp,
        speed: clamp(165 + round * 7, 165, 245),
        kind: "hound",
        state: "chase",
        barricadeId: null,
        attackCd: 0, hitFlash: 0, stunTimer: 0, freezeTimer: 0, burnTimer: 0,
        walkPhase: rand(0, Math.PI * 2),
        tint: "#b82d24",
      });
      return;
    }

    const available = barricades.filter((b) => unlockedRooms.has(b.room));
    const b = available[Math.floor(Math.random() * available.length)];
    const baseHp = Math.round(55 + (round - 1) * 42 + (round > 6 ? (round - 6) * 28 : 0));
    const baseSpeed = clamp(66 + round * 8 + rand(-8, 16), 60, 178);

    // Variety archetypes!
    let kind = "normal";
    let radius = 17;
    let hp = baseHp;
    let speed = baseSpeed;
    let tint = Math.random() < 0.35 ? "#5a7254" : "#6c7a5f";

    const roll = Math.random();
    if (round >= 3 && roll < 0.14) {
      kind = "brute";
      radius = 23;
      hp = Math.round(baseHp * 2.55);
      speed = baseSpeed * 0.72;
      tint = "#494d57";
    } else if (round >= 4 && roll < 0.30) {
      kind = "sprinter";
      radius = 15;
      hp = Math.round(baseHp * 0.85);
      speed = baseSpeed * 1.38;
      tint = "#99653c";
    } else if (round >= 3 && roll < 0.50) {
      speed = baseSpeed * 1.2;
    }

    zombies.push({
      x: b.spawnX + rand(-18, 18),
      y: b.spawnY + rand(-18, 18),
      radius,
      angle: 0,
      hp, maxHp: hp,
      speed,
      kind,
      state: "toWindow", // toWindow | breaking | entering | chase
      barricadeId: b.id,
      attackCd: 0,
      hitFlash: 0,
      stunTimer: 0,
      freezeTimer: 0,
      burnTimer: 0,
      walkPhase: rand(0, Math.PI * 2),
      tint,
    });
  }

  function maybeDropPowerup(x, y) {
    if (Math.random() > 0.115) return;
    const types = ["maxammo", "instakill", "double", "nuke"];
    const type = types[Math.floor(Math.random() * types.length)];
    powerups.push({ x, y, type, life: 18, bob: rand(0, Math.PI * 2) });
  }

  function triggerPowerup(p) {
    sfx.powerup();
    if (p.type === "maxammo") {
      for (const w of player.weapons) {
        const def = getWeaponStats(w);
        w.reserve = def.maxReserve;
      }
      addPopup("MAX AMMO!", player.x, player.y - 34, "#7cff9b");
    } else if (p.type === "instakill") {
      buffs.instakill = 20;
      addPopup("INSTA-KILL!", player.x, player.y - 34, "#ff6b6b");
    } else if (p.type === "double") {
      buffs.doublePoints = 20;
      addPopup("DOUBLE POINTS!", player.x, player.y - 34, "#6beeff");
    } else if (p.type === "nuke") {
      sfx.nuke();
      flashAlpha = 0.75;
      screenShake = 14;
      for (const z of zombies) {
        spawnBlood(z.x, z.y, rand(0, Math.PI * 2), 10, true);
        totalKills += 1;
      }
      zombies = [];
      addPoints(400, player.x, player.y - 40, true);
      addPopup("KABOOM!", player.x, player.y - 68, "#ffd45c");
    }
  }

  function spawnLightningArc(x1, y1, x2, y2, color = "#62ebff", width = 3) {
    const segs = 6;
    const pts = [{ x: x1, y: y1 }];
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      pts.push({
        x: x1 + (x2 - x1) * t + rand(-18, 18),
        y: y1 + (y2 - y1) * t + rand(-18, 18),
      });
    }
    pts.push({ x: x2, y: y2 });
    fxArcs.push({ points: pts, color, width, life: 0.24, maxLife: 0.24 });
  }

  function triggerElectricCherry() {
    const radius = 165;
    sfx.lightning();
    fxWaves.push({
      x: player.x, y: player.y, angle: 0, halfAngle: Math.PI,
      radius: 20, maxRadius: radius, color: "#a870ff",
      life: 0.28, maxLife: 0.28, fullCircle: true,
    });
    for (let i = zombies.length - 1; i >= 0; i--) {
      const z = zombies[i];
      if (dist(player.x, player.y, z.x, z.y) <= radius) {
        spawnLightningArc(player.x, player.y, z.x, z.y, "#c196ff", 2.8);
        z.stunTimer = Math.max(z.stunTimer, 1.8);
        damageZombie(i, 125, Math.atan2(z.y - player.y, z.x - player.x), false);
      }
    }
  }

  function fireThundergun(def, dtapDmg) {
    sfx.thundergun();
    screenShake = Math.max(screenShake, 12);
    const range = def.range;
    const halfCone = 0.56;
    fxWaves.push({
      x: player.x, y: player.y, angle: player.angle, halfAngle: halfCone,
      radius: 22, maxRadius: range, color: "#b5ecff",
      life: 0.34, maxLife: 0.34, fullCircle: false,
    });
    spawnSparks(
      player.x + Math.cos(player.angle) * 32,
      player.y + Math.sin(player.angle) * 32,
      "#d4f4ff",
      14
    );

    let hitAny = false;
    for (let i = zombies.length - 1; i >= 0; i--) {
      const z = zombies[i];
      const d = dist(player.x, player.y, z.x, z.y);
      if (d > range + z.radius) continue;
      const toZ = Math.atan2(z.y - player.y, z.x - player.x);
      let diff = toZ - player.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > halfCone) continue;

      // Huge knockback for survivors
      const push = 160;
      z.x += Math.cos(toZ) * push;
      z.y += Math.sin(toZ) * push;
      z.stunTimer = Math.max(z.stunTimer, 0.7);
      damageZombie(i, def.damage * dtapDmg, toZ, false);
      hitAny = true;
    }
    if (hitAny) hitMarkerTimer = 0.16;
  }

  function triggerChainLightning(hitZombie, damage) {
    sfx.lightning();
    screenShake = Math.max(screenShake, 6);
    const hitSet = new Set();
    const chain = [];
    let current = hitZombie;

    for (let step = 0; step < 7 && current; step++) {
      hitSet.add(current);
      chain.push(current);
      let next = null;
      let bestD = 200;
      for (const z of zombies) {
        if (hitSet.has(z)) continue;
        const d = dist(current.x, current.y, z.x, z.y);
        if (d < bestD) {
          bestD = d;
          next = z;
        }
      }
      current = next;
    }

    for (let c = 0; c < chain.length - 1; c++) {
      spawnLightningArc(chain[c].x, chain[c].y, chain[c + 1].x, chain[c + 1].y, "#5be7ff", 3.5);
    }

    // Apply damage in reverse index order
    for (const target of chain) {
      const idx = zombies.indexOf(target);
      if (idx !== -1) {
        spawnSparks(target.x, target.y, "#7df2ff", 6);
        damageZombie(idx, damage, rand(0, Math.PI * 2), false);
      }
    }
  }

  // ---------- Actions ----------
  function startReload() {
    if (player.reloading) return;
    const inst = currentWeaponInst();
    const def = currentWeaponDef();
    if (inst.mag >= def.magSize || inst.reserve <= 0) return;
    player.reloading = true;
    const speedMult = player.perks.speed ? 0.5 : 1;
    player.reloadDuration = def.reloadTime * speedMult;
    player.reloadTimer = player.reloadDuration;
    sfx.reload();
    if (player.perks.echerry) {
      triggerElectricCherry();
    }
  }

  function finishReload() {
    const inst = currentWeaponInst();
    const def = currentWeaponDef();
    const need = def.magSize - inst.mag;
    const take = Math.min(need, inst.reserve);
    inst.mag += take;
    inst.reserve -= take;
    player.reloading = false;
  }

  function switchWeapon(newSlot) {
    if (newSlot === player.slot || newSlot < 0 || newSlot >= player.weapons.length) return;
    player.slot = newSlot;
    player.reloading = false;
    player.fireCooldown = 0.12;
  }

  function giveOrReplaceWeapon(weaponId) {
    const existing = player.weapons.find((w) => w.id === weaponId);
    if (existing) {
      const def = getWeaponStats(existing);
      existing.mag = def.magSize;
      existing.reserve = def.maxReserve;
      player.slot = player.weapons.indexOf(existing);
      player.reloading = false;
      return;
    }
    const maxSlots = player.perks.mule ? 3 : 2;
    const inst = createWeaponInstance(weaponId);
    if (player.weapons.length < maxSlots) {
      player.weapons.push(inst);
      player.slot = player.weapons.length - 1;
    } else {
      player.weapons[player.slot] = inst;
    }
    player.reloading = false;
  }

  function fireWeapon() {
    const inst = currentWeaponInst();
    const def = currentWeaponDef();
    if (player.reloading || player.fireCooldown > 0) return;
    if (inst.mag <= 0) {
      sfx.dry();
      startReload();
      return;
    }

    inst.mag -= 1;
    const dtapFire = player.perks.dtap ? 0.74 : 1;
    const dtapDmg = player.perks.dtap ? 1.35 : 1;
    player.fireCooldown = def.fireRate * dtapFire;
    player.muzzleFlash = 0.06;

    if (def.isThunder) {
      fireThundergun(def, dtapDmg);
      if (inst.mag === 0 && inst.reserve > 0) startReload();
      return;
    }

    screenShake = Math.max(screenShake, def.pellets > 1 ? 6 : def.wonder ? 5 : 2.2);
    if (def.isCryo) sfx.cryo();
    else sfx.shoot(def);

    const muzzleX = player.x + Math.cos(player.angle) * 24;
    const muzzleY = player.y + Math.sin(player.angle) * 24;

    for (let i = 0; i < def.pellets; i++) {
      const a = player.angle + rand(-def.spread, def.spread);
      bullets.push({
        x: muzzleX, y: muzzleY,
        vx: Math.cos(a) * def.bulletSpeed,
        vy: Math.sin(a) * def.bulletSpeed,
        damage: def.damage * dtapDmg,
        color: def.color,
        life: def.range / def.bulletSpeed,
        splash: def.splash || 0,
        isRay: def.id === "raygun",
        isTesla: !!def.isTesla,
        isCryo: !!def.isCryo,
        isPap: !!def.pap,
        aat: def.aat || null,
      });
    }

    if (inst.mag === 0 && inst.reserve > 0) {
      startReload();
    }
  }

  function doKnife() {
    if (player.knifeCooldown > 0) return;
    player.knifeCooldown = 0.52;
    player.knifeSwing = 0.16;
    sfx.knife();

    let hitOne = false;
    for (let i = zombies.length - 1; i >= 0; i--) {
      const z = zombies[i];
      const d = dist(player.x, player.y, z.x, z.y);
      if (d > 68) continue;
      const toZ = Math.atan2(z.y - player.y, z.x - player.x);
      let diff = toZ - player.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) > 1.05) continue;

      const dmg = buffs.instakill > 0 ? 99999 : 135;
      damageZombie(i, dmg, toZ, true);
      hitOne = true;
      break;
    }
    if (hitOne) {
      hitMarkerTimer = 0.14;
      screenShake = Math.max(screenShake, 4);
    }
  }

  function damageZombie(index, dmg, dirAngle, isMelee = false) {
    const z = zombies[index];
    if (!z) return;
    const finalDmg = buffs.instakill > 0 ? z.hp + 10 : dmg;
    z.hp -= finalDmg;
    z.hitFlash = 0.08;
    spawnBlood(z.x, z.y, dirAngle, isMelee ? 10 : 6, z.hp <= 0);
    hitMarkerTimer = 0.11;

    if (z.hp <= 0) {
      comboCount += 1;
      comboTimer = 3.2;
      const killPts = z.kind === "brute" ? 150
        : z.kind === "hound" ? 80
        : isMelee ? 130
        : Math.random() < 0.25 ? 100 : 60;
      addPoints(killPts, z.x, z.y - 12, true);
      totalKills += 1;
      maybeDropPowerup(z.x, z.y);
      zombies.splice(index, 1);
    } else {
      addPoints(10, z.x, z.y - 12, true);
    }
  }

  function triggerAAT(aatId, hitZombie, x, y) {
    const def = AAT_DEFS[aatId];
    if (!def || aatCooldown > 0) return;
    aatCooldown = def.cd;
    addPopup(`${def.name}!`, x, y - 34, def.color);

    if (aatId === "deadwire") {
      triggerChainLightning(hitZombie, 650);
    } else if (aatId === "blast") {
      sfx.nuke();
      screenShake = Math.max(screenShake, 7);
      spawnSparks(x, y, "#ff8138", 22);
      fxWaves.push({
        x, y, angle: 0, halfAngle: Math.PI,
        radius: 16, maxRadius: 138, color: "#ff723b",
        life: 0.32, maxLife: 0.32, fullCircle: true,
      });
      for (let k = zombies.length - 1; k >= 0; k--) {
        const zk = zombies[k];
        if (dist(x, y, zk.x, zk.y) <= 138) {
          zk.burnTimer = Math.max(zk.burnTimer || 0, 4.2);
          damageZombie(k, 260, Math.atan2(zk.y - y, zk.x - x), false);
        }
      }
    } else if (aatId === "cryo") {
      sfx.cryo();
      spawnSparks(x, y, "#9bf2ff", 16);
      fxWaves.push({
        x, y, angle: 0, halfAngle: Math.PI,
        radius: 14, maxRadius: 120, color: "#8ff5ff",
        life: 0.3, maxLife: 0.3, fullCircle: true,
      });
      for (const zk of zombies) {
        if (dist(x, y, zk.x, zk.y) <= 120) {
          zk.freezeTimer = Math.max(zk.freezeTimer || 0, 3.0);
        }
      }
    } else if (aatId === "thunder") {
      sfx.thundergun();
      screenShake = Math.max(screenShake, 9);
      fxWaves.push({
        x, y, angle: 0, halfAngle: Math.PI,
        radius: 16, maxRadius: 145, color: "#d4f4ff",
        life: 0.3, maxLife: 0.3, fullCircle: true,
      });
      for (let k = zombies.length - 1; k >= 0; k--) {
        const zk = zombies[k];
        const d = dist(x, y, zk.x, zk.y);
        if (d <= 145) {
          const ang = Math.atan2(zk.y - y, zk.x - x);
          zk.x += Math.cos(ang) * 120;
          zk.y += Math.sin(ang) * 120;
          zk.stunTimer = Math.max(zk.stunTimer, 0.8);
          damageZombie(k, 450, ang, false);
        }
      }
    }
  }

  function getNearbyInteraction() {
    // Ground Parts (auto-prompted, press E to pick up)
    for (const part of mapParts) {
      if (part.picked) continue;
      if (!unlockedRooms.has(part.room)) continue;
      if (dist(player.x, player.y, part.x, part.y) < 72) {
        return {
          type: "part", part, cost: 0,
          label: `[E] パーツ取得: ${part.label}`,
          canAfford: true,
        };
      }
    }

    // Pack-a-Punch Machine
    const papCx = PAP_MACHINE.x + PAP_MACHINE.w / 2;
    const papCy = PAP_MACHINE.y + PAP_MACHINE.h / 2;
    if (dist(player.x, player.y, papCx, papCy) < 92) {
      if (!papUnlocked) {
        return {
          type: "info", cost: 0,
          label: `Pack-a-Punch 未起動 (電源コア ${partsCollected.pap}/2)`,
          canAfford: false,
        };
      }
      const inst = currentWeaponInst();
      const baseDef = WEAPON_DEFS[inst.id];
      if (inst.pap) {
        if (baseDef.wonder) {
          return {
            type: "info", cost: 0,
            label: `${getWeaponStats(inst).name} は強化済み`,
            canAfford: true,
          };
        }
        return {
          type: "repack", cost: PAP_MACHINE.repackCost,
          label: `[E] 再PaP (弾薬MOD引き直し): ${PAP_MACHINE.repackCost}`,
          canAfford: player.points >= PAP_MACHINE.repackCost,
        };
      }
      return {
        type: "pap", cost: PAP_MACHINE.cost,
        label: `[E] Pack-a-Punch: ${baseDef.name} (${PAP_MACHINE.cost})`,
        canAfford: player.points >= PAP_MACHINE.cost,
      };
    }

    // Traps (switches & active gates)
    for (const tr of TRAPS) {
      const isElec = tr.kind === "electric";
      const mainCol = isElec ? "#5be7ff" : "#ff6b35";
      ctx.save();
      // Floor grate / strip
      ctx.fillStyle = tr.active > 0
        ? (isElec ? "rgba(91,231,255,0.45)" : "rgba(255,107,53,0.52)")
        : "rgba(30,34,40,0.65)";
      ctx.fillRect(tr.x, tr.y, tr.w, tr.h);
      ctx.strokeStyle = tr.active > 0 ? mainCol : "rgba(255,255,255,0.22)";
      ctx.lineWidth = tr.active > 0 ? 3 : 1.5;
      ctx.strokeRect(tr.x, tr.y, tr.w, tr.h);
      // Wall switch box
      ctx.fillStyle = tr.active > 0 ? mainCol : tr.cd > 0 ? "#4a4a52" : "#2b323b";
      ctx.shadowColor = tr.active > 0 ? mainCol : "transparent";
      ctx.shadowBlur = tr.active > 0 ? 16 : 0;
      ctx.fillRect(tr.swX - 11, tr.swY - 11, 22, 22);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tr.swX - 11, tr.swY - 11, 22, 22);
      ctx.fillStyle = "#fff";
      ctx.font = "900 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(isElec ? "⚡" : "🔥", tr.swX, tr.swY + 4);
      ctx.restore();
    }

    // Workbench (Shield & Cryo Cannon)
    const wbCx = WORKBENCH.x + WORKBENCH.w / 2;
    const wbCy = WORKBENCH.y + WORKBENCH.h / 2;
    if (dist(player.x, player.y, wbCx, wbCy) < 92) {
      if (!shieldCrafted && partsCollected.shield >= 2) {
        return {
          type: "craftShield", cost: 0,
          label: `[E] 作業台: ゾンビ盾 を作成 (無料)`,
          canAfford: true,
        };
      }
      if (!cryoCrafted && partsCollected.cryo >= 2) {
        return {
          type: "craftCryo", cost: 0,
          label: `[E] 作業台: CRYO CANNON を作成 (無料)`,
          canAfford: true,
        };
      }
      if (shieldCrafted && player.shieldHp < player.maxShieldHp) {
        return {
          type: "refillShield", cost: 500,
          label: `[E] 作業台: ゾンビ盾を修理/補給 (500)`,
          canAfford: player.points >= 500,
        };
      }
      if (!shieldCrafted || !cryoCrafted) {
        return {
          type: "info", cost: 0,
          label: `作業台 (盾 ${partsCollected.shield}/2 | 凍結砲 ${partsCollected.cryo}/2)`,
          canAfford: true,
        };
      }
    }

    // Traps (Electric / Fire switches)
    for (const tr of TRAPS) {
      if (dist(player.x, player.y, tr.swX, tr.swY) < 76) {
        if (tr.active > 0) {
          return {
            type: "info", cost: 0,
            label: `${tr.name} 稼働中 (${Math.ceil(tr.active)}s)`,
            canAfford: true,
          };
        }
        if (tr.cd > 0) {
          return {
            type: "info", cost: 0,
            label: `${tr.name} 冷却中 (${Math.ceil(tr.cd)}s)`,
            canAfford: false,
          };
        }
        return {
          type: "trap", trap: tr, cost: tr.cost,
          label: `[E] ${tr.name} 起動 (${tr.cost})`,
          canAfford: player.points >= tr.cost,
        };
      }
    }

    // Doors (all map doors)
    for (const d of DOORS) {
      if (d.open) continue;
      if (dist(player.x, player.y, d.cx, d.cy) < 105) {
        return {
          type: "door", door: d, cost: d.cost,
          label: `[E] ドアを開ける (${d.cost})`,
          canAfford: player.points >= d.cost,
        };
      }
    }

    // Mystery box
    const boxCx = MYSTERY_BOX.x + MYSTERY_BOX.w / 2;
    const boxCy = MYSTERY_BOX.y + MYSTERY_BOX.h / 2;
    if (dist(player.x, player.y, boxCx, boxCy) < 92) {
      if (boxState.phase === "idle") {
        return {
          type: "boxRoll", cost: MYSTERY_BOX.cost,
          label: `[E] ミステリーボックス (${MYSTERY_BOX.cost})`,
          canAfford: player.points >= MYSTERY_BOX.cost,
        };
      }
      if (boxState.phase === "ready") {
        const wName = WEAPON_DEFS[boxState.shownWeapon].name;
        return {
          type: "boxTake", cost: 0,
          label: `[E] ${wName} を受け取る`,
          canAfford: true,
        };
      }
    }

    // Perk machines
    for (const pm of PERK_MACHINES) {
      if (player.perks[pm.id]) continue;
      if (pm.id === "qrev" && player.quickRevivePurchases >= 3) continue;
      const cx = pm.x + pm.w / 2;
      const cy = pm.y + pm.h / 2;
      if (dist(player.x, player.y, cx, cy) < 82) {
        return {
          type: "perk", perk: pm, cost: pm.cost,
          label: `[E] ${pm.name} - ${pm.desc} (${pm.cost})`,
          canAfford: player.points >= pm.cost,
        };
      }
    }

    // Wall buys
    for (const wb of WALL_BUYS) {
      if (dist(player.x, player.y, wb.x, wb.y) < 76) {
        const owned = player.weapons.some((w) => w.id === wb.weaponId);
        const wName = WEAPON_DEFS[wb.weaponId].name;
        const cost = owned ? wb.ammoCost : wb.cost;
        return {
          type: "wallbuy", wb, owned, cost,
          label: owned ? `[E] ${wName} 弾薬補充 (${cost})` : `[E] ${wName} 購入 (${cost})`,
          canAfford: player.points >= cost,
        };
      }
    }

    // Barricades (hold E to repair)
    for (const b of barricades) {
      if (b.boards >= b.maxBoards) continue;
      if (!unlockedRooms.has(b.room)) continue;
      if (dist(player.x, player.y, b.inX, b.inY) < 78) {
        return {
          type: "repair", barricade: b, cost: 0,
          label: `[E] バリケード修理 (${b.boards}/${b.maxBoards})`,
          canAfford: true,
        };
      }
    }

    return null;
  }

  function handleInteractPress() {
    const it = getNearbyInteraction();
    if (!it || it.type === "repair") return;
    if (it.type === "info") return;
    if (!it.canAfford) {
      addPopup("ポイント不足", player.x, player.y - 28, "#ff6f69");
      sfx.dry();
      return;
    }

    if (it.type === "part") {
      it.part.picked = true;
      partsCollected[it.part.kind] += 1;
      sfx.pickup();
      addPopup(`GET: ${it.part.label}`, it.part.x, it.part.y - 18, it.part.color);
      if (it.part.kind === "pap" && partsCollected.pap >= 2 && !papUnlocked) {
        papUnlocked = true;
        sfx.pap();
        flashAlpha = 0.35;
        addPopup("PACK-A-PUNCH UNLOCKED!", player.x, player.y - 46, "#ff66ef");
      }
    } else if (it.type === "pap") {
      const inst = currentWeaponInst();
      const baseDef = WEAPON_DEFS[inst.id];
      player.points -= it.cost;
      inst.pap = true;
      if (!baseDef.wonder) {
        inst.aat = rollAAT(null);
      }
      const stats = getWeaponStats(inst);
      inst.mag = stats.magSize;
      inst.reserve = stats.maxReserve;
      player.reloading = false;
      sfx.pap();
      flashAlpha = 0.35;
      screenShake = 8;
      const aatMsg = inst.aat ? ` [${AAT_DEFS[inst.aat].name}]` : "";
      addPopup(`${stats.name}${aatMsg}!`, player.x, player.y - 40, stats.color);
    } else if (it.type === "repack") {
      const inst = currentWeaponInst();
      player.points -= it.cost;
      inst.aat = rollAAT(inst.aat);
      const stats = getWeaponStats(inst);
      inst.mag = stats.magSize;
      inst.reserve = stats.maxReserve;
      player.reloading = false;
      sfx.pap();
      flashAlpha = 0.25;
      screenShake = 6;
      addPopup(`MOD: ${AAT_DEFS[inst.aat].name}!`, player.x, player.y - 40, AAT_DEFS[inst.aat].color);
    } else if (it.type === "craftShield") {
      shieldCrafted = true;
      player.shieldHp = player.maxShieldHp;
      sfx.perk();
      addPopup("ゾンビ盾 完成!", player.x, player.y - 36, "#57d1ff");
    } else if (it.type === "refillShield") {
      player.points -= it.cost;
      player.shieldHp = player.maxShieldHp;
      sfx.buy();
      addPopup("SHIELD FULL!", player.x, player.y - 34, "#57d1ff");
    } else if (it.type === "craftCryo") {
      cryoCrafted = true;
      sfx.perk();
      giveOrReplaceWeapon("cryo");
      addPopup("CRYO CANNON 作成!", player.x, player.y - 36, "#8ff5ff");
    } else if (it.type === "trap") {
      player.points -= it.cost;
      it.trap.active = 12.0;
      it.trap.cd = 0;
      it.trap.tick = 0;
      if (it.trap.kind === "electric") sfx.lightning();
      else sfx.nuke();
      addPopup(`${it.trap.name} ON!`, it.trap.x + it.trap.w / 2, it.trap.y - 16, it.trap.kind === "electric" ? "#5be7ff" : "#ff723b");
    } else if (it.type === "door") {
      player.points -= it.cost;
      it.door.open = true;
      unlockedRooms = computeUnlockedRooms();
      sfx.door();
      screenShake = 6;
      addPopup("AREA UNLOCKED!", it.door.cx, it.door.cy - 20, "#ffd86b");
    } else if (it.type === "wallbuy") {
      player.points -= it.cost;
      sfx.buy();
      giveOrReplaceWeapon(it.wb.weaponId);
      addPopup(it.owned ? "AMMO FULL" : WEAPON_DEFS[it.wb.weaponId].name, player.x, player.y - 28, "#ffe27a");
    } else if (it.type === "perk") {
      player.points -= it.cost;
      player.perks[it.perk.id] = true;
      if (it.perk.id === "jugg") {
        player.maxHp = 250;
        player.hp = player.maxHp;
      } else if (it.perk.id === "qrev") {
        player.quickRevivePurchases += 1;
      }
      sfx.perk();
      addPopup(it.perk.name + "!", player.x, player.y - 32, it.perk.color);
    } else if (it.type === "boxRoll") {
      player.points -= it.cost;
      sfx.buy();
      boxState.phase = "rolling";
      boxState.timer = 1.6;
      boxState.tick = 0;
    } else if (it.type === "boxTake") {
      sfx.buy();
      giveOrReplaceWeapon(boxState.shownWeapon);
      addPopup(WEAPON_DEFS[boxState.shownWeapon].name + "!", player.x, player.y - 32, "#7cff9b");
      boxState.phase = "idle";
    }
  }

  // ---------- Update Loop ----------
  function update(dt) {
    if (mode !== "playing") return;

    // Timers
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 28);
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.4);
    if (hitMarkerTimer > 0) hitMarkerTimer -= dt;
    if (player.fireCooldown > 0) player.fireCooldown -= dt;
    if (player.knifeCooldown > 0) player.knifeCooldown -= dt;
    if (player.knifeSwing > 0) player.knifeSwing -= dt;
    if (player.muzzleFlash > 0) player.muzzleFlash -= dt;
    if (player.hitInvuln > 0) player.hitInvuln -= dt;
    if (repairCooldown > 0) repairCooldown -= dt;
    if (aatCooldown > 0) aatCooldown = Math.max(0, aatCooldown - dt);
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) comboCount = 0;
    }

    // Traps update (Electric & Fire)
    for (const tr of TRAPS) {
      if (tr.active > 0) {
        tr.active = Math.max(0, tr.active - dt);
        tr.tick -= dt;
        if (tr.tick <= 0) {
          tr.tick = 0.22;
          // Visual sparks / flames along trap strip
          const sx = tr.x + rand(0, tr.w);
          const sy = tr.y + rand(0, tr.h);
          if (tr.kind === "electric") {
            spawnLightningArc(
              tr.x + rand(0, tr.w), tr.y + rand(0, tr.h),
              tr.x + rand(0, tr.w), tr.y + rand(0, tr.h),
              "#6beeff", 2.5
            );
          } else {
            spawnSparks(sx, sy, Math.random() < 0.5 ? "#ff9933" : "#ff4d24", 4);
          }
          // Fry/burn zombies overlapping trap rectangle
          const pad = 16;
          for (let zi = zombies.length - 1; zi >= 0; zi--) {
            const z = zombies[zi];
            if (z.x >= tr.x - pad && z.x <= tr.x + tr.w + pad && z.y >= tr.y - pad && z.y <= tr.y + tr.h + pad) {
              if (tr.kind === "electric") {
                z.stunTimer = Math.max(z.stunTimer, 0.55);
                damageZombie(zi, 260, rand(0, Math.PI * 2), false);
              } else {
                z.burnTimer = Math.max(z.burnTimer || 0, 3.0);
                damageZombie(zi, 190, rand(0, Math.PI * 2), false);
              }
            }
          }
          // Light caution damage to player if walking straight into active trap
          if (player.hitInvuln <= 0 &&
              player.x >= tr.x - 8 && player.x <= tr.x + tr.w + 8 &&
              player.y >= tr.y - 8 && player.y <= tr.y + tr.h + 8) {
            player.hp -= 18;
            player.regenDelay = 2.8;
            player.hitInvuln = 0.7;
            sfx.hurt();
            screenShake = 5;
            if (player.hp <= 0) {
              if (player.perks.qrev) {
                player.perks.qrev = false;
                player.hp = player.maxHp;
                player.hitInvuln = 2.4;
                sfx.revive();
                addPopup("QUICK REVIVE!", player.x, player.y - 38, "#4dc9ff");
              } else {
                player.hp = 0;
                endGame();
                return;
              }
            }
          }
        }
        if (tr.active === 0) tr.cd = 22.0;
      } else if (tr.cd > 0) {
        tr.cd = Math.max(0, tr.cd - dt);
      }
    }

    if (buffs.instakill > 0) buffs.instakill = Math.max(0, buffs.instakill - dt);
    if (buffs.doublePoints > 0) buffs.doublePoints = Math.max(0, buffs.doublePoints - dt);

    // Health regen (CoD Zombies style)
    if (player.regenDelay > 0) {
      player.regenDelay -= dt;
    } else if (player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + 38 * dt);
    }

    // Reloading
    if (player.reloading) {
      player.reloadTimer -= dt;
      if (player.reloadTimer <= 0) finishReload();
    }

    // Movement
    let mx = 0, my = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) my -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) my += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) mx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) mx += 1;
    const len = Math.hypot(mx, my);
    const speed = player.perks.stam ? 332 : 265;
    if (len > 0) {
      mx /= len;
      my /= len;
      player.x += mx * speed * dt;
      player.y += my * speed * dt;
      player.walkPhase += dt * 11;
    }

    // Clamp player inside 4-room perimeter
    const r = player.radius;
    player.x = clamp(player.x, PLAYABLE_BOUNDS.minX + r, PLAYABLE_BOUNDS.maxX - r);
    player.y = clamp(player.y, PLAYABLE_BOUNDS.minY + r, PLAYABLE_BOUNDS.maxY - r);

    for (const w of STATIC_WALLS) circleRectResolve(player, w);
    for (const d of DOORS) if (!d.open) circleRectResolve(player, d);
    for (const pm of PERK_MACHINES) circleRectResolve(player, pm);
    circleRectResolve(player, MYSTERY_BOX);
    circleRectResolve(player, WORKBENCH);
    circleRectResolve(player, PAP_MACHINE);

    // Aim at mouse in world space
    mouse.wx = camera.x - viewW / 2 + mouse.sx;
    mouse.wy = camera.y - viewH / 2 + mouse.sy;
    player.angle = Math.atan2(mouse.wy - player.y, mouse.wx - player.x);

    // Shooting
    if (mouse.down) {
      const def = currentWeaponDef();
      if (def.auto) fireWeapon();
    }

    // Hold E to repair barricades
    activePrompt = getNearbyInteraction();
    if (keys.has("KeyE") && activePrompt && activePrompt.type === "repair" && repairCooldown <= 0) {
      const b = activePrompt.barricade;
      b.boards = Math.min(b.maxBoards, b.boards + 1);
      repairCooldown = 0.58;
      sfx.repair();
      if (repairPointsThisRound < 60 + round * 20) {
        addPoints(10, b.inX, b.inY - 12, true);
        repairPointsThisRound += 10;
      }
    }

    // Mystery box state
    if (boxState.phase === "rolling") {
      boxState.timer -= dt;
      boxState.tick -= dt;
      if (boxState.tick <= 0) {
        boxState.tick = 0.11;
        boxState.shownWeapon = BOX_POOL[Math.floor(Math.random() * BOX_POOL.length)];
        sfx.boxTick();
      }
      if (boxState.timer <= 0) {
        boxState.phase = "ready";
        boxState.timer = 7.5;
        // Fun wonder weapon odds (~30%)
        if (Math.random() < 0.3) {
          boxState.shownWeapon = WONDER_POOL[Math.floor(Math.random() * WONDER_POOL.length)];
        }
      }
    } else if (boxState.phase === "ready") {
      boxState.timer -= dt;
      if (boxState.timer <= 0) boxState.phase = "idle";
    }

    // Round & Spawning
    if (roundState === "active") {
      if (zombiesToSpawn > 0) {
        spawnTimer -= dt;
        const maxAlive = Math.min(26, 8 + round * 2);
        if (spawnTimer <= 0 && zombies.length < maxAlive) {
          spawnZombie();
          zombiesToSpawn -= 1;
          spawnTimer = Math.max(0.45, 1.85 - round * 0.14);
        }
      } else if (zombies.length === 0) {
        if (isHoundRound) {
          powerups.push({ x: player.x + rand(-40, 40), y: player.y + rand(-40, 40), type: "maxammo", life: 25, bob: 0 });
          addPopup("FETCH ME... MAX AMMO!", player.x, player.y - 44, "#7cff9b");
        }
        roundState = "intermission";
        roundTimer = 3.2;
      }
    } else {
      roundTimer -= dt;
      if (roundTimer <= 0) startNextRound();
    }

    // Bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      let remove = b.life <= 0 ||
        b.x < PLAYABLE_BOUNDS.minX - 120 || b.x > PLAYABLE_BOUNDS.maxX + 120 ||
        b.y < PLAYABLE_BOUNDS.minY - 120 || b.y > PLAYABLE_BOUNDS.maxY + 120;

      // Hit walls
      if (!remove) {
        for (const w of STATIC_WALLS) {
          if (pointInRect(b.x, b.y, w)) { remove = true; spawnSparks(b.x, b.y, b.color, 4); break; }
        }
      }
      if (!remove) {
        for (const d of DOORS) {
          if (!d.open && pointInRect(b.x, b.y, d)) { remove = true; spawnSparks(b.x, b.y, b.color, 4); break; }
        }
      }

      // Hit zombies
      if (!remove) {
        for (let j = zombies.length - 1; j >= 0; j--) {
          const z = zombies[j];
          if (dist(b.x, b.y, z.x, z.y) <= z.radius + (b.isRay || b.isTesla || b.isCryo ? 9 : 4)) {
            if (b.isTesla) {
              triggerChainLightning(z, b.damage);
            } else if (b.isCryo) {
              // Cryo Cannon splash & freeze
              spawnSparks(b.x, b.y, b.isPap ? "#ff99f5" : "#9bf2ff", 16);
              fxWaves.push({
                x: b.x, y: b.y, angle: 0, halfAngle: Math.PI,
                radius: 14, maxRadius: b.splash, color: b.isPap ? "#ff8af2" : "#8ff5ff",
                life: 0.28, maxLife: 0.28, fullCircle: true,
              });
              for (let k = zombies.length - 1; k >= 0; k--) {
                const zk = zombies[k];
                if (dist(b.x, b.y, zk.x, zk.y) <= b.splash) {
                  zk.freezeTimer = Math.max(zk.freezeTimer || 0, 2.8);
                  damageZombie(k, b.damage, Math.atan2(zk.y - b.y, zk.x - b.x), false);
                }
              }
            } else if (b.splash > 0) {
              // Ray Gun splash damage
              spawnSparks(b.x, b.y, b.isPap ? "#ff66ef" : "#4dff88", 14);
              for (let k = zombies.length - 1; k >= 0; k--) {
                const zk = zombies[k];
                if (dist(b.x, b.y, zk.x, zk.y) <= b.splash) {
                  damageZombie(k, b.damage, Math.atan2(zk.y - b.y, zk.x - b.x), false);
                }
              }
            } else {
              damageZombie(j, b.damage, Math.atan2(b.vy, b.vx), false);
              if (b.aat && aatCooldown <= 0 && zombies[j]) {
                triggerAAT(b.aat, zombies[j], b.x, b.y);
              }
            }
            remove = true;
            break;
          }
        }
      }

      if (remove) bullets.splice(i, 1);
    }

    // Zombies
    for (let i = 0; i < zombies.length; i++) {
      const z = zombies[i];
      if (z.hitFlash > 0) z.hitFlash -= dt;
      if (z.attackCd > 0) z.attackCd -= dt;
      if (z.burnTimer > 0) {
        z.burnTimer -= dt;
        z.hp -= 55 * dt;
        if (Math.random() < 0.28) {
          particles.push({
            x: z.x + rand(-10, 10), y: z.y + rand(-10, 10),
            vx: rand(-20, 20), vy: rand(-55, -25),
            life: 0.22, maxLife: 0.22, size: rand(2.5, 4.5),
            color: Math.random() < 0.5 ? "#ff9933" : "#ff4d24",
          });
        }
        if (z.hp <= 0) {
          addPoints(60, z.x, z.y - 12, true);
          totalKills += 1;
          maybeDropPowerup(z.x, z.y);
          zombies.splice(i, 1);
          i -= 1;
          continue;
        }
      }
      if (z.stunTimer > 0) {
        z.stunTimer -= dt;
        continue;
      }
      if (z.freezeTimer > 0) z.freezeTimer -= dt;
      const moveSpeed = z.freezeTimer > 0 ? z.speed * 0.3 : z.speed;
      z.walkPhase += dt * (moveSpeed / 15);

      const bar = barricades.find((b) => b.id === z.barricadeId);
      let tx = player.x;
      let ty = player.y;

      if (z.state === "toWindow" && bar) {
        tx = bar.winX; ty = bar.winY;
        if (dist(z.x, z.y, tx, ty) < 18) z.state = bar.boards > 0 ? "breaking" : "entering";
      } else if (z.state === "breaking" && bar) {
        z.angle = Math.atan2(bar.inY - z.y, bar.inX - z.x);
        if (bar.boards <= 0) {
          z.state = "entering";
        } else {
          bar.tearTimer += dt;
          if (bar.tearTimer >= 1.15) {
            bar.tearTimer = 0;
            bar.boards -= 1;
            sfx.tear();
            spawnSparks(bar.x + bar.w / 2, bar.y + bar.h / 2, "#8f6239", 6);
          }
        }
        continue;
      } else if (z.state === "entering" && bar) {
        tx = bar.inX; ty = bar.inY;
        if (dist(z.x, z.y, tx, ty) < 18) z.state = "chase";
      } else {
        // Navigate through unlocked doors (BFS shortest path over 4-room loop)
        const zRoom = roomOf(z.x, z.y);
        const pRoom = roomOf(player.x, player.y);
        if (zRoom !== pRoom) {
          const door = getFirstDoorToward(zRoom, pRoom);
          if (door) {
            tx = door.cx;
            ty = door.cy;
          }
        }
      }

      const ang = Math.atan2(ty - z.y, tx - z.x);
      z.angle = ang;
      z.x += Math.cos(ang) * moveSpeed * dt;
      z.y += Math.sin(ang) * moveSpeed * dt;

      if (z.state === "chase") {
        for (const w of STATIC_WALLS) circleRectResolve(z, w);
        for (const d of DOORS) if (!d.open) circleRectResolve(z, d);
        z.x = clamp(z.x, PLAYABLE_BOUNDS.minX + z.radius, PLAYABLE_BOUNDS.maxX - z.radius);
        z.y = clamp(z.y, PLAYABLE_BOUNDS.minY + z.radius, PLAYABLE_BOUNDS.maxY - z.radius);
      }

      // Attack player (Riot Shield absorbs damage first!)
      const dToP = dist(z.x, z.y, player.x, player.y);
      if (dToP < z.radius + player.radius + 5 && z.attackCd <= 0 && player.hitInvuln <= 0) {
        let dmg = 50;
        if (player.shieldHp > 0) {
          const absorbed = Math.min(player.shieldHp, dmg);
          player.shieldHp -= absorbed;
          dmg -= absorbed;
          spawnSparks(player.x, player.y, "#7ce0ff", 10);
          if (player.shieldHp === 0) {
            addPopup("SHIELD BROKEN!", player.x, player.y - 34, "#ff9d75");
          }
        }
        player.hp -= dmg;
        player.regenDelay = 3.2;
        player.hitInvuln = 0.65;
        z.attackCd = 0.9;
        screenShake = 10;
        sfx.hurt();
        if (player.hp <= 0) {
          if (player.perks.qrev) {
            // Quick Revive auto-revive!
            player.perks.qrev = false;
            player.hp = player.maxHp;
            player.hitInvuln = 2.4;
            flashAlpha = 0.65;
            screenShake = 14;
            sfx.revive();
            fxWaves.push({
              x: player.x, y: player.y, angle: 0, halfAngle: Math.PI,
              radius: 20, maxRadius: 230, color: "#4dc9ff",
              life: 0.45, maxLife: 0.45, fullCircle: true,
            });
            for (let k = zombies.length - 1; k >= 0; k--) {
              const zk = zombies[k];
              const d = dist(player.x, player.y, zk.x, zk.y);
              if (d < 220) {
                const ang = Math.atan2(zk.y - player.y, zk.x - player.x);
                zk.x += Math.cos(ang) * 150;
                zk.y += Math.sin(ang) * 150;
                zk.stunTimer = Math.max(zk.stunTimer, 1.8);
                damageZombie(k, 250, ang, false);
              }
            }
            addPopup("QUICK REVIVE!", player.x, player.y - 38, "#4dc9ff");
          } else {
            player.hp = 0;
            endGame();
            return;
          }
        }
      }
    }

    // Zombie separation
    for (let i = 0; i < zombies.length; i++) {
      for (let j = i + 1; j < zombies.length; j++) {
        const a = zombies[i], b = zombies[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const minD = a.radius + b.radius + 2;
        if (d > 0.001 && d < minD) {
          const push = (minD - d) * 0.45;
          const nx = dx / d, ny = dy / d;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
        }
      }
    }

    // Powerups
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.life -= dt;
      p.bob += dt * 4;
      if (dist(player.x, player.y, p.x, p.y) < player.radius + 22) {
        triggerPowerup(p);
        powerups.splice(i, 1);
      } else if (p.life <= 0) {
        powerups.splice(i, 1);
      }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.9;
      p.vy *= 0.9;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // Popups
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y += pop.vy * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    // Lightning Arcs & Shockwaves FX
    for (let i = fxArcs.length - 1; i >= 0; i--) {
      fxArcs[i].life -= dt;
      if (fxArcs[i].life <= 0) fxArcs.splice(i, 1);
    }
    for (let i = fxWaves.length - 1; i >= 0; i--) {
      const w = fxWaves[i];
      w.life -= dt;
      const prog = 1 - Math.max(0, w.life / w.maxLife);
      w.radius = 20 + (w.maxRadius - 20) * prog;
      if (w.life <= 0) fxWaves.splice(i, 1);
    }

    // Camera follows player smoothly
    camera.x += (player.x - camera.x) * Math.min(1, dt * 8);
    camera.y += (player.y - camera.y) * Math.min(1, dt * 8);
  }

  function endGame() {
    mode = "gameover";
    goRoundEl.textContent = `ROUND ${round}`;
    goKillsEl.textContent = String(totalKills);
    goPointsEl.textContent = String(totalPointsEarned);
    gameoverEl.classList.remove("hidden");
  }

  // ---------- Rendering ----------
  function drawFloor() {
    // Exterior dark ground
    ctx.fillStyle = "#0e1116";
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);

    // Draw all rooms (supports any room count!)
    for (const id of ROOM_IDS) {
      const rm = ROOMS[id];
      const open = unlockedRooms.has(id);
      ctx.fillStyle = open ? currentMapDef.floors[id] : currentMapDef.lockedFloor;
      ctx.fillRect(rm.x, rm.y, rm.w, rm.h);

      if (id === "A" && currentMapDef.hasCarpet) {
        // Vertical grand red carpet runner down the tall Foyer wing
        ctx.fillStyle = "#5c1f24";
        ctx.fillRect(rm.x + 120, rm.y + 40, 160, rm.h - 80);
        ctx.strokeStyle = "rgba(232,190,94,0.45)";
        ctx.lineWidth = 3;
        ctx.strokeRect(rm.x + 120, rm.y + 40, 160, rm.h - 80);
      } else if (id === "B" && currentMapDef.hasCarpet && open) {
        // Upper gallery subtle red carpet walkway
        ctx.fillStyle = "rgba(92, 31, 36, 0.55)";
        ctx.fillRect(rm.x + 40, rm.y + rm.h / 2 - 48, rm.w - 80, 96);
      } else if (id === "D" && currentMapDef.hasCarpet && open) {
        // Theater main stage spotlight & velvet curtain
        ctx.fillStyle = "rgba(180, 38, 42, 0.28)";
        ctx.fillRect(rm.x + rm.w - 42, rm.y, 42, rm.h);
        const sg = ctx.createRadialGradient(rm.x + rm.w / 2, rm.y + rm.h / 2, 40, rm.x + rm.w / 2, rm.y + rm.h / 2, 340);
        sg.addColorStop(0, "rgba(255, 226, 150, 0.2)");
        sg.addColorStop(1, "rgba(255, 226, 150, 0)");
        ctx.fillStyle = sg;
        ctx.fillRect(rm.x, rm.y, rm.w, rm.h);
      } else if (id === "B" && !currentMapDef.hasCarpet && open) {
        // Bunker long corridor warning strip
        ctx.fillStyle = "rgba(242, 193, 78, 0.14)";
        ctx.fillRect(rm.x + 20, rm.y + rm.h / 2 - 6, rm.w - 40, 12);
      } else if (id === "D" && !currentMapDef.hasCarpet && open) {
        // Reactor Hall emergency glow ring
        const rg = ctx.createRadialGradient(1320, 850, 30, 1320, 850, 320);
        rg.addColorStop(0, "rgba(75, 210, 255, 0.14)");
        rg.addColorStop(1, "rgba(75, 210, 255, 0)");
        ctx.fillStyle = rg;
        ctx.fillRect(rm.x, rm.y, rm.w, rm.h);
      }

      // Subtle floor grid
      ctx.strokeStyle = open ? "rgba(255,255,255,0.035)" : "rgba(255,255,255,0.015)";
      ctx.lineWidth = 1;
      for (let x = rm.x; x < rm.x + rm.w; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, rm.y); ctx.lineTo(x, rm.y + rm.h); ctx.stroke();
      }
      for (let y = rm.y; y < rm.y + rm.h; y += 64) {
        ctx.beginPath(); ctx.moveTo(rm.x, y); ctx.lineTo(rm.x + rm.w, y); ctx.stroke();
      }

      // Room label
      ctx.fillStyle = open ? "rgba(255,255,255,0.055)" : "rgba(255,255,255,0.025)";
      ctx.font = "900 40px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(currentMapDef.labels[id], rm.x + rm.w / 2, rm.y + rm.h / 2 + 14);
    }

    // Door thresholds
    ctx.fillStyle = "#3a352f";
    for (const d of DOORS) {
      ctx.fillRect(d.x, d.y, d.w, d.h);
    }

    // Blood decals
    for (const d of decals) {
      ctx.fillStyle = `rgba(115, 16, 16, ${d.alpha})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWallsAndBarricades() {
    ctx.fillStyle = "#484d55";
    ctx.strokeStyle = "#181a1e";
    ctx.lineWidth = 3;

    for (const r of OUTER_WALLS.concat(STATIC_WALLS)) {
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
    }

    // Locked Doors (all 4)
    for (const d of DOORS) {
      if (d.open) continue;
      ctx.fillStyle = "#7a2c26";
      ctx.fillRect(d.x, d.y, d.w, d.h);
      ctx.strokeStyle = "#f2c14e";
      ctx.lineWidth = 3;
      ctx.strokeRect(d.x + 2, d.y + 2, d.w - 4, d.h - 4);
      ctx.fillStyle = "#ffd96b";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(d.cost), d.cx, d.cy + 4);
    }

    // Barricades
    for (const b of barricades) {
      ctx.fillStyle = "#16191e";
      ctx.fillRect(b.x, b.y, b.w, b.h);
      for (let i = 0; i < b.boards; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#8a5c32" : "#754b27";
        if (b.horiz) {
          const by = b.y + 4 + i * 7;
          ctx.fillRect(b.x - 4, by, b.w + 8, 5);
        } else {
          const bx = b.x + 4 + i * 7;
          ctx.fillRect(bx, b.y - 4, 5, b.h + 8);
        }
      }
    }
  }

  function drawInteractables() {
    // Wall buys (chalk outline style)
    for (const wb of WALL_BUYS) {
      const def = WEAPON_DEFS[wb.weaponId];
      ctx.save();
      ctx.translate(wb.x, wb.y + wb.ny * 14);
      ctx.strokeStyle = "rgba(255,255,255,0.68)";
      ctx.lineWidth = 2;
      ctx.strokeRect(-26, -8, 52, 16);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText(def.name.split(" ")[0], 0, wb.ny * 20 + 3);
      ctx.fillStyle = "#f2c14e";
      ctx.fillText(`${wb.cost}`, 0, wb.ny * 33 + 3);
      ctx.restore();
    }

    // Perk machines
    for (const pm of PERK_MACHINES) {
      ctx.save();
      ctx.fillStyle = pm.color;
      ctx.shadowColor = pm.color;
      ctx.shadowBlur = player.perks[pm.id] ? 6 : 16;
      ctx.fillRect(pm.x, pm.y, pm.w, pm.h);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#181a1e";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(pm.x, pm.y, pm.w, pm.h);
      ctx.fillStyle = "#fff";
      ctx.font = "900 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(pm.short || pm.id.toUpperCase(), pm.x + pm.w / 2, pm.y + pm.h / 2 + 4);
      ctx.restore();
    }

    // Traps (switches & active gates)
    for (const tr of TRAPS) {
      const isElec = tr.kind === "electric";
      const mainCol = isElec ? "#5be7ff" : "#ff6b35";
      ctx.save();
      // Floor grate / strip
      ctx.fillStyle = tr.active > 0
        ? (isElec ? "rgba(91,231,255,0.45)" : "rgba(255,107,53,0.52)")
        : "rgba(30,34,40,0.65)";
      ctx.fillRect(tr.x, tr.y, tr.w, tr.h);
      ctx.strokeStyle = tr.active > 0 ? mainCol : "rgba(255,255,255,0.22)";
      ctx.lineWidth = tr.active > 0 ? 3 : 1.5;
      ctx.strokeRect(tr.x, tr.y, tr.w, tr.h);
      // Wall switch box
      ctx.fillStyle = tr.active > 0 ? mainCol : tr.cd > 0 ? "#4a4a52" : "#2b323b";
      ctx.shadowColor = tr.active > 0 ? mainCol : "transparent";
      ctx.shadowBlur = tr.active > 0 ? 16 : 0;
      ctx.fillRect(tr.swX - 11, tr.swY - 11, 22, 22);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tr.swX - 11, tr.swY - 11, 22, 22);
      ctx.fillStyle = "#fff";
      ctx.font = "900 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(isElec ? "⚡" : "🔥", tr.swX, tr.swY + 4);
      ctx.restore();
    }

    // Workbench
    ctx.save();
    ctx.fillStyle = "#524334";
    ctx.strokeStyle = "#d9a94b";
    ctx.lineWidth = 2.5;
    ctx.fillRect(WORKBENCH.x, WORKBENCH.y, WORKBENCH.w, WORKBENCH.h);
    ctx.strokeRect(WORKBENCH.x, WORKBENCH.y, WORKBENCH.w, WORKBENCH.h);
    ctx.fillStyle = "#f2c14e";
    ctx.font = "900 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CRAFT", WORKBENCH.x + WORKBENCH.w / 2, WORKBENCH.y + WORKBENCH.h / 2 - 4);
    ctx.fillStyle = "#cfe8ff";
    ctx.font = "bold 9px sans-serif";
    ctx.fillText("作業台", WORKBENCH.x + WORKBENCH.w / 2, WORKBENCH.y + WORKBENCH.h / 2 + 12);
    ctx.restore();

    // Pack-a-Punch Machine
    ctx.save();
    ctx.shadowColor = papUnlocked ? "#ff66ef" : "#3a3a4a";
    ctx.shadowBlur = papUnlocked ? 24 : 4;
    ctx.fillStyle = papUnlocked ? "#5b2a6e" : "#2e2e36";
    ctx.fillRect(PAP_MACHINE.x, PAP_MACHINE.y, PAP_MACHINE.w, PAP_MACHINE.h);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = papUnlocked ? "#ff99f5" : "#6b6b78";
    ctx.lineWidth = 3;
    ctx.strokeRect(PAP_MACHINE.x, PAP_MACHINE.y, PAP_MACHINE.w, PAP_MACHINE.h);
    ctx.fillStyle = papUnlocked ? "#fff" : "#aaa";
    ctx.font = "900 13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("PaP", PAP_MACHINE.x + PAP_MACHINE.w / 2, PAP_MACHINE.y + PAP_MACHINE.h / 2 - 2);
    ctx.font = "bold 9px sans-serif";
    ctx.fillStyle = papUnlocked ? "#ffb8f7" : "#ff8a82";
    ctx.fillText(papUnlocked ? "5000" : `${partsCollected.pap}/2`, PAP_MACHINE.x + PAP_MACHINE.w / 2, PAP_MACHINE.y + PAP_MACHINE.h / 2 + 14);
    ctx.restore();

    // Ground Parts (glowing pulsing pickups)
    const nowSec = performance.now() / 1000;
    for (const part of mapParts) {
      if (part.picked) continue;
      if (!unlockedRooms.has(part.room)) continue;
      const bob = Math.sin(nowSec * 3.5 + part.x * 0.02) * 3.5;
      ctx.save();
      ctx.translate(part.x, part.y + bob);
      ctx.shadowColor = part.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = part.color;
      ctx.beginPath();
      ctx.rect(-10, -10, 20, 20);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#101216";
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, -10, 20, 20);
      ctx.fillStyle = "#101216";
      ctx.font = "900 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(part.kind === "shield" ? "盾" : part.kind === "pap" ? "核" : "氷", 0, 4);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 10px sans-serif";
      ctx.fillText(part.label, 0, -15);
      ctx.restore();
    }

    // Mystery Box
    ctx.save();
    const glow = boxState.phase === "idle" ? 12 : 24;
    ctx.shadowColor = "#ffd452";
    ctx.shadowBlur = glow;
    ctx.fillStyle = "#5c3f26";
    ctx.fillRect(MYSTERY_BOX.x, MYSTERY_BOX.y, MYSTERY_BOX.w, MYSTERY_BOX.h);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#d9a94b";
    ctx.lineWidth = 3;
    ctx.strokeRect(MYSTERY_BOX.x, MYSTERY_BOX.y, MYSTERY_BOX.w, MYSTERY_BOX.h);
    ctx.fillStyle = "#ffe28a";
    ctx.font = "900 18px serif";
    ctx.textAlign = "center";
    if (boxState.phase === "idle") {
      ctx.fillText("? ? ?", MYSTERY_BOX.x + MYSTERY_BOX.w / 2, MYSTERY_BOX.y + 32);
    } else {
      ctx.font = "900 12px monospace";
      ctx.fillStyle = boxState.phase === "ready" ? "#6dff94" : "#fff";
      ctx.fillText(
        WEAPON_DEFS[boxState.shownWeapon].name,
        MYSTERY_BOX.x + MYSTERY_BOX.w / 2,
        MYSTERY_BOX.y + 30
      );
    }
    ctx.restore();
  }

  function drawPowerups() {
    for (const p of powerups) {
      const yOff = Math.sin(p.bob) * 4;
      const color = p.type === "maxammo" ? "#5cff8d"
        : p.type === "instakill" ? "#ff5b5b"
        : p.type === "double" ? "#5ceeff"
        : "#ffd452";
      const label = p.type === "maxammo" ? "AMMO"
        : p.type === "instakill" ? "INSTA"
        : p.type === "double" ? "2X"
        : "NUKE";

      ctx.save();
      ctx.translate(p.x, p.y + yOff);
      ctx.shadowColor = color;
      ctx.shadowBlur = 18;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#101216";
      ctx.font = "900 8px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(label, 0, 3);
      ctx.restore();
    }
  }

  function drawZombies() {
    for (const z of zombies) {
      ctx.save();
      ctx.translate(z.x, z.y);
      ctx.rotate(z.angle);
      const sway = Math.sin(z.walkPhase) * 3;

      // Distinct Hellhound silhouette!
      if (z.kind === "hound") {
        ctx.fillStyle = z.hitFlash > 0 ? "#fff" : "#8f1d18";
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = z.hitFlash > 0 ? "#fff" : "#ff6a2b";
        ctx.beginPath();
        ctx.arc(13, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffe65c";
        ctx.fillRect(16, -3.5, 3, 2.2);
        ctx.fillRect(16, 1.3, 3, 2.2);
      } else {
        // Arms reaching out
        const armW = z.kind === "brute" ? 20 : 16;
        ctx.fillStyle = z.hitFlash > 0 ? "#fff" : z.tint;
        ctx.fillRect(6, -z.radius + 3 + sway, armW, z.kind === "brute" ? 8 : 6);
        ctx.fillRect(6, z.radius - 9 - sway, armW, z.kind === "brute" ? 8 : 6);

        // Shoulders/body
        ctx.fillStyle = z.hitFlash > 0 ? "#ffe0e0" : z.kind === "brute" ? "#292d36" : z.kind === "sprinter" ? "#5c2e1b" : "#3b3835";
        ctx.beginPath();
        ctx.arc(0, 0, z.radius, 0, Math.PI * 2);
        ctx.fill();
        if (z.kind === "brute") {
          ctx.strokeStyle = "#8a92a6";
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Head
        ctx.fillStyle = z.hitFlash > 0 ? "#fff" : z.tint;
        ctx.beginPath();
        ctx.arc(2, 0, z.kind === "brute" ? 13 : 11, 0, Math.PI * 2);
        ctx.fill();

        // Glowing eyes
        ctx.fillStyle = z.stunTimer > 0 ? "#66e8ff" : z.kind === "sprinter" ? "#ff9233" : round >= 5 ? "#ff4e3b" : "#ffe65c";
        ctx.fillRect(9, -4, 3, 2.5);
        ctx.fillRect(9, 1.5, 3, 2.5);
      }

      // Electric stun or frost ring
      if (z.stunTimer > 0) {
        ctx.strokeStyle = "rgba(140, 215, 255, 0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius + 5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (z.burnTimer > 0) {
        ctx.strokeStyle = "rgba(255, 132, 48, 0.9)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
      } else if (z.freezeTimer > 0) {
        ctx.strokeStyle = "rgba(155, 242, 255, 0.9)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, z.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Subtle HP bar when damaged
      if (z.hp < z.maxHp) {
        const w = 28;
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(z.x - w / 2, z.y - 26, w, 4);
        ctx.fillStyle = "#d93f36";
        ctx.fillRect(z.x - w / 2, z.y - 26, w * Math.max(0, z.hp / z.maxHp), 4);
      }
    }
  }

  function drawPlayer() {
    ctx.save();
    ctx.translate(player.x, player.y);

    // Flashlight cone
    ctx.save();
    ctx.rotate(player.angle);
    const grad = ctx.createRadialGradient(10, 0, 12, 160, 0, 290);
    grad.addColorStop(0, "rgba(255, 244, 214, 0.14)");
    grad.addColorStop(1, "rgba(255, 244, 214, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 320, -0.45, 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.rotate(player.angle);

    // Knife swing arc
    if (player.knifeSwing > 0) {
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(8, 0, 44, -0.9, 0.9);
      ctx.stroke();
    }

    // Gun barrel
    const def = currentWeaponDef();
    ctx.fillStyle = def.pap ? "#9c3bd4"
      : def.id === "raygun" ? "#d93636"
      : def.id === "thundergun" ? "#8b9aa8"
      : def.id === "wunderwaffe" ? "#3b8ea5"
      : def.id === "cryo" ? "#8ff5ff"
      : "#22262b";
    ctx.fillRect(10, 4, def.pellets > 1 ? 22 : def.id === "thundergun" ? 28 : def.id === "wunderwaffe" || def.id === "cryo" || def.id === "ak47" || def.id === "mg42" ? 26 : 19, def.id === "thundergun" ? 8 : 6);

    // Muzzle flash
    if (player.muzzleFlash > 0) {
      ctx.fillStyle = def.pap ? "#ff66ef"
        : def.id === "raygun" ? "#5cff8d"
        : def.id === "wunderwaffe" ? "#5be7ff"
        : def.id === "thundergun" ? "#ccefff"
        : def.id === "cryo" ? "#b8f8ff"
        : "#ffe78c";
      ctx.beginPath();
      ctx.arc(34, 7, rand(7, 11), 0, Math.PI * 2);
      ctx.fill();
    }

    // Riot Shield visual arc on player when active
    if (player.shieldHp > 0) {
      ctx.strokeStyle = "#6cd8ff";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, player.radius + 5, Math.PI * 0.62, Math.PI * 1.38);
      ctx.stroke();
    }

    // Body
    ctx.fillStyle = player.hitInvuln > 0 && Math.floor(player.hitInvuln * 18) % 2 === 0 ? "#e85d56" : "#4b6b88";
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();

    // Helmet/Head
    ctx.fillStyle = "#d9b99b";
    ctx.beginPath();
    ctx.arc(2, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#324436";
    ctx.beginPath();
    ctx.arc(-1, 0, 10.5, Math.PI * 0.55, Math.PI * 1.45);
    ctx.fill();

    ctx.restore();
  }

  function drawBulletsAndFX() {
    // Shockwaves (Thundergun / Electric Cherry / Quick Revive)
    for (const w of fxWaves) {
      const alpha = Math.max(0, w.life / w.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.75;
      ctx.strokeStyle = w.color;
      ctx.lineWidth = w.fullCircle ? 6 : 12 * alpha + 3;
      ctx.beginPath();
      if (w.fullCircle) {
        ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      } else {
        ctx.arc(w.x, w.y, w.radius, w.angle - w.halfAngle, w.angle + w.halfAngle);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Lightning Arcs (Wunderwaffe / Electric Cherry)
    for (const arc of fxArcs) {
      const alpha = Math.max(0, arc.life / arc.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowColor = arc.color;
      ctx.shadowBlur = 12;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = arc.width;
      ctx.beginPath();
      arc.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = arc.width + 2.5;
      ctx.globalAlpha = alpha * 0.45;
      ctx.stroke();
      ctx.restore();
    }

    for (const b of bullets) {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.isRay || b.isTesla || b.isCryo || b.isPap ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025);
      ctx.stroke();
    }

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.font = "900 15px sans-serif";
    ctx.textAlign = "center";
    for (const pop of popups) {
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHUD() {
    // Damage vignette
    const hpRatio = player.hp / player.maxHp;
    if (hpRatio < 0.75) {
      const vg = ctx.createRadialGradient(viewW / 2, viewH / 2, viewH * 0.25, viewW / 2, viewH / 2, viewW * 0.65);
      vg.addColorStop(0, "rgba(180,0,0,0)");
      vg.addColorStop(1, `rgba(190,15,15,${(1 - hpRatio) * 0.65})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // Nuke white flash
    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(255,250,230,${flashAlpha})`;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // Top-left: Compact Craft / PaP Parts Checklist
    ctx.fillStyle = "rgba(14,16,20,0.78)";
    ctx.fillRect(18, 16, 206, 86);
    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 1;
    ctx.strokeRect(18, 16, 206, 86);
    ctx.textAlign = "left";
    ctx.font = "bold 11px sans-serif";
    ctx.fillStyle = "#57d1ff";
    const sTxt = shieldCrafted ? `盾: 完成 (耐久 ${Math.ceil(player.shieldHp)})` : partsCollected.shield >= 2 ? "盾: 作業台で作成!" : `盾パーツ: ${partsCollected.shield}/2`;
    ctx.fillText(sTxt, 28, 38);
    ctx.fillStyle = "#ff85f2";
    const pTxt = papUnlocked ? "PaP: 起動済 (5000pt)" : `電源コア: ${partsCollected.pap}/2`;
    ctx.fillText(pTxt, 28, 62);
    ctx.fillStyle = "#9bf2ff";
    const cTxt = cryoCrafted ? "凍結砲: 作成済" : partsCollected.cryo >= 2 ? "凍結砲: 作業台で作成!" : `凍結砲パーツ: ${partsCollected.cryo}/2`;
    ctx.fillText(cTxt, 28, 86);

    // Top-right: 4-Room Minimap
    const mmW = 168;
    const mmH = 108;
    const mmX = viewW - mmW - 18;
    const mmY = 16;
    const mapScaleX = mmW / (PLAYABLE_BOUNDS.maxX - PLAYABLE_BOUNDS.minX);
    const mapScaleY = mmH / (PLAYABLE_BOUNDS.maxY - PLAYABLE_BOUNDS.minY);
    const toMmX = (wx) => mmX + (wx - PLAYABLE_BOUNDS.minX) * mapScaleX;
    const toMmY = (wy) => mmY + (wy - PLAYABLE_BOUNDS.minY) * mapScaleY;

    ctx.fillStyle = "rgba(10,12,16,0.82)";
    ctx.fillRect(mmX - 4, mmY - 4, mmW + 8, mmH + 8);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1;
    ctx.strokeRect(mmX - 4, mmY - 4, mmW + 8, mmH + 8);

    for (const id of ROOM_IDS) {
      const rm = ROOMS[id];
      const open = unlockedRooms.has(id);
      ctx.fillStyle = open ? "rgba(80,86,98,0.65)" : "rgba(28,30,36,0.85)";
      ctx.fillRect(toMmX(rm.x), toMmY(rm.y), rm.w * mapScaleX, rm.h * mapScaleY);
      ctx.strokeStyle = open ? "rgba(255,255,255,0.25)" : "rgba(255,255,255,0.08)";
      ctx.strokeRect(toMmX(rm.x), toMmY(rm.y), rm.w * mapScaleX, rm.h * mapScaleY);
    }
    for (const d of DOORS) {
      if (d.open) continue;
      ctx.fillStyle = "#e04b3e";
      ctx.fillRect(toMmX(d.x) - 1, toMmY(d.y) - 1, Math.max(3, d.w * mapScaleX + 2), Math.max(3, d.h * mapScaleY + 2));
    }
    // POIs
    ctx.fillStyle = "#f2c14e"; // Box
    ctx.fillRect(toMmX(MYSTERY_BOX.x), toMmY(MYSTERY_BOX.y), 5, 4);
    ctx.fillStyle = "#c48a4d"; // Workbench
    ctx.fillRect(toMmX(WORKBENCH.x), toMmY(WORKBENCH.y), 5, 4);
    ctx.fillStyle = papUnlocked ? "#ff66ef" : "#7c478a"; // PaP
    ctx.fillRect(toMmX(PAP_MACHINE.x), toMmY(PAP_MACHINE.y), 5, 5);
    // Unpicked parts in unlocked rooms
    for (const part of mapParts) {
      if (part.picked || !unlockedRooms.has(part.room)) continue;
      ctx.fillStyle = part.color;
      ctx.fillRect(toMmX(part.x) - 2, toMmY(part.y) - 2, 4, 4);
    }
    // Zombies
    ctx.fillStyle = "#ff4e3b";
    for (const z of zombies) {
      ctx.fillRect(toMmX(z.x) - 1.5, toMmY(z.y) - 1.5, 3, 3);
    }
    // Player
    ctx.fillStyle = "#5cff8d";
    ctx.beginPath();
    ctx.arc(toMmX(player.x), toMmY(player.y), 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Top-center active buffs & combo
    let bx = viewW / 2;
    const activeBuffs = [];
    if (isHoundRound && roundState === "active") activeBuffs.push({ label: "HELLHOUND ROUND", color: "#ff5c42" });
    if (buffs.instakill > 0) activeBuffs.push({ label: `INSTA-KILL  ${Math.ceil(buffs.instakill)}s`, color: "#ff6666" });
    if (buffs.doublePoints > 0) activeBuffs.push({ label: `DOUBLE POINTS  ${Math.ceil(buffs.doublePoints)}s`, color: "#66f2ff" });
    if (comboCount >= 3) activeBuffs.push({ label: `COMBO x${comboCount}!`, color: "#ffe066" });
    if (roundState === "intermission") activeBuffs.push({ label: `NEXT ROUND IN ${Math.ceil(roundTimer)}...`, color: "#ffd86b" });
    activeBuffs.forEach((bf, i) => {
      ctx.fillStyle = "rgba(12,14,18,0.78)";
      ctx.fillRect(bx - 105, 16 + i * 32, 210, 26);
      ctx.fillStyle = bf.color;
      ctx.font = "900 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(bf.label, bx, 34 + i * 32);
    });

    // Bottom-left: Round counter & Points & Perks
    ctx.save();
    if (round <= 5) {
      ctx.strokeStyle = "#d92f29";
      ctx.shadowColor = "#ff3b30";
      ctx.shadowBlur = 10;
      ctx.lineWidth = 7;
      for (let i = 0; i < round; i++) {
        const tx = 36 + i * 16;
        ctx.beginPath();
        ctx.moveTo(tx, viewH - 72);
        ctx.lineTo(tx - 4, viewH - 22);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#e0362f";
      ctx.shadowColor = "#ff3b30";
      ctx.shadowBlur = 12;
      ctx.font = "900 54px serif";
      ctx.textAlign = "left";
      ctx.fillText(String(round), 28, viewH - 26);
    }
    ctx.restore();

    // Points box
    ctx.fillStyle = "rgba(16,18,22,0.82)";
    ctx.fillRect(28, viewH - 122, 132, 34);
    ctx.strokeStyle = "rgba(243,196,77,0.5)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(28, viewH - 122, 132, 34);
    ctx.fillStyle = "#f7d458";
    ctx.font = "900 22px monospace";
    ctx.textAlign = "left";
    ctx.fillText(String(player.points), 38, viewH - 97);

    // HP & Shield bar
    ctx.fillStyle = "rgba(16,18,22,0.75)";
    ctx.fillRect(172, viewH - 114, 128, 12);
    ctx.fillStyle = player.hp > player.maxHp * 0.4 ? "#56d468" : "#e3463d";
    ctx.fillRect(172, viewH - 114, 128 * (player.hp / player.maxHp), 12);
    ctx.fillStyle = "#ddd";
    ctx.font = "bold 10px monospace";
    ctx.fillText(`HP ${Math.ceil(player.hp)}/${player.maxHp}`, 172, viewH - 120);
    if (shieldCrafted) {
      ctx.fillStyle = "rgba(16,18,22,0.75)";
      ctx.fillRect(310, viewH - 114, 92, 12);
      ctx.fillStyle = "#57d1ff";
      ctx.fillRect(310, viewH - 114, 92 * (player.shieldHp / player.maxShieldHp), 12);
      ctx.fillStyle = "#8ee3ff";
      ctx.fillText(`SHIELD ${Math.ceil(player.shieldHp)}`, 310, viewH - 120);
    }

    // Perk icons
    const ownedPerks = PERK_MACHINES.filter((p) => player.perks[p.id]);
    ownedPerks.forEach((p, idx) => {
      const px = 172 + idx * 34;
      const py = viewH - 90;
      ctx.fillStyle = p.color;
      ctx.fillRect(px, py, 28, 26);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px, py, 28, 26);
      ctx.fillStyle = "#111";
      ctx.font = "900 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(p.short || p.id[0].toUpperCase(), px + 14, py + 17);
    });

    // Bottom-right: Weapon & Ammo
    const inst = currentWeaponInst();
    const def = currentWeaponDef();
    ctx.fillStyle = "rgba(16,18,22,0.78)";
    ctx.fillRect(viewW - 248, viewH - 98, 224, 74);
    ctx.textAlign = "right";
    ctx.fillStyle = def.pap ? "#ff99f5" : "#f2efe9";
    ctx.font = "900 15px monospace";
    ctx.fillText(def.name, viewW - 38, viewH - 72);
    if (def.aat) {
      const aat = AAT_DEFS[def.aat];
      ctx.fillStyle = aatCooldown > 0 ? "rgba(200,200,210,0.5)" : aat.color;
      ctx.font = "bold 11px sans-serif";
      ctx.fillText(aatCooldown > 0 ? `${aat.name} (${aatCooldown.toFixed(1)}s)` : `${aat.name} READY`, viewW - 38, viewH - 54);
    }
    ctx.fillStyle = inst.mag <= Math.max(2, Math.floor(def.magSize * 0.25)) ? "#ff685e" : "#ffe07d";
    ctx.font = "900 32px monospace";
    ctx.fillText(`${inst.mag} / ${inst.reserve}`, viewW - 38, viewH - 28);

    // Slot indicators (supports Mule Kick 3rd slot!)
    if (player.weapons.length > 1) {
      ctx.textAlign = "right";
      ctx.font = "bold 11px monospace";
      let offsetY = 108;
      for (let s = player.weapons.length - 1; s >= 0; s--) {
        if (s === player.slot) continue;
        const w = player.weapons[s];
        ctx.fillStyle = w.pap ? "#ff99f5" : "rgba(255,255,255,0.58)";
        ctx.fillText(`[${s + 1}] ${getWeaponStats(w).name}`, viewW - 30, viewH - offsetY);
        offsetY += 15;
      }
    }

    // Center-bottom interact prompt
    if (activePrompt) {
      ctx.font = "bold 15px sans-serif";
      const tw = ctx.measureText(activePrompt.label).width + 32;
      ctx.fillStyle = "rgba(12,14,18,0.88)";
      ctx.fillRect(viewW / 2 - tw / 2, viewH - 148, tw, 36);
      ctx.strokeStyle = activePrompt.canAfford ? "#f2c14e" : "#d94338";
      ctx.lineWidth = 2;
      ctx.strokeRect(viewW / 2 - tw / 2, viewH - 148, tw, 36);
      ctx.fillStyle = activePrompt.canAfford ? "#fff" : "#ff8a82";
      ctx.textAlign = "center";
      ctx.fillText(activePrompt.label, viewW / 2, viewH - 125);
    }

    // Reload ring near crosshair
    if (player.reloading) {
      const prog = 1 - player.reloadTimer / player.reloadDuration;
      ctx.strokeStyle = "rgba(255,255,255,0.2)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(mouse.sx, mouse.sy, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ffd45c";
      ctx.beginPath();
      ctx.arc(mouse.sx, mouse.sy, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
      ctx.stroke();
    }

    // Hit marker
    if (hitMarkerTimer > 0) {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2.5;
      const s = 6, e = 13;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(mouse.sx + dx * s, mouse.sy + dy * s);
        ctx.lineTo(mouse.sx + dx * e, mouse.sy + dy * e);
        ctx.stroke();
      });
    }
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#0d0f13";
    ctx.fillRect(0, 0, viewW, viewH);

    if (mode === "title") {
      // Atmospheric background preview
      ctx.save();
      const sp = currentMapDef ? currentMapDef.playerSpawn : { x: 400, y: 450 };
      ctx.translate(viewW / 2 - sp.x, viewH / 2 - sp.y);
      drawFloor();
      drawWallsAndBarricades();
      drawInteractables();
      ctx.restore();
      return;
    }

    const sx = screenShake > 0 ? rand(-screenShake, screenShake) : 0;
    const sy = screenShake > 0 ? rand(-screenShake, screenShake) : 0;

    ctx.save();
    ctx.translate(viewW / 2 - camera.x + sx, viewH / 2 - camera.y + sy);
    drawFloor();
    drawWallsAndBarricades();
    drawInteractables();
    drawPowerups();
    drawZombies();
    drawPlayer();
    drawBulletsAndFX();
    ctx.restore();

    drawHUD();
  }

  function loop(ts) {
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    update(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
  }

  // ---------- Events ----------
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", (e) => {
    keys.add(e.code);
    if (mode !== "playing") return;
    if (e.code === "KeyR") startReload();
    if (e.code === "KeyF" || e.code === "KeyV") doKnife();
    if (e.code === "KeyE" && !e.repeat) handleInteractPress();
    if (e.code === "Digit1") switchWeapon(0);
    if (e.code === "Digit2") switchWeapon(1);
    if (e.code === "Digit3") switchWeapon(2);
    if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));

  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.sx = e.clientX - rect.left;
    mouse.sy = e.clientY - rect.top;
  });
  canvas.addEventListener("mousedown", (e) => {
    ensureAudio();
    if (mode !== "playing") return;
    if (e.button === 0) {
      mouse.down = true;
      fireWeapon();
    } else if (e.button === 2) {
      doKnife();
    }
  });
  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) mouse.down = false;
  });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("wheel", (e) => {
    if (mode === "playing" && player.weapons.length > 1) {
      const dir = e.deltaY >= 0 ? 1 : -1;
      const next = (player.slot + dir + player.weapons.length) % player.weapons.length;
      switchWeapon(next);
    }
  });

  function startPlay() {
    ensureAudio();
    overlayEl.classList.add("hidden");
    gameoverEl.classList.add("hidden");
    resetGame();
    mode = "playing";
  }

  startBtn.addEventListener("click", startPlay);
  restartBtn.addEventListener("click", startPlay);
  menuBtn.addEventListener("click", () => {
    gameoverEl.classList.add("hidden");
    overlayEl.classList.remove("hidden");
    mode = "title";
    resetGame();
  });
  mapButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      mapButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedMapId = btn.dataset.map || "bunker";
      resetGame();
    });
  });

  applyMap(selectedMapId);
  resize();
  resetGame();
  mode = "title";
  rafId = requestAnimationFrame(loop);
})();
