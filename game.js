import { PoseLandmarker, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs";

import { SVG_STRINGS, toDataUri, loadIconImages } from "./assets/icons.js";

const GAME_DURATION = 60;
const FEVER_THRESHOLD = 15; // 마지막 15초 피버 타임
const iconImages = loadIconImages();

const LEVELS = {
  1: { name: "입문", target: 250, speedMult: 0.85, spawnBase: 1.0, bombChance: 0.0, megaChance: 0.0, desc: "LV.1 입문 · 폭탄 없음 · 목표 250점" },
  2: { name: "초급", target: 400, speedMult: 1.0, spawnBase: 0.85, bombChance: 0.06, megaChance: 0.0, desc: "LV.2 초급 · 속도 업 · 목표 400점" },
  3: { name: "중급", target: 550, speedMult: 1.18, spawnBase: 0.74, bombChance: 0.13, megaChance: 0.06, desc: "LV.3 중급 · 폭탄 & 왕방울 등장 · 목표 550점" },
  4: { name: "고급", target: 750, speedMult: 1.35, spawnBase: 0.62, bombChance: 0.16, megaChance: 0.1, desc: "LV.4 고급 · 빠른 템포 · 목표 750점" },
  5: { name: "마스터", target: 1000, speedMult: 1.55, spawnBase: 0.5, bombChance: 0.2, megaChance: 0.13, desc: "LV.5 마스터 · 극한의 속도 · 목표 1,000점" },
};

// 시작 화면 가이드 아이콘 채우기
document.querySelectorAll("img[data-icon]").forEach((img) => {
  const key = img.dataset.icon;
  if (SVG_STRINGS[key]) img.src = toDataUri(SVG_STRINGS[key]);
});

// DOM 요소
const video = document.getElementById("webcam");
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const hudEl = document.getElementById("hud");
const scoreLabel1 = document.getElementById("score-label-1");
const scoreEl = document.getElementById("score-val");
const score2El = document.getElementById("score2-val");
const p2Card = document.getElementById("p2-card");
const comboCard = document.getElementById("combo-card");
const comboEl = document.getElementById("combo-val");
const timerEl = document.getElementById("timer-val");
const timerBarFill = document.getElementById("timer-bar-fill");
const phaseBadge = document.getElementById("phase-badge");
const levelBadge = document.getElementById("level-badge");
const levelDescEl = document.getElementById("level-desc");
const lvlButtons = document.querySelectorAll(".lvl-btn");
const pmodeButtons = document.querySelectorAll(".pmode-btn");
const pmodeDescEl = document.getElementById("pmode-desc");
const feverBorder = document.getElementById("fever-border");
const countdownOverlay = document.getElementById("countdown-overlay");
const countdownText = document.getElementById("countdown-text");
const reactionStickerEl = document.getElementById("reaction-sticker");
const reactionImgEl = document.getElementById("reaction-img");
const resultStickerEl = document.getElementById("result-sticker");

const STICKERS = {
  sad: "assets/stickers/cat_sad.png",
  angry: "assets/stickers/cat_angry.png",
  great: "assets/stickers/cat_great.png",
  record: "assets/stickers/cat_record.jpg",
};

const STICKER_SPOTS = [
  { left: "12%", top: "24%" },
  { left: "88%", top: "24%" },
  { left: "11%", top: "52%" },
  { left: "89%", top: "52%" },
  { left: "13%", top: "78%" },
  { left: "87%", top: "78%" },
];

let lastSpotIdx = -1;
let stickerTimer = null;
function showReactionSticker(key, durationMs = 1150) {
  if (!reactionStickerEl || !reactionImgEl || !STICKERS[key]) return;
  reactionImgEl.src = STICKERS[key];

  // 직전과 다른 랜덤 위치 + 살짝 기울기 적용
  let idx = Math.floor(Math.random() * STICKER_SPOTS.length);
  if (idx === lastSpotIdx) idx = (idx + 1) % STICKER_SPOTS.length;
  lastSpotIdx = idx;

  const spot = STICKER_SPOTS[idx];
  const rot = (Math.random() * 22 - 11).toFixed(1) + "deg";
  reactionStickerEl.style.left = spot.left;
  reactionStickerEl.style.top = spot.top;
  reactionStickerEl.style.setProperty("--rot", rot);

  reactionStickerEl.classList.remove("hidden");
  reactionStickerEl.style.animation = "none";
  void reactionStickerEl.offsetWidth; // 애니메이션 재시작
  reactionStickerEl.style.animation = "";

  if (stickerTimer) clearTimeout(stickerTimer);
  stickerTimer = setTimeout(() => {
    reactionStickerEl.classList.add("hidden");
  }, durationMs);
}

const startScreen = document.getElementById("start-screen");
const resultScreen = document.getElementById("result-screen");
const statusMsg = document.getElementById("status-msg");

const btnStartCam = document.getElementById("btn-start-cam");
const btnStartMouse = document.getElementById("btn-start-mouse");
const btnMirrorStart = document.getElementById("btn-mirror-start");
const btnMirrorHud = document.getElementById("btn-mirror-hud");
const btnBgmStart = document.getElementById("btn-bgm-start");
const btnBgmHud = document.getElementById("btn-bgm-hud");
const btnOpenCustom = document.getElementById("btn-open-custom");
const btnCloseCustom = document.getElementById("btn-close-custom");
const btnSaveCustom = document.getElementById("btn-save-custom");
const customModal = document.getElementById("custom-modal");
const uploadHandInput = document.getElementById("upload-hand");
const uploadFootInput = document.getElementById("upload-foot");
const btnResetImages = document.getElementById("btn-reset-images");
const uploadStatusEl = document.getElementById("upload-status");
const btnNextLevel = document.getElementById("btn-next-level");
const btnRestart = document.getElementById("btn-restart");
const btnHome = document.getElementById("btn-home");

// 비눗방울 커스텀 설정
const SIZE_MULTIPLIERS = { small: 0.78, normal: 1.0, large: 1.28 };
const THEMES = {
  rainbow: { handRgb: "45, 212, 191", handRim: "#5eead4", footRgb: "251, 146, 60", footRim: "#fdba74", irid: true },
  neon: { handRgb: "0, 255, 240", handRim: "#00fff0", footRgb: "255, 0, 170", footRim: "#ff4ecd", irid: false },
  pastel: { handRgb: "167, 243, 208", handRim: "#a7f3d0", footRgb: "253, 186, 116", footRim: "#fed7aa", irid: true },
  luxury: { handRgb: "250, 204, 21", handRim: "#fef08a", footRgb: "244, 114, 182", footRim: "#fbcfe8", irid: false },
};

const customConfig = {
  theme: "rainbow",
  size: "normal",
  iconPack: "default",
  handImg: null,
  footImg: null,
};

function getLimbIconKey(type) {
  if (type !== "hand" && type !== "foot") return type;
  if (customConfig.iconPack === "default") return type;
  return `${type}_${customConfig.iconPack}`;
}

function refreshGuideIcons() {
  const handEl = document.querySelector('img[data-icon="hand"]');
  const footEl = document.querySelector('img[data-icon="foot"]');
  if (handEl) {
    handEl.src = customConfig.handImg ? customConfig.handImg.src : toDataUri(SVG_STRINGS[getLimbIconKey("hand")]);
  }
  if (footEl) {
    footEl.src = customConfig.footImg ? customConfig.footImg.src : toDataUri(SVG_STRINGS[getLimbIconKey("foot")]);
  }
}

// 커스텀 모달 UI 바인딩
btnOpenCustom?.addEventListener("click", () => customModal.classList.remove("hidden"));
btnCloseCustom?.addEventListener("click", () => customModal.classList.add("hidden"));
btnSaveCustom?.addEventListener("click", () => customModal.classList.add("hidden"));

document.querySelectorAll(".chip-row").forEach((row) => {
  const group = row.dataset.group;
  row.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      row.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      customConfig[group] = chip.dataset.val;
      if (group === "iconPack") refreshGuideIcons();
    });
  });
});

