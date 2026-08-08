/**
 * Seek Flags — לוגיקת המשחק
 */
(function () {
  'use strict';

  /* ── קבועים ──────────────────────────────────────────── */
  const BASE_POINTS  = 100;
  const HINT_COST    = 25;
  const WRONG_COST   = 10;
  const MIN_POINTS   = 10;
  const FLAG_URL     = iso => `https://flagcdn.com/w320/${iso}.png`;
  const BEST_KEY     = 'seekflags.best';

  /* ── קיצורי DOM ──────────────────────────────────────── */
  const $ = id => document.getElementById(id);

  const screens = {
    splash:  $('screen-splash'),
    game:    $('screen-game'),
    success: $('screen-success'),
  };

  const el = {
    score:      $('hud-score'),
    streak:     $('hud-streak'),
    round:      $('hud-round'),
    flagCard:   $('flag-card'),
    flagImg:    $('flag-img'),
    flagLoader: $('flag-loader'),
    answer:     $('answer'),
    tiles:      $('tiles'),
    input:      $('hidden-input'),
    answerHint: $('answer-hint'),
    hints:      $('hints'),
    toast:      $('toast'),
    confetti:   $('confetti'),
    bestWrap:   $('splash-best'),
    bestNum:    $('splash-best-num'),
  };

  /* ── מצב ─────────────────────────────────────────────── */
  const state = {
    deck: [],          // מדינות שנותרו בסבב הנוכחי
    current: null,     // המדינה המוגרלת
    slots: [],         // אותיות היעד (מפולסות, בלי רווחים)
    words: [],         // חלוקה למילים — לצורך התצוגה
    typed: [],         // מה שהשחקן הקליד עד כה
    hintsUsed: 0,
    wrongs: 0,
    score: 0,
    streak: 0,
    round: 0,
    locked: false,     // חוסם קלט בזמן אנימציות מעבר
  };

  /* ── עזרי טקסט ───────────────────────────────────────── */
  // גרש/גרשיים עבריים ולועזיים נחשבים זהים, כדי שילדים לא ייתקעו על תו
  const normalize = ch => ch.replace(/[׳']/g, "'").replace(/[״"]/g, '"');
  const isTypable = ch => /[א-ת׳'״"]/.test(ch);

  /* ── ניהול מסכים ─────────────────────────────────────── */
  function show(name) {
    Object.entries(screens).forEach(([key, node]) => {
      node.classList.toggle('is-active', key === name);
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ── חפיסה ללא חזרות ─────────────────────────────────── */
  function refillDeck() {
    state.deck = COUNTRIES.slice();
    for (let i = state.deck.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [state.deck[i], state.deck[j]] = [state.deck[j], state.deck[i]];
    }
  }

  function drawCountry() {
    if (!state.deck.length) refillDeck();
    return state.deck.pop();
  }

  /* ── מלבני האותיות ───────────────────────────────────── */
  function buildTiles(name) {
    state.words = name.split(' ').map(w => Array.from(w));
    state.slots = state.words.flat();
    state.typed = [];

    el.tiles.innerHTML = '';
    let index = 0;

    state.words.forEach(word => {
      const wordEl = document.createElement('span');
      wordEl.className = 'word';

      word.forEach(() => {
        const tile = document.createElement('span');
        tile.className = 'tile';
        tile.dataset.index = String(index++);
        wordEl.appendChild(tile);
      });

      el.tiles.appendChild(wordEl);
    });

    sizeTiles();
  }

  /** מתאים את רוחב המלבנים למילה הארוכה ביותר, כדי שלא תהיה גלישה אופקית */
  function sizeTiles() {
    if (!state.words.length) return;

    const longest = Math.max(...state.words.map(w => w.length));
    const gap = 7;
    const avail = el.tiles.clientWidth || el.answer.clientWidth || 320;
    const fits = Math.floor((avail - gap * (longest - 1)) / longest);

    el.tiles.style.setProperty('--tile-w', `${Math.max(24, Math.min(46, fits))}px`);
  }

  function paintTiles(poppedIndex) {
    const tiles = el.tiles.querySelectorAll('.tile');
    tiles.forEach((tile, i) => {
      const ch = state.typed[i];
      tile.textContent = ch || '';
      tile.classList.toggle('is-filled', Boolean(ch));
      tile.classList.toggle('is-cursor', i === state.typed.length);
      if (i === poppedIndex) {
        tile.classList.remove('is-pop');
        void tile.offsetWidth;        // מאלץ reflow כדי שהאנימציה תרוץ מחדש
        tile.classList.add('is-pop');
      }
    });
  }

  function syncFromInput() {
    if (state.locked) return;

    const chars = Array.from(el.input.value)
      .map(normalize)
      .filter(isTypable)
      .slice(0, state.slots.length);

    const grew = chars.length > state.typed.length;
    state.typed = chars;
    el.input.value = chars.join('');   // הקלט הנסתר מחזיק את האמת — כך Backspace עובד גם במובייל

    paintTiles(grew ? chars.length - 1 : -1);

    if (grew) FX.sound('key');
    el.answer.classList.remove('is-wrong');
    el.answerHint.classList.add('is-hidden');

    // כל המלבנים מלאים — בודקים אוטומטית, בלי לחכות ללחיצה.
    // רק כשהאות האחרונה *נוספה* עכשיו: אירוע input נוסף על מילוי מלא
    // (הקלדה נוספת שנחתכת, השלמה אוטומטית) היה מחייב פעמיים על אותה טעות.
    if (grew && chars.length === state.slots.length) {
      setTimeout(checkAnswer, 220);
    }
  }

  function focusInput() {
    if (state.locked) return;
    el.input.focus({ preventScroll: true });
    paintTiles(-1);
  }

  /* ── רמזים ───────────────────────────────────────────── */
  function resetHints() {
    state.hintsUsed = 0;
    el.hints.querySelectorAll('.hint').forEach(hint => {
      hint.classList.remove('is-open');
      hint.disabled = false;
      hint.querySelector('.hint__value').textContent = '';
    });
  }

  function openHint(hint) {
    if (hint.classList.contains('is-open') || state.locked) return;

    const key = hint.dataset.hint;
    const value = state.current[key];

    hint.querySelector('.hint__value').textContent = value;
    hint.classList.add('is-open');
    hint.disabled = true;
    state.hintsUsed++;

    FX.sound('hint');
    toast(`רמז נפתח · ${HINT_COST} נקודות פחות`);
  }

  /* ── ניקוד ───────────────────────────────────────────── */
  function roundPoints() {
    const raw = BASE_POINTS - state.hintsUsed * HINT_COST - state.wrongs * WRONG_COST;
    return Math.max(MIN_POINTS, raw);
  }

  function bumpChip(node) {
    const chip = node.closest('.chip');
    if (!chip) return;
    chip.classList.remove('is-bump');
    void chip.offsetWidth;
    chip.classList.add('is-bump');
  }

  function updateHud() {
    el.score.textContent  = state.score;
    el.streak.textContent = state.streak;
    el.round.textContent  = state.round;
  }

  function bestScore() {
    return Number(localStorage.getItem(BEST_KEY) || 0);
  }

  function saveBest() {
    if (state.score > bestScore()) {
      try { localStorage.setItem(BEST_KEY, String(state.score)); } catch (_) { /* אחסון חסום */ }
    }
  }

  function renderBest() {
    const best = bestScore();
    el.bestWrap.hidden = best <= 0;
    el.bestNum.textContent = best;
  }

  /* ── הודעות משוב ─────────────────────────────────────── */
  let toastTimer = null;
  function toast(text) {
    el.toast.textContent = text;
    el.toast.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('is-shown'), 2200);
  }

  /* ── מהלך המשחק ──────────────────────────────────────── */
  function nextRound() {
    state.current = drawCountry();
    state.wrongs = 0;
    state.round++;
    state.locked = false;

    resetHints();
    buildTiles(state.current.name);
    paintTiles(-1);
    updateHud();

    el.answer.classList.remove('is-wrong', 'is-right');
    el.answerHint.classList.remove('is-hidden');
    el.toast.classList.remove('is-shown');
    el.input.value = '';

    // טעינת הדגל
    el.flagImg.classList.remove('is-ready');
    el.flagLoader.hidden = false;
    el.flagImg.alt = 'דגל המדינה שצריך לנחש';
    el.flagImg.src = FLAG_URL(state.current.iso);

    show('game');
    // מיקוד מיידי — שומר על שרשרת מחוות המשתמש כדי שהמקלדת תיפתח ב-iOS,
    // ושוב אחרי המעבר למקרה שהאנימציה גזלה את המיקוד
    focusInput();
    setTimeout(focusInput, 380);
  }

  function checkAnswer() {
    if (state.locked) return;

    const typed  = state.typed.map(normalize).join('');
    const target = state.slots.map(normalize).join('');

    if (typed.length < target.length) {
      toast('עוד לא סיימת למלא את המלבנים 🙂');
      return;
    }

    if (typed === target) {
      win();
    } else {
      state.wrongs++;
      FX.sound('wrong');
      el.answer.classList.add('is-wrong');
      toast(`אופס, לא מדויק · ${WRONG_COST} נקודות פחות`);

      setTimeout(() => {
        el.answer.classList.remove('is-wrong');
        state.typed = [];
        el.input.value = '';
        paintTiles(-1);
        focusInput();
      }, 620);
    }
  }

  function win() {
    state.locked = true;
    el.input.blur();

    const gained = roundPoints();
    state.score += gained;
    state.streak++;
    saveBest();

    el.answer.classList.add('is-right');
    FX.sound('win');
    updateHud();
    bumpChip(el.score);
    bumpChip(el.streak);

    setTimeout(() => showSuccess(gained), 720);
  }

  function showSuccess(gained) {
    const c = state.current;

    $('success-flag').src = FLAG_URL(c.iso);
    $('success-flag').alt = `דגל ${c.name}`;
    $('success-name').textContent = c.name;
    $('success-gain').textContent = gained;
    $('success-streak').textContent = `🔥 רצף: ${state.streak}`;
    $('success-cheer').textContent = cheerFor(state.streak);

    $('fact-continent').textContent  = c.continent;
    $('fact-capital').textContent    = c.capital;
    $('fact-population').textContent = c.population;
    $('fact-fun').textContent        = c.fact;

    show('success');
    FX.confetti(el.confetti, 110);
  }

  function cheerFor(streak) {
    if (streak >= 10) return 'אלוף העולם! 🏆';
    if (streak >= 5)  return 'מדהים, אתה בוער! 🔥';
    if (streak >= 3)  return 'איזה רצף! 🌟';
    return 'כל הכבוד! 🎉';
  }

  function skip() {
    if (state.locked) return;
    state.streak = 0;
    FX.sound('skip');
    toast(`זו הייתה ${state.current.name} — ננסה מדינה אחרת!`);
    updateHud();
    setTimeout(nextRound, 1500);
  }

  function startGame() {
    state.score = 0;
    state.streak = 0;
    state.round = 0;
    refillDeck();
    FX.sound('start');
    nextRound();
  }

  function goHome() {
    FX.stopConfetti();
    saveBest();
    renderBest();
    show('splash');
  }

  /* ── חיווט אירועים ───────────────────────────────────── */
  el.flagImg.addEventListener('load', () => {
    el.flagLoader.hidden = true;
    el.flagImg.classList.add('is-ready');
  });

  el.flagImg.addEventListener('error', () => {
    el.flagLoader.hidden = true;
    el.flagImg.classList.add('is-ready');
    toast('לא הצלחנו לטעון את הדגל — בדוק חיבור לאינטרנט');
  });

  el.input.addEventListener('input', syncFromInput);

  el.input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); checkAnswer(); }
  });

  // נגיעה/לחיצה על אזור המלבנים פותחת את המקלדת
  el.tiles.addEventListener('pointerdown', e => { e.preventDefault(); focusInput(); });
  el.tiles.addEventListener('focus', focusInput);

  window.addEventListener('resize', sizeTiles);
  window.addEventListener('orientationchange', () => setTimeout(sizeTiles, 120));

  el.hints.addEventListener('click', e => {
    const hint = e.target.closest('.hint');
    if (hint) openHint(hint);
  });

  $('btn-start').addEventListener('click', startGame);
  $('btn-check').addEventListener('click', checkAnswer);
  $('btn-skip').addEventListener('click', skip);
  $('btn-next').addEventListener('click', () => { FX.stopConfetti(); nextRound(); });
  $('btn-home').addEventListener('click', goHome);

  /* ── אתחול ───────────────────────────────────────────── */
  renderBest();
})();
