/* ============================================================
   MATH BLASTER ACADEMY - Moteur de jeu principal
   ============================================================ */

/* ---- Configuration générale ---- */
const CONFIG = {
  gameDuration: 60,       // secondes
  startLives: 3,
  pointsCorrect: 10,
  pointsBonus: 5,         // bonus si réponse rapide (< 3s)
  targetCount: 4,         // nombre de cibles affichées
  targetMinSpeed: 0.6,
  targetMaxSpeed: 1.8,
  targetRadius: 48,
  difficultyIncreaseEvery: 5 // augmente la difficulté tous les N points corrects
};

/* ---- État global ---- */
let state = {
  screen: 'home',       // 'home' | 'game' | 'end'
  level: 'ce2',
  mode: 'addition',
  score: 0,
  lives: CONFIG.startLives,
  timeLeft: CONFIG.gameDuration,
  correctAnswers: 0,
  wrongAnswers: 0,
  paused: false,
  soundOn: true,
  currentQuestion: null,
  targets: [],
  animFrame: null,
  timerInterval: null,
  questionStartTime: 0,
  questionCount: 0,
  difficultyLevel: 1,
  particles: [],
  bestScore: 0
};

/* ---- Canvas ---- */
let canvas, ctx;

/* ---- Emojis de cibles (non violents, rigolos) ---- */
const TARGET_EMOJIS = ['👾', '🛸', '🌀', '💫', '⭐', '🔵', '🟡', '🟢', '🟣', '🌟', '💥', '🎈'];
const TARGET_COLORS = [
  ['#7c3aed', '#a78bfa'],
  ['#0891b2', '#67e8f9'],
  ['#059669', '#6ee7b7'],
  ['#d97706', '#fcd34d'],
  ['#db2777', '#f9a8d4'],
  ['#7c3aed', '#c4b5fd'],
  ['#ea580c', '#fdba74'],
  ['#0d9488', '#5eead4']
];

/* ============================================================
   INITIALISATION
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  canvas = document.getElementById('game-canvas');
  ctx = canvas.getContext('2d');

  loadBestScore();
  setupHomeListeners();
  setupGameListeners();
  setupEndListeners();
  showScreen('home');
});

/* ============================================================
   NAVIGATION ENTRE ÉCRANS
   ============================================================ */
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + name).classList.add('active');
  state.screen = name;
}

/* ============================================================
   ÉCRAN D'ACCUEIL - Listeners
   ============================================================ */
function setupHomeListeners() {
  // Sélection niveau
  document.querySelectorAll('.level-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.level-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.level = btn.dataset.level;
    });
  });

  // Sélection mode
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.mode = btn.dataset.mode;
    });
  });

  // Bouton Commencer
  document.getElementById('btn-start').addEventListener('click', startGame);

  // Son
  document.getElementById('btn-sound-home').addEventListener('click', toggleSound);
}

/* ============================================================
   DÉMARRAGE DU JEU
   ============================================================ */
function startGame() {
  state.score = 0;
  state.lives = CONFIG.startLives;
  state.timeLeft = CONFIG.gameDuration;
  state.correctAnswers = 0;
  state.wrongAnswers = 0;
  state.paused = false;
  state.questionCount = 0;
  state.difficultyLevel = 1;
  state.targets = [];
  state.particles = [];

  updateHUD();
  showScreen('game');
  resizeCanvas();
  generateQuestion();
  startTimer();
  requestAnimationFrame(gameLoop);
}

/* ============================================================
   ÉCRAN DE JEU - Listeners
   ============================================================ */
function setupGameListeners() {
  canvas.addEventListener('click', handleCanvasClick);
  canvas.addEventListener('touchend', handleCanvasTouch, { passive: false });

  document.getElementById('btn-pause').addEventListener('click', togglePause);
  document.getElementById('btn-resume').addEventListener('click', togglePause);
  document.getElementById('btn-quit').addEventListener('click', () => {
    clearInterval(state.timerInterval);
    cancelAnimationFrame(state.animFrame);
    showScreen('home');
  });
  document.getElementById('btn-quit-pause').addEventListener('click', () => {
    clearInterval(state.timerInterval);
    cancelAnimationFrame(state.animFrame);
    document.getElementById('pause-overlay').classList.add('hidden');
    showScreen('home');
  });
  document.getElementById('btn-sound-game').addEventListener('click', toggleSound);
  document.getElementById('btn-next').addEventListener('click', resumeAfterExplanation);

  window.addEventListener('resize', resizeCanvas);
}