function handleImageUpload(file, targetKey) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      customConfig[targetKey] = img;
      refreshGuideIcons();
      const hText = customConfig.handImg ? "손 이미지 적용됨" : "기본 손";
      const fText = customConfig.footImg ? "발 이미지 적용됨" : "기본 발";
      uploadStatusEl.textContent = `✅ ${hText} / ${fText}`;
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

uploadHandInput?.addEventListener("change", (e) => handleImageUpload(e.target.files?.[0], "handImg"));
uploadFootInput?.addEventListener("change", (e) => handleImageUpload(e.target.files?.[0], "footImg"));
btnResetImages?.addEventListener("click", () => {
  customConfig.handImg = null;
  customConfig.footImg = null;
  if (uploadHandInput) uploadHandInput.value = "";
  if (uploadFootInput) uploadFootInput.value = "";
  refreshGuideIcons();
  uploadStatusEl.textContent = "업로드된 이미지 없음 (선택 사항)";
});

// Web Audio API 효과음
class SoundFX {
  constructor() {
    this.ctx = null;
  }
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }
  playPop(combo = 1, isFoot = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const baseFreq = isFoot ? 260 : 340;
    const freq = Math.min(baseFreq * Math.pow(1.06, Math.min(combo, 14)), 1100);

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.65, now + 0.09);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }
  playBounce() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.14);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }
  playGold() {
    if (!this.ctx) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const now = this.ctx.currentTime + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    });
  }
  playBomb() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.28);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.31);
  }
  playFever() {
    if (!this.ctx) return;
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      const now = this.ctx.currentTime + i * 0.07;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    });
  }
  playCountdown(isGo = false) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isGo ? "triangle" : "sine";
    osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
    if (isGo) osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.14);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.28 : 0.16));
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + (isGo ? 0.3 : 0.18));
  }
}

const sfx = new SoundFX();

// BGM 플레이어 (일반: 2곡 랜덤 번갈아 재생 / 대결 모드: battle.mp3)
const BGM_TRACKS = ["assets/bgm/bgm1.mp3", "assets/bgm/bgm2.mp3"];
const BATTLE_BGM = "assets/bgm/battle.mp3";
const bgmAudio = new Audio();
bgmAudio.volume = 0.38;
let bgmEnabled = true;
let bgmContext = "normal"; // "normal" | "battle"
let currentBgmIdx = Math.floor(Math.random() * BGM_TRACKS.length);
let bgmStarted = false;

function playNextBgm(forceNext = false) {
  if (!bgmEnabled) return;
  if (bgmContext === "battle") {
    if (!bgmAudio.src.endsWith(BATTLE_BGM)) {
      bgmAudio.src = BATTLE_BGM;
    }
    bgmAudio.loop = true;
  } else {
    bgmAudio.loop = false;
    if (forceNext || !bgmAudio.src || bgmAudio.src.endsWith(BATTLE_BGM)) {
      if (BGM_TRACKS.length > 1) {
        let nextIdx = Math.floor(Math.random() * BGM_TRACKS.length);
        if (nextIdx === currentBgmIdx) {
          nextIdx = (currentBgmIdx + 1) % BGM_TRACKS.length;
        }
        currentBgmIdx = nextIdx;
      }
      bgmAudio.src = BGM_TRACKS[currentBgmIdx];
    }
  }
  bgmAudio.play().then(() => {
    bgmStarted = true;
  }).catch(() => {
    // 브라우저 자동재생 정책으로 차단된 경우 첫 클릭 시 재생됨
  });
}

function setBgmContext(ctxMode) {
  const changed = bgmContext !== ctxMode;
  bgmContext = ctxMode;
  if (bgmEnabled && (changed || bgmAudio.paused)) {
    playNextBgm(changed);
  }
}

bgmAudio.addEventListener("ended", () => {
  if (bgmContext === "normal") playNextBgm(true);
});

