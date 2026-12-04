/**
 * 사다리타기 게임 프론트엔드 스크립트
 * - 참여자 수/이름/결과 동적 입력 관리
 * - Flask 백엔드(/api/generate) 연동
 * - HTML5 Canvas 고해상도 사다리 렌더링 및 경로 애니메이션
 * - Web Audio API 팡파레 음향 및 스텝 효과음
 * - 팡파레 컨페티 폭죽 + 최종 결정 팝업 모달
 */

const PLAYER_COLORS = [
  "#ef4444", // 레드
  "#3b82f6", // 블루
  "#10b981", // 에메랄드
  "#f59e0b", // 앰버
  "#8b5cf6", // 바이올렛
  "#ec4899", // 핑크
  "#06b6d4", // 시안
  "#f97316", // 오렌지
  "#14b8a6", // 틸
  "#6366f1", // 인디고
];

const PRESETS = {
  winner: {
    label: "당첨 1명",
    makeResults: (n) => {
      const arr = Array(n).fill("꽝 😅");
      arr[Math.floor(Math.random() * n)] = "🎉 대박 당첨!";
      return arr;
    },
  },
  lunch: {
    label: "점심 메뉴",
    makeResults: (n) => {
      const pool = [
        "🍜 라멘",
        "🍕 피자",
        "🍣 초밥",
        "🍖 삼겹살",
        "🍔 수제버거",
        "🍛 돈까스",
        "🍲 김치찌개",
        "🍝 파스타",
        "🍗 치킨",
        "🌮 타코",
      ];
      return pool.slice(0, n);
    },
  },
  penalty: {
    label: "커피 내기",
    makeResults: (n) => {
      const arr = Array(n).fill("통과 😎");
      arr[0] = "☕ 전체 커피 쏘기!";
      if (n >= 5) arr[1] = "🍰 디저트 담당!";
      // 셔플
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
  },
};

/* =====================================================
   1. Web Audio API 음향 엔진 (스텝음 + 팡파레 브라스)
===================================================== */
class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  playStep(progress = 0.5) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    // 내려갈수록 조금씩 높아지는 긴장감 있는 톤
    const baseFreq = 320 + progress * 340;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.15, now + 0.045);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /**
   * 웅장하고 경쾌한 최종 결정 팡파레!
   * (트럼펫 멜로디 + 화음 브라스 + 폭죽 팝 노이즈 + 반짝임 차임)
   */
  playFanfare() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1) 폭죽 터지는 팝 노이즈
    const bufferSize = ctx.sampleRate * 0.14;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.03));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.setValueAtTime(1200, now);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.28, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // 2) 팡파레 멜로디 (따-다-단-따아아안! : C5 - E5 - G5 - C6)
    const melody = [
      { freq: 523.25, start: 0.02, dur: 0.13, vol: 0.16 }, // C5
      { freq: 659.25, start: 0.16, dur: 0.13, vol: 0.17 }, // E5
      { freq: 783.99, start: 0.30, dur: 0.14, vol: 0.18 }, // G5
      { freq: 1046.5, start: 0.46, dur: 0.78, vol: 0.21 }, // C6
    ];

    melody.forEach((note) => {
      this._playBrassNote(ctx, note.freq, now + note.start, note.dur, note.vol);
    });

    // 3) 마지막 웅장한 C Major 화음 받쳐주기
    const chord = [523.25, 659.25, 783.99];
    chord.forEach((freq) => {
      this._playBrassNote(ctx, freq, now + 0.46, 0.78, 0.09);
    });

    // 4) 반짝이는 차임벨 마무리
    const sparkles = [1318.5, 1567.98, 2093.0];
    sparkles.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + 0.54 + idx * 0.07;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.07, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  _playBrassNote(ctx, freq, startTime, duration, volume) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1600, startTime);
    filter.frequency.exponentialRampToValueAtTime(3400, startTime + 0.06);
    filter.frequency.exponentialRampToValueAtTime(1400, startTime + duration);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.025);
    gain.gain.setValueAtTime(volume * 0.85, startTime + duration * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}