function setupEndListeners() {
  document.getElementById('btn-replay').addEventListener('click', startGame);
  document.getElementById('btn-home').addEventListener('click', () => showScreen('home'));
}

/* ============================================================
   CANVAS - Taille dynamique
   ============================================================ */
function resizeCanvas() {
  const gameScreen = document.getElementById('screen-game');
  const hud = document.querySelector('.hud');
  const questionArea = document.querySelector('.question-area');

  const availH = gameScreen.clientHeight - hud.offsetHeight - questionArea.offsetHeight;
  canvas.width = gameScreen.clientWidth;
  canvas.height = Math.max(availH, 200);

  // Repositionner les cibles existantes si elles sortent du canvas
  state.targets.forEach(t => {
    if (t.x + t.radius > canvas.width) t.x = canvas.width - t.radius;
    if (t.y + t.radius > canvas.height) t.y = canvas.height - t.radius;
  });
}

/* ============================================================
   TIMER
   ============================================================ */
function startTimer() {
  clearInterval(state.timerInterval);
  state.timerInterval = setInterval(() => {
    if (state.paused) return;
    state.timeLeft--;
    updateHUD();

    const timerEl = document.getElementById('timer-display');
    if (state.timeLeft <= 10) {
      timerEl.parentElement.classList.add('timer-alert');
      playBeep(880, 0.05, 0.1);
    }
    if (state.timeLeft <= 0) endGame();
  }, 1000);
}

/* ============================================================
   BOUCLE DE JEU (requestAnimationFrame)
   ============================================================ */
function gameLoop() {
  if (state.screen !== 'game') return;
  state.animFrame = requestAnimationFrame(gameLoop);
  if (state.paused) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawBackground();
  updateAndDrawTargets();
  updateAndDrawParticles();
}

/* ---- Fond du canvas ---- */
function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, '#0a0a2e');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // petits points étoiles
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 137.5 + 10) % canvas.width;
    const y = (i * 97.3 + 20) % canvas.height;
    const r = (i % 3 === 0) ? 1.5 : 0.8;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ============================================================
   CIBLES
   ============================================================ */
function spawnTarget(value, isCorrect) {
  const r = CONFIG.targetRadius;
  const colorPair = TARGET_COLORS[Math.floor(Math.random() * TARGET_COLORS.length)];
  const speed = CONFIG.targetMinSpeed + Math.random() * (CONFIG.targetMaxSpeed - CONFIG.targetMinSpeed) * state.difficultyLevel;
  const angle = Math.random() * Math.PI * 2;

  return {
    value,
    isCorrect,
    x: r + Math.random() * (canvas.width - 2 * r),
    y: r + Math.random() * (canvas.height - 2 * r),
    radius: r,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    color1: colorPair[0],
    color2: colorPair[1],
    emoji: TARGET_EMOJIS[Math.floor(Math.random() * TARGET_EMOJIS.length)],
    pulsePhase: Math.random() * Math.PI * 2,
    alive: true,
    hitAnim: 0
  };
}

function generateTargets(correctAnswer) {
  const wrong = generateWrongAnswers(correctAnswer, CONFIG.targetCount - 1);
  const values = [correctAnswer, ...wrong];
  shuffleArray(values);

  state.targets = values.map(v => spawnTarget(v, v === correctAnswer));

  // S'assurer qu'aucune cible ne chevauche trop une autre
  spreadTargets();
}