function toggleBgm() {
  bgmEnabled = !bgmEnabled;
  if (btnBgmStart) btnBgmStart.textContent = `🔊 BGM: ${bgmEnabled ? "ON" : "OFF"}`;
  if (btnBgmHud) {
    btnBgmHud.textContent = bgmEnabled ? "🔊 BGM ON" : "🔇 BGM OFF";
    btnBgmHud.classList.toggle("off", !bgmEnabled);
  }
  if (bgmEnabled) {
    playNextBgm(false);
  } else {
    bgmAudio.pause();
  }
}

btnBgmStart?.addEventListener("click", toggleBgm);
btnBgmHud?.addEventListener("click", toggleBgm);

// 페이지 첫 클릭/터치 시 BGM 자동 시작
const unlockBgmOnce = () => {
  if (bgmEnabled && !bgmStarted) {
    playNextBgm(false);
  }
  window.removeEventListener("pointerdown", unlockBgmOnce);
  window.removeEventListener("keydown", unlockBgmOnce);
};
window.addEventListener("pointerdown", unlockBgmOnce);
window.addEventListener("keydown", unlockBgmOnce);
playNextBgm(false);

// 상태
let poseLandmarker = null;
let mode = "webcam"; // "webcam" | "mouse"
let isMirrored = true;
let stream = null;

function toggleMirror() {
  isMirrored = !isMirrored;
  if (btnMirrorStart) btnMirrorStart.textContent = `🪞 좌우 반전: ${isMirrored ? "ON" : "OFF"}`;
  if (btnMirrorHud) {
    btnMirrorHud.textContent = `🪞 반전 ${isMirrored ? "ON" : "OFF"}`;
    btnMirrorHud.classList.toggle("off", !isMirrored);
  }
}
btnMirrorStart?.addEventListener("click", toggleMirror);
btnMirrorHud?.addEventListener("click", toggleMirror);
let running = false;
let animId = null;

let playerMode = "1p"; // "1p" | "coop" | "battle"
const PMODE_DESCS = {
  "1p": "혼자서 60초 최고 점수 도전!",
  coop: "둘이 힘을 합쳐 목표 점수에 도전! (협동)",
  battle: "왼쪽(1P) vs 오른쪽(2P) 실시간 점수 대결!",
};

pmodeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    playerMode = btn.dataset.pmode;
    pmodeDescEl.textContent = PMODE_DESCS[playerMode];
    pmodeButtons.forEach((b) => b.classList.toggle("active", b.dataset.pmode === playerMode));
  });
});

let currentLevel = 1;
const clearedLevels = new Set();

function selectLevel(lvl) {
  currentLevel = lvl;
  const cfg = LEVELS[lvl];
  levelDescEl.textContent = cfg.desc;
  lvlButtons.forEach((btn) => {
    const bLvl = Number(btn.dataset.level);
    btn.classList.toggle("active", bLvl === lvl);
    btn.classList.toggle("cleared", clearedLevels.has(bLvl));
  });
}

lvlButtons.forEach((btn) => {
  btn.addEventListener("click", () => selectLevel(Number(btn.dataset.level)));
});
selectLevel(1);

let timeLeft = GAME_DURATION;
let countdownLeft = 0; // 3 -> 2 -> 1 -> 0 (0.6초간 "게임 시작!" 후 플레이)
let lastCountStep = -1;
let score = 0;
let score2 = 0;
let combo = 0;
let combo2 = 0;
let maxCombo = 0;
let handPopped = 0;
let footPopped = 0;
let feverTriggered = false;
let shakeTime = 0;

let lastFrameTime = 0;
let spawnTimer = 0;

let bubbles = [];
let particles = [];
let popRings = [];
let floatingTexts = [];

// 트래킹 포인트: { x, y, type: "hand" | "foot", radius }
let activePointers = [];
let mouseState = { x: -100, y: -100, isFoot: false };

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// 마우스/터치 체험 모드 이벤트 (Shift 키 또는 우클릭 = 발, 기본 = 손)
window.addEventListener("mousemove", (e) => {
  mouseState.x = e.clientX;
  mouseState.y = e.clientY;
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Shift") mouseState.isFoot = true;
});
window.addEventListener("keyup", (e) => {
  if (e.key === "Shift") mouseState.isFoot = false;
});
window.addEventListener("mousedown", (e) => {
  if (e.button === 2) mouseState.isFoot = true;
});
window.addEventListener("mouseup", (e) => {
  if (e.button === 2) mouseState.isFoot = false;
});
window.addEventListener("contextmenu", (e) => {
  if (mode === "mouse" && running) e.preventDefault();
});

let currentNumPoses = 1;
async function initPoseLandmarker() {
  const neededPoses = playerMode === "1p" ? 1 : 2;
  if (poseLandmarker) {
    if (currentNumPoses !== neededPoses) {
      currentNumPoses = neededPoses;
      try {
        await poseLandmarker.setOptions({ numPoses: neededPoses });
      } catch {
        poseLandmarker.close?.();
        poseLandmarker = null;
      }
    }
    if (poseLandmarker) return poseLandmarker;
  }

  currentNumPoses = neededPoses;
  statusMsg.textContent = "AI 포즈 인식 모델을 불러오는 중입니다...";
  const { PoseLandmarker, FilesetResolver } = await import(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs"
  );
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  );
  poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    numPoses: neededPoses,
  });
  return poseLandmarker;
}

async function startWebcam() {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("이 브라우저는 웹캠을 지원하지 않습니다.");
  }
  stream = await navigator.mediaDevices.getUserMedia({
    video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
    audio: false,
  });
  video.srcObject = stream;
  await new Promise((resolve) => {
    video.onloadedmetadata = () => {
      video.play();
      resolve();
    };
  });
}

function stopWebcam() {
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
}

