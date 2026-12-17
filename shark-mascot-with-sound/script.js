const canvas = document.getElementById("sharkCanvas");
const ctx = canvas.getContext("2d");

const width = canvas.width;
const height = canvas.height;
const centerX = width / 2;
const centerY = height / 2 + 12;

const state = {
  targetX: 0,
  targetY: 0,
  currentX: 0,
  currentY: 0,
  facing: 1, // 1 = right, -1 = left
  mood: "happy",
  sensitivity: 1.0,
  idleSwim: true,
  soundEnabled: true,
  swimPhase: 0,
  blinkTimer: 2.8,
  isBlinking: false,
  blinkProgress: 0,
  chompTimer: 0,
  bubbleSpawnTimer: 0,
  bubbles: [],
  sparkles: [],
  fish: []
};

const MOODS = {
  happy: {
    body: "#607898",      // slate blue inspired by the pixel shark
    bodyDark: "#465b76",
    belly: "#f8fafc",
    glow: "rgba(56, 189, 248, 0.25)",
    blush: "rgba(251, 113, 133, 0.45)",
    swimSpeed: 3.2
  },
  sleepy: {
    body: "#64748b",
    bodyDark: "#475569",
    belly: "#e2e8f0",
    glow: "rgba(148, 163, 184, 0.16)",
    blush: "rgba(148, 163, 184, 0.25)",
    swimSpeed: 1.4
  },
  hungry: {
    body: "#4f6d8f",
    bodyDark: "#334c69",
    belly: "#f8fafc",
    glow: "rgba(251, 146, 60, 0.26)",
    blush: "rgba(251, 146, 60, 0.35)",
    swimSpeed: 4.5
  },
  zoomies: {
    body: "#3b82f6",
    bodyDark: "#1d4ed8",
    belly: "#ffffff",
    glow: "rgba(34, 211, 238, 0.38)",
    blush: "rgba(244, 114, 182, 0.5)",
    swimSpeed: 7.2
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

function playChompSound() {
  const ac = getAudioContext();
  if (!ac) return;
  const now = ac.currentTime;

  // Double cute chomp snap
  [0, 0.14].forEach((offset, idx) => {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = "triangle";
    const startFreq = idx === 0 ? 440 : 520;
    osc.frequency.setValueAtTime(startFreq, now + offset);
    osc.frequency.exponentialRampToValueAtTime(110, now + offset + 0.08);

    gain.gain.setValueAtTime(0.001, now + offset);
    gain.gain.linearRampToValueAtTime(0.28, now + offset + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.095);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.11);
  });

  // Bubble pop right after chomp
  setTimeout(() => playBubblePop(1.2), 180);
}

function playBubblePop(pitchMult = 1) {
  const ac = getAudioContext();
  if (!ac || ac.state !== "running") return;
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(280 * pitchMult, now);
  osc.frequency.exponentialRampToValueAtTime(760 * pitchMult, now + 0.065);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.09, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.09);
}

function playMoodSound(mood) {
  const ac = getAudioContext();
  if (!ac) return;
  const now = ac.currentTime;

  if (mood === "happy") {
    [440, 554.37, 659.25].forEach((freq, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(freq, now + i * 0.055);
      g.gain.setValueAtTime(0.12, now + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.14);
      o.connect(g);
      g.connect(ac.destination);
      o.start(now + i * 0.055);
      o.stop(now + i * 0.055 + 0.15);
    });
  } else if (mood === "sleepy") {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(300, now);
    o.frequency.exponentialRampToValueAtTime(160, now + 0.28);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    o.connect(g);
    g.connect(ac.destination);
    o.start(now);
    o.stop(now + 0.34);
  } else if (mood === "hungry") {
    // Low playful "dun-dun" shark riff
    [130.81, 138.59].forEach((freq, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "sawtooth";
      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(420, now + i * 0.16);
      o.frequency.setValueAtTime(freq, now + i * 0.16);
      g.gain.setValueAtTime(0.001, now + i * 0.16);
      g.gain.linearRampToValueAtTime(0.14, now + i * 0.16 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.14);
      o.connect(filter);
      filter.connect(g);
      g.connect(ac.destination);
      o.start(now + i * 0.16);
      o.stop(now + i * 0.16 + 0.15);
    });
  } else if (mood === "zoomies") {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(320, now);
    o.frequency.exponentialRampToValueAtTime(980, now + 0.18);
    g.gain.setValueAtTime(0.13, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    o.connect(g);
    g.connect(ac.destination);
    o.start(now);
    o.stop(now + 0.24);
  }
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

  if (Math.abs(dx) > 0.08) {
    state.facing = dx >= 0 ? 1 : -1;
  }
}

canvas.addEventListener("pointermove", (e) => {
  updatePointer(e.clientX, e.clientY);
});

canvas.addEventListener("pointerleave", () => {
  state.targetX = 0;
  state.targetY = 0;
});

canvas.addEventListener("click", () => {
  state.chompTimer = 0.48;
  playChompSound();
  const mouthX = centerX + state.currentX * 36 * state.sensitivity + state.facing * 72;
  const mouthY = centerY + state.currentY * 26 * state.sensitivity + 10;
  spawnBubbles(mouthX, mouthY, 8);
  spawnSparkles(mouthX, mouthY, 7);
});

// Controls
document.getElementById("moodButtons").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-mood]");
  if (!btn) return;
  document.querySelectorAll("#moodButtons button").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  state.mood = btn.dataset.mood;
  playMoodSound(state.mood);
  spawnBubbles(centerX, centerY - 20, 6);
});