function spreadTargets() {
  for (let pass = 0; pass < 10; pass++) {
    for (let i = 0; i < state.targets.length; i++) {
      for (let j = i + 1; j < state.targets.length; j++) {
        const a = state.targets[i];
        const b = state.targets[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const minDist = (a.radius + b.radius) * 1.2;
        if (dist < minDist && dist > 0) {
          const push = (minDist - dist) / 2;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
          clampTarget(a);
          clampTarget(b);
        }
      }
    }
  }
}

function clampTarget(t) {
  t.x = Math.max(t.radius, Math.min(canvas.width - t.radius, t.x));
  t.y = Math.max(t.radius, Math.min(canvas.height - t.radius, t.y));
}

function updateAndDrawTargets() {
  state.targets.forEach(t => {
    if (!t.alive) return;

    // Mouvement
    t.x += t.vx;
    t.y += t.vy;

    // Rebond sur les bords
    if (t.x - t.radius <= 0) { t.x = t.radius; t.vx = Math.abs(t.vx); }
    if (t.x + t.radius >= canvas.width) { t.x = canvas.width - t.radius; t.vx = -Math.abs(t.vx); }
    if (t.y - t.radius <= 0) { t.y = t.radius; t.vy = Math.abs(t.vy); }
    if (t.y + t.radius >= canvas.height) { t.y = canvas.height - t.radius; t.vy = -Math.abs(t.vy); }

    // Pulse animée
    t.pulsePhase += 0.04;
    const pulse = 1 + 0.06 * Math.sin(t.pulsePhase);

    drawTarget(t, pulse);
  });
}

function drawTarget(t, pulse) {
  const r = t.radius * pulse;
  ctx.save();
  ctx.translate(t.x, t.y);

  // Halo externe
  const halo = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.6);
  halo.addColorStop(0, t.color1 + '55');
  halo.addColorStop(1, 'transparent');
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
  ctx.fillStyle = halo;
  ctx.fill();

  // Corps de la cible
  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r);
  grad.addColorStop(0, t.color2 + 'ee');
  grad.addColorStop(0.6, t.color1 + 'dd');
  grad.addColorStop(1, '#000000aa');
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Bordure lumineuse
  ctx.strokeStyle = t.color2;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Emoji
  ctx.font = `${r * 0.55}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t.emoji, 0, -r * 0.28);

  // Valeur numérique
  ctx.font = `bold ${Math.min(r * 0.52, 22)}px ${getComputedStyle(document.body).fontFamily}`;
  ctx.fillStyle = 'white';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 4;
  ctx.fillText(String(t.value), 0, r * 0.32);
  ctx.shadowBlur = 0;

  ctx.restore();
}

/* ============================================================
   GESTION DES CLICS / TOUCHES
   ============================================================ */
function handleCanvasClick(e) {
  if (state.paused) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = (e.clientX - rect.left) * scaleX;
  const y = (e.clientY - rect.top) * scaleY;
  checkHit(x, y);
}

function handleCanvasTouch(e) {
  e.preventDefault();
  if (state.paused) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const touch = e.changedTouches[0];
  const x = (touch.clientX - rect.left) * scaleX;
  const y = (touch.clientY - rect.top) * scaleY;
  checkHit(x, y);
}

function checkHit(x, y) {
  if (!state.currentQuestion) return;

  for (const target of state.targets) {
    if (!target.alive) continue;
    const dx = x - target.x;
    const dy = y - target.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= target.radius) {
      target.alive = false;
      handleTargetHit(target, x, y);
      return;
    }
  }
}

function handleTargetHit(target, x, y) {
  if (target.isCorrect) {
    handleCorrect(target, x, y);
  } else {
    handleWrong(target, x, y);
  }
}

/* ============================================================
   RÉPONSE CORRECTE
   ============================================================ */
function handleCorrect(target, x, y) {
  state.correctAnswers++;
  state.questionCount++;

  // Bonus si rapide
  const elapsed = (Date.now() - state.questionStartTime) / 1000;
  const bonus = elapsed < 3 ? CONFIG.pointsBonus : 0;
  state.score += CONFIG.pointsCorrect + bonus;

  // Augmenter difficulté
  if (state.correctAnswers % CONFIG.difficultyIncreaseEvery === 0) {
    state.difficultyLevel = Math.min(state.difficultyLevel + 0.2, 3);
  }

  spawnParticles(x, y, '#10b981');
  playBeep(660, 0.15, 0.15);
  playBeep(880, 0.1, 0.1, 0.12);

  showFeedback(bonus > 0 ? '🌟 Bravo ! +' + (CONFIG.pointsCorrect + bonus) : '✅ Bravo !', 'correct');

  updateHUD();

  // Marquer toutes les cibles incorrectes comme mortes
  state.targets.forEach(t => { t.alive = false; });

  setTimeout(() => generateQuestion(), 600);
}

/* ============================================================
   MAUVAISE RÉPONSE
   ============================================================ */
function handleWrong(target, x, y) {
  state.wrongAnswers++;
  state.lives--;

  spawnParticles(x, y, '#ef4444');
  playBeep(220, 0.2, 0.3);

  showFeedback('❌ Raté !', 'wrong');
  updateHUD();

  if (state.lives <= 0) {
    // Plus de vies : montrer l'explication et finir
    showExplanation(true);
  } else {
    showExplanation(false);
  }
}

/* ============================================================
   EXPLICATION PÉDAGOGIQUE
   ============================================================ */
function showExplanation(gameOver) {
  const q = state.currentQuestion;
  const text = buildExplanation(q);

  document.getElementById('explanation-text').innerHTML =
    `<strong>❓ Question :</strong> ${q.text}<br>` +
    `<strong>✅ Bonne réponse :</strong> <span style="color:#10b981;font-size:1.2em;font-weight:900">${q.answer}</span><br><br>` +
    `<span style="font-size:0.95em">💡 ${text}</span>`;

  document.getElementById('explanation').classList.remove('hidden');

  // Si plus de vies, le bouton "Continuer" terminera la partie
  const btn = document.getElementById('btn-next');
  btn.dataset.gameOver = gameOver ? 'true' : 'false';
}

function resumeAfterExplanation() {
  document.getElementById('explanation').classList.add('hidden');
  const gameOver = document.getElementById('btn-next').dataset.gameOver === 'true';
  if (gameOver) {
    endGame();
  } else {
    state.targets.forEach(t => { t.alive = false; });
    generateQuestion();
  }
}

function buildExplanation(q) {
  switch (q.type) {
    case 'addition':
      return `${q.a} + ${q.b}, c'est ${q.a} plus ${q.b}. Tu peux compter depuis ${q.a} en ajoutant ${q.b}. Résultat : ${q.answer}.`;
    case 'subtraction':
      return `${q.a} − ${q.b}, c'est ce qu'il reste quand on enlève ${q.b} à ${q.a}. Résultat : ${q.answer}.`;
    case 'multiplication':
      return buildMultiExplanation(q);
    case 'division':
      return `${q.a} ÷ ${q.b}, c'est combien de fois ${q.b} rentre dans ${q.a}. Résultat : ${q.answer}.`;
    case 'problem':
      return `${q.explanation}`;
    case 'geometry':
      return `${q.explanation}`;
    case 'fraction':
      return `${q.explanation}`;
    default:
      return `La bonne réponse est ${q.answer}.`;
  }
}

