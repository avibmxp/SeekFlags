/**
 * Seek Flags — אפקטים: קונפטי וצלילים קטנים
 * חושף את window.FX
 */
(function () {
  'use strict';

  // פלטת הדרכון: זהב, חותמת, ים, אישור, שזיף, דיו, נייר
  const COLORS = ['#C9962C', '#C0392B', '#2F7F86', '#2E7D5B', '#7B5E82', '#1F3A5F', '#FFFCF4'];

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  /** גם העדפת המערכת וגם המתג בהגדרות (class על <html>) מכבים תנועה */
  function motionOff() {
    return motionQuery.matches || document.documentElement.classList.contains('no-motion');
  }

  /* ── קונפטי ──────────────────────────────────────────── */
  let canvas, ctx, particles = [], rafId = null;

  function sizeCanvas() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(count) {
    const w = canvas.clientWidth;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: -20 - Math.random() * 140,
        w: 7 + Math.random() * 7,
        h: 10 + Math.random() * 10,
        vx: (Math.random() - 0.5) * 2.4,
        vy: 2.2 + Math.random() * 3.2,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.24,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        sway: Math.random() * Math.PI * 2,
      });
    }
  }

  function tick() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.sway += 0.06;
      p.x += p.vx + Math.sin(p.sway) * 0.9;
      p.y += p.vy;
      p.rot += p.vr;

      if (p.y > h + 40) { particles.splice(i, 1); continue; }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (particles.length) {
      rafId = requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, w, h);
      rafId = null;
    }
  }

  function confetti(el, count) {
    if (motionOff() || !el) return;

    if (canvas !== el) {
      canvas = el;
      ctx = canvas.getContext('2d');
      window.addEventListener('resize', sizeCanvas);
    }
    sizeCanvas();

    particles = [];
    spawn(count || 90);
    // גל שני קטן, כדי שההתפרצות תרגיש עשירה
    setTimeout(() => { if (canvas === el) spawn(45); }, 260);

    if (rafId === null) rafId = requestAnimationFrame(tick);
  }

  function stopConfetti() {
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    particles = [];
    if (ctx && canvas) ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  }

  /* ── צלילים ──────────────────────────────────────────── */
  let audio = null;
  let muted = false;

  function ac() {
    if (!audio) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audio = new Ctx();
    }
    if (audio.state === 'suspended') audio.resume();
    return audio;
  }

  /** נגינת רצף תווים קצר; notes = [[hz, startSec, durSec], ...] */
  function play(notes, type, gainPeak) {
    if (muted) return;
    const a = ac();
    if (!a) return;

    const t0 = a.currentTime;
    notes.forEach(([hz, start, dur]) => {
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(hz, t0 + start);

      const peak = gainPeak || 0.14;
      gain.gain.setValueAtTime(0.0001, t0 + start);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);

      osc.connect(gain).connect(a.destination);
      osc.start(t0 + start);
      osc.stop(t0 + start + dur + 0.02);
    });
  }

  const SOUNDS = {
    key:    () => play([[520, 0, 0.06]], 'square', 0.05),
    hint:   () => play([[440, 0, 0.1], [660, 0.09, 0.14]], 'triangle', 0.1),
    wrong:  () => play([[300, 0, 0.14], [200, 0.12, 0.2]], 'sawtooth', 0.08),
    win:    () => play([[523, 0, 0.13], [659, 0.11, 0.13], [784, 0.22, 0.15], [1047, 0.33, 0.3]], 'triangle', 0.13),
    skip:   () => play([[400, 0, 0.09], [320, 0.08, 0.12]], 'triangle', 0.07),
    start:  () => play([[660, 0, 0.1], [880, 0.09, 0.18]], 'triangle', 0.11),
  };

  function sound(name) {
    const fn = SOUNDS[name];
    if (fn) { try { fn(); } catch (_) { /* אודיו חסום — לא קריטי */ } }
  }

  window.FX = {
    confetti,
    stopConfetti,
    sound,
    setMuted(v) { muted = !!v; },
    isMuted() { return muted; },
  };
})();