/* =====================================================
   2. 팡파레 컨페티 폭죽 애니메이션
===================================================== */
class ConfettiFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.particles = [];
    this.animId = null;
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  burst() {
    const colors = [
      "#ff2e63",
      "#ffb703",
      "#38bdf8",
      "#10b981",
      "#a855f7",
      "#fb7185",
      "#facc15",
    ];
    const w = this.canvas.width;
    const h = this.canvas.height;

    const origins = [
      { x: w * 0.15, y: h * 0.75, angleMin: -80, angleMax: -20 },
      { x: w * 0.85, y: h * 0.75, angleMin: -160, angleMax: -100 },
      { x: w * 0.5, y: h * 0.45, angleMin: -155, angleMax: -25 },
    ];

    origins.forEach((origin) => {
      for (let i = 0; i < 48; i++) {
        const angleDeg =
          origin.angleMin + Math.random() * (origin.angleMax - origin.angleMin);
        const rad = (angleDeg * Math.PI) / 180;
        const speed = 7 + Math.random() * 11;
        this.particles.push({
          x: origin.x,
          y: origin.y,
          vx: Math.cos(rad) * speed,
          vy: Math.sin(rad) * speed - 2,
          size: 6 + Math.random() * 7,
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.28,
          shape: Math.random() > 0.35 ? "rect" : "circle",
          life: 1.0,
          decay: 0.008 + Math.random() * 0.007,
        });
      }
    });

    if (!this.animId) {
      this.loop();
    }
  }

  loop() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.particles = this.particles.filter((p) => p.life > 0);

    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.24; // 중력
      p.vx *= 0.99; // 공기저항
      p.rot += p.vRot;
      p.life -= p.decay;

      this.ctx.save();
      this.ctx.globalAlpha = Math.max(0, p.life);
      this.ctx.translate(p.x, p.y);
      this.ctx.rotate(p.rot);
      this.ctx.fillStyle = p.color;

      if (p.shape === "rect") {
        this.ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
      } else {
        this.ctx.beginPath();
        this.ctx.arc(0, 0, p.size * 0.4, 0, Math.PI * 2);
        this.ctx.fill();
      }
      this.ctx.restore();
    }

    if (this.particles.length > 0) {
      this.animId = requestAnimationFrame(() => this.loop());
    } else {
      this.animId = null;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}

/* =====================================================
   3. 사다리 게임 메인 컨트롤러
===================================================== */
const sound = new SoundFX();
const confetti = new ConfettiFX(document.getElementById("confettiCanvas"));

const state = {
  count: 4,
  playerInputs: ["민수", "지영", "현우", "서연"],
  resultInputs: ["🎉 대박 당첨!", "꽝 😅", "☕ 커피 쏘기", "꽝 😅"],
  ladderData: null, // Flask /api/generate 응답 데이터
  completedIndices: new Set(),
  activePlayerIndex: null,
  isAnimating: false,
  animFrameId: null,
};

// DOM 요소
const setupSection = document.getElementById("setupSection");
const gameSection = document.getElementById("gameSection");
const playerCountInput = document.getElementById("playerCountInput");
const decreaseBtn = document.getElementById("decreaseBtn");
const increaseBtn = document.getElementById("increaseBtn");
const densitySelect = document.getElementById("densitySelect");
const entriesContainer = document.getElementById("entriesContainer");
const startGameBtn = document.getElementById("startGameBtn");
const soundToggleBtn = document.getElementById("soundToggleBtn");

const ladderBoardInner = document.getElementById("ladderBoardInner");
const playersRow = document.getElementById("playersRow");
const resultsRow = document.getElementById("resultsRow");
const ladderCanvas = document.getElementById("ladderCanvas");
const gameStatusText = document.getElementById("gameStatusText");
const revealAllBtn = document.getElementById("revealAllBtn");
const reshuffleBtn = document.getElementById("reshuffleBtn");
const backToSetupBtn = document.getElementById("backToSetupBtn");
const summaryPanel = document.getElementById("summaryPanel");
const summaryList = document.getElementById("summaryList");