function buildMultiExplanation(q) {
  const groups = [];
  for (let i = 0; i < q.a; i++) groups.push(q.b);
  const sum = groups.join(' + ');
  return `${q.a} × ${q.b}, c'est ${q.a} groupes de ${q.b}. Donc ${sum} = ${q.answer}.`;
}

/* ============================================================
   GÉNÉRATION DE QUESTIONS
   ============================================================ */
function generateQuestion() {
  document.getElementById('explanation').classList.add('hidden');

  const mode = state.mode === 'mixed' ? pickRandomMode() : state.mode;
  const q = buildQuestion(state.level, mode);

  state.currentQuestion = q;
  state.questionStartTime = Date.now();
  state.questionCount++;

  document.getElementById('question-text').textContent = q.text;
  document.getElementById('question-count').textContent = `Question ${state.questionCount}`;

  generateTargets(q.answer);
}

function pickRandomMode() {
  const modes = ['addition', 'multiplication', 'division', 'problem', 'geometry'];
  return modes[Math.floor(Math.random() * modes.length)];
}

/* ---- Construit une question selon le niveau et le mode ---- */
function buildQuestion(level, mode) {
  switch (mode) {
    case 'addition':    return buildAddSubQuestion(level);
    case 'multiplication': return buildMultiQuestion(level);
    case 'division':    return buildDivQuestion(level);
    case 'problem':     return buildProblemQuestion(level);
    case 'geometry':    return buildGeometryQuestion(level);
    default:            return buildAddSubQuestion(level);
  }
}