document.getElementById("sensitivity").addEventListener("input", (e) => {
  state.sensitivity = parseFloat(e.target.value);
});

document.getElementById("idleSwim").addEventListener("change", (e) => {
  state.idleSwim = e.target.checked;
});

document.getElementById("soundToggle").addEventListener("change", (e) => {
  state.soundEnabled = e.target.checked;
  if (state.soundEnabled) playMoodSound(state.mood);
});

document.getElementById("addFishButton").addEventListener("click", () => {
  spawnFish(3);
  playBubblePop(1.6);
});

function spawnBubbles(x, y, count) {
  for (let i = 0; i < count; i++) {
    state.bubbles.push({
      x: x + (Math.random() - 0.5) * 26,
      y: y + (Math.random() - 0.5) * 18,
      r: 4 + Math.random() * 6.5,
      vy: 0.9 + Math.random() * 1.4,
      wobble: Math.random() * Math.PI * 2,
      alpha: 0.85
    });
  }
}

function spawnSparkles(x, y, count) {
  const colors = ["#e0f2fe", "#7dd3fc", "#fde047"];
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 1.6 + Math.random() * 2.5;
    state.sparkles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.8,
      r: 2.5 + Math.random() * 2.5,
      alpha: 1,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }
}

function spawnFish(count) {
  const colors = ["#fbbf24", "#fb7185", "#a3e635", "#f0abfc", "#67e8f9"];

  for (let i = 0; i < count; i++) {
    const facing = Math.random() > 0.5 ? 1 : -1;
    state.fish.push({
      x: facing === 1 ? -35 : width + 35,
      y: 70 + Math.random() * (height - 135),
      vx: facing * (22 + Math.random() * 28),
      facing,
      scale: 0.65 + Math.random() * 0.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      phase: Math.random() * Math.PI * 2,
      bobOffset: Math.random() * 16
    });
  }

  if (state.fish.length > 12) {
    state.fish.splice(0, state.fish.length - 12);
  }
}

