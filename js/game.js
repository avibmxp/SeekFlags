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

  /** מכפיל לפי הקושי של המדינה עצמה, לא לפי הבורר —
      כך גם ב"הכול" מדינה קשה שווה יותר */
  const LEVEL_MULT   = { 1: 1, 2: 1.5, 3: 2 };
  const DAILY_MULT   = 2;

  const RACE_SECONDS = 60;
  const RACE_URGENT  = 10;    // מתי הטיימר הופך אדום
  const RACE_FLASH   = 460;   // הבזק ירוק ומיד לדגל הבא
  const RACE_SKIP    = 700;   // דילוג מהיר — הזמן רץ

  const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

  /** תעתיק ליבשות — הכיתוב המעוגל בחותמת נשבר עם עברית על נתיב מעוקל */
  const CONTINENT_LATIN = {
    'אירופה': 'EUROPE',
    'אסיה': 'ASIA',
    'אפריקה': 'AFRICA',
    'צפון אמריקה': 'NORTH AMERICA',
    'דרום אמריקה': 'SOUTH AMERICA',
    'אוקיאניה': 'OCEANIA',
  };

  /* ── קיצורי DOM ──────────────────────────────────────── */
  const $ = id => document.getElementById(id);

  const screens = {
    splash:     $('screen-splash'),
    modes:      $('screen-modes'),
    continents: $('screen-continents'),
    game:       $('screen-game'),
    success:    $('screen-success'),
    result:     $('screen-result'),
    passport:   $('screen-passport'),
    settings:   $('screen-settings'),
  };

  const el = {
    score:      $('hud-score'),
    streak:     $('hud-streak'),
    round:      $('hud-round'),
    correct:    $('hud-correct'),
    time:       $('hud-time'),
    left:       $('hud-left'),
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
    stamp:      $('stamp'),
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

    mode: 'calm',      // calm | race | journey | daily
    level: 0,          // 0 = כל רמות הקושי
    continent: null,   // מסע ביבשת בלבד
    journeyTotal: 0,   // כמה מדינות היו ביבשת בתחילת המסע
    newStamps: 0,      // חותמות חדשות בסבב הנוכחי

    correct: 0,        // כמה מדינות נוחשו נכון בסבב הנוכחי
    timeLeft: 0,
    deadline: 0,
    gen: 0,            // "דור" — כל מעבר מבטל טיימאאוטים תלויים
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

  /* ── טיימאאוטים בטוחים ───────────────────────────────────
     כל מעבר מצב מקדם את הדור. פעולה שתוזמנה לפני המעבר פשוט
     לא תרוץ — כך nextRound ישן לא קופץ מעל מסך הסיכום,
     והמיקוד לא פותח מקלדת אחרי שהזמן נגמר. */
  function invalidate() { state.gen++; }

  function later(fn, ms) {
    const g = state.gen;
    return setTimeout(() => { if (g === state.gen) fn(); }, ms);
  }

  /* ── טיימר המרוץ ─────────────────────────────────────────
     מבוסס deadline ולא ספירת טיקים — חסין מסחיפת setInterval */
  let raceTicker = null;

  function startTimer() {
    stopTimer();
    state.deadline = Date.now() + RACE_SECONDS * 1000;
    state.timeLeft = RACE_SECONDS;
    paintTimer();
    raceTicker = setInterval(tickTimer, 200);
  }

  function stopTimer() {
    if (raceTicker !== null) { clearInterval(raceTicker); raceTicker = null; }
  }

  function tickTimer() {
    const left = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));
    if (left === state.timeLeft) return;           // מציירים רק כשהמספר משתנה
    state.timeLeft = left;
    paintTimer();
    if (left > 0 && left <= 5) FX.sound('key');    // תקתוק בחמש האחרונות
    if (left === 0) endRace();
  }

  function paintTimer() {
    el.time.textContent = state.timeLeft;
    el.time.closest('.chip').classList.toggle('is-urgent', state.timeLeft <= RACE_URGENT);
  }

  /* ── חפיסה ───────────────────────────────────────────── */
  /** הבורר מסנן לפי רמת קושי, והמסע מסנן לפי יבשת */
  function deckSource() {
    return COUNTRIES.filter(c =>
      (!state.level || c.level === state.level) &&
      (!state.continent || c.continent === state.continent));
  }

  function refillDeck() {
    const pool = deckSource();
    // רשת ביטחון: צירוף קושי+יבשת שמחזיר ריק לא ישאיר את המשחק בלי קלפים
    state.deck = pool.length ? pool.slice() : COUNTRIES.slice();

    for (let i = state.deck.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [state.deck[i], state.deck[j]] = [state.deck[j], state.deck[i]];
    }
  }

  /** בחירה דטרמיניסטית לפי התאריך — כל השחקנים מקבלים אותה מדינה */
  function dailyCountry() {
    const key = Store.todayKey();
    let h = 0;
    for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    return COUNTRIES[h % COUNTRIES.length];
  }

  /* ── שדות האותיות ────────────────────────────────────── */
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
        tile.dataset.index = String(index);
        // --i מזין את השהיית גל ההצלחה, בלי תלות באורך השם
        tile.style.setProperty('--i', String(index));
        index++;
        wordEl.appendChild(tile);
      });

      el.tiles.appendChild(wordEl);
    });

    sizeTiles();
  }

  /** מתאים את רוחב השדות למילה הארוכה ביותר, כדי שלא תהיה גלישה אופקית */
  function sizeTiles() {
    if (!state.words.length) return;

    const longest = Math.max(...state.words.map(w => w.length));
    // הפער נקרא מה-CSS ולא מקודד פעמיים — אחרת החישוב יוצא מסנכרון
    const gapRaw = getComputedStyle(el.tiles).getPropertyValue('--tile-gap');
    const gap = parseFloat(gapRaw) || 6;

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

    // כל השדות מלאים — בודקים אוטומטית, בלי לחכות ללחיצה.
    // רק כשהאות האחרונה *נוספה* עכשיו: אירוע input נוסף על מילוי מלא
    // (הקלדה נוספת שנחתכת, השלמה אוטומטית) היה מחייב פעמיים על אותה טעות.
    if (grew && chars.length === state.slots.length) {
      later(checkAnswer, 220);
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
    hint.querySelector('.hint__value').textContent = state.current[key];
    hint.classList.add('is-open');
    hint.disabled = true;
    state.hintsUsed++;

    FX.sound('hint');
    toast(`ויזה נפתחה · ${HINT_COST} נקודות פחות`);
  }

  /* ── ניקוד ───────────────────────────────────────────── */
  function roundPoints() {
    const raw = BASE_POINTS - state.hintsUsed * HINT_COST - state.wrongs * WRONG_COST;
    const base = Math.max(MIN_POINTS, raw);
    const mult = (LEVEL_MULT[state.current && state.current.level] || 1) *
                 (state.mode === 'daily' ? DAILY_MULT : 1);
    return Math.round(base * mult);
  }

  function bumpChip(node) {
    const chip = node.closest('.chip');
    if (!chip) return;
    chip.classList.remove('is-bump');
    void chip.offsetWidth;
    chip.classList.add('is-bump');
  }

  function updateHud() {
    el.score.textContent   = state.score;
    el.streak.textContent  = state.streak;
    el.round.textContent   = state.round;
    el.correct.textContent = state.correct;
    el.left.textContent    = state.deck.length;
  }

  /** מציג שלושה chips בכל מצב, כך שהסרגל לא נשבר לשתי שורות בטלפון צר */
  function applyModeChrome() {
    const m = state.mode;
    el.streak.closest('.chip').hidden  = !(m === 'calm' || m === 'daily');
    el.round.closest('.chip').hidden   = !(m === 'calm' || m === 'daily');
    el.correct.closest('.chip').hidden = !(m === 'race' || m === 'journey');
    el.time.closest('.chip').hidden    = m !== 'race';
    el.left.closest('.chip').hidden    = m !== 'journey';
  }

  function renderBests() {
    [['calm', $('best-calm'), $('best-calm-num')],
     ['race', $('best-race'), $('best-race-num')]].forEach(([mode, wrap, num]) => {
      const best = Store.best(mode);
      wrap.hidden = best <= 0;
      num.textContent = best;
    });

    $('journey-done').textContent = `${Passport.completedContinents()}/${Passport.continentCount()}`;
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
    invalidate();

    if (!state.deck.length) {
      // המסע נגמר כשהיבשת הושלמה; שאר המצבים ממשיכים עם חפיסה חדשה
      if (state.mode === 'journey') { endJourney(); return; }
      if (state.mode === 'daily')   { showModes(); return; }
      refillDeck();
    }

    state.current = state.deck.pop();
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
    later(focusInput, 380);
  }

  function checkAnswer() {
    if (state.locked) return;

    const typed  = state.typed.map(normalize).join('');
    const target = state.slots.map(normalize).join('');

    if (typed.length < target.length) {
      toast('עוד לא סיימת למלא את השדות');
      return;
    }

    if (typed === target) {
      win();
    } else {
      state.wrongs++;
      FX.sound('wrong');
      el.answer.classList.add('is-wrong');
      toast(`אופס, לא מדויק · ${WRONG_COST} נקודות פחות`);

      later(() => {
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

    const gained = roundPoints();
    state.score += gained;
    state.streak++;
    state.correct++;

    // החותמת נחתמת כאן — לפני כל מעבר מסך, כדי שגם יציאה
    // באמצע המרוץ לא תאבד את מה שכבר נוחש
    const isNew = Store.stamp(state.current.iso);
    if (isNew) state.newStamps++;

    if (state.mode === 'calm' || state.mode === 'race') {
      Store.saveBest(state.mode, state.mode === 'race' ? state.correct : state.score);
    }
    if (state.mode === 'daily') Store.markDailyDone();

    el.answer.classList.add('is-right');
    FX.sound('win');
    updateHud();
    bumpChip(el.score);
    bumpChip(state.mode === 'race' || state.mode === 'journey' ? el.correct : el.streak);

    if (state.mode === 'race') {
      // בכוונה בלי blur: המקלדת במובייל חייבת להישאר פתוחה בין דגלים.
      // focus() תכנותי מחוץ למחוות משתמש לא יפתח אותה מחדש ב-iOS.
      // state.locked כבר חוסם הקלדה בזמן ההבזק, ו-nextRound מנקה את הקלט.
      later(nextRound, RACE_FLASH);
    } else {
      el.input.blur();
      later(() => showSuccess(gained, isNew), 720);
    }
  }

  function showSuccess(gained, isNew) {
    const c = state.current;
    const now = new Date();

    $('success-flag').src = FLAG_URL(c.iso);
    $('success-flag').alt = `דגל ${c.name}`;
    $('success-name').textContent = c.name;
    $('success-gain').textContent = `+${gained}`;
    $('success-cheer').textContent = cheerFor(state.streak);
    $('success-kicker').textContent = isNew ? 'חותמת חדשה בדרכון' : 'כבר יש לך את החותמת הזו';
    $('success-streak').textContent = state.streak >= 2 ? `· רצף ${state.streak}` : '';

    // החותמת
    $('stamp-name').textContent = c.name;
    $('stamp-continent').textContent = CONTINENT_LATIN[c.continent] || '';
    $('stamp-date').textContent =
      `${String(now.getDate()).padStart(2, '0')} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
    el.stamp.classList.remove('is-new');
    void el.stamp.offsetWidth;              // מאלץ reflow כדי שהנחיתה תרוץ מחדש
    if (isNew) el.stamp.classList.add('is-new');

    $('fact-continent').textContent  = c.continent;
    $('fact-capital').textContent    = c.capital;
    $('fact-population').textContent = c.population;
    $('fact-fun').textContent        = c.fact;

    show('success');
    if (isNew) FX.confetti(el.confetti, 110);

    // יבשת שהושלמה זה רגע — חגיגה נפרדת מעל החותמת
    if (isNew && Passport.isContinentComplete(c.continent)) {
      later(() => {
        toast(`השלמת את כל ${c.continent}!`);
        FX.confetti(el.confetti, 140);
      }, 900);
    }
  }

  function cheerFor(streak) {
    if (streak >= 10) return 'אלוף העולם!';
    if (streak >= 5)  return 'מדהים, אתה בוער!';
    if (streak >= 3)  return 'איזה רצף!';
    return 'כל הכבוד!';
  }

  function skip() {
    if (state.locked) return;
    state.streak = 0;
    FX.sound('skip');
    toast(`זו הייתה ${state.current.name} — ננסה מדינה אחרת!`);
    updateHud();
    // במרוץ אין קנס זמן על דילוג — השעון הרץ הוא כבר המחיר,
    // וקנס מפורש היה מעניש בדיוק את מי שמתקשה
    later(nextRound, state.mode === 'race' ? RACE_SKIP : 1500);
  }

  /* ── מעברים בין מצבים ────────────────────────────────── */
  function leaveGame() {
    invalidate();
    stopTimer();
    FX.stopConfetti();
    state.locked = true;
  }

  function showSplash() {
    leaveGame();
    renderDaily();
    show('splash');
  }

  function showModes() {
    leaveGame();
    renderBests();
    show('modes');
  }

  function showContinents() {
    leaveGame();
    renderContinents();
    show('continents');
  }

  function showPassport() {
    leaveGame();
    Passport.closePeek();
    Passport.render();
    show('passport');
  }

  function showSettings() {
    leaveGame();
    renderSettings();
    show('settings');
  }

  function startGame(mode, continent) {
    leaveGame();

    state.mode = mode;
    state.continent = continent || null;
    state.score = 0;
    state.streak = 0;
    state.round = 0;
    state.correct = 0;
    state.newStamps = 0;

    if (mode === 'daily') {
      state.deck = [dailyCountry()];
    } else {
      refillDeck();
    }
    state.journeyTotal = state.deck.length;

    applyModeChrome();
    FX.sound('start');
    nextRound();

    if (mode === 'race') startTimer();
  }

  /* ── סיום המרוץ ──────────────────────────────────────── */
  function endRace() {
    stopTimer();
    invalidate();                 // הורג win/skip/wrong/autocheck תלויים
    state.locked = true;
    el.input.blur();              // סוגר את המקלדת במובייל

    el.answer.classList.remove('is-wrong', 'is-right');
    el.toast.classList.remove('is-shown');

    const prevBest = Store.best('race');   // חייב להילקח לפני שמירת השיא
    Store.saveBest('race', state.correct);

    screens.result.classList.remove('result--journey');
    $('result-code').textContent = 'SF 060 · FINAL';
    $('result-tag').textContent  = '60 SEC';
    $('result-count-label').textContent = 'מדינות ניחשתם נכון';
    $('result-best-row').hidden = false;
    $('result-best-num').textContent = Store.best('race');
    $('result-note').hidden = !(state.correct > prevBest && state.correct > 0);
    $('btn-race-again').innerHTML = '<svg class="ic"><use href="#i-replay"/></svg> עוד סיבוב';

    finishResult(state.correct);
    if (state.correct >= 3) FX.confetti(el.confetti, 110);
  }

  /* ── סיום מסע ────────────────────────────────────────── */
  function endJourney() {
    leaveGame();
    el.input.blur();

    screens.result.classList.add('result--journey');
    $('result-code').textContent = 'SF 006 · JOURNEY';
    $('result-tag').textContent  = 'COMPLETE';
    $('result-count-label').textContent = `מדינות ב${state.continent}`;
    $('result-best-row').hidden = true;     // אין "שיא" למסע — הוא נגמר או לא
    $('result-note').hidden = true;
    $('btn-race-again').innerHTML = '<svg class="ic"><use href="#i-compass"/></svg> יבשת נוספת';

    finishResult(state.correct);
    FX.confetti(el.confetti, 140);
  }

  function finishResult(count) {
    $('result-count').textContent = count;
    $('result-score').textContent = state.score;
    $('result-new').textContent   = state.newStamps;
    show('result');
  }

  /* ── בחירת יבשת ──────────────────────────────────────── */
  function renderContinents() {
    const wrap = $('cont-list');
    wrap.innerHTML = '';

    Passport.groups().forEach(g => {
      const got = g.countries.reduce((n, c) => n + (Store.hasStamp(c.iso) ? 1 : 0), 0);
      const done = got === g.countries.length;
      const pct = Math.round((got / g.countries.length) * 100);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cont' + (done ? ' is-complete' : '');
      btn.dataset.continent = g.name;
      btn.innerHTML =
        `<span class="cont__badge"><svg class="ic"><use href="#${done ? 'i-check' : 'i-compass'}"/></svg></span>` +
        `<span class="cont__text">` +
          `<span class="cont__name"></span>` +
          `<span class="cont__meter"><i style="width:${pct}%"></i></span>` +
        `</span>` +
        `<span class="cont__n"></span>`;
      // textContent — שמות היבשות הם נתונים, לא תבנית
      btn.querySelector('.cont__name').textContent = g.name;
      btn.querySelector('.cont__n').textContent = `${got}/${g.countries.length}`;

      wrap.appendChild(btn);
    });
  }

  /* ── דגל היום ────────────────────────────────────────── */
  function renderDaily() {
    const done = Store.dailyDone();
    const btn = $('btn-daily');
    btn.classList.toggle('is-done', done);
    btn.disabled = done;
    $('daily-mark').hidden = !done;
    $('daily-desc').textContent = done
      ? 'הושלם — נתראה מחר!'
      : 'בונוס כפול — פעם אחת ביום';
  }

  /* ── הגדרות ──────────────────────────────────────────── */
  let resetArmed = false;

  function applySettings() {
    const s = Store.settings();
    FX.setMuted(s.muted);
    document.documentElement.classList.toggle('no-motion', s.reduceMotion);
    state.level = s.level || 0;
    paintLevelSeg();
  }

  function renderSettings() {
    const s = Store.settings();

    const sound = $('set-sound');
    sound.setAttribute('aria-pressed', String(!s.muted));
    $('set-sound-desc').textContent = s.muted ? 'מושתקים' : 'מופעלים';
    $('set-sound-icon').firstElementChild.setAttribute('href', s.muted ? '#i-mute' : '#i-sound');

    const motion = $('set-motion');
    motion.setAttribute('aria-pressed', String(s.reduceMotion));
    $('set-motion-desc').textContent = s.reduceMotion ? 'אנימציות מופחתות' : 'אנימציות מלאות';

    disarmReset();
  }

  function disarmReset() {
    resetArmed = false;
    $('set-reset').classList.remove('is-confirming');
    $('set-reset-desc').textContent = 'מוחק את כל החותמות והשיאים';
  }

  function paintLevelSeg() {
    $('seg-level').querySelectorAll('button').forEach(b => {
      b.setAttribute('aria-pressed', String(Number(b.dataset.level) === state.level));
    });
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

  // נגיעה/לחיצה על אזור השדות פותחת את המקלדת
  el.tiles.addEventListener('pointerdown', e => { e.preventDefault(); focusInput(); });
  el.tiles.addEventListener('focus', focusInput);

  window.addEventListener('resize', sizeTiles);
  window.addEventListener('orientationchange', () => setTimeout(sizeTiles, 120));

  el.hints.addEventListener('click', e => {
    const hint = e.target.closest('.hint');
    if (hint) openHint(hint);
  });

  // עוטפים בחץ: מאזין ישיר היה מעביר MouseEvent כארגומנט mode
  $('btn-start').addEventListener('click', showModes);
  $('btn-passport').addEventListener('click', showPassport);
  $('btn-settings').addEventListener('click', showSettings);
  $('btn-daily').addEventListener('click', () => startGame('daily'));

  $('btn-mode-calm').addEventListener('click', () => startGame('calm'));
  $('btn-mode-race').addEventListener('click', () => startGame('race'));
  $('btn-mode-journey').addEventListener('click', showContinents);
  $('btn-modes-back').addEventListener('click', showSplash);

  $('cont-list').addEventListener('click', e => {
    const btn = e.target.closest('.cont');
    if (btn) startGame('journey', btn.dataset.continent);
  });
  $('btn-continents-back').addEventListener('click', showModes);

  $('seg-level').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    state.level = Number(btn.dataset.level) || 0;
    Store.saveSettings({ level: state.level });
    paintLevelSeg();
    FX.sound('key');
  });

  $('btn-game-back').addEventListener('click', showModes);

  $('btn-check').addEventListener('click', checkAnswer);
  $('btn-skip').addEventListener('click', skip);
  $('btn-next').addEventListener('click', () => { FX.stopConfetti(); nextRound(); });
  $('btn-home').addEventListener('click', showModes);

  $('btn-race-again').addEventListener('click', () => {
    FX.stopConfetti();
    if (state.mode === 'journey') showContinents();
    else startGame('race');
  });
  $('btn-result-modes').addEventListener('click', showModes);

  $('btn-passport-back').addEventListener('click', showSplash);
  $('btn-settings-back').addEventListener('click', showSplash);

  $('set-sound').addEventListener('click', () => {
    const muted = !Store.settings().muted;
    Store.saveSettings({ muted });
    FX.setMuted(muted);
    renderSettings();
    if (!muted) FX.sound('hint');     // משוב מיידי שהצליל חזר
  });

  $('set-motion').addEventListener('click', () => {
    const reduceMotion = !Store.settings().reduceMotion;
    Store.saveSettings({ reduceMotion });
    document.documentElement.classList.toggle('no-motion', reduceMotion);
    renderSettings();
  });

  // איפוס בשני שלבים — לחיצה ראשונה מזהירה, שנייה מוחקת
  $('set-reset').addEventListener('click', () => {
    if (!resetArmed) {
      resetArmed = true;
      $('set-reset').classList.add('is-confirming');
      $('set-reset-desc').textContent = 'בטוח? לחץ שוב כדי למחוק הכול';
      return;
    }
    Store.reset();
    applySettings();
    renderSettings();
    toast('ההתקדמות אופסה');
  });

  // מקפיאים את המרוץ כשעוזבים את האפליקציה — ילד שעונה לטלפון
  // לא אמור להפסיד את הריצה
  document.addEventListener('visibilitychange', () => {
    if (state.mode !== 'race') return;
    if (document.hidden) {
      stopTimer();
    } else if (state.timeLeft > 0 && raceTicker === null
               && screens.game.classList.contains('is-active')) {
      state.deadline = Date.now() + state.timeLeft * 1000;
      raceTicker = setInterval(tickTimer, 200);
    }
  });

  /* ── אתחול ───────────────────────────────────────────── */
  $('splash-total').textContent = COUNTRIES.length;
  applySettings();
  renderBests();
  renderDaily();
})();