/* ---- Additions / Soustractions ---- */
function buildAddSubQuestion(level) {
  const sub = Math.random() < 0.45;
  let a, b, answer;

  if (level === 'ce2') {
    a = randInt(10, 90);
    b = randInt(1, 30);
  } else if (level === 'cm1') {
    a = randInt(50, 800);
    b = randInt(10, 200);
  } else {
    a = randInt(100, 5000);
    b = randInt(50, 1000);
  }

  if (sub) {
    if (b > a) [a, b] = [b, a];
    answer = a - b;
    return { type: 'subtraction', text: `${a} − ${b} = ?`, answer, a, b };
  } else {
    answer = a + b;
    return { type: 'addition', text: `${a} + ${b} = ?`, answer, a, b };
  }
}

/* ---- Multiplications ---- */
function buildMultiQuestion(level) {
  let tables;
  if (level === 'ce2') {
    tables = [2, 3, 4, 5, 10];
  } else if (level === 'cm1') {
    tables = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  } else {
    tables = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  }

  const a = tables[randInt(0, tables.length - 1)];
  let b;
  if (level === 'cm2' && Math.random() < 0.3) {
    b = randInt(11, 25);
  } else {
    b = randInt(2, 10);
  }

  return { type: 'multiplication', text: `${a} × ${b} = ?`, answer: a * b, a, b };
}

/* ---- Divisions ---- */
function buildDivQuestion(level) {
  let divisor, quotient;

  if (level === 'ce2') {
    divisor = pick([2, 3, 4, 5, 10]);
    quotient = randInt(1, 10);
  } else if (level === 'cm1') {
    divisor = pick([2, 3, 4, 5, 6, 7, 8, 9, 10]);
    quotient = randInt(2, 12);
  } else {
    divisor = pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    quotient = randInt(3, 15);
  }

  const dividend = divisor * quotient;
  return {
    type: 'division',
    text: `${dividend} ÷ ${divisor} = ?`,
    answer: quotient,
    a: dividend,
    b: divisor
  };
}

/* ---- Problèmes ---- */
function buildProblemQuestion(level) {
  const templates = getProblems(level);
  return templates[randInt(0, templates.length - 1)]();
}

