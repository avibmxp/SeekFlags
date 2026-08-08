/**
 * Seek Flags — הדרכון: אוסף החותמות
 * חושף את window.Passport
 *
 * אחראי על מסך הדרכון ועל כל החישובים סביב יבשות, כדי ש-game.js
 * לא יצטרך לדעת איך האוסף בנוי.
 */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);

  /* ── יבשות ───────────────────────────────────────────────
     סדר קבוע ולא לפי סדר ההופעה בדאטה, כדי שהמסך לא יזוז
     כשמוסיפים מדינות. */
  const ORDER = ['אירופה', 'אסיה', 'אפריקה', 'צפון אמריקה', 'דרום אמריקה', 'אוקיאניה'];

  /** { name, countries[] } לכל יבשת, ממוין לפי ORDER */
  function groups() {
    const map = new Map();
    COUNTRIES.forEach(c => {
      if (!map.has(c.continent)) map.set(c.continent, []);
      map.get(c.continent).push(c);
    });

    return Array.from(map.entries())
      .sort((a, b) => {
        const ia = ORDER.indexOf(a[0]);
        const ib = ORDER.indexOf(b[0]);
        // יבשת שאינה ברשימה נדחפת לסוף במקום לקפוץ לראש
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      })
      .map(([name, countries]) => ({ name, countries }));
  }

  function collectedIn(countries) {
    return countries.reduce((n, c) => n + (Store.hasStamp(c.iso) ? 1 : 0), 0);
  }

  function isContinentComplete(name) {
    const g = groups().find(x => x.name === name);
    return Boolean(g) && collectedIn(g.countries) === g.countries.length;
  }

  function completedContinents() {
    return groups().reduce((n, g) => n + (collectedIn(g.countries) === g.countries.length ? 1 : 0), 0);
  }

  function continentCount() {
    return groups().length;
  }

  /* ── רינדור מסך הדרכון ───────────────────────────────── */
  function render() {
    const wrap = $('book-scroll');
    if (!wrap) return;

    const have = Store.stampCount();
    const total = COUNTRIES.length;

    $('book-have').textContent = have;
    $('book-total').textContent = total;
    $('book-meter').style.width = `${total ? Math.round((have / total) * 100) : 0}%`;

    wrap.innerHTML = '';

    groups().forEach((g, gi) => {
      const got = collectedIn(g.countries);
      const done = got === g.countries.length;

      const section = document.createElement('div');
      section.className = 'book__group';
      section.style.animationDelay = `${gi * 45}ms`;

      const bar = document.createElement('div');
      bar.className = 'cont__bar' + (done ? ' is-complete' : '');
      bar.innerHTML =
        `<span class="cont__name"></span>` +
        `<span class="cont__line"></span>` +
        `<span class="cont__count"></span>`;
      // textContent ולא innerHTML — שמות היבשות הם נתונים, לא תבנית
      bar.querySelector('.cont__name').textContent = g.name;
      bar.querySelector('.cont__count').textContent = `${got} / ${g.countries.length}`;
      section.appendChild(bar);

      const grid = document.createElement('div');
      grid.className = 'book__grid';

      g.countries.forEach(c => {
        const got1 = Store.hasStamp(c.iso);
        const cell = document.createElement(got1 ? 'button' : 'span');
        cell.className = 'slot' + (got1 ? ' slot--got' : '');

        if (got1) {
          cell.type = 'button';
          cell.dataset.iso = c.iso;
          cell.setAttribute('aria-label', c.name);
          const img = document.createElement('img');
          img.src = FLAG_URL(c.iso, 80);
          img.alt = '';
          img.loading = 'lazy';
          cell.appendChild(img);
        } else {
          cell.innerHTML = '<span class="slot__q">?</span>';
          cell.setAttribute('aria-label', 'מדינה שעדיין לא גילית');
        }

        grid.appendChild(cell);
      });

      section.appendChild(grid);
      wrap.appendChild(section);
    });
  }

  /* ── כרטיס הצצה ──────────────────────────────────────── */
  function openPeek(iso) {
    const c = COUNTRIES.find(x => x.iso === iso);
    if (!c) return;

    $('peek-flag').src = FLAG_URL(c.iso);
    $('peek-flag').alt = `דגל ${c.name}`;
    $('peek-name').textContent = c.name;
    $('peek-continent').textContent = c.continent;
    $('peek-capital').textContent = c.capital;
    $('peek-population').textContent = c.population;
    $('peek-fun').textContent = c.fact;

    $('peek').hidden = false;
  }

  function closePeek() {
    $('peek').hidden = true;
  }

  /* ── חיווט ───────────────────────────────────────────── */
  const scroll = $('book-scroll');
  if (scroll) {
    scroll.addEventListener('click', e => {
      const cell = e.target.closest('.slot--got');
      if (cell) openPeek(cell.dataset.iso);
    });
  }

  const peek = $('peek');
  if (peek) {
    // לחיצה על הרקע (ולא על הגיליון) סוגרת
    peek.addEventListener('click', e => { if (e.target === peek) closePeek(); });
    $('peek-close').addEventListener('click', closePeek);
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && peek && !peek.hidden) closePeek();
  });

  window.Passport = {
    groups,
    render,
    closePeek,
    isContinentComplete,
    completedContinents,
    continentCount,
  };
})();