function startGame(selectedMode) {
  mode = selectedMode;
  sfx.init();
  setBgmContext(playerMode === "battle" ? "battle" : "normal");

  timeLeft = GAME_DURATION;
  countdownLeft = 3.5;
  lastCountStep = -1;
  score = 0;
  score2 = 0;
  combo = 0;
  combo2 = 0;
  maxCombo = 0;
  handPopped = 0;
  footPopped = 0;
  feverTriggered = false;
  shakeTime = 0;
  spawnTimer = 0;
  bubbles = [];
  particles = [];
  popRings = [];
  floatingTexts = [];

  startScreen.classList.add("hidden");
  resultScreen.classList.add("hidden");
  hudEl.classList.remove("hidden");
  feverBorder.classList.add("hidden");
  reactionStickerEl?.classList.add("hidden");
  phaseBadge.classList.remove("fever");
  timerBarFill.classList.remove("fever");
  levelBadge.textContent = `LV.${currentLevel} ${LEVELS[currentLevel].name}`;

  if (playerMode === "battle") {
    scoreLabel1.textContent = "1P SCORE";
    p2Card.classList.remove("hidden");
    comboCard.classList.add("hidden");
  } else {
    scoreLabel1.textContent = playerMode === "coop" ? "CO-OP SCORE" : "SCORE";
    p2Card.classList.add("hidden");
    comboCard.classList.remove("hidden");
  }

  updateHUD();
  running = true;
  lastFrameTime = performance.now();
  if (animId) cancelAnimationFrame(animId);
  animId = requestAnimationFrame(gameLoop);
}

btnStartCam.addEventListener("click", async () => {
  try {
    btnStartCam.disabled = true;
    await initPoseLandmarker();
    statusMsg.textContent = "웹캠을 연결하는 중입니다...";
    await startWebcam();
    statusMsg.textContent = "";
    startGame("webcam");
  } catch (err) {
    console.error(err);
    statusMsg.textContent =
      "웹캠을 열 수 없습니다. 카메라 권한을 허용하거나 '마우스로 체험하기'를 눌러주세요.";
  } finally {
    btnStartCam.disabled = false;
  }
});

btnStartMouse.addEventListener("click", () => {
  statusMsg.textContent = "";
  startGame("mouse");
});

btnRestart.addEventListener("click", () => {
  startGame(mode);
});

btnNextLevel.addEventListener("click", () => {
  if (currentLevel < 5) {
    selectLevel(currentLevel + 1);
    startGame(mode);
  }
});

btnHome.addEventListener("click", () => {
  running = false;
  if (animId) cancelAnimationFrame(animId);
  stopWebcam();
  hudEl.classList.add("hidden");
  resultScreen.classList.add("hidden");
  selectLevel(currentLevel);
  setBgmContext("normal");
  startScreen.classList.remove("hidden");
});

// 방울 생성 로직 (모든 방울이 아래에서 위로 둥실둥실 올라옴)
function spawnBubble() {
  const w = canvas.width;
  const h = canvas.height;
  const elapsed = GAME_DURATION - timeLeft;
  const isFever = timeLeft <= FEVER_THRESHOLD;
  const lvlCfg = LEVELS[currentLevel];
  const spd = lvlCfg.speedMult;
  const sz = SIZE_MULTIPLIERS[customConfig.size] || 1.0;

  // 피버 타임: 아래에서 손·발 방울이 시원하게 솟구쳐 올라옴
  if (isFever) {
    const isHand = Math.random() < 0.6;
    const r = (isHand ? 54 + Math.random() * 14 : 58 + Math.random() * 14) * sz;
    bubbles.push({
      type: isHand ? "hand" : "foot",
      x: 90 + Math.random() * (w - 180),
      y: h + r,
      vx: (Math.random() - 0.5) * 60,
      vy: -(isHand ? 230 + Math.random() * 120 : 120 + Math.random() * 60) * Math.min(spd, 1.25),
      gravity: 0,
      swayAmp: 35 + Math.random() * 35,
      radius: r,
      hp: 1,
      maxHp: 1,
      bounceCooldown: 0,
      life: 10,
      wobble: Math.random() * Math.PI * 2,
    });
    return;
  }

  // 레벨별 확률 테이블
  const roll = Math.random();
  const bombLimit = elapsed > 8 ? lvlCfg.bombChance : 0;
  const goldLimit = bombLimit + 0.08;
  const megaLimit = goldLimit + (elapsed > 12 ? lvlCfg.megaChance : 0);

  let type = "hand";
  if (roll < bombLimit) {
    type = "bomb";
  } else if (roll < goldLimit) {
    type = "gold";
  } else if (roll < megaLimit) {
    type = "mega";
  } else if (roll < megaLimit + (1 - megaLimit) * 0.54) {
    type = "hand";
  } else {
    type = "foot";
  }

  const spawnX = 90 + Math.random() * Math.max(120, w - 180);

  if (type === "hand") {
    const r = (56 + Math.random() * 14) * sz;
    bubbles.push({
      type: "hand",
      x: spawnX,
      y: h + r,
      vx: (Math.random() - 0.5) * 40,
      vy: -(165 + Math.random() * 90 + elapsed * 1.1) * spd,
      gravity: 0,
      swayAmp: 35 + Math.random() * 30,
      radius: r,
      hp: 1,
      maxHp: 1,
      bounceCooldown: 0,
      life: 12,
      wobble: Math.random() * Math.PI * 2,
    });
  } else if (type === "foot") {
    const r = (60 + Math.random() * 14) * sz;
    bubbles.push({
      type: "foot",
      x: spawnX,
      y: h + r,
      vx: (Math.random() - 0.5) * 35,
      vy: -(95 + Math.random() * 45) * spd, // 발로 차기 편하게 천천히 올라옴
      gravity: 0,
      swayAmp: 25 + Math.random() * 25,
      radius: r,
      hp: 1,
      maxHp: 1,
      bounceCooldown: 0,
      life: 14,
      wobble: Math.random() * Math.PI * 2,
    });
  } else if (type === "gold") {
    const r = 48 * sz;
    bubbles.push({
      type: "gold",
      x: spawnX,
      y: h + r,
      vx: (Math.random() - 0.5) * 70,
      vy: -(240 + Math.random() * 90) * spd,
      gravity: 0,
      swayAmp: 50,
      radius: r,
      hp: 1,
      maxHp: 1,
      bounceCooldown: 0,
      life: 10,
      wobble: Math.random() * Math.PI * 2,
    });
  } else if (type === "bomb") {
    const r = 36 * sz;
    bubbles.push({
      type: "bomb",
      x: spawnX,
      y: h + r,
      vx: (Math.random() - 0.5) * 40,
      vy: -(140 + Math.random() * 70) * spd,
      gravity: 0,
      swayAmp: 20,
      radius: r,
      hp: 1,
      maxHp: 1,
      bounceCooldown: 0,
      life: 12,
      wobble: 0,
    });
  } else if (type === "mega") {
    const r = 84 * sz;
    bubbles.push({
      type: "mega",
      x: w * (0.25 + Math.random() * 0.5),
      y: h + r,
      vx: 0,
      vy: -(85 + Math.random() * 35) * spd,
      gravity: 0,
      swayAmp: 18,
      radius: r,
      hp: 4,
      maxHp: 4,
      hitCooldown: 0,
      bounceCooldown: 0,
      life: 14,
      wobble: 0,
    });
  }
}