function getProblems(level) {
  if (level === 'ce2') return [
    () => {
      const prix = randInt(1, 5); const qte = randInt(2, 8);
      const total = prix * qte;
      return { type: 'problem', text: `${qte} bonbons à ${prix}€ chacun = ?€`, answer: total, explanation: `${qte} × ${prix}€ = ${total}€. Tu multiplies la quantité par le prix.` };
    },
    () => {
      const a = randInt(10, 50); const b = randInt(5, 30);
      return { type: 'problem', text: `Sac de ${a} billes. Perdu ${b}. Combien reste-t-il ?`, answer: a - b, explanation: `${a} − ${b} = ${a - b} billes.` };
    },
    () => {
      const km = randInt(2, 20); const m = km * 1000;
      return { type: 'problem', text: `${km} km = ? mètres`, answer: m, explanation: `1 km = 1000 m. Donc ${km} km = ${km} × 1000 = ${m} m.` };
    },
    () => {
      const a = randInt(1, 5) * 100; const b = randInt(10, 90);
      return { type: 'problem', text: `${a} cm + ${b} cm = ? cm`, answer: a + b, explanation: `On additionne : ${a} + ${b} = ${a + b} cm.` };
    }
  ];

  if (level === 'cm1') return [
    () => {
      const prix = randInt(5, 25); const qte = randInt(3, 12);
      const total = prix * qte;
      return { type: 'problem', text: `${qte} livres à ${prix}€ chacun = ?€`, answer: total, explanation: `${qte} × ${prix}€ = ${total}€.` };
    },
    () => {
      const kg = randInt(2, 10); const g = randInt(1, 9) * 100;
      const total = kg * 1000 + g;
      return { type: 'problem', text: `${kg} kg ${g} g = ? grammes`, answer: total, explanation: `${kg} kg = ${kg * 1000} g, plus ${g} g = ${total} g.` };
    },
    () => {
      const a = randInt(100, 500); const b = randInt(50, 200);
      const c = randInt(10, 100);
      return { type: 'problem', text: `${a} + ${b} + ${c} = ?`, answer: a + b + c, explanation: `${a} + ${b} = ${a + b}, puis + ${c} = ${a + b + c}.` };
    },
    () => {
      const l = randInt(10, 50); const cl = randInt(1, 9) * 10;
      const total = l * 100 + cl;
      return { type: 'problem', text: `${l} litres ${cl} cl = ? centilitres`, answer: total, explanation: `${l} L = ${l * 100} cL, plus ${cl} cL = ${total} cL.` };
    }
  ];

  // CM2
  return [
    () => {
      const prix = randInt(10, 50) + 0.5 * randInt(0, 1); const qte = randInt(3, 8);
      const total = Math.round(prix * qte * 100) / 100;
      return { type: 'problem', text: `${qte} stylos à ${prix}€ = ?€`, answer: total, explanation: `${qte} × ${prix} = ${total}€.` };
    },
    () => {
      const vitesse = randInt(40, 100); const heures = randInt(2, 5);
      const dist = vitesse * heures;
      return { type: 'problem', text: `À ${vitesse} km/h pendant ${heures}h = ? km`, answer: dist, explanation: `${vitesse} × ${heures} = ${dist} km.` };
    },
    () => {
      const total = randInt(3, 8) * randInt(4, 9);
      const parts = randInt(2, 4);
      const perPart = total / parts;
      if (!Number.isInteger(perPart)) return buildProblemQuestion('cm1');
      return { type: 'problem', text: `${total} élèves en ${parts} groupes égaux = ? par groupe`, answer: perPart, explanation: `${total} ÷ ${parts} = ${perPart} élèves par groupe.` };
    },
    () => {
      const denom = pick([2, 4, 8]);
      const num = randInt(1, denom - 1);
      const whole = randInt(2, 10);
      const answer = Math.round((num / denom) * whole * 10) / 10;
      if (!Number.isInteger(answer)) return buildAddSubQuestion('cm2');
      return { type: 'fraction', text: `${num}/${denom} de ${whole} = ?`, answer, explanation: `${num}/${denom} de ${whole} = (${whole} ÷ ${denom}) × ${num} = ${answer}.` };
    }
  ];
}

