const canvas = document.getElementById("skullCanvas");
const ctx = canvas.getContext("2d");

const width = canvas.width;
const height = canvas.height;
const centerX = width / 2;
const centerY = height / 2 + 8;

const state = {
  targetX: 0,
  targetY: 0,
  currentX: 0,
  currentY: 0,
  mood: "friendly",
  sensitivity: 1.0,
  idleBob: true,
  soundEnabled: true,
  bobPhase: 0,
  blinkTimer: 2.5,
  isBlinking: false,
  blinkProgress: 0,
  chatterTimer: 0,
  particles: []
};

const MOODS = {
  friendly: {
    glow: "rgba(250, 204, 21, 0.25)",
    pupilColor: "#f8fafc",
    socketColor: "#0f172a",
    blush: "rgba(251, 113, 133, 0.35)"
  },
  sleepy: {
    glow: "rgba(148, 163, 184, 0.18)",
    pupilColor: "#cbd5e1",
    socketColor: "#111827",
    blush: "rgba(148, 163, 184, 0.22)"
  },
  spooky: {
    glow: "rgba(52, 211, 153, 0.38)",
    pupilColor: "#34d399",
    socketColor: "#020617",
    blush: "rgba(52, 211, 153, 0.15)"
  },
  excited: {
    glow: "rgba(251, 191, 36, 0.42)",
    pupilColor: "#fde047",
    socketColor: "#0f172a",
    blush: "rgba(244, 114, 182, 0.42)"
  }
};

// Web Audio synthesizer (no external audio files needed)
let audioCtx = null;

function getAudioContext() {
  if (!state.soundEnabled) return null;
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

function playBoneChatter() {
  const ctxAudio = getAudioContext();
  if (!ctxAudio) return;

  const now = ctxAudio.currentTime;
  const clicks = [0, 0.085, 0.17, 0.26, 0.36, 0.46];

  clicks.forEach((delay, idx) => {
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    const filter = ctxAudio.createBiquadFilter();

    // Short hollow woody/bone click
    osc.type = "triangle";
    const baseFreq = idx % 2 === 0 ? 520 : 610;
    osc.frequency.setValueAtTime(baseFreq, now + delay);
    osc.frequency.exponentialRampToValueAtTime(180, now + delay + 0.045);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(900 + (idx % 2) * 240, now + delay);
    filter.Q.setValueAtTime(3.2, now + delay);

    gain.gain.setValueAtTime(0.001, now + delay);
    gain.gain.linearRampToValueAtTime(0.24, now + delay + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.055);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctxAudio.destination);

    osc.start(now + delay);
    osc.stop(now + delay + 0.06);
  });
}

function playMoodSound(mood) {
  const ctxAudio = getAudioContext();
  if (!ctxAudio) return;

  const now = ctxAudio.currentTime;
  const osc = ctxAudio.createOscillator();
  const gain = ctxAudio.createGain();

  if (mood === "friendly") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(392, now);
    osc.frequency.exponentialRampToValueAtTime(587, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctxAudio.destination);
    osc.start(now);
    osc.stop(now + 0.23);
  } else if (mood === "sleepy") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.28);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    osc.connect(gain);
    gain.connect(ctxAudio.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  } else if (mood === "spooky") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.36);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(gain);
    gain.connect(ctxAudio.destination);
    osc.start(now);
    osc.stop(now + 0.44);
  } else if (mood === "excited") {
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const o = ctxAudio.createOscillator();
      const g = ctxAudio.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(freq, now + i * 0.065);
      g.gain.setValueAtTime(0.13, now + i * 0.065);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.16);
      o.connect(g);
      g.connect(ctxAudio.destination);
      o.start(now + i * 0.065);
      o.stop(now + i * 0.065 + 0.17);
    });
  }
}

