(() => {
  "use strict";

  /* =======================================================================
     DOM REFERENCES
     ======================================================================= */
  const el = {
    introScreen: document.getElementById("intro-gift-screen"),
    introGiftBox: document.getElementById("intro-gift-box"),
    lockScreen: document.getElementById("lock-screen"),
    calculator: document.getElementById("calculator"),
    calcHistory: document.getElementById("calc-history"),
    calcDisplay: document.getElementById("calc-display"),
    calcHint: document.getElementById("calc-hint"),
    surpriseWorld: document.getElementById("surprise-world"),
    bgCanvas: document.getElementById("bg-canvas"),
    confettiCanvas: document.getElementById("confetti-canvas"),
    musicBtn: document.getElementById("music-btn"),
    heroMusicBtn: document.getElementById("hero-music-btn"),
    relockBtn: document.getElementById("relock-btn"),
    celebrateBtn: document.getElementById("celebrate-btn"),
    addConfettiGallery: document.getElementById("add-confetti-gallery"),
    heroName: document.getElementById("hero-name"),
    footerName: document.getElementById("footer-name"),
    footerFrom: document.getElementById("footer-from"),
    typingText: document.getElementById("typing-text"),
    cdDays: document.getElementById("cd-days"),
    cdHours: document.getElementById("cd-hours"),
    cdMins: document.getElementById("cd-mins"),
    cdSecs: document.getElementById("cd-secs"),
    bdayCountdown: document.getElementById("bday-countdown"),
    countdownHeading: document.getElementById("countdown-heading"),
    eighteenthMsg: document.getElementById("eighteenth-special-msg"),
    galleryGrid: document.getElementById("gallery-grid"),
    photoUpload: document.getElementById("photo-upload"),
    giftsGrid: document.getElementById("gifts-grid"),
    giftProgressPill: document.getElementById("gift-progress-pill"),
    rewrapGiftsBtn: document.getElementById("rewrap-gifts-btn"),
    envelopeCover: document.getElementById("envelope-cover"),
    openLetterBtn: document.getElementById("open-letter-btn"),
    paperLetter: document.getElementById("paper-letter"),
    letterDate: document.getElementById("letter-date"),
    letterGreeting: document.getElementById("letter-greeting"),
    letterBody: document.getElementById("letter-body"),
    letterClosing: document.getElementById("letter-closing"),
    letterSignature: document.getElementById("letter-signature"),
    interactiveCake: document.getElementById("interactive-cake"),
    wishMessage: document.getElementById("wish-message"),
    blowCandlesBtn: document.getElementById("blow-candles-btn"),
    relightCandlesBtn: document.getElementById("relight-candles-btn"),
    lightbox: document.getElementById("lightbox"),
    lightboxClose: document.getElementById("lightbox-close"),
    lightboxMedia: document.getElementById("lightbox-media"),
    lightboxCaption: document.getElementById("lightbox-caption"),
    lightboxNote: document.getElementById("lightbox-note")
  };

  let stage = "intro"; // "intro" | "calculator" | "unlocked"
  let countersTimer = null;
  let typingStarted = false;
  let animLoopRunning = false;

  /* =======================================================================
     0. SCREEN 0: OPENING GIFT BOX -> CALCULATOR LOCK
     ======================================================================= */
  function openIntroGiftBox() {
    if (stage !== "intro") return;
    stage = "transitioning";

    el.introGiftBox.classList.add("is-opening");
    audioPlayer.playSparkleChime();
    const rect = el.introGiftBox.getBoundingClientRect();
    launchConfettiBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 120);

    setTimeout(() => {
      el.introScreen.classList.add("is-leaving");
    }, 280);

    setTimeout(() => {
      el.introScreen.classList.add("hidden");
      el.introScreen.classList.remove("is-leaving");
      el.introGiftBox.classList.remove("is-opening");
      el.lockScreen.classList.remove("hidden", "unlocking");
      document.title = "Calculator";
      stage = "calculator";
    }, 820);
  }

  el.introGiftBox.addEventListener("click", openIntroGiftBox);
  el.introGiftBox.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openIntroGiftBox();
    }
  });

  /* =======================================================================
     1. SAFE ARITHMETIC & CALCULATOR LOCK
     ======================================================================= */
  const calcState = {
    expr: "",
    lastResult: null,
    justEvaluated: false,
    hasError: false
  };

  function formatOpSymbol(op) {
    const map = { "*": "×", "/": "÷", "-": "−", "+": "+", "%": "%" };
    return map[op] || op;
  }

  function prettyExpression(expr) {
    return expr.replace(/[*\/\-+%]/g, (m) => ` ${formatOpSymbol(m)} `);
  }

  /**
   * Evaluates a basic arithmetic expression safely without eval().
   * Supports +, -, *, /, % (modulo) and unary +/-.
   */
  function safeEvaluate(rawExpr) {
    const tokens = [];
    let i = 0;

    while (i < rawExpr.length) {
      const ch = rawExpr[i];
      if (ch === " ") {
        i++;
        continue;
      }

      const isUnaryMinus =
        ch === "-" &&
        (tokens.length === 0 || typeof tokens[tokens.length - 1] === "string");

      if ((ch >= "0" && ch <= "9") || ch === "." || isUnaryMinus) {
        let numStr = ch;
        i++;
        while (i < rawExpr.length && ((rawExpr[i] >= "0" && rawExpr[i] <= "9") || rawExpr[i] === ".")) {
          numStr += rawExpr[i];
          i++;
        }
        const val = Number(numStr);
        if (!Number.isFinite(val) || numStr === "-" || numStr === ".") {
          throw new Error("Invalid number");
        }
        tokens.push(val);
        continue;
      }

      if ("+-*/%".includes(ch)) {
        tokens.push(ch);
        i++;
        continue;
      }

      throw new Error("Unexpected token");
    }

    if (tokens.length === 0 || typeof tokens[tokens.length - 1] === "string") {
      throw new Error("Incomplete expression");
    }

    // First pass: *, /, %
    const highPass = [tokens[0]];
    for (let idx = 1; idx < tokens.length; idx += 2) {
      const op = tokens[idx];
      const right = tokens[idx + 1];
      if (typeof right !== "number") throw new Error("Syntax error");

      if (op === "*" || op === "/" || op === "%") {
        const left = highPass.pop();
        if ((op === "/" || op === "%") && right === 0) {
          throw new Error("Divide by zero");
        }
        const res = op === "*" ? left * right : op === "/" ? left / right : left % right;
        highPass.push(res);
      } else {
        highPass.push(op, right);
      }
    }

    // Second pass: +, -
    let total = highPass[0];
    for (let idx = 1; idx < highPass.length; idx += 2) {
      const op = highPass[idx];
      const right = highPass[idx + 1];
      total = op === "+" ? total + right : total - right;
    }

    if (!Number.isFinite(total)) throw new Error("Overflow");
    return Math.round(total * 1e10) / 1e10;
  }

  function renderCalculator(displayOverride) {
    el.calcDisplay.classList.toggle("error-text", calcState.hasError);
    if (displayOverride !== undefined) {
      el.calcDisplay.textContent = displayOverride;
      return;
    }
    el.calcDisplay.textContent = calcState.expr ? prettyExpression(calcState.expr).trim() : "0";
  }

  function triggerCalcError() {
    calcState.hasError = true;
    calcState.expr = "";
    calcState.justEvaluated = false;
    el.calcHistory.textContent = "Error";
    renderCalculator("Error");
    el.calculator.classList.remove("shake");
    void el.calculator.offsetWidth;
    el.calculator.classList.add("shake");
  }

  function appendDigit(digit) {
    if (calcState.hasError) {
      calcState.hasError = false;
      el.calcHistory.innerHTML = "&nbsp;";
    }
    if (calcState.justEvaluated) {
      calcState.expr = "";
      calcState.justEvaluated = false;
    }

    if (digit === ".") {
      const parts = calcState.expr.split(/[+\-*/%]/);
      const currentNum = parts[parts.length - 1];
      if (currentNum.includes(".")) return;
      if (currentNum === "" || currentNum === "-") {
        calcState.expr += "0";
      }
    }

    if (calcState.expr.length >= 22) return;
    calcState.expr += digit;
    renderCalculator();
  }

  function appendOperator(op) {
    if (calcState.hasError) return;
    if (!calcState.expr && calcState.lastResult !== null) {
      calcState.expr = String(calcState.lastResult);
    }
    if (!calcState.expr) {
      if (op === "-") {
        calcState.expr = "-";
        renderCalculator();
      }
      return;
    }

    calcState.justEvaluated = false;
    const lastChar = calcState.expr[calcState.expr.length - 1];
    if ("+-*/%".includes(lastChar)) {
      calcState.expr = calcState.expr.slice(0, -1) + op;
    } else {
      calcState.expr += op;
    }
    renderCalculator();
  }

  function clearCalculator() {
    calcState.expr = "";
    calcState.lastResult = null;
    calcState.justEvaluated = false;
    calcState.hasError = false;
    el.calcHistory.innerHTML = "&nbsp;";
    renderCalculator("0");
  }

  function deleteLastChar() {
    if (calcState.hasError || calcState.justEvaluated) {
      clearCalculator();
      return;
    }
    calcState.expr = calcState.expr.slice(0, -1);
    renderCalculator();
  }

  function toggleSign() {
    if (calcState.hasError || !calcState.expr) return;
    const match = calcState.expr.match(/(.*?)(-?\d*\.?\d+)$/);
    if (!match) return;
    const prefix = match[1];
    const num = match[2];
    if (num.startsWith("-")) {
      calcState.expr = prefix + num.slice(1);
    } else {
      calcState.expr = prefix + (prefix && !"+-*/%".includes(prefix.slice(-1)) ? "+-" : "-") + num;
    }
    renderCalculator();
  }

  function handleEquals() {
    if (calcState.hasError) {
      clearCalculator();
      return;
    }
    const raw = calcState.expr.trim();
    if (!raw) return;

    if (raw === String(CFG.password)) {
      unlockSurpriseWorld();
      return;
    }

    try {
      const result = safeEvaluate(raw);
      el.calcHistory.textContent = `${prettyExpression(raw).trim()} =`;
      calcState.expr = String(result);
      calcState.lastResult = result;
      calcState.justEvaluated = true;
      renderCalculator(String(result));
    } catch {
      triggerCalcError();
    }
  }

  el.calculator.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.id === "hint-trigger") {
      el.calcHint.textContent = el.calcHint.textContent
        ? ""
        : "Hint: Type her special day (1109) + '=' 💖";
      return;
    }

    const { num, op, action } = btn.dataset;
    if (num !== undefined) appendDigit(num);
    else if (op !== undefined) appendOperator(op);
    else if (action === "clear") clearCalculator();
    else if (action === "delete") deleteLastChar();
    else if (action === "toggle-sign") toggleSign();
    else if (action === "equals") handleEquals();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !el.lightbox.classList.contains("hidden")) {
      closeLightbox();
      return;
    }
    if (stage !== "calculator") return;

    if ((e.key >= "0" && e.key <= "9") || e.key === ".") {
      appendDigit(e.key);
    } else if ("+-*/%".includes(e.key)) {
      appendOperator(e.key);
    } else if (e.key === "Enter" || e.key === "=") {
      e.preventDefault();
      handleEquals();
    } else if (e.key === "Backspace") {
      deleteLastChar();
    } else if (e.key === "Escape" || e.key.toLowerCase() === "c") {
      clearCalculator();
    }
  });

  /* =======================================================================
     2. UNLOCK & RELOCK TRANSITIONS
     ======================================================================= */
  function unlockSurpriseWorld() {
    if (stage === "unlocked") return;
    stage = "unlocked";

    el.calcHistory.textContent = "Unlocked ✨";
    el.calcDisplay.textContent = "💖 11·09 💖";
    el.lockScreen.classList.add("unlocking");

    el.surpriseWorld.classList.remove("hidden");
    el.surpriseWorld.setAttribute("aria-hidden", "false");
    document.title = CFG.unlockedTitle;

    setTimeout(() => {
      el.lockScreen.classList.add("hidden");
      el.surpriseWorld.classList.add("visible");
      resizeCanvases();
      initBgParticles();
      ensureAnimLoop();
      launchConfettiBurst(window.innerWidth / 2, window.innerHeight * 0.42, 180);
      startTypingEffect();
      startLiveCounters();
      observeScrollReveals();
      if (!audioPlayer.isPlaying) {
        audioPlayer.start();
      }
    }, 520);
  }

  function relockToStart() {
    stage = "intro";
    audioPlayer.stop();
    clearInterval(countersTimer);

    el.surpriseWorld.classList.remove("visible");
    el.surpriseWorld.classList.add("hidden");
    el.surpriseWorld.setAttribute("aria-hidden", "true");

    el.lockScreen.classList.add("hidden");
    el.lockScreen.classList.remove("unlocking");
    el.introScreen.classList.remove("hidden", "is-leaving");
    document.title = "A Special Gift ✨";
    clearCalculator();
  }

  el.relockBtn.addEventListener("click", relockToStart);

  /* =======================================================================
     3. WEB AUDIO API: HAPPY BIRTHDAY MELODY (ZERO EXTERNAL FILES)
     ======================================================================= */
  const audioPlayer = {
    ctx: null,
    isPlaying: false,
    stepTimer: null,
    noteIndex: 0,

    melody: [
      [392.0, 0.35], [392.0, 0.25], [440.0, 0.6], [392.0, 0.6], [523.25, 0.6], [493.88, 1.1],
      [392.0, 0.35], [392.0, 0.25], [440.0, 0.6], [392.0, 0.6], [587.33, 0.6], [523.25, 1.1],
      [392.0, 0.35], [392.0, 0.25], [783.99, 0.6], [659.25, 0.6], [523.25, 0.6], [493.88, 0.6], [440.0, 1.0],
      [698.46, 0.35], [698.46, 0.25], [659.25, 0.6], [523.25, 0.6], [587.33, 0.6], [523.25, 1.35]
    ],

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    },

    playTone(freq, duration) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;

      const oscMain = this.ctx.createOscillator();
      const oscHarmonic = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      oscMain.type = "triangle";
      oscMain.frequency.setValueAtTime(freq, now);

      oscHarmonic.type = "sine";
      oscHarmonic.frequency.setValueAtTime(freq * 2, now);

      const harmonicGain = this.ctx.createGain();
      harmonicGain.gain.setValueAtTime(0.08, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.95);

      oscMain.connect(gain);
      oscHarmonic.connect(harmonicGain);
      harmonicGain.connect(gain);
      gain.connect(this.ctx.destination);

      oscMain.start(now);
      oscHarmonic.start(now);
      oscMain.stop(now + duration);
      oscHarmonic.stop(now + duration);
    },

    playSparkleChime() {
      this.ensureContext();
      if (!this.ctx) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 0.45), idx * 95);
      });
    },

    scheduleNext() {
      if (!this.isPlaying) return;
      const [freq, dur] = this.melody[this.noteIndex];
      this.playTone(freq, dur);
      this.noteIndex = (this.noteIndex + 1) % this.melody.length;

      const pauseMs = this.noteIndex === 0 ? 1100 : dur * 820;
      this.stepTimer = setTimeout(() => this.scheduleNext(), pauseMs);
    },

    start() {
      this.ensureContext();
      if (!this.ctx) return;
      this.isPlaying = true;
      this.noteIndex = 0;
      clearTimeout(this.stepTimer);
      this.scheduleNext();
      this.updateButtons();
    },

    stop() {
      this.isPlaying = false;
      clearTimeout(this.stepTimer);
      this.updateButtons();
    },

    toggle() {
      if (this.isPlaying) this.stop();
      else this.start();
    },

    updateButtons() {
      el.musicBtn.classList.toggle("playing", this.isPlaying);
      el.musicBtn.setAttribute("aria-pressed", String(this.isPlaying));
      el.musicBtn.querySelector(".music-label").textContent = this.isPlaying
        ? "Mute Song"
        : "Play Birthday Song";
      el.heroMusicBtn.textContent = this.isPlaying ? "🔇 Mute Melody" : "🎵 Play Melody";
    }
  };

  el.musicBtn.addEventListener("click", () => audioPlayer.toggle());
  el.heroMusicBtn.addEventListener("click", () => audioPlayer.toggle());

  /* =======================================================================
     4. CANVAS API: STARS, FLOATING HEARTS, SAKURA PETALS & STARDUST TRAIL
     ======================================================================= */
  const bgCtx = el.bgCanvas.getContext("2d");
  const cfCtx = el.confettiCanvas.getContext("2d");

  const stars = [];
  const floatingHearts = [];
  const sakuraPetals = [];
  const trailSparkles = [];
  const confettiPieces = [];

  function resizeCanvases() {
    el.bgCanvas.width = window.innerWidth;
    el.bgCanvas.height = window.innerHeight;
    el.confettiCanvas.width = window.innerWidth;
    el.confettiCanvas.height = window.innerHeight;
  }

  window.addEventListener("resize", resizeCanvases);

  function initBgParticles() {
    stars.length = 0;
    floatingHearts.length = 0;
    sakuraPetals.length = 0;

    const starCount = Math.min(90, Math.floor(window.innerWidth / 14));
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * el.bgCanvas.width,
        y: Math.random() * el.bgCanvas.height,
        r: Math.random() * 1.9 + 0.5,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.03 + 0.01
      });
    }

    const heartCount = Math.min(24, Math.floor(window.innerWidth / 48) + 10);
    const palette = ["#ff4d94", "#ff85b3", "#ffd166", "#d896ff"];
    for (let i = 0; i < heartCount; i++) {
      floatingHearts.push({
        x: Math.random() * el.bgCanvas.width,
        y: Math.random() * el.bgCanvas.height,
        size: Math.random() * 10 + 8,
        vy: Math.random() * 0.72 + 0.35,
        vx: (Math.random() - 0.5) * 0.35,
        sway: Math.random() * Math.PI * 2,
        alpha: Math.random() * 0.42 + 0.18,
        color: palette[i % palette.length]
      });
    }

    const petalCount = Math.min(22, Math.floor(window.innerWidth / 55) + 8);
    for (let i = 0; i < petalCount; i++) {
      sakuraPetals.push({
        x: Math.random() * el.bgCanvas.width,
        y: Math.random() * el.bgCanvas.height,
        rx: Math.random() * 5 + 4,
        ry: Math.random() * 3 + 2.5,
        vy: Math.random() * 0.75 + 0.45,
        vx: Math.random() * 0.65 + 0.25,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.04,
        alpha: Math.random() * 0.45 + 0.25
      });
    }
  }

  function drawHeartShape(ctx, x, y, size) {
    ctx.beginPath();
    const topCurveHeight = size * 0.3;
    ctx.moveTo(x, y + topCurveHeight);
    ctx.bezierCurveTo(x, y, x - size / 2, y, x - size / 2, y + topCurveHeight);
    ctx.bezierCurveTo(
      x - size / 2,
      y + (size + topCurveHeight) / 2,
      x,
      y + (size + topCurveHeight) / 1.25,
      x,
      y + size
    );
    ctx.bezierCurveTo(
      x,
      y + (size + topCurveHeight) / 1.25,
      x + size / 2,
      y + (size + topCurveHeight) / 2,
      x + size / 2,
      y + topCurveHeight
    );
    ctx.bezierCurveTo(x + size / 2, y, x, y, x, y + topCurveHeight);
    ctx.closePath();
    ctx.fill();
  }

  function spawnTrailSparkle(x, y) {
    if (stage !== "unlocked" || trailSparkles.length > 75) return;
    const colors = ["#ffd166", "#ff85b3", "#ffffff", "#d896ff"];
    trailSparkles.push({
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 0.8,
      vy: (Math.random() - 0.5) * 0.8 - 0.3,
      r: Math.random() * 2.5 + 1.2,
      alpha: 0.9,
      color: colors[Math.floor(Math.random() * colors.length)]
    });
  }

  window.addEventListener("mousemove", (e) => {
    if (Math.random() < 0.45) spawnTrailSparkle(e.clientX, e.clientY);
  });

  function renderAnimationFrame() {
    // 1. Background canvas (when unlocked)
    if (stage === "unlocked") {
      bgCtx.clearRect(0, 0, el.bgCanvas.width, el.bgCanvas.height);

      for (const s of stars) {
        s.phase += s.speed;
        const alpha = 0.25 + 0.65 * Math.abs(Math.sin(s.phase));
        bgCtx.fillStyle = `rgba(255, 240, 255, ${alpha.toFixed(2)})`;
        bgCtx.beginPath();
        bgCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        bgCtx.fill();
      }

      for (const p of sakuraPetals) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.y * 0.015) * 0.35;
        p.rot += p.rotSpeed;
        if (p.y > el.bgCanvas.height + 20 || p.x > el.bgCanvas.width + 20) {
          p.y = -15;
          p.x = Math.random() * el.bgCanvas.width;
        }
        bgCtx.save();
        bgCtx.globalAlpha = p.alpha;
        bgCtx.translate(p.x, p.y);
        bgCtx.rotate(p.rot);
        bgCtx.fillStyle = "#ffb3d1";
        bgCtx.beginPath();
        bgCtx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
        bgCtx.fill();
        bgCtx.restore();
      }

      for (const h of floatingHearts) {
        h.y -= h.vy;
        h.sway += 0.025;
        h.x += h.vx + Math.sin(h.sway) * 0.35;
        if (h.y < -30) {
          h.y = el.bgCanvas.height + 24;
          h.x = Math.random() * el.bgCanvas.width;
        }
        bgCtx.save();
        bgCtx.globalAlpha = h.alpha;
        bgCtx.fillStyle = h.color;
        drawHeartShape(bgCtx, h.x, h.y, h.size);
        bgCtx.restore();
      }

      for (let i = trailSparkles.length - 1; i >= 0; i--) {
        const sp = trailSparkles[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.alpha -= 0.028;
        if (sp.alpha <= 0) {
          trailSparkles.splice(i, 1);
          continue;
        }
        bgCtx.save();
        bgCtx.globalAlpha = sp.alpha;
        bgCtx.fillStyle = sp.color;
        bgCtx.beginPath();
        bgCtx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        bgCtx.fill();
        bgCtx.restore();
      }
    }

    // 2. Foreground confetti canvas (active on all screens)
    cfCtx.clearRect(0, 0, el.confettiCanvas.width, el.confettiCanvas.height);
    for (let i = confettiPieces.length - 1; i >= 0; i--) {
      const p = confettiPieces[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.99;
      p.rot += p.rotSpeed;
      p.alpha -= 0.007;

      if (p.alpha <= 0 || p.y > el.confettiCanvas.height + 40) {
        confettiPieces.splice(i, 1);
        continue;
      }

      cfCtx.save();
      cfCtx.globalAlpha = Math.max(0, p.alpha);
      cfCtx.translate(p.x, p.y);
      cfCtx.rotate(p.rot);
      cfCtx.fillStyle = p.color;
      if (p.shape === "circle") {
        cfCtx.beginPath();
        cfCtx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        cfCtx.fill();
      } else {
        cfCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      cfCtx.restore();
    }

    if (stage === "unlocked" || confettiPieces.length > 0) {
      requestAnimationFrame(renderAnimationFrame);
    } else {
      animLoopRunning = false;
    }
  }

  function ensureAnimLoop() {
    if (!animLoopRunning) {
      animLoopRunning = true;
      requestAnimationFrame(renderAnimationFrame);
    }
  }

  function launchConfettiBurst(originX, originY, count = 110) {
    const colors = ["#ff4d94", "#ffd166", "#ff85b3", "#c77dff", "#72efdd", "#ffffff"];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 9 + 3;
      confettiPieces.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        gravity: 0.22 + Math.random() * 0.1,
        w: Math.random() * 8 + 5,
        h: Math.random() * 6 + 4,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.24,
        alpha: 1,
        color: colors[i % colors.length],
        shape: i % 4 === 0 ? "circle" : "rect"
      });
    }
    ensureAnimLoop();
  }

  el.celebrateBtn.addEventListener("click", (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    launchConfettiBurst(rect.left + rect.width / 2, rect.top, 140);
    audioPlayer.playSparkleChime();
  });

  el.addConfettiGallery.addEventListener("click", (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    launchConfettiBurst(rect.left + rect.width / 2, rect.top, 100);
  });

  /* =======================================================================
     5. HERO DATA, TYPING EFFECT & LIVE COUNTERS
     ======================================================================= */
  function hydratePersonalDetails() {
    el.heroName.textContent = CFG.name;
    el.footerName.textContent = CFG.name;
    el.footerFrom.textContent = CFG.from;
    document.querySelectorAll(".inline-name").forEach((node) => {
      node.textContent = CFG.name;
    });

    el.letterDate.textContent = CFG.letterDate;
    el.letterGreeting.textContent = CFG.letterGreeting;
    el.letterClosing.textContent = CFG.letterClosing;
    el.letterSignature.textContent = CFG.from;

    el.letterBody.innerHTML = "";
    CFG.letterParagraphs.forEach((para) => {
      const p = document.createElement("p");
      p.textContent = para;
      el.letterBody.appendChild(p);
    });
  }

  function startTypingEffect() {
    if (typingStarted || !CFG.quotes.length) return;
    typingStarted = true;

    let qIdx = 0;
    let charIdx = 0;
    let deleting = false;

    function tick() {
      if (stage !== "unlocked") {
        typingStarted = false;
        return;
      }
      const line = CFG.quotes[qIdx];
      if (!deleting) {
        charIdx++;
        el.typingText.textContent = line.slice(0, charIdx);
        if (charIdx === line.length) {
          deleting = true;
          setTimeout(tick, 2000);
          return;
        }
        setTimeout(tick, 48);
      } else {
        charIdx--;
        el.typingText.textContent = line.slice(0, charIdx);
        if (charIdx === 0) {
          deleting = false;
          qIdx = (qIdx + 1) % CFG.quotes.length;
          setTimeout(tick, 320);
          return;
        }
        setTimeout(tick, 24);
      }
    }

    tick();
  }

  function updateCounters() {
    const now = new Date();
    const eighteenth = new Date(CFG.eighteenthDate);

    const remainingMs = eighteenth - now;
    if (remainingMs <= 0) {
      el.countdownHeading.textContent = "👑 18th Birthday Special Mode Unlocked!";
      el.bdayCountdown.classList.add("hidden");
      el.eighteenthMsg.classList.remove("hidden");
    } else {
      el.bdayCountdown.classList.remove("hidden");
      el.eighteenthMsg.classList.add("hidden");
      const remSecs = Math.floor(remainingMs / 1000);
      el.cdDays.textContent = Math.floor(remSecs / 86400);
      el.cdHours.textContent = String(Math.floor((remSecs % 86400) / 3600)).padStart(2, "0");
      el.cdMins.textContent = String(Math.floor((remSecs % 3600) / 60)).padStart(2, "0");
      el.cdSecs.textContent = String(remSecs % 60).padStart(2, "0");
    }
  }

  function startLiveCounters() {
    updateCounters();
    clearInterval(countersTimer);
    countersTimer = setInterval(updateCounters, 1000);
  }

  /* =======================================================================
     6. MEMORY GALLERY + EMOTIONAL ANIME FALLBACKS + UPLOAD PREVIEW
     ======================================================================= */
  function buildAnimeSvg(scene, index) {
    const scenes = {
      twilight: `
        <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="sky1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#35155d"/>
              <stop offset="55%" stop-color="#ff5e9c"/>
              <stop offset="100%" stop-color="#ffd166"/>
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#sky1)"/>
          <circle cx="290" cy="95" r="46" fill="#fff3b0" opacity="0.85"/>
          <rect x="0" y="210" width="400" height="90" fill="#230e3d"/>
          <circle cx="235" cy="145" r="22" fill="#1b0a31"/>
          <path d="M205 215 Q235 168 265 215 Z" fill="#1b0a31"/>
          <circle cx="155" cy="155" r="20" fill="#2b124d"/>
          <path d="M130 215 Q155 173 180 215 Z" fill="#2b124d"/>
          <text x="20" y="276" fill="#ffd166" font-family="Georgia" font-size="14">Twilight Hearts • img/${index + 1}.jpg</text>
        </svg>`,
      sakura: `
        <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="sky2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#240b4c"/>
              <stop offset="65%" stop-color="#9d4edd"/>
              <stop offset="100%" stop-color="#ff85b3"/>
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#sky2)"/>
          <path d="M0 245 Q200 210 400 245 L400 300 L0 300 Z" fill="#18082e"/>
          <circle cx="95" cy="80" r="65" fill="#ff9ebb" opacity="0.88"/>
          <circle cx="315" cy="85" r="55" fill="#ff9ebb" opacity="0.82"/>
          <circle cx="160" cy="130" r="4" fill="#ffe5f1"/><circle cx="260" cy="115" r="3" fill="#ffe5f1"/>
          <text x="20" y="280" fill="#ffe4f2" font-family="Georgia" font-size="14">Sakura Dusk • img/${index + 1}.jpg</text>
        </svg>`,
      stargaze: `
        <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
          <rect width="400" height="300" fill="#0d0420"/>
          <circle cx="310" cy="70" r="34" fill="#ffd166"/>
          <circle cx="324" cy="62" r="30" fill="#0d0420"/>
          <path d="M55 110 L135 70" stroke="#ffd166" stroke-width="2" opacity="0.8"/>
          <rect x="0" y="210" width="400" height="90" fill="#180936"/>
          <text x="20" y="276" fill="#ffd166" font-family="Georgia" font-size="14">Starry Rooftop • img/${index + 1}.jpg</text>
        </svg>`,
      rain: `
        <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
          <rect width="400" height="300" fill="#1b0a33"/>
          <circle cx="140" cy="120" r="35" fill="#ff4d94" opacity="0.35"/>
          <circle cx="260" cy="140" r="45" fill="#ffd166" opacity="0.28"/>
          <text x="20" y="276" fill="#ffd166" font-family="Georgia" font-size="14">Rainy Comfort • img/${index + 1}.jpg</text>
        </svg>`,
      lanterns: `
        <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
          <rect width="400" height="300" fill="#15072b"/>
          <rect x="110" y="75" width="32" height="44" rx="8" fill="#ffd166" opacity="0.85"/>
          <rect x="240" y="55" width="36" height="48" rx="8" fill="#ff9f1c" opacity="0.85"/>
          <text x="20" y="276" fill="#ffd166" font-family="Georgia" font-size="14">Golden Lanterns • img/${index + 1}.jpg</text>
        </svg>`,
      aurora: `
        <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
          <rect width="400" height="300" fill="#100525"/>
          <path d="M0 110 Q180 40 400 120" stroke="#ff7eb6" stroke-width="26" fill="none" opacity="0.35"/>
          <text x="20" y="276" fill="#ffd166" font-family="Georgia" font-size="14">Aurora Dreams • img/${index + 1}.jpg</text>
        </svg>`
    };
    return scenes[scene] || scenes.stargaze;
  }

  function createPolaroidCard(item, index) {
    const card = document.createElement("article");
    card.className = "polaroid-card";
    card.style.setProperty("--tilt", `${item.tilt ?? (index % 2 === 0 ? -2.5 : 2.5)}deg`);
    card.style.transitionDelay = `${(index % 6) * 90}ms`;

    const tape = document.createElement("div");
    tape.className = "polaroid-tape";

    const photoWrap = document.createElement("div");
    photoWrap.className = "polaroid-photo-wrap";

    const img = document.createElement("img");
    img.src = item.src;
    img.alt = item.caption;
    img.loading = "lazy";
    img.onerror = () => {
      photoWrap.innerHTML = buildAnimeSvg(item.scene, index);
    };
    photoWrap.appendChild(img);

    const caption = document.createElement("h3");
    caption.className = "polaroid-caption";
    caption.textContent = item.caption;

    const note = document.createElement("p");
    note.className = "polaroid-note";
    note.textContent = item.note || "";

    card.append(tape, photoWrap, caption, note);
    card.addEventListener("click", () => openLightbox(photoWrap.innerHTML, item.caption, item.note));
    return card;
  }

  function renderGallery() {
    el.galleryGrid.innerHTML = "";
    CFG.memories.forEach((mem, idx) => {
      el.galleryGrid.appendChild(createPolaroidCard(mem, idx));
    });
  }

  el.photoUpload.addEventListener("change", (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    files.forEach((file, idx) => {
      const url = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ");
      const card = createPolaroidCard(
        {
          src: url,
          caption: cleanName || "Sweet Uploaded Memory 🌸",
          note: "Uploaded preview photo • Forever cherished",
          tilt: idx % 2 === 0 ? -2.4 : 2.4
        },
        idx
      );
      card.classList.add("is-visible");
      el.galleryGrid.prepend(card);
    });

    launchConfettiBurst(window.innerWidth / 2, window.innerHeight * 0.35, 90);
    e.target.value = "";
  });

  function openLightbox(mediaHtml, caption, note) {
    el.lightboxMedia.innerHTML = mediaHtml;
    el.lightboxCaption.textContent = caption || "";
    el.lightboxNote.textContent = note || "";
    el.lightbox.classList.remove("hidden");
  }

  function closeLightbox() {
    el.lightbox.classList.add("hidden");
  }

  el.lightboxClose.addEventListener("click", closeLightbox);
  el.lightbox.addEventListener("click", (e) => {
    if (e.target === el.lightbox) closeLightbox();
  });

  /* =======================================================================
     7. INTERACTIVE GIFT BOXES INSIDE SURPRISE WORLD
     ======================================================================= */
  let openedGiftsCount = 0;

  function updateGiftProgress() {
    const total = CFG.gifts.length;
    el.giftProgressPill.textContent =
      openedGiftsCount === total
        ? `💖 All ${total} Gifts Unwrapped!`
        : `🎁 ${openedGiftsCount} / ${total} Gifts Unwrapped`;
    el.rewrapGiftsBtn.classList.toggle("hidden", openedGiftsCount === 0);
  }

  function renderGifts() {
    openedGiftsCount = 0;
    el.giftsGrid.innerHTML = "";

    CFG.gifts.forEach((gift, idx) => {
      const card = document.createElement("article");
      card.className = `gift-box-card reveal-item theme-${gift.theme}`;
      card.style.transitionDelay = `${idx * 90}ms`;
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.setAttribute("aria-label", gift.tag);

      card.innerHTML = `
        <div class="mini-gift-wrap">
          <div class="mini-lid"></div>
          <div class="mini-box"></div>
          <span class="gift-closed-tag">${gift.tag}</span>
        </div>
        <div class="gift-reveal-content">
          <span class="gift-reveal-icon">${gift.icon}</span>
          <h3 class="gift-reveal-title">${gift.title}</h3>
          <p class="gift-reveal-msg">${gift.message}</p>
        </div>
      `;

      const openCard = () => {
        if (card.classList.contains("is-opened")) return;
        card.classList.add("is-opened");
        card.removeAttribute("role");
        openedGiftsCount++;
        updateGiftProgress();

        const rect = card.getBoundingClientRect();
        const isLast = openedGiftsCount === CFG.gifts.length;
        launchConfettiBurst(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2,
          isLast ? 170 : 85
        );
        audioPlayer.playSparkleChime();
      };

      card.addEventListener("click", openCard);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openCard();
        }
      });

      el.giftsGrid.appendChild(card);
    });

    updateGiftProgress();
  }

  el.rewrapGiftsBtn.addEventListener("click", () => {
    renderGifts();
    observeScrollReveals();
  });

  /* =======================================================================
     8. SCROLL REVEAL OBSERVER
     ======================================================================= */
  function observeScrollReveals() {
    const targets = document.querySelectorAll(".reveal-item, .polaroid-card");
    if (!("IntersectionObserver" in window)) {
      targets.forEach((t) => t.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    targets.forEach((t) => observer.observe(t));
  }

  /* =======================================================================
     9. LOVE LETTER UNSEAL & INTERACTIVE BIRTHDAY CAKE
     ======================================================================= */
  function openLoveLetter() {
    el.envelopeCover.classList.add("is-opened");
    el.paperLetter.classList.remove("is-collapsed");
    el.paperLetter.classList.add("is-open");
    audioPlayer.playSparkleChime();
    const rect = el.paperLetter.getBoundingClientRect();
    launchConfettiBurst(rect.left + rect.width / 2, rect.top + 60, 80);
  }

  el.openLetterBtn.addEventListener("click", openLoveLetter);
  el.openLetterBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openLoveLetter();
    }
  });

  let candlesBlownOut = false;

  function blowOutCandles() {
    if (candlesBlownOut) return;
    candlesBlownOut = true;

    el.interactiveCake.classList.add("blown-out");
    el.wishMessage.textContent = `✨ Make a wish, ${CFG.name}... Your wish will come true! ✨`;
    el.wishMessage.classList.add("wish-granted");

    el.blowCandlesBtn.classList.add("hidden");
    el.relightCandlesBtn.classList.remove("hidden");

    const rect = el.interactiveCake.getBoundingClientRect();
    launchConfettiBurst(rect.left + rect.width / 2, rect.top + 30, 175);
    audioPlayer.playSparkleChime();
  }

  function relightCandles() {
    candlesBlownOut = false;
    el.interactiveCake.classList.remove("blown-out");
    el.wishMessage.textContent = "✨ Tap the cake or button below to blow out the candles!";
    el.wishMessage.classList.remove("wish-granted");
    el.relightCandlesBtn.classList.add("hidden");
    el.blowCandlesBtn.classList.remove("hidden");
  }

  el.interactiveCake.addEventListener("click", blowOutCandles);
  el.interactiveCake.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      blowOutCandles();
    }
  });
  el.blowCandlesBtn.addEventListener("click", blowOutCandles);
  el.relightCandlesBtn.addEventListener("click", relightCandles);

  /* =======================================================================
     INITIALIZE ON LOAD
     ======================================================================= */
  hydratePersonalDetails();
  renderGallery();
  renderGifts();
  resizeCanvases();
})();