/* ---- Géométrie / Mesures ---- */
function buildGeometryQuestion(level) {
  if (level === 'ce2') {
    const shapes = [
      () => {
        const side = randInt(2, 20);
        return { type: 'geometry', text: `Périmètre d'un carré de côté ${side} cm ?`, answer: 4 * side, explanation: `Périmètre du carré = 4 × côté = 4 × ${side} = ${4 * side} cm.` };
      },
      () => {
        const l = randInt(5, 20); const w = randInt(2, l);
        return { type: 'geometry', text: `Périmètre d'un rectangle ${l}×${w} cm ?`, answer: 2 * (l + w), explanation: `Périmètre = 2 × (longueur + largeur) = 2 × (${l} + ${w}) = ${2 * (l + w)} cm.` };
      }
    ];
    return pick(shapes)();
  }

  if (level === 'cm1') {
    const questions = [
      () => {
        const l = randInt(5, 30); const w = randInt(3, l);
        return { type: 'geometry', text: `Périmètre rectangle ${l} cm × ${w} cm ?`, answer: 2 * (l + w), explanation: `P = 2×(${l}+${w}) = ${2 * (l + w)} cm.` };
      },
      () => {
        const side = randInt(5, 25);
        return { type: 'geometry', text: `Aire d'un carré de côté ${side} cm ?`, answer: side * side, explanation: `Aire du carré = côté × côté = ${side} × ${side} = ${side * side} cm².` };
      },
      () => {
        const m = randInt(1, 10); const cm = randInt(1, 9) * 10;
        return { type: 'geometry', text: `${m} m ${cm} cm = ? cm`, answer: m * 100 + cm, explanation: `${m} m = ${m * 100} cm, plus ${cm} cm = ${m * 100 + cm} cm.` };
      }
    ];
    return pick(questions)();
  }

  // CM2
  const questions = [
    () => {
      const l = randInt(5, 30); const w = randInt(3, l);
      return { type: 'geometry', text: `Aire rectangle ${l} cm × ${w} cm ?`, answer: l * w, explanation: `Aire = longueur × largeur = ${l} × ${w} = ${l * w} cm².` };
    },
    () => {
      const side = randInt(5, 20);
      return { type: 'geometry', text: `Périmètre d'un carré de côté ${side} m ?`, answer: 4 * side, explanation: `P = 4 × ${side} = ${4 * side} m.` };
    },
    () => {
      const km = randInt(1, 10); const m = randInt(1, 9) * 100;
      return { type: 'geometry', text: `${km} km ${m} m = ? m`, answer: km * 1000 + m, explanation: `${km} km = ${km * 1000} m, plus ${m} m = ${km * 1000 + m} m.` };
    },
    () => {
      const l = randInt(4, 20); const w = randInt(3, l);
      const perim = 2 * (l + w);
      return { type: 'geometry', text: `Périmètre rectangle ${l}×${w} cm ?`, answer: perim, explanation: `P = 2×(${l}+${w}) = 2×${l + w} = ${perim} cm.` };
    }
  ];
  return pick(questions)();
}

/* ============================================================
   MAUVAISES RÉPONSES CRÉDIBLES
   ============================================================ */
function generateWrongAnswers(correct, count) {
  const wrongs = new Set();
  const maxAttempts = 50;
  let attempts = 0;

  while (wrongs.size < count && attempts < maxAttempts) {
    attempts++;
    const v = generateWrongVariant(correct);
    if (v !== correct && v > 0 && !wrongs.has(v)) {
      wrongs.add(v);
    }
  }

  // Fallback si on n'a pas assez de mauvaises réponses
  while (wrongs.size < count) {
    const v = correct + (wrongs.size + 1) * (Math.random() < 0.5 ? 1 : -1) * randInt(1, 5);
    if (v > 0 && v !== correct && !wrongs.has(v)) wrongs.add(v);
  }

  return Array.from(wrongs);
}

function generateWrongVariant(correct) {
  const strategies = [
    () => correct + randInt(1, 10),
    () => correct - randInt(1, 10),
    () => correct + randInt(1, 3) * 10,
    () => correct - randInt(1, 3) * 10,
    () => Math.round(correct * 1.1),
    () => Math.round(correct * 0.9),
    () => correct + 1,
    () => correct - 1,
    () => correct + randInt(2, 8),
    () => correct - randInt(2, 8)
  ];
  const fn = strategies[randInt(0, strategies.length - 1)];
  return Math.round(Math.max(0, fn()));
}

/* ============================================================
   PARTICULES (effets visuels)
   ============================================================ */
function spawnParticles(x, y, color) {
  for (let i = 0; i < 18; i++) {
    const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.5;
    const speed = 2 + Math.random() * 4;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      alpha: 1,
      radius: 3 + Math.random() * 5,
      life: 1
    });
  }
}