function addParticles(x, y, color, count = 14, ringRadius = 40) {
  popRings.push({
    x,
    y,
    radius: ringRadius * 0.7,
    maxRadius: ringRadius * 1.9,
    color,
    life: 0.35,
    maxLife: 0.35,
  });
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 90 + Math.random() * 220;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 4 + Math.random() * 6,
      color,
      life: 0.45 + Math.random() * 0.25,
      maxLife: 0.7,
    });
  }
}

function addFloatingText(x, y, text, color = "#ffffff") {
  floatingTexts.push({
    x,
    y,
    text,
    color,
    life: 0.9,
    maxLife: 0.9,
  });
}

function updatePointers(now) {
  activePointers = [];

  if (mode === "mouse") {
    const pNum = playerMode === "battle" && mouseState.x >= canvas.width / 2 ? 2 : 1;
    activePointers.push({
      x: mouseState.x,
      y: mouseState.y,
      type: mouseState.isFoot ? "foot" : "hand",
      radius: 26,
      player: pNum,
    });
    return;
  }

  if (!poseLandmarker || video.readyState < 2) return;
  const result = poseLandmarker.detectForVideo(video, now);
  if (!result.landmarks || result.landmarks.length === 0) return;

  const w = canvas.width;
  const h = canvas.height;
  const toCanvasX = (nx) => (isMirrored ? 1 - nx : nx) * w;

  // 각 감지된 사람의 중심 X 좌표를 구해 왼쪽=1P, 오른쪽=2P로 정렬
  const poses = result.landmarks.map((lm) => {
    const ref = lm[0] || lm[11] || lm[12];
    const centerX = ref ? toCanvasX(ref.x) : w / 2;
    return { lm, centerX };
  });
  poses.sort((a, b) => a.centerX - b.centerX);

  const pickPoint = (lm, indices, type, radius, player) => {
    for (const idx of indices) {
      const p = lm[idx];
      if (p && (p.visibility === undefined || p.visibility >= 0.42)) {
        activePointers.push({
          x: toCanvasX(p.x),
          y: p.y * h,
          type,
          radius,
          player,
        });
        return;
      }
    }
  };

  poses.forEach((pose, idx) => {
    let player = 1;
    if (playerMode !== "1p") {
      if (poses.length >= 2) {
        player = idx === 0 ? 1 : 2;
      } else {
        player = pose.centerX >= w / 2 ? 2 : 1;
      }
    }
    // 왼손(19/15), 오른손(20/16), 왼발(31/27), 오른발(32/28) - 넉넉한 판정 반경
    pickPoint(pose.lm, [19, 15], "hand", 38, player);
    pickPoint(pose.lm, [20, 16], "hand", 38, player);
    pickPoint(pose.lm, [31, 27], "foot", 44, player);
    pickPoint(pose.lm, [32, 28], "foot", 44, player);
  });
}