function playBlinkTick() {
  const ctxAudio = getAudioContext();
  if (!ctxAudio || ctxAudio.state !== "running") return;
  const now = ctxAudio.currentTime;
  const osc = ctxAudio.createOscillator();
  const gain = ctxAudio.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(480, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.03);
  gain.gain.setValueAtTime(0.025, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
  osc.connect(gain);
  gain.connect(ctxAudio.destination);
  osc.start(now);
  osc.stop(now + 0.04);
}

// Pointer tracking
function updatePointer(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = width / rect.width;
  const scaleY = height / rect.height;
  const x = (clientX - rect.left) * scaleX;
  const y = (clientY - rect.top) * scaleY;

  const dx = (x - centerX) / (width * 0.5);
  const dy = (y - centerY) / (height * 0.5);

  state.targetX = Math.max(-1, Math.min(1, dx));
  state.targetY = Math.max(-1, Math.min(1, dy));
}

canvas.addEventListener("pointermove", (e) => {
  updatePointer(e.clientX, e.clientY);
});

canvas.addEventListener("pointerleave", () => {
  state.targetX = 0;
  state.targetY = 0;
});

canvas.addEventListener("click", () => {
  state.chatterTimer = 0.75;
  spawnSparkles(centerX + state.currentX * 16, centerY + state.currentY * 12, 12);
  playBoneChatter();
});

// Controls
document.getElementById("moodButtons").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-mood]");
  if (!btn) return;
  document.querySelectorAll("#moodButtons button").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  state.mood = btn.dataset.mood;
  spawnSparkles(centerX, centerY - 10, 8);
  playMoodSound(state.mood);
});

document.getElementById("sensitivity").addEventListener("input", (e) => {
  state.sensitivity = parseFloat(e.target.value);
});

document.getElementById("idleBob").addEventListener("change", (e) => {
  state.idleBob = e.target.checked;
});

document.getElementById("soundToggle").addEventListener("change", (e) => {
  state.soundEnabled = e.target.checked;
  if (state.soundEnabled) {
    playMoodSound(state.mood);
  }
});

function spawnSparkles(x, y, count) {
  const palette =
    state.mood === "spooky"
      ? ["#34d399", "#a7f3d0", "#ffffff"]
      : state.mood === "excited"
      ? ["#facc15", "#f472b6", "#38bdf8"]
      : ["#facc15", "#fef08a", "#e2e8f0"];

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 1.6 + Math.random() * 2.8;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2,
      radius: 3 + Math.random() * 3.5,
      alpha: 1,
      color: palette[Math.floor(Math.random() * palette.length)]
    });
  }
}