function updateAndDrawParticles() {
  state.particles = state.particles.filter(p => p.life > 0);
  state.particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.15; // gravité légère
    p.life -= 0.03;
    p.alpha = p.life;
    p.radius *= 0.97;

    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

/* ============================================================
   FEEDBACK VISUEL
   ============================================================ */
function showFeedback(text, type) {
  const el = document.getElementById('feedback');
  el.textContent = text;
  el.className = `feedback ${type}`;
  el.classList.remove('hidden');
  void el.offsetWidth; // force reflow
  el.classList.add('show');
  setTimeout(() => {
    el.classList.add('hidden');
    el.classList.remove('show');
  }, 900);
}

/* ============================================================
   HUD - Mise à jour
   ============================================================ */
function updateHUD() {
  document.getElementById('score-display').textContent = state.score;
  document.getElementById('timer-display').textContent = state.timeLeft;
  document.getElementById('lives-display').textContent =
    '❤️'.repeat(Math.max(0, state.lives)) + '🖤'.repeat(Math.max(0, CONFIG.startLives - state.lives));
  updateSoundButtons();
}

/* ============================================================
   FIN DE PARTIE
   ============================================================ */
function endGame() {
  clearInterval(state.timerInterval);
  cancelAnimationFrame(state.animFrame);

  // Vérifier le meilleur score
  const isNewRecord = state.score > state.bestScore;
  if (isNewRecord) {
    state.bestScore = state.score;
    localStorage.setItem('mathBlasterBestScore', state.score);
  }

  // Remplir l'écran de fin
  const total = state.correctAnswers + state.wrongAnswers;
  const accuracy = total > 0 ? Math.round((state.correctAnswers / total) * 100) : 0;

  document.getElementById('end-score').textContent = state.score;
  document.getElementById('end-correct').textContent = state.correctAnswers;
  document.getElementById('end-wrong').textContent = state.wrongAnswers;
  document.getElementById('end-accuracy').textContent = accuracy + '%';

  document.getElementById('new-record').classList.toggle('hidden', !isNewRecord);
  document.getElementById('end-level-info').textContent =
    `Niveau : ${state.level.toUpperCase()} — Mode : ${getModeLabel(state.mode)}`;

  // Trophée et message selon le score
  const { trophy, message } = getEndMessage(state.score, accuracy);
  document.getElementById('end-trophy').textContent = trophy;
  document.getElementById('end-message').textContent = message;

  updateBestScoreDisplay();
  showScreen('end');
}

function getEndMessage(score, accuracy) {
  if (accuracy >= 90 && score >= 80) return { trophy: '🏆', message: 'Incroyable ! Tu es un génie des maths !' };
  if (accuracy >= 75 && score >= 60) return { trophy: '🥇', message: 'Excellent travail ! Tu maîtrises les maths !' };
  if (accuracy >= 60 && score >= 40) return { trophy: '🥈', message: 'Très bien ! Continue comme ça !' };
  if (accuracy >= 40)                return { trophy: '🥉', message: 'Bon début ! Entraîne-toi encore !' };
  return { trophy: '💪', message: 'Ne lâche pas ! La prochaine fois sera meilleure !' };
}

function getModeLabel(mode) {
  const labels = {
    addition: 'Additions/Soustractions', multiplication: 'Multiplications',
    division: 'Divisions', problem: 'Problèmes', geometry: 'Géométrie', mixed: 'Mode mixte'
  };
  return labels[mode] || mode;
}

/* ============================================================
   MEILLEUR SCORE
   ============================================================ */
function loadBestScore() {
  state.bestScore = parseInt(localStorage.getItem('mathBlasterBestScore') || '0');
  updateBestScoreDisplay();
}

function updateBestScoreDisplay() {
  document.getElementById('best-score-value').textContent = state.bestScore;
}

/* ============================================================
   PAUSE
   ============================================================ */
function togglePause() {
  state.paused = !state.paused;
  document.getElementById('pause-overlay').classList.toggle('hidden', !state.paused);
  document.getElementById('btn-pause').textContent = state.paused ? '▶️' : '⏸️';
}

/* ============================================================
   SON (Web Audio API synthétisé)
   ============================================================ */
let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  }
  return audioCtx;
}

function playBeep(frequency, volume, duration, delay = 0) {
  if (!state.soundOn) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, ctx.currentTime + delay);
    gain.gain.setValueAtTime(volume, ctx.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);

    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration);
  } catch (e) {}
}

function toggleSound() {
  state.soundOn = !state.soundOn;
  updateSoundButtons();
}

function updateSoundButtons() {
  const icon = state.soundOn ? '🔔' : '🔕';
  ['btn-sound-home', 'btn-sound-game'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = icon;
  });
}

/* ============================================================
   UTILITAIRES
   ============================================================ */
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