const resultModal = document.getElementById("resultModal");
const modalTitle = document.getElementById("modalTitle");
const modalContent = document.getElementById("modalContent");
const fanfareImage = document.getElementById("fanfareImage");
const replayFanfareBtn = document.getElementById("replayFanfareBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const closeModalX = document.getElementById("closeModalX");

/* ----- 헬퍼 함수 ----- */
function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function clampCount(val) {
  const num = parseInt(val, 10);
  if (Number.isNaN(num)) return 4;
  return Math.max(2, Math.min(10, num));
}

function syncInputArraysToCount(newCount) {
  while (state.playerInputs.length < newCount) {
    state.playerInputs.push(`참여자 ${state.playerInputs.length + 1}`);
  }
  while (state.resultInputs.length < newCount) {
    state.resultInputs.push(
      state.resultInputs.length === 0 ? "🎉 당첨!" : "꽝 😅"
    );
  }
  state.count = newCount;
  playerCountInput.value = newCount;
}

function renderEntryInputs() {
  entriesContainer.innerHTML = "";
  for (let i = 0; i < state.count; i++) {
    const color = PLAYER_COLORS[i % PLAYER_COLORS.length];
    const card = document.createElement("div");
    card.className = "entry-card";

    card.innerHTML = `
      <div class="entry-header">
        <span class="color-dot" style="background:${color}"></span>
        <span>${i + 1}번 라인</span>
      </div>
      <div class="entry-field">
        <label for="player-input-${i}">참여자 이름</label>
        <input id="player-input-${i}" type="text" maxlength="14" placeholder="참여자 ${i + 1}" />
      </div>
      <div class="entry-field">
        <label for="result-input-${i}">도착 결과</label>
        <input id="result-input-${i}" type="text" maxlength="18" placeholder="결과 ${i + 1}" />
      </div>
    `;

    const pInput = card.querySelector(`#player-input-${i}`);
    const rInput = card.querySelector(`#result-input-${i}`);
    pInput.value = state.playerInputs[i] ?? "";
    rInput.value = state.resultInputs[i] ?? "";

    pInput.addEventListener("input", (e) => {
      state.playerInputs[i] = e.target.value;
    });
    rInput.addEventListener("input", (e) => {
      state.resultInputs[i] = e.target.value;
    });

    entriesContainer.appendChild(card);
  }
}

/* ----- Flask API 호출 및 사다리 보드 초기화 ----- */
async function startOrReshuffleGame() {
  sound.playClick();
  stopAnimation();

  const players = state.playerInputs.slice(0, state.count);
  const results = state.resultInputs.slice(0, state.count);
  const density = densitySelect.value;

  startGameBtn.disabled = true;
  reshuffleBtn.disabled = true;

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ players, results, density }),
    });

    const data = await response.json();
    if (!response.ok) {
      alert(data.error || "사다리 생성 중 오류가 발생했습니다.");
      return;
    }

    state.ladderData = data;
    state.completedIndices = new Set();
    state.activePlayerIndex = null;

    setupSection.classList.add("hidden");
    gameSection.classList.remove("hidden");
    summaryPanel.classList.add("hidden");
    summaryList.innerHTML = "";
    gameStatusText.textContent = "상단 참여자 이름을 클릭하면 사다리를 타고 내려갑니다!";

    buildBoardSlots();
    // 레이아웃 반영 후 캔버스 크기 계산 및 그리기
    requestAnimationFrame(() => {
      drawStaticLadder();
    });
  } catch (err) {
    console.error(err);
    alert("서버와 통신하지 못했습니다. Flask 서버가 실행 중인지 확인해 주세요.");
  } finally {
    startGameBtn.disabled = false;
    reshuffleBtn.disabled = false;
  }
}

