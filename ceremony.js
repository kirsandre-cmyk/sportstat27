/* =========================================================
   «Церемония наград» СпортСтат 27 — онлайн-вручение наград сезона
   Как у France Football: афиша → красная дорожка → сцена →
   конверт → победитель → итоги. Все цифры — из данных сайта,
   ведущий и прогнозы зрителя живут в браузере (сайт без сервера).
   Подключается к app.js через window.SSCeremony.
   ========================================================= */
(() => {
  'use strict';

  /* дата «премьеры»: null — церемония доступна всегда;
     строка вида '2026-12-20T19:00:00+03:00' включает обратный отсчёт */
  const PREMIERE = null;

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('ru-RU', { maximumFractionDigits: 2 }) : String(v == null ? '' : v));
  const EMOJI = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF}\uFE0F\u200D\u20E3]/gu;
  const plain = (v) => String(v == null ? '' : v).replace(EMOJI, '').replace(/[«»"']/g, '').replace(/\s+/g, ' ').trim();
  const hash = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.codePointAt(0)) >>> 0; return h; };
  const initials = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => (w[0] || '').toUpperCase()).join('');

  function logoSrc(name) {
    const logos = window.SS_LOGOS || {};
    const raw = String(name || '');
    return logos[raw] || logos[plain(raw)] || '';
  }
  function logoHTML(name, cls = '') {
    const src = logoSrc(name);
    if (src) return `<span class="crest crest--img ${cls}"><img src="${src}" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>`;
    return `<span class="crest ${cls}" style="--ch:${hash(plain(name)) % 360}">${esc(initials(plain(name)))}</span>`;
  }

  /* ---------- выборка из данных сайта ---------- */
  const tables = () => (window.SS_DATA && window.SS_DATA.tables) || [];
  function findTable(season, re) {
    const list = tables().filter((t) => t && t.g === 'fc27' && Number(t.s) === Number(season) && (t.r || []).length);
    return list.find((t) => re.test(t.n || '')) || null;
  }
  const cols = (t) => { const m = {}; (t.c || []).forEach((c, i) => { m[c[1]] = i; }); return m; };
  const get = (row, ci, name) => (ci[name] == null ? null : row[ci[name]]);


  /* иконки наград — SVG вместо эмодзи (эмодзи-шрифт есть не везде) */
  const CER_ICONS = {
    '⚽': '<circle cx="12" cy="12" r="8.5"/><path d="m12 7.2 3.4 2.5-1.3 4h-4.2l-1.3-4z"/>',
    '🅿️': '<path d="M8 19V5h4.6a4 4 0 0 1 0 8H8"/>',
    '🧤': '<path d="M8 21v-6l-2-2V8a2 2 0 0 1 4 0V6a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v5l-2 2v6z"/>',
    '🏆': '<path d="M8 4h8v4a4 4 0 0 1-8 0z"/><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3M10 16h4M12 12v4M9 20h6"/>',
    '🛡️': '<path d="M12 3.5 19 6v6c0 4.2-3 7.4-7 8.8-4-1.4-7-4.6-7-8.8V6z"/><path d="m9.5 12 1.8 1.8L15 10"/>',
    '👑': '<path d="M4 18h16l-1.6-9.4-4.2 3.6L12 5.8 9.8 12.2 5.6 8.6z"/><path d="M5 21h14"/>',
    '📋': '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5h6v2.8H9zM9 11.5h6M9 15.5h4"/>',
    '🎬': '<path d="M4 9h16v10.5H4z"/><path d="m4 9 2.2-4.5h4L8 9M12.2 9l2.2-4.5h4L16.2 9M4 13.5h16"/>',
  };
  const iconSVG = (ic, cls = 'cer-ic') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${CER_ICONS[ic] || '<circle cx="12" cy="12" r="7"/>'}</svg>`;

  const AUTHORS = ['Яромир Гол', 'Ольга Резникова', 'Марк Соловьёв']; // ведущие (декоративные роли)

  function buildCategories(season) {
    const awardsT = findTable(season, /^Награды сезона/);
    const awards = (awardsT ? awardsT.r : []).map((r) => ({
      icon: r[0], title: String(r[1] || ''), winner: r[2], team: r[3], value: r[4], unit: r[5], desc: r[6],
    }));
    const award = (title) => awards.find((a) => a.title === title) || null;
    const pick = (arr, name) => arr.find((n) => plain(n.name) === plain(name)) || null;

    const cats = [];

    /* 1. Золотая бутса */
    const sc = findTable(season, /^Бомбардиры \(топ-5\)$/);
    if (sc && award('Золотая бутса')) {
      const ci = cols(sc);
      const noms = sc.r.map((r) => ({
        name: get(r, ci, 'Игрок'), team: get(r, ci, 'Команда'),
        stat: `${num(get(r, ci, 'Голы'))} ${plural(get(r, ci, 'Голы'), 'гол', 'гола', 'голов')}`,
        note: `${num(get(r, ci, 'Игры'))} матчей · ${num(get(r, ci, 'Г/И'))} в среднем`,
      }));
      cats.push(cat('boots', '⚽', 'Золотая бутса', 'Лучший бомбардир Суперлиги', noms, award('Золотая бутса')));
    }

    /* 2. Золотой плеймейкер */
    const as = findTable(season, /^Ассистенты \(топ-5\)$/);
    if (as && award('Золотой плеймейкер')) {
      const ci = cols(as);
      const noms = as.r.map((r) => ({
        name: get(r, ci, 'Игрок'), team: get(r, ci, 'Команда'),
        stat: `${num(get(r, ci, 'Пасы'))} ${plural(get(r, ci, 'Пасы'), 'передача', 'передачи', 'передач')}`,
        note: `${num(get(r, ci, 'Игры'))} матчей`,
      }));
      cats.push(cat('playmaker', '🅿️', 'Золотой плеймейкер', 'Лучший ассистент Суперлиги', noms, award('Золотой плеймейкер')));
    }

    /* 3. Золотая перчатка */
    const cs = findTable(season, /^Сухари \(топ-5\)$/);
    if (cs && award('Золотая перчатка')) {
      const ci = cols(cs);
      const noms = cs.r.map((r) => ({
        name: get(r, ci, 'Вратарь'), team: get(r, ci, 'Команда'),
        stat: `${num(get(r, ci, 'Сухари'))} ${plural(get(r, ci, 'Сухари'), 'сухой матч', 'сухих матча', 'сухих матчей')}`,
        note: `${num(get(r, ci, 'Игры'))} матчей · ${num(get(r, ci, '%'))}% на ноль`,
      }));
      cats.push(cat('glove', '🧤', 'Золотая перчатка', 'Лучший вратарь Суперлиги', noms, award('Золотая перчатка')));
    }

    /* 4. Золотой мяч */
    const mvp = findTable(season, /^MVP-трекер/);
    if (mvp && award('Золотой мяч')) {
      const ci = cols(mvp);
      const noms = mvp.r.slice(0, 5).map((r) => ({
        name: get(r, ci, 'Игрок'), team: get(r, ci, 'Команда'),
        stat: `${num(get(r, ci, 'Итог'))} очка`,
        note: `${num(get(r, ci, 'Голы'))} г · ${num(get(r, ci, 'Передачи'))} п · ${num(get(r, ci, 'Сухие матчи'))} сух · ${num(get(r, ci, 'Оценка'))} оц`,
      }));
      cats.push(cat('ballon', '🏆', 'Золотой мяч', 'Лучший игрок сезона — итоговый балл', noms, award('Золотой мяч')));
    }

    /* 5. Лучшая команда */
    const attack = findTable(season, /^Лучшая атака \(топ-5\)$/);
    if (attack && award('Лучшая команда')) {
      const ci = cols(attack);
      const noms = attack.r.map((r) => ({
        name: plain(get(r, ci, 'Команда')), team: plain(get(r, ci, 'Команда')),
        stat: `${num(get(r, ci, 'Забито'))} ${plural(get(r, ci, 'Забито'), 'гол', 'гола', 'голов')}`,
        note: `группа ${get(r, ci, 'Группа')} · ${num(get(r, ci, 'В'))}В ${num(get(r, ci, 'Н'))}Н ${num(get(r, ci, 'П'))}П`,
      }));
      cats.push(cat('team', '🛡️', 'Лучшая команда', 'Больше всех очков в группе', noms, award('Лучшая команда')));
    }

    /* 6. Чемпион Суперлиги */
    const bracket = findTable(season, /^Сетка плей-офф/);
    const champ = award('Чемпион Суперлиги');
    if (bracket && champ) {
      const ci = cols(bracket);
      const finalRow = bracket.r.find((r) => plain(get(r, ci, 'Стадия')) === plain('Финал'));
      const finalists = finalRow ? [get(finalRow, ci, 'Команда 1'), get(finalRow, ci, 'Команда 2')].map(plain) : [];
      const noms = finalists.map((t) => ({
        name: t, team: t,
        stat: finalRow ? String(get(finalRow, ci, 'Общий счёт')) : 'финал',
        note: 'участник финала плей-офф',
      }));
      cats.push(cat('champion', '👑', 'Чемпион Суперлиги', 'Победитель плей-офф', noms, champ));
    }

    /* 7. Лучший тренер */
    const coach = award('Лучший тренер');
    if (bracket && coach) {
      const ci = cols(bracket);
      const semi = bracket.r.filter((r) => /1\/2/.test(String(get(r, ci, 'Стадия'))));
      const names = [...new Set(semi.flatMap((r) => [plain(get(r, ci, 'Команда 1')), plain(get(r, ci, 'Команда 2'))]))].filter(Boolean).slice(0, 4);
      const noms = names.map((t) => ({ name: t, team: t, stat: 'полуфинал', note: 'вышел в 1/2 финала плей-офф' }));
      cats.push(cat('coach', '📋', 'Лучший тренер', 'Лучший ход в плей-офф', noms, coach));
    }

    /* 8. Матч сезона — выбор редакции из реальных матчей */
    const best = findTable(season, /^Лучшие матчи сезона/);
    if (best) {
      const ci = cols(best);
      const rows = best.r.slice();
      const finalM = rows.find((r) => plain(get(r, ci, 'Этап')) === 'Финал');
      const rest = rows.filter((r) => r !== finalM).slice(0, 2);
      const noms = [finalM, ...rest].filter(Boolean).map((r) => ({
        name: `${plain(get(r, ci, 'Хозяева'))} ${get(r, ci, 'Счёт')} ${plain(get(r, ci, 'Гости'))}`,
        team: plain(get(r, ci, 'Хозяева')),
        stat: String(get(r, ci, 'Счёт')),
        note: plain(get(r, ci, 'Пометка')).slice(0, 120),
      }));
      if (noms.length) {
        cats.push(cat('match', '🎬', 'Матч сезона', 'Выбор редакции СпортСтат', noms,
          { icon: '🎬', title: 'Матч сезона', winner: noms[0].name, team: finalM ? plain(get(finalM, ci, 'Хозяева')) : '', value: '', unit: '', desc: 'Главный матч сезона — финал Суперлиги' }));
      }
    }

    // ведущий у каждой номинации
    cats.forEach((c, i) => { c.host = AUTHORS[i % AUTHORS.length]; });
    return { season, cats, awards };
  }

  function plural(n, one, few, many) {
    const a = Math.abs(Number(n) || 0) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  }

  function cat(id, icon, title, sub, nominees, award) {
    // пометка победителя по имени/команде из таблицы наград
    const winName = plain(award.winner || '');
    const winTeam = plain(award.team || '');
    let wi = nominees.findIndex((n) => plain(n.name) === winName || (winTeam && plain(n.team) === winTeam && plain(n.name) === winName));
    if (wi < 0) wi = nominees.findIndex((n) => plain(n.name) === winName);
    if (wi < 0 && winTeam) wi = nominees.findIndex((n) => plain(n.team) === winTeam || plain(n.name) === winTeam);
    nominees.forEach((n, i) => { n.winner = i === wi; });
    return {
      id, icon, title, sub, nominees,
      winner: nominees[wi] || { name: award.winner, team: award.team, stat: `${num(award.value)} ${award.unit || ''}`, note: award.desc || '', winner: true },
      value: award.value, unit: award.unit, desc: award.desc,
    };
  }

  /* ---------- разметка ---------- */
  function html(opts = {}) {
    const season = Number(opts.season) || 2027;
    const DB = buildCategories(season);
    const totalNoms = new Set(DB.cats.flatMap((c) => c.nominees.map((n) => plain(n.name)))).size;
    const stars = starList(DB);

    return `
    <div class="cer" id="cer" data-season="${season}">
      <section class="cer-hero">
        <div class="cer-hero__glow" aria-hidden="true"></div>
        <div class="cer-hero__inner">
          <div class="cer-kicker">Церемония награждения · сезон ${season}</div>
          <h1 class="cer-title">Золотой мяч <span>СпортСтат</span> ${season}</h1>
          <p class="cer-lead">Онлайн-вручение всех наград сезона ${season}: сцена, конверты, номинанты и звёзды. Каждая цифра — из открытых данных сайта. Смотрите как прямой эфир или пролистайте сразу к итогам.</p>
          <div class="cer-hero__stats">
            <span class="cer-pill">${DB.cats.length} ${plural(DB.cats.length, 'награда', 'награды', 'наград')}</span>
            <span class="cer-pill">${totalNoms} номинантов</span>
            <span class="cer-pill">Зал «СпортСтат»</span>
            ${PREMIERE ? `<span class="cer-pill cer-pill--live"><i></i> премьера ${premiereLabel(PREMIERE)}</span>` : '<span class="cer-pill cer-pill--live"><i></i> в эфире</span>'}
          </div>
          <div class="cer-hero__row">
            <button class="gbtn gbtn--primary cer-cta" id="cer-start" type="button">▶ Начать церемонию</button>
            <a class="gbtn" href="#cer-results" id="cer-skip">Сразу итоги сезона</a>
            <span class="cer-count" id="cer-countdown" hidden></span>
          </div>
        </div>
        <div class="cer-hero__art" aria-hidden="true">
          <div class="cer-orb"></div>
          <svg class="cer-art-ic" viewBox="0 0 24 24" aria-hidden="true">${CER_ICONS["🏆"]}</svg>
        </div>
      </section>

      <section class="cer-block">
        <div class="cer-block__head">
          <h2>Красная дорожка</h2>
          <p>Все номинанты сезона ${season}. Стрелки — листать.</p>
        </div>
        <div class="cer-carpet" id="cer-carpet">
          ${stars.map((s) => `
            <article class="cer-star" title="${esc(s.note)}">
              <div class="cer-star__ava" style="--ch:${hash(plain(s.name)) % 360}">${esc(initials(s.name))}</div>
              <div class="cer-star__crest">${logoHTML(s.team)}</div>
              <div class="cer-star__name">${esc(s.name)}</div>
              <div class="cer-star__team">${esc(plain(s.team))}</div>
              <div class="cer-star__stat">${esc(s.stat)}</div>
            </article>`).join('')}
        </div>
      </section>

      <section class="cer-block" id="cer-stage">
        <div class="cer-block__head">
          <h2>Сцена</h2>
          <p>Ваш выбор — прогноз зрителя: отметьте номинанта до вскрытия конверта.</p>
        </div>
        <div class="cer-stage">
          <div class="cer-stage__screen">
            <div class="cer-stage__top">
              <button class="cer-nav" id="cer-prev" type="button" aria-label="Назад">←</button>
              <div class="cer-dots" id="cer-dots"></div>
              <button class="cer-nav" id="cer-next" type="button" aria-label="Вперёд">→</button>
            </div>
            <div class="cer-screen" id="cer-screen"></div>
          </div>
          <aside class="cer-podium">
            <div class="cer-spot" aria-hidden="true"></div>
            <div class="cer-envelope" id="cer-env">
              <div class="cer-env__flap"></div>
              <div class="cer-env__body"><span class="cer-env__seal">СС</span></div>
            </div>
            <div class="cer-winner" id="cer-winner" hidden></div>
            <div class="cer-sound"><button class="gbtn gbtn--sm" id="cer-sound" type="button">Звук: вкл</button></div>
          </aside>
        </div>
      </section>

      <section class="cer-block" id="cer-results">
        <div class="cer-block__head">
          <h2>Итоги сезона ${season}</h2>
          <p>Все победители — из таблицы «Награды сезона ${season}».</p>
        </div>
        <div class="cer-score" id="cer-score"></div>
        <div class="cer-results">
          ${DB.awards.map((a) => `
            <div class="cer-res">
              <div class="cer-res__ic">${iconSVG(a.icon)}</div>
              <div class="cer-res__body">
                <div class="cer-res__cat">${esc(a.title)}</div>
                <div class="cer-res__win">${esc(plain(a.winner))}${a.team ? ` <span>${esc(plain(a.team))}</span>` : ''}</div>
                <div class="cer-res__note">${esc(a.desc || '')}</div>
              </div>
              <div class="cer-res__val">${num(a.value)}<span>${esc(a.unit || '')}</span></div>
            </div>`).join('')}
        </div>
        <div class="cer-actions">
          <a class="gbtn" href="#/g/fc27/${season}/Награды">Все награды и Зал славы →</a>
          <button class="gbtn" id="cer-again" type="button">↻ Пройти церемонию заново</button>
          <button class="gbtn" id="cer-share" type="button">Скопировать ссылку</button>
        </div>
      </section>
    </div>`;
  }

  function starList(DB) {
    const seen = new Map();
    for (const c of DB.cats) for (const n of c.nominees) {
      const k = plain(n.name) + '|' + plain(n.team);
      if (!seen.has(k)) seen.set(k, { name: n.name, team: n.team, stat: n.stat, note: `${c.title}: ${n.note}` });
    }
    return [...seen.values()].slice(0, 28);
  }

  function premiereLabel(iso) {
    const d = new Date(iso);
    return d.toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  }

  /* ---------- показ ---------- */
  const state = { i: 0, opened: false, cats: [], season: 2027, sound: true, predictions: {} };

  function init(root) {
    if (!root) return;
    const cer = root.querySelector('#cer');
    if (!cer) return;
    state.season = Number(cer.dataset.season) || 2027;
    const DB = buildCategories(state.season);
    state.cats = DB.cats;
    state.i = 0;
    state.opened = false;
    state.predictions = loadPreds();

    buildDots(cer);
    renderCard(cer);
    renderScore(cer);

    const on = (sel, ev, fn) => { const el = cer.querySelector(sel); if (el) el.addEventListener(ev, fn); };

    on('#cer-start', 'click', () => {
      cer.querySelector('#cer-stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (!state.opened && state.i === 0) renderCard(cer);
    });
    on('#cer-next', 'click', () => { if (state.opened) step(cer, 1); else reveal(cer); });
    on('#cer-prev', 'click', () => step(cer, -1));
    on('#cer-again', 'click', () => { state.i = 0; state.opened = false; state.predictions = {}; savePreds({}); renderCard(cer); renderScore(cer); cer.querySelector('#cer-stage').scrollIntoView({ behavior: 'smooth' }); });
    on('#cer-share', 'click', async () => {
      try { await navigator.clipboard.writeText(location.href); flash(cer.querySelector('#cer-share'), 'Ссылка скопирована'); }
      catch { flash(cer.querySelector('#cer-share'), 'Скопируйте адрес из строки браузера'); }
    });
    on('#cer-sound', 'click', (e) => {
      state.sound = !state.sound;
      e.currentTarget.textContent = state.sound ? 'Звук: вкл' : 'Звук: выкл';
      if (state.sound) fanfare();
    });
    const carpet = cer.querySelector('#cer-carpet');
    if (carpet) {
      carpet.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { carpet.scrollLeft += e.deltaY; e.preventDefault(); }
      }, { passive: false });
    }
  }

  function buildDots(cer) {
    const box = cer.querySelector('#cer-dots');
    if (!box) return;
    box.innerHTML = state.cats.map((c, i) => `<button class="cer-dot" data-i="${i}" type="button" title="${esc(c.title)}"></button>`).join('');
    box.addEventListener('click', (e) => {
      const b = e.target.closest('.cer-dot');
      if (!b) return;
      state.i = Number(b.dataset.i);
      state.opened = false;
      renderCard(cer);
    });
  }

  function renderCard(cer) {
    const c = state.cats[state.i];
    if (!c) return;
    const screener = cer.querySelector('#cer-screen');
    const win = cer.querySelector('#cer-winner');
    const env = cer.querySelector('#cer-env');
    if (win) { win.hidden = true; win.innerHTML = ''; }
    if (env) env.classList.remove('is-open');

    const pred = state.predictions[c.id];
    screener.innerHTML = `
      <div class="cer-screen__kicker">Награда ${state.i + 1} из ${state.cats.length} · ведущий ${esc(c.host)}</div>
      <h3 class="cer-screen__title">${iconSVG(c.icon, "cer-ic cer-ic--lg")} ${esc(c.title)}</h3>
      <p class="cer-screen__sub">${esc(c.sub)}</p>
      <ul class="cer-noms">
        ${c.nominees.map((n, i) => `
          <li class="cer-nom ${pred === plain(n.name) ? 'is-picked' : ''}" data-name="${esc(plain(n.name))}" data-i="${i}">
            <span class="cer-nom__i">${i + 1}</span>
            ${logoHTML(n.team, 'crest--sm')}
            <span class="cer-nom__body">
              <span class="cer-nom__name">${esc(plain(n.name))}</span>
              <span class="cer-nom__meta">${esc(plain(n.team))} · ${esc(n.note)}</span>
            </span>
            <span class="cer-nom__stat">${esc(n.stat)}</span>
          </li>`).join('')}
      </ul>
      <div class="cer-screen__actions">
        <button class="gbtn gbtn--primary" id="cer-open" type="button">✉ Вскрыть конверт</button>
        <button class="gbtn" id="cer-jump" type="button" ${state.i === state.cats.length - 1 ? 'hidden' : ''}>Пропустить награду →</button>
      </div>
      <p class="cer-screen__hint">${pred ? `Ваш прогноз: ${esc(pred)}` : 'Нажмите на номинанта, чтобы сделать прогноз'}</p>`;

    screener.querySelectorAll('.cer-nom').forEach((li) => {
      li.addEventListener('click', () => {
        if (state.opened) return;
        const nm = li.dataset.name;
        state.predictions[c.id] = state.predictions[c.id] === nm ? undefined : nm;
        if (!state.predictions[c.id]) delete state.predictions[c.id];
        savePreds(state.predictions);
        screener.querySelectorAll('.cer-nom').forEach((x) => x.classList.toggle('is-picked', x.dataset.name === state.predictions[c.id]));
        const hint = screener.querySelector('.cer-screen__hint');
        if (hint) hint.textContent = state.predictions[c.id] ? `Ваш прогноз: ${state.predictions[c.id]}` : 'Нажмите на номинанта, чтобы сделать прогноз';
      });
    });

    const open = screener.querySelector('#cer-open');
    if (open) open.addEventListener('click', () => reveal(cer));
    const jump = screener.querySelector('#cer-jump');
    if (jump) jump.addEventListener('click', () => step(cer, 1));

    cer.querySelectorAll('.cer-dot').forEach((d, i) => {
      d.classList.toggle('is-active', i === state.i);
      d.classList.toggle('is-done', i < state.i);
    });
    const prev = cer.querySelector('#cer-prev');
    if (prev) prev.disabled = state.i === 0;
  }

  function reveal(cer) {
    const c = state.cats[state.i];
    if (!c || state.opened) return;
    state.opened = true;
    const env = cer.querySelector('#cer-env');
    if (env) env.classList.add('is-open');
    const openBtn = cer.querySelector('#cer-open');
    if (openBtn) openBtn.disabled = true;
    if (state.sound) fanfare();
    confetti(cer);
    setTimeout(() => {
      const w = cer.querySelector('#cer-winner');
      if (!w) return;
      const pred = state.predictions[c.id];
      const hit = pred && plain(pred) === plain(c.winner.name);
      w.hidden = false;
      w.innerHTML = `
        <div class="cer-winner__label">победитель</div>
        ${logoHTML(c.winner.team || c.winner.name, 'crest--big')}
        <div class="cer-winner__name">${esc(plain(c.winner.name))}</div>
        <div class="cer-winner__team">${esc(plain(c.winner.team || ''))}</div>
        <div class="cer-winner__stat">${esc(c.winner.stat)}</div>
        <div class="cer-winner__cat">${iconSVG(c.icon, "cer-ic cer-ic--sm")} ${esc(c.title)}</div>
        ${pred ? `<div class="cer-winner__pred ${hit ? 'is-hit' : 'is-miss'}">${hit ? '✓ ваш прогноз угадан' : `✗ ваш прогноз: ${esc(pred)}`}</div>` : ''}
        <button class="gbtn gbtn--primary" id="cer-go" type="button">${state.i === state.cats.length - 1 ? 'К итогам →' : 'Следующая награда →'}</button>`;
      const go = w.querySelector('#cer-go');
      if (go) go.addEventListener('click', () => {
        if (state.i === state.cats.length - 1) { renderScore(cer); cer.querySelector('#cer-results').scrollIntoView({ behavior: 'smooth' }); }
        else step(cer, 1);
      });
      w.classList.remove('is-in'); void w.offsetWidth; w.classList.add('is-in');
      const nom = cer.querySelectorAll('.cer-nom')[c.nominees.findIndex((n) => n.winner)];
      if (nom) nom.classList.add('is-win');
    }, 520);
    renderScore(cer);
  }

  function step(cer, dir) {
    const next = state.i + dir;
    if (next < 0) return;
    if (next >= state.cats.length) { renderScore(cer); cer.querySelector('#cer-results').scrollIntoView({ behavior: 'smooth' }); return; }
    state.i = next;
    state.opened = false;
    renderCard(cer);
  }

  function renderScore(cer) {
    const box = cer.querySelector('#cer-score');
    if (!box) return;
    const answered = state.cats.filter((c) => state.predictions[c.id]).length;
    const hits = state.cats.filter((c) => state.predictions[c.id] && plain(state.predictions[c.id]) === plain(c.winner.name)).length;
    box.innerHTML = answered
      ? `<span class="cer-score__v">${hits} / ${state.cats.length}</span><span class="cer-score__t">ваших прогнозов совпало с выбором сезона (сделано ${answered})</span>`
      : `<span class="cer-score__v">—</span><span class="cer-score__t">прогнозов пока нет: вернитесь на сцену и отметьте номинантов перед вскрытием конвертов</span>`;
  }

  /* ---------- прогнозы и мелочи ---------- */
  const KEY = () => `ss-cer-preds-${state.season}`;
  function loadPreds() { try { return JSON.parse(localStorage.getItem(KEY()) || '{}') || {}; } catch { return {}; } }
  function savePreds(v) { try { localStorage.setItem(KEY(), JSON.stringify(v)); } catch { /* приватный режим */ } }
  function flash(el, text) { if (!el) return; const old = el.textContent; el.textContent = text; setTimeout(() => { el.textContent = old; }, 1600); }

  /* фанфары без файлов — короткий синтез WebAudio */
  let actx = null;
  function fanfare() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        const t0 = actx.currentTime + i * 0.11;
        const o = actx.createOscillator(); const g = actx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
        o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + 0.45);
      });
    } catch { /* звук не критичен */ }
  }

  /* конфетти на canvas, 2 секунды */
  function confetti(cer) {
    const host = cer.querySelector('#cer-winner') && cer.querySelector('#cer-winner').parentElement;
    if (!host) return;
    const cv = document.createElement('canvas');
    cv.className = 'cer-confetti';
    host.appendChild(cv);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = host.clientWidth, h = host.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
    const colors = ['#f5c451', '#22d3ee', '#34d399', '#f472b6', '#e7eef7'];
    const parts = Array.from({ length: 90 }, () => ({
      x: w * 0.5 + (Math.random() - 0.5) * w * 0.35,
      y: h * 0.34,
      vx: (Math.random() - 0.5) * 4.2,
      vy: -Math.random() * 6 - 2,
      s: 2 + Math.random() * 4,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      c: colors[(Math.random() * colors.length) | 0],
      life: 1,
    }));
    let raf = 0, t0 = performance.now();
    const tick = (t) => {
      const dt = Math.min((t - t0) / 16.7, 2.4); t0 = t;
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.vy += 0.16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.life -= 0.008 * dt;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.globalAlpha = Math.max(p.life, 0); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6); ctx.restore();
      }
      if (performance.now() - t0 < 2200 && parts.some((p) => p.life > 0 && p.y < h + 20)) raf = requestAnimationFrame(tick);
      else cv.remove();
    };
    raf = requestAnimationFrame(tick);
    setTimeout(() => { cancelAnimationFrame(raf); cv.remove(); }, 2600);
  }

  window.SSCeremony = { html, init, buildCategories };
})();