function handleCollisions(dt) {
  const isFever = timeLeft <= FEVER_THRESHOLD;
  const mult = isFever ? 2 : 1;

  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    if (b.bounceCooldown > 0) b.bounceCooldown -= dt;
    if (b.hitCooldown > 0) b.hitCooldown -= dt;

    for (const ptr of activePointers) {
      const dx = ptr.x - b.x;
      const dy = ptr.y - b.y;
      const dist = Math.hypot(dx, dy);
      if (dist > b.radius + ptr.radius) continue;

      const isP2 = playerMode === "battle" && ptr.player === 2;

      // 폭탄
      if (b.type === "bomb") {
        if (isP2) {
          score2 = Math.max(0, score2 - 30);
          combo2 = 0;
        } else {
          score = Math.max(0, score - 30);
          combo = 0;
        }
        shakeTime = 0.3;
        sfx.playBomb();
        showReactionSticker("angry", 1200);
        addParticles(b.x, b.y, "#f43f5e", 18);
        addFloatingText(b.x, b.y, isP2 ? "2P 💣 -30" : "💣 -30", "#f43f5e");
        bubbles.splice(i, 1);
        break;
      }

      // 왕방울 (연타)
      if (b.type === "mega") {
        if (b.hitCooldown > 0) continue;
        b.hp -= 1;
        b.hitCooldown = 0.22;
        b.radius = Math.max(38, b.radius - 5);
        sfx.playPop((isP2 ? combo2 : combo) + 2, false);
        addParticles(ptr.x, ptr.y, "#c084fc", 7);

        if (b.hp <= 0) {
          const pts = 80 * mult;
          if (isP2) {
            combo2 += 1;
            score2 += pts;
          } else {
            combo += 1;
            maxCombo = Math.max(maxCombo, combo);
            score += pts;
          }
          showReactionSticker("great", 1200);
          addParticles(b.x, b.y, "#c084fc", 26);
          addFloatingText(b.x, b.y, `💎 +${pts}!`, "#e879f9");
          bubbles.splice(i, 1);
        }
        break;
      }

      // 황금 방울
      if (b.type === "gold") {
        const pts = 50 * mult;
        if (isP2) {
          combo2 += 1;
          score2 += pts;
        } else {
          combo += 1;
          maxCombo = Math.max(maxCombo, combo);
          score += pts;
        }
        timeLeft = Math.min(GAME_DURATION, timeLeft + 3);
        sfx.playGold();
        showReactionSticker("great", 1200);
        addParticles(b.x, b.y, "#facc15", 22);
        addFloatingText(b.x, b.y, `⭐ +${pts} & +3초!`, "#facc15");
        bubbles.splice(i, 1);
        break;
      }

      // 손 / 발 방울 구분 판정
      if (b.type === ptr.type) {
        let curCombo;
        if (isP2) {
          combo2 += 1;
          curCombo = combo2;
        } else {
          combo += 1;
          curCombo = combo;
          maxCombo = Math.max(maxCombo, combo);
        }
        const comboBonus = Math.floor(curCombo / 5) * 5;
        const base = b.type === "foot" ? 15 : 10;
        const pts = (base + comboBonus) * mult;
        if (isP2) score2 += pts;
        else score += pts;

        if (b.type === "hand") handPopped++;
        else footPopped++;

        sfx.playPop(curCombo, b.type === "foot");
        if (curCombo > 0 && curCombo % 10 === 0) showReactionSticker("great", 1100);
        const color = b.type === "hand" ? "#2dd4bf" : "#fb923c";
        addParticles(b.x, b.y, color, 14);
        const prefix = playerMode === "battle" ? `${ptr.player}P ` : "";
        addFloatingText(b.x, b.y, `${prefix}+${pts}`, color);
        bubbles.splice(i, 1);
        break;
      } else {
        // 잘못된 부위로 건드렸을 때: 점수 감점 + 콤보 초기화 + 튕겨 나감
        if (b.bounceCooldown <= 0) {
          b.bounceCooldown = 0.55;
          if (isP2) {
            score2 = Math.max(0, score2 - 10);
            combo2 = 0;
          } else {
            score = Math.max(0, score - 10);
            combo = 0;
          }
          shakeTime = 0.16;
          const nx = (b.x - ptr.x) / (dist || 1);
          const ny = (b.y - ptr.y) / (dist || 1);
          b.vx = nx * 280;
          b.vy = ny * 220 - 80;
          sfx.playBounce();
          showReactionSticker("sad", 1000);
          const msg = b.type === "hand" ? "✋ 손으로! -10" : "🦶 발로! -10";
          addFloatingText(b.x, b.y - 20, msg, "#f87171");
        }
      }
    }
  }
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  if (score2El) score2El.textContent = score2.toLocaleString();
  comboEl.textContent = `x${combo}`;
  timerEl.textContent = Math.ceil(timeLeft);
  timerBarFill.style.width = `${Math.max(0, (timeLeft / GAME_DURATION) * 100)}%`;

  if (timeLeft <= FEVER_THRESHOLD) {
    phaseBadge.textContent = "🔥 FEVER x2";
    phaseBadge.classList.add("fever");
    timerBarFill.classList.add("fever");
    feverBorder.classList.remove("hidden");
    if (!feverTriggered) {
      feverTriggered = true;
      sfx.playFever();
      showReactionSticker("great", 1400);
      addFloatingText(canvas.width / 2, canvas.height / 2, "🔥 FEVER TIME! 점수 2배!", "#facc15");
    }
  } else if (timeLeft <= 40) {
    phaseBadge.textContent = "ACTION";
    phaseBadge.classList.remove("fever");
  } else {
    phaseBadge.textContent = "WARM UP";
    phaseBadge.classList.remove("fever");
  }
}