function buildBoardSlots() {
  const { players, results } = state.ladderData;
  const n = players.length;

  // 인원이 많을 때 가로 스크롤 여백 확보
  ladderBoardInner.style.minWidth = `${Math.max(540, n * 102)}px`;
  playersRow.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
  resultsRow.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;

  playersRow.innerHTML = "";
  players.forEach((name, idx) => {
    const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "player-btn";
    btn.dataset.index = idx;
    btn.style.setProperty("--player-color", color);
    btn.style.setProperty("--player-bg", hexToRgba(color, 0.1));
    btn.innerHTML = `
      <span>${escapeHtml(name)}</span>
      <span class="player-sub">클릭해서 출발</span>
    `;
    btn.addEventListener("click", () => runSinglePlayer(idx));
    playersRow.appendChild(btn);
  });

  resultsRow.innerHTML = "";
  results.forEach((res, idx) => {
    const box = document.createElement("div");
    box.className = "result-box";
    box.dataset.resultIndex = idx;
    box.innerHTML = `<span>${escapeHtml(res)}</span>`;
    resultsRow.appendChild(box);
  });
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/* ----- Canvas 좌표 계산 및 렌더링 ----- */
function getBoardMetrics() {
  const dpr = window.devicePixelRatio || 1;
  const rect = ladderCanvas.getBoundingClientRect();
  const width = rect.width;
  const height = rect.height;

  if (
    ladderCanvas.width !== Math.round(width * dpr) ||
    ladderCanvas.height !== Math.round(height * dpr)
  ) {
    ladderCanvas.width = Math.round(width * dpr);
    ladderCanvas.height = Math.round(height * dpr);
  }

  const ctx = ladderCanvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const n = state.ladderData.players.length;
  const rows = state.ladderData.rows;
  const gap = 8;
  const slotWidth = (width - gap * (n - 1)) / n;

  const colX = (col) => col * (slotWidth + gap) + slotWidth / 2;
  const topPad = 12;
  const bottomPad = 12;
  const usableHeight = height - topPad - bottomPad;
  const rowY = (row) => topPad + (row / (rows + 1)) * usableHeight;

  return { ctx, width, height, colX, rowY, n, rows };
}

function drawStaticLadder(completedList = null) {
  if (!state.ladderData) return;
  const { ctx, width, height, colX, rowY, n, rows } = getBoardMetrics();
  const { bridges, paths } = state.ladderData;

  ctx.clearRect(0, 0, width, height);

  // 1) 기본 세로 기둥
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 5;

  for (let col = 0; col < n; col++) {
    const x = colX(col);
    ctx.beginPath();
    ctx.moveTo(x, rowY(0));
    ctx.lineTo(x, rowY(rows + 1));
    ctx.stroke();
  }

  // 2) 기본 가로선 (브리지)
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 5;
  bridges.forEach((rowBridges, r) => {
    const y = rowY(r + 1);
    rowBridges.forEach((col) => {
      ctx.beginPath();
      ctx.moveTo(colX(col), y);
      ctx.lineTo(colX(col + 1), y);
      ctx.stroke();
    });
  });

  // 3) 이미 완료된 참여자 경로를 은은하게 유지
  const indicesToDraw = completedList || Array.from(state.completedIndices);
  indicesToDraw.forEach((idx) => {
    const isHighlighted = idx === state.activePlayerIndex;
    const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
    drawPathPoints(
      ctx,
      paths[idx],
      colX,
      rowY,
      color,
      isHighlighted ? 7 : 4,
      isHighlighted ? 1 : 0.35
    );
  });
}

function drawPathPoints(ctx, path, colX, rowY, color, lineWidth, alpha) {
  if (!path || path.length < 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(colX(path[0].col), rowY(path[0].row));
  for (let i = 1; i < path.length; i++) {
    ctx.lineTo(colX(path[i].col), rowY(path[i].row));
  }
  ctx.stroke();
  ctx.restore();
}

function stopAnimation() {
  if (state.animFrameId) {
    cancelAnimationFrame(state.animFrameId);
    state.animFrameId = null;
  }
  state.isAnimating = false;
}

/* ----- 개별 참여자 사다리 타기 애니메이션 ----- */
function runSinglePlayer(playerIndex) {
  if (!state.ladderData || state.isAnimating) return;

  sound.playClick();
  state.isAnimating = true;
  state.activePlayerIndex = playerIndex;

  // 버튼 활성화 표시
  playersRow.querySelectorAll(".player-btn").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.index) === playerIndex);
  });

  const player = state.ladderData.players[playerIndex];
  const match = state.ladderData.matches[playerIndex];
  const path = state.ladderData.paths[playerIndex];
  const color = PLAYER_COLORS[playerIndex % PLAYER_COLORS.length];

  gameStatusText.textContent = `🏃 ${player} 님이 사다리를 타고 내려가는 중...`;

  const { colX, rowY } = getBoardMetrics();
  const points = path.map((pt) => ({ x: colX(pt.col), y: rowY(pt.row) }));

  // 세그먼트별 길이 계산 (일정한 속도로 이동하기 위함)
  const segments = [];
  let totalLength = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].x - points[i].x;
    const dy = points[i + 1].y - points[i].y;
    const len = Math.hypot(dx, dy);
    segments.push({ p1: points[i], p2: points[i + 1], len });
    totalLength += len;
  }

  const durationMs = Math.max(1250, Math.min(2200, totalLength * 2.2));
  const startTime = performance.now();
  let lastStepSoundIndex = -1;

  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    const targetDist = progress * totalLength;

    drawStaticLadder();
    const { ctx } = getBoardMetrics();

    // 지나온 경로 그리기
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = hexToRgba(color, 0.45);
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    let walked = 0;
    let headX = points[0].x;
    let headY = points[0].y;
    let currentSegIdx = 0;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (walked + seg.len <= targetDist) {
        ctx.lineTo(seg.p2.x, seg.p2.y);
        walked += seg.len;
        headX = seg.p2.x;
        headY = seg.p2.y;
        currentSegIdx = i;
      } else {
        const remain = targetDist - walked;
        const ratio = seg.len > 0 ? remain / seg.len : 0;
        headX = seg.p1.x + (seg.p2.x - seg.p1.x) * ratio;
        headY = seg.p1.y + (seg.p2.y - seg.p1.y) * ratio;
        ctx.lineTo(headX, headY);
        currentSegIdx = i;
        break;
      }
    }
    ctx.stroke();

    // 이동 마커 (반짝이는 공)
    ctx.beginPath();
    ctx.arc(headX, headY, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.restore();

    // 구간이 바뀔 때마다 경쾌한 스텝 음향
    if (currentSegIdx !== lastStepSoundIndex && progress < 0.98) {
      lastStepSoundIndex = currentSegIdx;
      sound.playStep(progress);
    }

    if (progress < 1) {
      state.animFrameId = requestAnimationFrame(step);
    } else {
      state.isAnimating = false;
      state.animFrameId = null;
      state.completedIndices.add(playerIndex);

      markPlayerAndResultCompleted(playerIndex, match, color);
      drawStaticLadder();
      renderSummaryPanel();

      gameStatusText.textContent = `🎊 ${match.player} 님의 최종 결과: ${match.result}`;
      openSingleResultModal(match, color);
    }
  }

  state.animFrameId = requestAnimationFrame(step);
}

