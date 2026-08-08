/**
 * Seek Flags — שכבת אחסון
 * חושף את window.Store
 *
 * כל גישה ל-localStorage עוברת דרך כאן ועטופה ב-try/catch: בגלישה
 * פרטית ב-Safari עצם הקריאה זורקת, וקודם לכן זה היה שובר את המשחק.
 * כשהאחסון חסום המשחק פשוט לא זוכר — הוא לא נופל.
 */
(function () {
  'use strict';

  const KEYS = {
    bestCalm: 'seekflags.best',        // המפתחות הישנים נשמרים כפי שהם —
    bestRace: 'seekflags.best.race',   // כדי לא לאבד שיאים קיימים
    passport: 'seekflags.passport',
    settings: 'seekflags.settings',
    daily:    'seekflags.daily',
  };

  const BEST_KEYS = { calm: KEYS.bestCalm, race: KEYS.bestRace };

  /* ── גישה גולמית ─────────────────────────────────────── */
  function readRaw(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }

  function writeRaw(key, value) {
    try { localStorage.setItem(key, value); return true; } catch (_) { return false; }
  }

  function readJSON(key, fallback) {
    const raw = readRaw(key);
    if (raw === null) return fallback;
    try {
      const parsed = JSON.parse(raw);
      // ערך שאינו אובייקט (או null) מגיע מנתונים פגומים — עדיף להתחיל נקי
      return (parsed && typeof parsed === 'object') ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try { return writeRaw(key, JSON.stringify(value)); } catch (_) { return false; }
  }

  /* ── שיאים ───────────────────────────────────────────── */
  function best(mode) {
    const n = Number(readRaw(BEST_KEYS[mode]) || 0);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  /** שומר רק אם השיא נשבר; מחזיר true אם נשמר שיא חדש */
  function saveBest(mode, value) {
    if (!BEST_KEYS[mode] || !(value > best(mode))) return false;
    return writeRaw(BEST_KEYS[mode], String(value));
  }

  /* ── הדרכון ──────────────────────────────────────────── */
  // מבנה: { v: 1, stamps: { il: { count, firstAt }, ... } }
  function passport() {
    const p = readJSON(KEYS.passport, null);
    if (!p || !p.stamps || typeof p.stamps !== 'object') return { v: 1, stamps: {} };
    return p;
  }

  /** מוסיף חותמת; מחזיר true אם זו הפעם הראשונה שהמדינה נאספה */
  function stamp(iso) {
    if (!iso) return false;
    const p = passport();
    const existing = p.stamps[iso];
    const isNew = !existing;

    p.stamps[iso] = isNew
      ? { count: 1, firstAt: Date.now() }
      : { count: (existing.count || 0) + 1, firstAt: existing.firstAt || Date.now() };

    writeJSON(KEYS.passport, p);
    return isNew;
  }

  function hasStamp(iso) {
    return Boolean(passport().stamps[iso]);
  }

  function stampCount() {
    return Object.keys(passport().stamps).length;
  }

  /* ── הגדרות ──────────────────────────────────────────── */
  const DEFAULT_SETTINGS = { v: 1, muted: false, reduceMotion: false, level: 0 };

  function settings() {
    return Object.assign({}, DEFAULT_SETTINGS, readJSON(KEYS.settings, null));
  }

  function saveSettings(patch) {
    const next = Object.assign(settings(), patch);
    writeJSON(KEYS.settings, next);
    return next;
  }

  /* ── דגל היום ────────────────────────────────────────── */
  /** מפתח יציב ליום המקומי — לא UTC, אחרת היום מתחלף באמצע הערב */
  function todayKey(d) {
    const t = d || new Date();
    const m = String(t.getMonth() + 1).padStart(2, '0');
    const day = String(t.getDate()).padStart(2, '0');
    return `${t.getFullYear()}-${m}-${day}`;
  }

  function dailyDone(key) {
    return readJSON(KEYS.daily, {}).date === (key || todayKey());
  }

  function markDailyDone(key) {
    writeJSON(KEYS.daily, { v: 1, date: key || todayKey() });
  }

  /* ── איפוס ───────────────────────────────────────────── */
  function reset() {
    Object.values(KEYS).forEach(key => {
      try { localStorage.removeItem(key); } catch (_) { /* אחסון חסום */ }
    });
  }

  window.Store = {
    best,
    saveBest,
    passport,
    stamp,
    hasStamp,
    stampCount,
    settings,
    saveSettings,
    todayKey,
    dailyDone,
    markDailyDone,
    reset,
  };
})();