function drawOceanBackground(time) {
  // Subtle diagonal light rays from surface
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const sway = Math.sin(time * 0.6 + i * 1.4) * 18;
    const x = 80 + i * 125 + sway;
    const grad = ctx.createLinearGradient(x, 0, x + 50, height * 0.85);
    grad.addColorStop(0, "rgba(186, 230, 253, 0.11)");
    grad.addColorStop(1, "rgba(186, 230, 253, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 24, 0);
    ctx.lineTo(x + 28, 0);
    ctx.lineTo(x + 95, height * 0.9);
    ctx.lineTo(x - 5, height * 0.9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawBubbles(dt) {
  for (let i = state.bubbles.length - 1; i >= 0; i--) {
    const b = state.bubbles[i];
    b.y -= b.vy;
    b.wobble += dt * 4;
    b.x += Math.sin(b.wobble) * 0.6;
    b.alpha -= dt * 0.35;
    if (b.alpha <= 0 || b.y < -15) {
      state.bubbles.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = b.alpha;
    ctx.strokeStyle = "#bae6fd";
    ctx.lineWidth = 2;
    ctx.fillStyle = "rgba(186, 230, 253, 0.18)";
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.beginPath();
    ctx.arc(b.x - b.r * 0.32, b.y - b.r * 0.32, b.r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSparkles(dt) {
  for (let i = state.sparkles.length - 1; i >= 0; i--) {
    const p = state.sparkles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.alpha -= dt * 1.6;
    if (p.alpha <= 0) {
      state.sparkles.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFish(dt) {
  for (let i = state.fish.length - 1; i >= 0; i--) {
    const fish = state.fish[i];
    fish.x += fish.vx * dt;
    fish.phase += dt * 5;

    if ((fish.facing === 1 && fish.x > width + 55) ||
        (fish.facing === -1 && fish.x < -55)) {
      state.fish.splice(i, 1);
      continue;
    }

    const y = fish.y + Math.sin(fish.phase + fish.bobOffset) * 5;

    ctx.save();
    ctx.translate(fish.x, y);
    ctx.scale(fish.facing * fish.scale, fish.scale);

    // Tail
    ctx.fillStyle = fish.color;
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-34, -10 + Math.sin(fish.phase * 1.2) * 3);
    ctx.lineTo(-31, 10 + Math.sin(fish.phase * 1.2) * 3);
    ctx.closePath();
    ctx.fill();

    // Body
    ctx.fillStyle = fish.color;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Fin
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(5, -17);
    ctx.lineTo(10, -6);
    ctx.closePath();
    ctx.fill();

    // Eye
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(13, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawShark(time) {
  const moodCfg = MOODS[state.mood];
  const sens = state.sensitivity;

  const bobY = state.idleSwim ? Math.sin(state.swimPhase) * 8 : 0;
  const x = centerX + state.currentX * 42 * sens;
  const y = centerY + state.currentY * 32 * sens + bobY;
  const tilt = state.currentY * 0.22 * sens * state.facing;

  const tailWag = Math.sin(state.swimPhase * (state.mood === "zoomies" ? 2.4 : 1.4)) * 0.22;
  const finSway = Math.sin(state.swimPhase * 1.2 + 0.8) * 0.14;
  const chompOpen =
    state.chompTimer > 0 ? Math.abs(Math.sin(state.chompTimer * 22)) * 0.85 : 0;

  // Soft water aura behind shark
  const aura = ctx.createRadialGradient(x, y, 20, x, y, 130);
  aura.addColorStop(0, moodCfg.glow);
  aura.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(x, y, 130, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(state.facing, 1);
  ctx.rotate(tilt);

  const outline = "#0f172a";

  // Tail fin (animated wag)
  ctx.save();
  ctx.translate(-82, 0);
  ctx.rotate(tailWag);
  ctx.fillStyle = moodCfg.bodyDark;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 6;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(10, -8);
  ctx.quadraticCurveTo(-24, -46, -42, -38);
  ctx.quadraticCurveTo(-26, -10, -24, 0);
  ctx.quadraticCurveTo(-26, 10, -40, 38);
  ctx.quadraticCurveTo(-20, 44, 10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Tall dorsal fin
  ctx.fillStyle = moodCfg.body;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 6;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-22, -34);
  ctx.quadraticCurveTo(-18, -86, -4, -84);
  ctx.quadraticCurveTo(18, -60, 26, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Back side fin
  ctx.save();
  ctx.translate(-22, 34);
  ctx.rotate(-finSway);
  ctx.fillStyle = moodCfg.bodyDark;
  ctx.beginPath();
  ctx.moveTo(-8, -4);
  ctx.quadraticCurveTo(-22, 26, -4, 30);
  ctx.quadraticCurveTo(12, 24, 12, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Main chubby body
  ctx.fillStyle = moodCfg.body;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 88, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crisp white belly patch (clipped inside body)
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 85, 43, 0, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = moodCfg.belly;
  ctx.beginPath();
  ctx.ellipse(26, 36, 78, 32, -0.06, 0, Math.PI * 2);
  ctx.fill();

  // Subtle top sheen
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  ctx.beginPath();
  ctx.ellipse(-6, -24, 48, 11, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Re-stroke body outline cleanly over belly
  ctx.strokeStyle = outline;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 88, 46, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Two cute gill slits (nod to the uploaded pixel shark)
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (const gx of [-18, -4]) {
    ctx.beginPath();
    ctx.moveTo(gx, -8);
    ctx.lineTo(gx, 10);
    ctx.stroke();
  }

  // Front pectoral fin
  ctx.save();
  ctx.translate(2, 26);
  ctx.rotate(finSway);
  ctx.fillStyle = moodCfg.body;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5.5;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.quadraticCurveTo(-24, 30, -2, 34);
  ctx.quadraticCurveTo(16, 26, 16, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Cute rosy cheek
  ctx.fillStyle = moodCfg.blush;
  ctx.beginPath();
  ctx.ellipse(32, 12, 10, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eye (with blink & slight pupil tracking)
  const blinkScale = state.isBlinking ? Math.max(0.14, Math.abs(Math.cos(state.blinkProgress * Math.PI))) : 1;
  ctx.save();
  ctx.translate(46, -6);
  ctx.scale(1, blinkScale);

  const eyeRadiusY = state.mood === "sleepy" ? 6.5 : state.mood === "zoomies" ? 12 : 10;
  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.5, eyeRadiusY, 0, 0, Math.PI * 2);
  ctx.fill();

  // Catchlight tracks cursor slightly
  const px = state.currentX * 2 * state.facing;
  const py = state.currentY * 2;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(2 + px * 0.5, -3 + py * 0.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Cute mouth / chomp animation
  if (chompOpen > 0.08 || state.mood === "hungry") {
    const mouthH = chompOpen > 0.08 ? 16 * chompOpen + 6 : 9;
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.moveTo(46, 18);
    ctx.quadraticCurveTo(68, 18 + mouthH, 84, 10);
    ctx.quadraticCurveTo(68, 22 - mouthH * 0.45, 46, 18);
    ctx.fill();

    // Cute tiny shark teeth
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 3; i++) {
      const tx = 54 + i * 9;
      ctx.beginPath();
      ctx.moveTo(tx - 3.5, 16);
      ctx.lineTo(tx, 16 + Math.min(7, mouthH * 0.5));
      ctx.lineTo(tx + 3.5, 14.5);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Gentle happy smile
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(50, 20);
    ctx.quadraticCurveTo(66, 24, 78, 16);
    ctx.stroke();
  }

  ctx.restore();

  // Sleepy Zzz particles
  if (state.mood === "sleepy") {
    ctx.save();
    ctx.fillStyle = "#bae6fd";
    ctx.font = "bold 20px system-ui, sans-serif";
    for (let i = 0; i < 3; i++) {
      const p = (time * 0.45 + i * 0.33) % 1;
      const zx = x + state.facing * 52 + p * 38;
      const zy = y - 52 - p * 60;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.85;
      ctx.fillText(i === 2 ? "Z" : "z", zx, zy);
    }
    ctx.restore();
  }
}

let lastTime = performance.now();
function animate(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  const moodCfg = MOODS[state.mood];
  const lerp = 1 - Math.pow(0.002, dt);
  state.currentX += (state.targetX - state.currentX) * lerp;
  state.currentY += (state.targetY - state.currentY) * lerp;

  if (state.idleSwim) {
    state.swimPhase += dt * moodCfg.swimSpeed;
  }

  // Ambient bubbles
  state.bubbleSpawnTimer -= dt;
  if (state.bubbleSpawnTimer <= 0) {
    const mouthX = centerX + state.currentX * 42 * state.sensitivity + state.facing * 82;
    const mouthY = centerY + state.currentY * 32 * state.sensitivity;
    spawnBubbles(mouthX, mouthY, 1);
    state.bubbleSpawnTimer = state.mood === "zoomies" ? 0.32 : 0.85 + Math.random() * 0.8;
  }

  // Blinking
  state.blinkTimer -= dt;
  if (state.blinkTimer <= 0 && !state.isBlinking) {
    state.isBlinking = true;
    state.blinkProgress = 0;
  }
  if (state.isBlinking) {
    state.blinkProgress += dt * 5.4;
    if (state.blinkProgress >= 1) {
      state.isBlinking = false;
      state.blinkTimer = 2.6 + Math.random() * 2.8;
    }
  }

  if (state.chompTimer > 0) {
    state.chompTimer = Math.max(0, state.chompTimer - dt);
  }

  ctx.clearRect(0, 0, width, height);
  drawOceanBackground(now / 1000);
  drawFish(dt);
  drawBubbles(dt);
  drawShark(now / 1000);
  drawSparkles(dt);

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