function markPlayerAndResultCompleted(playerIndex, match, color) {
  const playerBtn = playersRow.querySelector(
    `.player-btn[data-index="${playerIndex}"]`
  );
  if (playerBtn) {
    playerBtn.classList.add("done");
    const sub = playerBtn.querySelector(".player-sub");
    if (sub) sub.textContent = "결과 확인됨";
  }

  const resBox = resultsRow.querySelector(
    `.result-box[data-result-index="${match.result_index}"]`
  );
  if (resBox) {
    resBox.classList.add("revealed");
    resBox.style.setProperty("--winner-color", color);
    resBox.style.setProperty("--winner-bg", hexToRgba(color, 0.12));
    resBox.innerHTML = `
      <span>${escapeHtml(match.result)}</span>
      <span class="result-owner">${escapeHtml(match.player)}</span>
    `;
  }
}

function renderSummaryPanel() {
  if (state.completedIndices.size === 0) {
    summaryPanel.classList.add("hidden");
    return;
  }

  summaryPanel.classList.remove("hidden");
  summaryList.innerHTML = "";

  const sorted = Array.from(state.completedIndices).sort((a, b) => a - b);
  sorted.forEach((idx) => {
    const match = state.ladderData.matches[idx];
    const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
    const pill = document.createElement("div");
    pill.className = "summary-pill";
    pill.innerHTML = `
      <span class="color-dot" style="background:${color}"></span>
      <span>${escapeHtml(match.player)}</span>
      <span class="summary-arrow">➔</span>
      <span style="color:${color}">${escapeHtml(match.result)}</span>
    `;
    summaryList.appendChild(pill);
  });
}

/* ----- 전체 결과 한 번에 보기 ----- */
function revealAllResults() {
  if (!state.ladderData || state.isAnimating) return;

  stopAnimation();
  state.activePlayerIndex = null;

  state.ladderData.matches.forEach((match, idx) => {
    const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
    state.completedIndices.add(idx);
    markPlayerAndResultCompleted(idx, match, color);
  });

  playersRow.querySelectorAll(".player-btn").forEach((btn) => {
    btn.classList.remove("active");
  });

  // 모든 경로 선명하게 표시
  drawStaticLadder();
  const { ctx, colX, rowY } = getBoardMetrics();
  state.ladderData.paths.forEach((path, idx) => {
    const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
    drawPathPoints(ctx, path, colX, rowY, color, 5, 0.85);
  });

  renderSummaryPanel();
  gameStatusText.textContent = "🎉 모든 참여자의 사다리타기 최종 결과가 공개되었습니다!";
  openAllResultsModal(state.ladderData.matches);
}