function drawParticles(dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.04;
    p.alpha -= dt * 1.4;
    if (p.alpha <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSleepyZ(time) {
  if (state.mood !== "sleepy") return;
  ctx.save();
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 20px system-ui, sans-serif";
  for (let i = 0; i < 3; i++) {
    const progress = (time * 0.45 + i * 0.33) % 1;
    const x = centerX + 78 + progress * 48 + Math.sin(progress * Math.PI * 2) * 6;
    const y = centerY - 58 - progress * 72;
    ctx.globalAlpha = Math.sin(progress * Math.PI) * 0.85;
    ctx.fillText(i === 2 ? "Z" : "z", x, y);
  }
  ctx.restore();
}

function drawSkull(time) {
  const moodCfg = MOODS[state.mood];
  const sens = state.sensitivity;

  const bobY = state.idleBob ? Math.sin(state.bobPhase) * 7 : 0;
  const headX = centerX + state.currentX * 18 * sens;
  const headY = centerY + state.currentY * 14 * sens + bobY;
  const tilt = state.currentX * 0.14 * sens;

  const chatterOffset =
    state.chatterTimer > 0 ? Math.abs(Math.sin(state.chatterTimer * 36)) * 11 : 0;

  // Ground shadow
  ctx.save();
  ctx.fillStyle = "rgba(2, 6, 23, 0.55)";
  ctx.beginPath();
  ctx.ellipse(centerX + state.currentX * 10, centerY + 122, 66 - bobY * 0.7, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Soft aura
  const aura = ctx.createRadialGradient(headX, headY - 12, 20, headX, headY - 12, 135);
  aura.addColorStop(0, moodCfg.glow);
  aura.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(headX, headY - 12, 135, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(headX, headY);
  ctx.rotate(tilt);

  // Subtle parallax offset for facial features
  const fx = state.currentX * 10 * sens;
  const fy = state.currentY * 7 * sens;

  // Jaw (behind skull bottom so chatter looks natural)
  ctx.save();
  ctx.translate(0, 56 + chatterOffset);
  ctx.fillStyle = "#e2e8f0";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-42, -16, 84, 50, [10, 10, 22, 22]);
  ctx.fill();
  ctx.stroke();

  // Teeth dividers
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (const tx of [-18, 0, 18]) {
    ctx.beginPath();
    ctx.moveTo(tx + fx * 0.25, 10);
    ctx.lineTo(tx + fx * 0.25, 32);
    ctx.stroke();
  }
  ctx.restore();

  // Main cranium
  ctx.fillStyle = "#f8fafc";
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, -14, 78, Math.PI * 0.85, Math.PI * 0.15, false);
  ctx.quadraticCurveTo(66, 48, 48, 56);
  ctx.lineTo(-48, 56);
  ctx.quadraticCurveTo(-66, 48, -69, 21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gloss highlight on top-left
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.beginPath();
  ctx.ellipse(-28, -58, 22, 10, -0.45, 0, Math.PI * 2);
  ctx.fill();

  // Cheek blush
  ctx.fillStyle = moodCfg.blush;
  ctx.beginPath();
  ctx.ellipse(-44 + fx * 0.5, 22 + fy * 0.4, 12, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(44 + fx * 0.5, 22 + fy * 0.4, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eye sockets
  const eyeOffsets = [-28, 28];
  const blinkScale = state.isBlinking ? Math.max(0.12, Math.abs(Math.cos(state.blinkProgress * Math.PI))) : 1;
  const eyeRadiusX = 20;
  const eyeRadiusY = state.mood === "sleepy" ? 13 : state.mood === "excited" ? 23 : 20;

  eyeOffsets.forEach((ox) => {
    const ex = ox + fx;
    const ey = -4 + fy;

    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(1, blinkScale);

    ctx.fillStyle = moodCfg.socketColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, eyeRadiusX, eyeRadiusY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clamped pupil tracking
    const px = Math.max(-7, Math.min(7, state.currentX * 8 * sens));
    const py = Math.max(-6, Math.min(6, state.currentY * 7 * sens));

    if (state.mood === "spooky") {
      ctx.shadowColor = moodCfg.pupilColor;
      ctx.shadowBlur = 12;
    }

    ctx.fillStyle = moodCfg.pupilColor;
    ctx.beginPath();
    ctx.arc(px, py, state.mood === "excited" ? 8 : 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Tiny catchlight
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px - 2.5, py - 2.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  });

  // Nose cavity (cute inverted heart/triangle)
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.moveTo(fx, 16 + fy * 0.8);
  ctx.quadraticCurveTo(fx + 10, 32 + fy * 0.8, fx + 5, 34 + fy * 0.8);
  ctx.quadraticCurveTo(fx, 30 + fy * 0.8, fx - 5, 34 + fy * 0.8);
  ctx.quadraticCurveTo(fx - 10, 32 + fy * 0.8, fx, 16 + fy * 0.8);
  ctx.fill();

  ctx.restore();
  drawSleepyZ(time);
}

let lastTime = performance.now();
function animate(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  // Smooth spring interpolation
  const lerp = 1 - Math.pow(0.001, dt);
  state.currentX += (state.targetX - state.currentX) * lerp;
  state.currentY += (state.targetY - state.currentY) * lerp;

  if (state.idleBob) {
    state.bobPhase += dt * 2.6;
  }

  // Blinking
  state.blinkTimer -= dt;
  if (state.blinkTimer <= 0 && !state.isBlinking) {
    state.isBlinking = true;
    state.blinkProgress = 0;
    playBlinkTick();
  }
  if (state.isBlinking) {
    state.blinkProgress += dt * 5.2;
    if (state.blinkProgress >= 1) {
      state.isBlinking = false;
      state.blinkTimer = 2.4 + Math.random() * 2.8;
    }
  }

  // Jaw chatter decay
  if (state.chatterTimer > 0) {
    state.chatterTimer = Math.max(0, state.chatterTimer - dt);
  }

  ctx.clearRect(0, 0, width, height);
  drawSkull(now / 1000);
  drawParticles(dt);

  requestAnimationFrame(animate);

  // Interactive robot mascot
  const robotCanvas = document.getElementById("robotCanvas");
  const robotCtx = robotCanvas.getContext("2d");
  const robotWidth = robotCanvas.width;
  const robotHeight = robotCanvas.height;
  const robotCenterX = robotWidth / 2;
  const robotCenterY = robotHeight / 2 + 16;

  const robotState = {
    targetX: 0,
    targetY: 0,
    currentX: 0,
    currentY: 0,
    mode: "friendly",
    idle: true,
    phase: 0,
    wave: 0,
    scan: 0
  };

  const ROBOT_MODES = {
    friendly: { primary: "#38bdf8", glow: "rgba(56, 189, 248, 0.28)", eye: "#67e8f9" },
    curious: { primary: "#a78bfa", glow: "rgba(167, 139, 250, 0.28)", eye: "#c4b5fd" },
    alert: { primary: "#fb7185", glow: "rgba(251, 113, 133, 0.28)", eye: "#fecdd3" }
  };

  function updateRobotPointer(clientX, clientY) {
    const rect = robotCanvas.getBoundingClientRect();
    const x = (clientX - rect.left) * (robotWidth / rect.width);
    const y = (clientY - rect.top) * (robotHeight / rect.height);
    robotState.targetX = Math.max(-1, Math.min(1, (x - robotCenterX) / (robotWidth * 0.5)));
    robotState.targetY = Math.max(-1, Math.min(1, (y - robotCenterY) / (robotHeight * 0.5)));
  }

  robotCanvas.addEventListener("pointermove", (e) => updateRobotPointer(e.clientX, e.clientY));
  robotCanvas.addEventListener("pointerleave", () => {
    robotState.targetX = 0;
    robotState.targetY = 0;
  });
  robotCanvas.addEventListener("click", () => {
    robotState.wave = 1;
    robotState.scan = 1;
  });

  document.getElementById("robotModeButtons").addEventListener("click", (e) => {
    const button = e.target.closest("button[data-mode]");
    if (!button) return;
    document.querySelectorAll("#robotModeButtons button").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    robotState.mode = button.dataset.mode;
    robotState.scan = 1;
  });

  document.getElementById("robotIdle").addEventListener("change", (e) => {
    robotState.idle = e.target.checked;
  });

  function drawRobot(time) {
    const dt = 1 / 60;
    const mode = ROBOT_MODES[robotState.mode];
    const bob = robotState.idle ? Math.sin(robotState.phase) * 6 : 0;
    const headX = robotCenterX + robotState.currentX * 14;
    const headY = robotCenterY - 28 + robotState.currentY * 10 + bob;
    const tilt = robotState.currentX * 0.08;

    robotState.phase += dt * 2.4;
    robotState.wave = Math.max(0, robotState.wave - dt * 0.8);
    robotState.scan = Math.max(0, robotState.scan - dt * 0.7);

    robotCtx.save();
    robotCtx.fillStyle = "rgba(2, 6, 23, 0.55)";
    robotCtx.beginPath();
    robotCtx.ellipse(robotCenterX, robotCenterY + 150, 88, 16, 0, 0, Math.PI * 2);
    robotCtx.fill();
    robotCtx.restore();

    const aura = robotCtx.createRadialGradient(headX, headY, 20, headX, headY, 150);
    aura.addColorStop(0, mode.glow);
    aura.addColorStop(1, "rgba(0, 0, 0, 0)");
    robotCtx.fillStyle = aura;
    robotCtx.beginPath();
    robotCtx.arc(headX, headY, 150, 0, Math.PI * 2);
    robotCtx.fill();

    robotCtx.save();
    robotCtx.translate(headX, headY);
    robotCtx.rotate(tilt);

    // Antenna
    robotCtx.strokeStyle = "#cbd5e1";
    robotCtx.lineWidth = 7;
    robotCtx.lineCap = "round";
    robotCtx.beginPath();
    robotCtx.moveTo(0, -74);
    robotCtx.lineTo(18, -112);
    robotCtx.stroke();
    robotCtx.fillStyle = mode.primary;
    robotCtx.beginPath();
    robotCtx.arc(20, -114, 11, 0, Math.PI * 2);
    robotCtx.fill();

    // Ears
    robotCtx.fillStyle = "#64748b";
    robotCtx.strokeStyle = "#0f172a";
    robotCtx.lineWidth = 6;
    robotCtx.beginPath();
    robotCtx.roundRect(-104, -40, 24, 62, 10);
    robotCtx.roundRect(80, -40, 24, 62, 10);
    robotCtx.fill();
    robotCtx.stroke();

    // Head
    robotCtx.fillStyle = "#dbeafe";
    robotCtx.strokeStyle = "#0f172a";
    robotCtx.lineWidth = 8;
    robotCtx.beginPath();
    robotCtx.roundRect(-82, -74, 164, 118, 32);
    robotCtx.fill();
    robotCtx.stroke();

    // Face screen
    robotCtx.fillStyle = "#0f172a";
    robotCtx.beginPath();
    robotCtx.roundRect(-63, -50, 126, 66, 22);
    robotCtx.fill();

    // Tracking eyes
    const eyeX = robotState.currentX * 8;
    const eyeY = robotState.currentY * 5;
    [-31, 31].forEach((x) => {
      robotCtx.fillStyle = mode.eye;
      robotCtx.shadowColor = mode.eye;
      robotCtx.shadowBlur = robotState.mode === "alert" ? 18 : 10;
      robotCtx.beginPath();
      robotCtx.arc(x + eyeX, -20 + eyeY, 10, 0, Math.PI * 2);
      robotCtx.fill();
    });
    robotCtx.shadowBlur = 0;

    // Mouth
    robotCtx.strokeStyle = mode.eye;
    robotCtx.lineWidth = 5;
    robotCtx.beginPath();
    if (robotState.mode === "curious") {
      robotCtx.arc(4, -2, 18, 0.15 * Math.PI, 0.85 * Math.PI);
    } else if (robotState.mode === "alert") {
      robotCtx.moveTo(-18, 3);
      robotCtx.lineTo(18, 3);
    } else {
      robotCtx.arc(0, -8, 24, 0.12 * Math.PI, 0.88 * Math.PI);
    }
    robotCtx.stroke();

    if (robotState.scan > 0) {
      robotCtx.strokeStyle = mode.primary;
      robotCtx.globalAlpha = robotState.scan;
      robotCtx.lineWidth = 3;
      robotCtx.beginPath();
      robotCtx.moveTo(-58, -35);
      robotCtx.lineTo(58, -35);
      robotCtx.moveTo(-58, -35);
      robotCtx.lineTo(-58 + robotState.scan * 116, -35);
      robotCtx.stroke();
      robotCtx.globalAlpha = 1;
    }

    robotCtx.restore();

    // Body
    robotCtx.save();
    robotCtx.translate(headX, headY);
    robotCtx.fillStyle = "#94a3b8";
    robotCtx.strokeStyle = "#0f172a";
    robotCtx.lineWidth = 7;
    robotCtx.beginPath();
    robotCtx.roundRect(-72, 58, 144, 112, 24);
    robotCtx.fill();
    robotCtx.stroke();

    robotCtx.fillStyle = mode.primary;
    robotCtx.beginPath();
    robotCtx.roundRect(-42, 78, 84, 48, 14);
    robotCtx.fill();
    robotCtx.fillStyle = "#f8fafc";
    robotCtx.beginPath();
    robotCtx.arc(-18, 102, 7, 0, Math.PI * 2);
    robotCtx.fill();
    robotCtx.fillStyle = mode.eye;
    robotCtx.beginPath();
    robotCtx.arc(9, 102, 7, 0, Math.PI * 2);
    robotCtx.fill();

    // Arms
    const waveAngle = robotState.wave > 0 ? -0.9 - robotState.wave * 0.7 : -0.2;
    robotCtx.strokeStyle = "#94a3b8";
    robotCtx.lineWidth = 18;
    robotCtx.lineCap = "round";
    robotCtx.beginPath();
    robotCtx.moveTo(-72, 78);
    robotCtx.lineTo(-112, 122);
    robotCtx.moveTo(72, 78);
    robotCtx.lineTo(112 + Math.sin(waveAngle) * 26, 122 + Math.cos(waveAngle) * 20);
    robotCtx.stroke();

    // Feet
    robotCtx.fillStyle = "#64748b";
    robotCtx.beginPath();
    robotCtx.roundRect(-52, 158, 40, 22, 10);
    robotCtx.roundRect(12, 158, 40, 22, 10);
    robotCtx.fill();
    robotCtx.restore();
  }

  let robotLastTime = performance.now();
  function animateRobot(now) {
    const dt = Math.min(0.05, (now - robotLastTime) / 1000);
    robotLastTime = now;
    const lerp = 1 - Math.pow(0.001, dt);
    robotState.currentX += (robotState.targetX - robotState.currentX) * lerp;
    robotState.currentY += (robotState.targetY - robotState.currentY) * lerp;

    robotCtx.clearRect(0, 0, robotWidth, robotHeight);
    drawRobot(now / 1000);
    requestAnimationFrame(animateRobot);
  }

  requestAnimationFrame(animateRobot);
}

requestAnimationFrame(animate);