function drawBackground() {
  const w = canvas.width;
  const h = canvas.height;

  if (mode === "webcam" && video.readyState >= 2) {
    ctx.save();
    if (isMirrored) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }

    // 비율 유지 Cover 렌더링
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const scale = Math.max(w / vw, h / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    ctx.drawImage(video, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.restore();

    // 비눗방울 가시성을 위한 살짝 어두운 틴트
    ctx.fillStyle = "rgba(8, 12, 24, 0.34)";
    ctx.fillRect(0, 0, w, h);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(1, "#1e1b4b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "600 14px BMJUA, Pretendard, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("마우스 모드: 기본 = ✋ 손  |  Shift 또는 우클릭 유지 = 🦶 발", w / 2, h - 18);
  }

  // 배틀 모드 중앙 구분선
  if (playerMode === "battle") {
    ctx.save();
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2, 85);
    ctx.lineTo(w / 2, h - 20);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.font = "800 18px BMJUA, Pretendard, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(56, 189, 248, 0.85)";
    ctx.fillText("1P 진영", w * 0.25, 110);
    ctx.fillStyle = "rgba(244, 114, 182, 0.85)";
    ctx.fillText("2P 진영", w * 0.75, 110);
    ctx.restore();
  }
}

function drawBubble(b) {
  ctx.save();
  ctx.translate(b.x, b.y);

  // 비눗방울 특유의 말랑한 출렁임 (squash & stretch)
  const sx = 1 + Math.sin(b.wobble) * 0.055;
  const sy = 1 - Math.sin(b.wobble) * 0.055;
  ctx.scale(sx, sy);

  const r = b.radius;
  const theme = THEMES[customConfig.theme] || THEMES.rainbow;

  // 타입별 메인 컬러 (테마 적용)
  let rgb = theme.handRgb;
  let rimColor = theme.handRim;
  let icon = "✋";

  if (b.type === "foot") {
    rgb = theme.footRgb;
    rimColor = theme.footRim;
    icon = "🦶";
  } else if (b.type === "gold") {
    rgb = "250, 204, 21";
    rimColor = "#fde047";
    icon = "⭐";
  } else if (b.type === "bomb") {
    rgb = "244, 63, 94";
    rimColor = "#fb7185";
    icon = "💣";
  } else if (b.type === "mega") {
    rgb = "192, 132, 252";
    rimColor = "#d8b4fe";
    icon = `${b.hp}`;
  }

  // 1. 투명한 내부 + 가장자리로 갈수록 진해지는 비눗방울 그라데이션
  const bodyGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
  bodyGrad.addColorStop(0, "rgba(255, 255, 255, 0.04)");
  bodyGrad.addColorStop(0.55, `rgba(${rgb}, 0.08)`);
  bodyGrad.addColorStop(0.84, `rgba(${rgb}, 0.28)`);
  bodyGrad.addColorStop(0.95, `rgba(255, 255, 255, 0.55)`);
  bodyGrad.addColorStop(1, `rgba(${rgb}, 0.72)`);

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // 2. 무지개빛 또는 테마 테두리 반사
  if (theme.irid) {
    const hueShift = (b.wobble * 45) % 360;
    const iridGrad = ctx.createLinearGradient(-r, -r, r, r);
    iridGrad.addColorStop(0, `hsla(${hueShift}, 95%, 75%, 0.5)`);
    iridGrad.addColorStop(0.5, `hsla(${(hueShift + 120) % 360}, 95%, 75%, 0.18)`);
    iridGrad.addColorStop(1, `hsla(${(hueShift + 240) % 360}, 95%, 75%, 0.5)`);
    ctx.strokeStyle = iridGrad;
  } else {
    ctx.strokeStyle = rimColor;
  }

  ctx.lineWidth = theme.irid ? 2.5 : 3.2;
  ctx.shadowColor = rimColor;
  ctx.shadowBlur = theme.irid ? 12 : 20;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // 3. 상단 좌측 초승달 광택 (Specular highlight)
  ctx.save();
  ctx.translate(-r * 0.36, -r * 0.36);
  ctx.rotate(-Math.PI / 4);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.28, r * 0.11, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.fill();
  ctx.restore();

  // 4. 하단 우측 보조 반사광
  ctx.beginPath();
  ctx.arc(r * 0.38, r * 0.38, r * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
  ctx.fill();

  // 5. 중앙 커스텀 이미지 / 아이콘
  const uploadedImg = b.type === "hand" ? customConfig.handImg : b.type === "foot" ? customConfig.footImg : null;
  if (uploadedImg && uploadedImg.complete && uploadedImg.naturalWidth > 0) {
    const imgSize = r * 1.35;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(uploadedImg, -imgSize / 2, -imgSize / 2, imgSize, imgSize);
    ctx.restore();
  } else {
    const iconImg = iconImages[getLimbIconKey(b.type)];
    if (iconImg && iconImg.complete && iconImg.naturalWidth > 0) {
      const size = r * 1.08;
      ctx.drawImage(iconImg, -size / 2, -size / 2, size, size);
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      ctx.font = `800 ${Math.round(r * 0.68)}px BMJUA, Pretendard, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(icon, 0, 2);
    }
  }

  ctx.restore();
}

function drawPointers() {
  for (const ptr of activePointers) {
    const color = ptr.type === "hand" ? "#2dd4bf" : "#fb923c";
    const icon = ptr.type === "hand" ? "✋" : "🦶";

    ctx.save();
    ctx.beginPath();
    ctx.arc(ptr.x, ptr.y, ptr.radius, 0, Math.PI * 2);
    ctx.fillStyle = ptr.type === "hand" ? "rgba(45, 212, 191, 0.28)" : "rgba(251, 146, 60, 0.28)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.stroke();

    ctx.shadowBlur = 0;
    const iconImg = iconImages[getLimbIconKey(ptr.type)];
    if (iconImg && iconImg.complete && iconImg.naturalWidth > 0) {
      const size = ptr.radius * 1.25;
      ctx.drawImage(iconImg, ptr.x - size / 2, ptr.y - size / 2, size, size);
    } else {
      ctx.font = "20px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(icon, ptr.x, ptr.y);
    }

    if (playerMode !== "1p") {
      ctx.font = "800 13px BMJUA, Pretendard, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = ptr.player === 2 ? "#f472b6" : "#38bdf8";
      ctx.fillText(`${ptr.player}P`, ptr.x, ptr.y - ptr.radius - 8);
    }
    ctx.restore();
  }
}

function finishGame() {
  running = false;
  hudEl.classList.add("hidden");
  feverBorder.classList.add("hidden");
  reactionStickerEl?.classList.add("hidden");
  resultScreen.classList.remove("hidden");

  const prevBest = Number(localStorage.getItem("bubblePopBestScore") || 0);
  const isNewRecord = score > 0 && score > prevBest;
  if (isNewRecord) {
    localStorage.setItem("bubblePopBestScore", String(score));
  }

  const cfg = LEVELS[currentLevel];
  if (playerMode === "battle") {
    let rank = "WIN";
    let title = "🤝 막상막하 무승부!";
    if (score > score2) {
      rank = "1P";
      title = "🏆 1P 승리! 대단해요!";
    } else if (score2 > score) {
      rank = "2P";
      title = "🏆 2P 승리! 대단해요!";
    }

    if (resultStickerEl) {
      resultStickerEl.classList.add("record-card");
      resultStickerEl.src = STICKERS.record;
    }
    btnNextLevel.classList.add("hidden");
  countdownOverlay?.classList.add("hidden");

    const kcal = Math.max(2, Math.round((handPopped + footPopped * 1.4) * 0.35));
    document.getElementById("rank-badge").textContent = rank;
    document.getElementById("result-title").textContent = title;
    document.getElementById("res-score").textContent = `${score.toLocaleString()} vs ${score2.toLocaleString()}`;
    document.getElementById("res-combo").textContent = `1P x${combo} / 2P x${combo2}`;
    document.getElementById("res-counts").textContent = `${handPopped} / ${footPopped}`;
    document.getElementById("res-kcal").textContent = `${kcal} kcal`;
    return;
  }

  const cleared = score >= cfg.target;
  if (cleared) {
    clearedLevels.add(currentLevel);
  }

  let rank = "C";
  let title = `LV.${currentLevel} 목표(${cfg.target}점)에 조금 못 미쳤어요!`;
  if (score >= cfg.target * 1.45) {
    rank = "S";
    title = `🎉 LV.${currentLevel} 완벽 클리어!`;
  } else if (cleared) {
    rank = "A";
    title = `🎉 LV.${currentLevel} ${cfg.name} 클리어!`;
  } else if (score >= cfg.target * 0.7) {
    rank = "B";
  }

  if (resultStickerEl) {
    resultStickerEl.classList.remove("record-card");
    if (isNewRecord || rank === "S") {
      resultStickerEl.src = STICKERS.record;
      resultStickerEl.classList.add("record-card");
      if (isNewRecord) title = "🏆 최고기록 경신! " + title;
    } else if (cleared) {
      resultStickerEl.src = STICKERS.great;
    } else {
      resultStickerEl.src = STICKERS.sad;
    }
  }

  if (cleared && currentLevel < 5) {
    btnNextLevel.textContent = `➡️ 다음 레벨 (LV.${currentLevel + 1}) 도전`;
    btnNextLevel.classList.remove("hidden");
  } else {
    btnNextLevel.classList.add("hidden");
  countdownOverlay?.classList.add("hidden");
  }

  const kcal = Math.max(2, Math.round((handPopped + footPopped * 1.4) * 0.35));
  document.getElementById("rank-badge").textContent = rank;
  document.getElementById("result-title").textContent = title;
  document.getElementById("res-score").textContent = score.toLocaleString();
  document.getElementById("res-combo").textContent = `x${maxCombo}`;
  document.getElementById("res-counts").textContent = `${handPopped} / ${footPopped}`;
  document.getElementById("res-kcal").textContent = `${kcal} kcal`;
}

function gameLoop(now) {
  if (!running) return;
  const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
  lastFrameTime = now;

  // 시작 전 3, 2, 1, 게임 시작! 카운트다운 (카메라 & 손발 커서는 실시간 표시)
  if (countdownLeft > 0) {
    countdownLeft -= dt;
    const step = countdownLeft > 2.5 ? 3 : countdownLeft > 1.5 ? 2 : countdownLeft > 0.55 ? 1 : 0;
    if (step !== lastCountStep) {
      lastCountStep = step;
      if (countdownOverlay && countdownText) {
        countdownOverlay.classList.remove("hidden");
        countdownText.textContent = step === 0 ? "게임 시작!" : String(step);
        countdownText.classList.toggle("go", step === 0);
        countdownText.style.animation = "none";
        void countdownText.offsetWidth;
        countdownText.style.animation = "";
      }
      sfx.playCountdown(step === 0);
    }

    if (countdownLeft <= 0) {
      countdownLeft = 0;
      countdownOverlay?.classList.add("hidden");
    }

    updatePointers(now);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground();
    drawPointers();
    updateHUD();
    animId = requestAnimationFrame(gameLoop);
    return;
  }

  timeLeft -= dt;
  if (timeLeft <= 0) {
    timeLeft = 0;
    updateHUD();
    finishGame();
    return;
  }

  // 스폰 주기 (레벨 + 시간대 + 2인용 반영)
  const isFever = timeLeft <= FEVER_THRESHOLD;
  const baseInterval = LEVELS[currentLevel].spawnBase * (playerMode === "1p" ? 1 : 0.78);
  const spawnInterval = isFever ? baseInterval * 0.42 : timeLeft <= 40 ? baseInterval * 0.78 : baseInterval;
  spawnTimer += dt;
  if (spawnTimer >= spawnInterval) {
    spawnTimer = 0;
    spawnBubble();
  }

  // 방울 물리 업데이트 (아래에서 위로 둥실둥실)
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.life -= dt;
    b.wobble += dt * 3.5;
    b.vy += b.gravity * dt;
    const swayVx = b.swayAmp ? Math.cos(b.wobble * 0.7) * b.swayAmp : 0;
    b.x += (b.vx + swayVx) * dt;
    b.y += b.vy * dt;

    if (b.life <= 0 || b.x < -140 || b.x > canvas.width + 140 || b.y < -b.radius - 40) {
      bubbles.splice(i, 1);
    }
  }

  // 포즈/마우스 트래킹 & 충돌
  updatePointers(now);
  handleCollisions(dt);

  // 파티클 & 터짐 링 & 텍스트
  for (let i = popRings.length - 1; i >= 0; i--) {
    const ring = popRings[i];
    ring.life -= dt;
    const progress = 1 - Math.max(0, ring.life / ring.maxLife);
    ring.radius = ring.maxRadius * (0.4 + 0.6 * progress);
    if (ring.life <= 0) popRings.splice(i, 1);
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const t = floatingTexts[i];
    t.life -= dt;
    t.y -= 55 * dt;
    if (t.life <= 0) floatingTexts.splice(i, 1);
  }

  // 렌더링
  ctx.save();
  if (shakeTime > 0) {
    shakeTime -= dt;
    ctx.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
  }

  drawBackground();
  bubbles.forEach(drawBubble);
  drawPointers();

  for (const ring of popRings) {
    ctx.globalAlpha = Math.max(0, ring.life / ring.maxLife) * 0.85;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = ring.color;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const t of floatingTexts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.font = "900 22px BMJUA, Pretendard, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = t.color;
    ctx.strokeStyle = "rgba(0,0,0,0.65)";
    ctx.lineWidth = 4;
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  updateHUD();
  animId = requestAnimationFrame(gameLoop);
}