/* ----- 최종 결정 팝업 + 팡파레 음향/이미지/폭죽 ----- */
function triggerCelebrationEffects() {
  sound.playFanfare();
  confetti.burst();

  // 팡파레 이미지 바운스 애니메이션 재실행
  fanfareImage.classList.remove("animate-fanfare");
  void fanfareImage.offsetWidth;
  fanfareImage.classList.add("animate-fanfare");
}

function openSingleResultModal(match, color) {
  modalTitle.textContent = `${match.player} 님의 최종 결정!`;
  modalContent.innerHTML = `
    <div class="single-result-box">
      <div class="single-player-tag" style="background:${color}">
        👤 ${escapeHtml(match.player)}
      </div>
      <div class="single-result-arrow">▼</div>
      <div class="single-result-value">${escapeHtml(match.result)}</div>
    </div>
  `;
  resultModal.classList.remove("hidden");
  triggerCelebrationEffects();
}

function openAllResultsModal(matches) {
  modalTitle.textContent = "전체 사다리타기 최종 결과!";
  const rowsHtml = matches
    .map((m, idx) => {
      const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
      return `
        <div class="all-result-row">
          <span class="all-result-player">
            <span class="color-dot" style="background:${color}"></span>
            <span>${escapeHtml(m.player)}</span>
          </span>
          <span class="all-result-value">${escapeHtml(m.result)}</span>
        </div>
      `;
    })
    .join("");

  modalContent.innerHTML = `<div class="all-results-list">${rowsHtml}</div>`;
  resultModal.classList.remove("hidden");
  triggerCelebrationEffects();
}

function closeResultModal() {
  resultModal.classList.add("hidden");
}

/* ----- 이벤트 바인딩 ----- */
decreaseBtn.addEventListener("click", () => {
  sound.playClick();
  syncInputArraysToCount(clampCount(state.count - 1));
  renderEntryInputs();
});

increaseBtn.addEventListener("click", () => {
  sound.playClick();
  syncInputArraysToCount(clampCount(state.count + 1));
  renderEntryInputs();
});

playerCountInput.addEventListener("change", (e) => {
  syncInputArraysToCount(clampCount(e.target.value));
  renderEntryInputs();
});

document.querySelectorAll("[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => {
    sound.playClick();
    const key = btn.dataset.preset;
    const preset = PRESETS[key];
    if (!preset) return;
    const newResults = preset.makeResults(state.count);
    for (let i = 0; i < state.count; i++) {
      state.resultInputs[i] = newResults[i];
    }
    renderEntryInputs();
  });
});

startGameBtn.addEventListener("click", startOrReshuffleGame);
reshuffleBtn.addEventListener("click", startOrReshuffleGame);
revealAllBtn.addEventListener("click", revealAllResults);

backToSetupBtn.addEventListener("click", () => {
  sound.playClick();
  stopAnimation();
  gameSection.classList.add("hidden");
  setupSection.classList.remove("hidden");
  renderEntryInputs();
});

soundToggleBtn.addEventListener("click", () => {
  sound.enabled = !sound.enabled;
  soundToggleBtn.textContent = sound.enabled ? "🔊 음향 ON" : "🔇 음향 OFF";
  soundToggleBtn.setAttribute("aria-pressed", String(sound.enabled));
  if (sound.enabled) sound.playClick();
});

replayFanfareBtn.addEventListener("click", () => {
  triggerCelebrationEffects();
});

closeModalBtn.addEventListener("click", closeResultModal);
closeModalX.addEventListener("click", closeResultModal);
resultModal.addEventListener("click", (e) => {
  if (e.target === resultModal) closeResultModal();
});
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !resultModal.classList.contains("hidden")) {
    closeResultModal();
  }
});

window.addEventListener("resize", () => {
  if (state.ladderData && !gameSection.classList.contains("hidden") && !state.isAnimating) {
    drawStaticLadder();
  }
});

// 초기 입력 UI 렌더링
renderEntryInputs();
