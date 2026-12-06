/* ============================================================
   СпортСтат 27 — открытая статистика
   Одностраничное приложение (vanilla JS), данные: data/data.json
   ============================================================ */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const app = $('#app');

  /* ---------------- утилиты ---------------- */
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const hasData = (t) => t.r.length > 0;
  const fmt = (v) => {
    if (v === null || v === undefined || v === '') return '—';
    if (isNum(v)) return v.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
    return String(v);
  };
  const plural = (n, one, few, many) => {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
  };
  const GAME_IDS = ['fc27', 'nhl27', 'nba2k27'];
  const GAME_NAME = { fc27: 'EA FC 27', nhl27: 'EA NHL 27', nba2k27: 'NBA 2K27' };
  const GAME_ACCENT = { fc27: '#22d3ee', nhl27: '#60a5fa', nba2k27: '#f59e0b' };
  const TYPE_LABEL = {
    standings: 'Таблица', scorers: 'Бомбардиры', assists: 'Ассистенты', cleansheets: 'Сухари',
    rating: 'Оценки', playoff: 'Плей-офф', countries: 'Страны', ranking: 'Рейтинг', awards: 'Награды',
    players: 'Игроки', matches: 'Матчи', custom: 'Прочее',
  };
  const SEC_ORDER = [
    'Участники СЛ', 'Группы', 'Плей-офф', 'Мини-турнир', 'Общий топ-5', 'Лига чемпионов', 'Лига Европы',
    'Лига конференций', 'Чемпионаты', 'Ростеры', 'NBA Standings', 'Standings by Division', 'NBA Cup',
    'Плей-офф', 'Плей-офф NBA', 'Season Awards', 'Award Races', 'Player of the Month', 'Player of the Week',
    'Rookie of the Month', 'All-Star Voting', 'All-Star Game', 'League Leaders', 'Rookie Leaders', 'By Position',
    'Team Stats', 'Power Rankings', 'Home/Away Records', 'Monthly Records', '40-Point Performances',
    'Triple-Doubles Leaders', 'Play-in Tournament', 'Rosters', 'NBA — Новости', 'Новости',
    'Новости (все сезоны)', 'Лучшие матчи', 'Лучшие матчи (все сезоны)', 'Страны', 'Рейтинг',
    'Исторические таблицы', 'Зал славы', 'MVP-трекер', 'Награды',
  ];
  const SEC_ORDER_BY_GAME = {
    nba2k27: ['NBA Standings', 'Standings by Division', 'NBA Cup', 'Плей-офф', 'Season Awards', 'Award Races',
      'Player of the Month', 'Player of the Week', 'Rookie of the Month', 'All-Star Voting', 'All-Star Game',
      'League Leaders', 'Rookie Leaders', 'By Position', 'Team Stats', 'Power Rankings', 'Home/Away Records',
      'Monthly Records', '40-Point Performances', 'Triple-Doubles Leaders', 'Play-in Tournament', 'Rosters'],
    nhl27: ['Турнирная', 'Бомбардиры', 'Игроки'],
  };
  const secOrder = (g) => [...(SEC_ORDER_BY_GAME[g] || []), ...SEC_ORDER];
  const PLAYER_SECTIONS = /^(Общий топ-5|Исторические таблицы|Ростеры|Rosters|Season Awards|Award Races|All-Star Voting|All-Star Game|Player of the Month|Player of the Week|Rookie of the Month|40-Point Performances|NBA — 40\+ очков за матч|Triple-Doubles Leaders|MVP-трекер|Игроки|NBA — Игроки|NBA — Team Records|League Leaders|By Position|Rookie Leaders|Бомбардиры|NBA — Исторические таблицы|NBA — League History|NBA — All-Star Game History|NBA — Finals MVP History|NBA — Hall of Fame Inductees|NBA — Scoring Champions|NBA — Triple-Doubles History|NBA — Зал славы|NBA — MVP-трекер|NBA — All-Star Selections|NBA — League Leaders \(за всю историю\)|NBA — Rookie Leaders \(за всю историю\))$/;

  const PALETTE = ['#22d3ee', '#34d399', '#60a5fa', '#a78bfa', '#f472b6', '#f59e0b', '#f87171', '#94a3b8'];
  const LABEL_FIX = {
    score1: 'Счёт хозяев', score2: 'Счёт гостей', homeGoals: 'Голы хозяев', awayGoals: 'Голы гостей',
    team1: 'Команда 1', team2: 'Команда 2', aggScore: 'Общий счёт', result: 'Результат',
    pointsFor: 'Очки за', pointsAgainst: 'Очки против', value: 'Значение', note: 'Примечание',
  };
  const labelOf = (c) => LABEL_FIX[c[0]] || c[1];

  /* ---------------- состояние ---------------- */
  const S = {
    data: null,
    idx: null,
    view: 'overview',
    game: 'fc27',
    season: 'all',
    q: '',
    showEmpty: false,
    open: new Set(),
    table: { sort: null, q: '', hidden: new Set(), metric: null, limit: 400 },
  };

  /* ---------------- загрузка ---------------- */
  function boot(d) {
    S.data = d;
    buildIndex();
    window.addEventListener('hashchange', route);
    route();
    $('#topCount').textContent = d.stats.tables + ' ' + plural(d.stats.tables, 'таблица', 'таблицы', 'таблиц');
    $('#footStats').textContent = `Данные: ${d.meta.source} · снимок от ${d.meta.generated} · ${d.stats.rows.toLocaleString('ru-RU')} строк`;
  }

  if (window.__SPORTSTAT_DATA__) {
    // автономная сборка: даём модулю инициализироваться целиком
    setTimeout(() => boot(window.__SPORTSTAT_DATA__), 0);
  } else {
    fetch('data/data.json')
      .then((r) => r.json())
      .then(boot)
      .catch((e) => {
        app.innerHTML = `<div class="empty">Не удалось загрузить данные: ${esc(e.message)}<br><br>
          <a class="btn" href="data/data.json" download>Скачать data.json</a></div>`;
      });
  }

  function buildIndex() {
    const d = S.data;
    const byId = new Map();
    const byGame = {};
    for (const g of GAME_IDS) byGame[g] = { sections: new Map(), tables: [], rows: 0 };
    const players = new Map();

    for (const t of d.tables) {
      byId.set(t.i, t);
      const g = byGame[t.g];
      g.tables.push(t);
      g.rows += t.r.length;
      if (!g.sections.has(t.sec)) g.sections.set(t.sec, { name: t.sec, tables: [], rows: 0, filled: 0 });
      const sec = g.sections.get(t.sec);
      sec.tables.push(t);
      sec.rows += t.r.length;
      if (t.r.length) sec.filled++;

      // игроки
      const pi = t.c.findIndex((c) => c[0] === 'player' || c[0] === 'name');
      if (pi >= 0 && PLAYER_SECTIONS.test(t.sec) && t.r.length) {
        const labels = t.c.map((c) => c[1]);
        for (const row of t.r) {
          const name = row[pi];
          if (!name || typeof name !== 'string') continue;
          const clean = name.replace(/^[\p{Extended_Pictographic}\uFE0F\s]+/u, '').trim();
          if (!clean) continue;
          const key = t.g + '|' + clean.toLowerCase();
          let p = players.get(key);
          if (!p) {
            p = { game: t.g, name: clean, raw: clean, team: null, seasons: new Set(), entries: [], num: {} };
            players.set(key, p);
          }
          if (t.s) p.seasons.add(t.s);
          const teamI = t.c.findIndex((c, ci) => ci !== pi && ['team', 'team1', 'name'].includes(c[0]));
          const team = teamI >= 0 ? row[teamI] : null;
          p.entries.push({ table: t, row, labels, team });
          if (team && typeof team === 'string') p.team = team;
          t.c.forEach((c, i) => {
            if (c[2] === 'n' && isNum(row[i])) {
              const acc = p.num[c[0]] || (p.num[c[0]] = { sum: 0, max: -Infinity, n: 0 });
              acc.sum += row[i];
              acc.max = Math.max(acc.max, row[i]);
              acc.n += 1;
            }
          });
        }
      }
    }

    for (const g of GAME_IDS) {
      byGame[g].sectionList = [...byGame[g].sections.values()].sort((a, b) => {
        const order = secOrder(g);
        const ia = order.indexOf(a.name), ib = order.indexOf(b.name);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.name.localeCompare(b.name, 'ru');
      });
    }

    S.idx = { byId, byGame, players: [...players.values()] };
  }

  /* ---------------- роутер ---------------- */
  function route() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, qs] = raw.split('?');
    const p = new URLSearchParams(qs || '');
    const parts = path.split('/').filter(Boolean);

    if (p.get('g') && GAME_IDS.includes(p.get('g'))) S.game = p.get('g');
    if (p.get('s')) S.season = p.get('s');

    let view = 'overview';
    if (parts[0] === 'g' && parts[1]) { view = 'overview'; S.game = parts[1]; }
    else if (parts[0] === 't' && parts[1]) view = 'table';
    else if (parts[0] === 'countries') view = 'countries';
    else if (parts[0] === 'players') view = 'players';
    else if (parts[0] === 'analytics') view = 'analytics';
    else if (parts[0] === 'data') view = 'data';

    S.view = view;
    if (view === 'overview' && p.get('q')) S.q = p.get('q');
    else if (view === 'overview') S.q = S.q || '';

    document.querySelectorAll('.mainnav a').forEach((a) => {
      a.classList.toggle('is-active', a.dataset.nav === view ||
        (view === 'overview' && a.dataset.nav === 'overview'));
    });
    $('#mainnav').classList.remove('is-open');

    if (view === 'overview') renderOverview();
    else if (view === 'table') renderTable(parts[1], p.get('q') || '');
    else if (view === 'countries') renderCountries();
    else if (view === 'players') renderPlayers(p.get('q') || '');
    else if (view === 'analytics') renderAnalytics();
    else if (view === 'data') renderData();
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };

  /* ---------------- общие компоненты ---------------- */
  function tableChip(t, showSeason) {
    const rows = t.r.length;
    return `<a class="tablepill ${rows ? '' : 'tablepill--empty'}" href="#/t/${t.i}">
      <span class="tablepill__ic">${rows ? icon('table') : icon('minus')}</span>
      <span>${esc(t.n)}</span>
      ${showSeason && t.s ? `<span class="tablepill__rows">${t.s}</span>` : ''}
      <span class="tablepill__rows">${rows ? rows + ' ' + plural(rows, 'строка', 'строки', 'строк') : 'нет данных'}</span>
    </a>`;
  }

  function sectionAcc(item) {
    const open = S.open.has(item.key);
    return `<div class="acc__item ${open ? 'is-open' : ''}" data-sec="${esc(item.key)}">
      <button class="acc__btn" type="button" data-toggle="${esc(item.key)}">
        <span class="acc__icon">${icon('layers')}</span>
        <span class="acc__title">${esc(item.title)}</span>
        <span class="acc__count">${item.tables.length}</span>
        <span class="acc__chev">${icon('chev')}</span>
      </button>
      <div class="acc__body" ${open ? '' : 'hidden'}>
        <div class="tablegrid">${item.tables.map((t) => tableChip(t, S.season === 'all')).join('')}</div>
      </div>
    </div>`;
  }

  /* ---------------- иконки ---------------- */
  const ICONS = {
    table: '<path d="M4 5h16v14H4zM4 10h16M10 10v9"/>',
    layers: '<path d="M12 3l8 4.5-8 4.5-8-4.5z"/><path d="M4 12l8 4.5 8-4.5"/><path d="M4 16.5L12 21l8-4.5"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    minus: '<path d="M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    download: '<path d="M12 3v12M7 11l5 5 5-5M4 20h16"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5H6a2 2 0 0 0-2 2v9"/>',
    columns: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 4v16"/>',
    sort: '<path d="M8 7v10M5 14l3 3 3-3M16 17V7M13 10l3-3 3 3"/>',
    trophy: '<path d="M8 4h8v4a4 4 0 0 1-8 0z"/><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3M10 16h4M12 12v4M9 20h6"/>',
    flag: '<path d="M5 21V4M5 5h11l-1.5 4L16 13H5"/>',
    chart: '<path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/>',
    db: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0"/><path d="M17 5.5a3.5 3.5 0 0 1 0 5M18 20a7 7 0 0 0-2-4.9"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
    link: '<path d="M10 13a5 5 0 0 1 0-7l1-1a5 5 0 0 1 7 7l-1 1"/><path d="M14 11a5 5 0 0 1 0 7l-1 1a5 5 0 0 1-7-7l1-1"/>',
    check: '<path d="m5 13 4 4L19 7"/>',
    code: '<path d="m9 8-4 4 4 4M15 8l4 4-4 4"/>',
  };
  const icon = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  const statCard = (ic, label, value, sub) => `<div class="stat">
      <div class="stat__label">${icon(ic)} ${label}</div>
      <div class="stat__value">${value}</div>
      <div class="stat__sub">${sub}</div>
    </div>`;

  /* ---------------- обзор ---------------- */
  function renderOverview() {
    const d = S.data;
    const gi = S.idx.byGame[S.game];
    const q = (S.q || '').toLowerCase().trim();

    // группируем разделы под выбранный сезон
    let sections;
    if (S.season === 'all') {
      sections = gi.sectionList.map((s) => ({ key: S.game + '|' + s.name + '|all', title: s.name, tables: s.tables, rows: s.rows }));
    } else {
      const map = new Map();
      for (const t of gi.tables) {
        if (String(t.s) !== String(S.season)) continue;
        if (!map.has(t.sec)) map.set(t.sec, {
          key: S.game + '|' + t.sec + '|' + S.season, title: t.sec, tables: [], rows: 0,
        });
        map.get(t.sec).tables.push(t);
        map.get(t.sec).rows += t.r.length;
      }
      const order = secOrder(S.game);
      sections = [...map.values()].sort((a, b) => {
        const ia = order.indexOf(a.title), ib = order.indexOf(b.title);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.title.localeCompare(b.title, 'ru');
      });
    }

    if (q) {
      sections = sections
        .map((s) => ({ ...s, tables: s.tables.filter((t) => (t.n + ' ' + t.sec).toLowerCase().includes(q)) }))
        .filter((s) => s.tables.length);
    }
    const beforeFilter = sections.reduce((a, s) => a + s.tables.length, 0);
    if (!S.showEmpty) {
      sections = sections
        .map((s) => ({ ...s, tables: s.tables.filter((t) => t.r.length) }))
        .filter((s) => s.tables.length);
    }
    const afterFilter = sections.reduce((a, s) => a + s.tables.length, 0);
    const hiddenEmpty = beforeFilter - afterFilter;

    if (!S.open.size && sections.length && !q) S.open.add(sections[0].key);

    const totalRows = sections.reduce((a, s) => a + s.rows, 0);
    const totalTables = sections.reduce((a, s) => a + s.tables.length, 0);

    const seasonChips = [
      `<button class="chip ${S.season === 'all' ? 'is-active' : ''}" data-season="all">Все сезоны</button>`,
      ...d.seasons.map((s) => `<button class="chip ${String(S.season) === String(s) ? 'is-active' : ''}" data-season="${s}">Сезон ${s}${s === d.currentSeason ? ' · текущий' : ''}</button>`),
    ].join('');

    app.innerHTML = `
      <section class="hero">
        <div class="eyebrow">Открытая статистика · без регистрации</div>
        <h1>СпортСтат 27 — вся статистика EA FC 27, EA NHL 27 и NBA 2K27</h1>
        <p>Турнирные таблицы Суперлиги и групп, сетки плей-офф, бомбардиры и ассистенты, чемпионаты 22 стран,
           ростеры, награды, рекорды и прогнозы. Все данные открыты: смотрите на сайте, выгружайте в CSV или забирайте полный JSON.</p>
        <div class="hero__tags">
          <span class="tag tag--accent">${d.stats.tables} ${plural(d.stats.tables, 'таблица', 'таблицы', 'таблиц')}</span>
          <span class="tag">${d.stats.rows.toLocaleString('ru-RU')} ${plural(d.stats.rows, 'строка', 'строки', 'строк')} данных</span>
          <span class="tag">${d.seasons.length} ${plural(d.seasons.length, 'сезон', 'сезона', 'сезонов')}</span>
          <span class="tag">3 игры</span>
          <a class="tag" href="#/data">Скачать данные →</a>
        </div>
      </section>

      <div class="stats">
        ${statCard('layers', 'Всего таблиц', d.stats.tables, `${d.stats.filled} с данными · ${d.stats.empty} пустых`)}
        ${statCard('db', 'Строк данных', d.stats.rows.toLocaleString('ru-RU'), 'во всех таблицах')}
        ${statCard('calendar', S.season === 'all' ? 'Сезоны' : 'Активный сезон', S.season === 'all' ? d.seasons.join(' · ') : S.season, S.season === 'all' ? `текущий ${d.currentSeason}` : 'только этот сезон')}
        ${statCard('users', 'Страны', d.countries.length, 'в исторической таблице')}
      </div>

      <div class="gametabs">
        ${GAME_IDS.map((g) => {
          const gg = S.idx.byGame[g];
          const game = d.games.find((x) => x.id === g);
          return `<button class="gametab ${S.game === g ? 'is-active' : ''}" data-game="${g}" style="--tab-accent:${GAME_ACCENT[g]}">
            <span class="gametab__accent"></span>
            <div class="gametab__name">${GAME_NAME[g]} ${S.game === g ? '<span class="dot"></span>' : ''}</div>
            <div class="gametab__meta">${gg.tables.length} ${plural(gg.tables.length, 'таблица', 'таблицы', 'таблиц')} · ${gg.rows.toLocaleString('ru-RU')} ${plural(gg.rows, 'строка', 'строки', 'строк')}</div>
          </button>`;
        }).join('')}
      </div>

      <div class="toolbar">
        <div class="chips">${seasonChips}</div>
        <label class="searchfield">
          ${icon('search')}
          <input id="ovSearch" type="search" placeholder="Фильтр по названию таблицы или разделу…" value="${esc(S.q || '')}">
        </label>
        <button class="btn ${S.showEmpty ? 'is-on' : ''}" id="toggleEmpty" type="button" title="Таблицы без заполненных строк">
          ${icon(S.showEmpty ? 'check' : 'minus')} ${S.showEmpty ? 'Скрыть пустые' : `Показать пустые${hiddenEmpty ? ' (' + hiddenEmpty + ')' : ''}`}
        </button>
        <button class="btn" id="expandAll" type="button">${icon('layers')} Раскрыть все</button>
      </div>

      <div class="acc" id="acc">
        ${sections.length ? sections.map(sectionAcc).join('') : `<div class="panel"><div class="empty">Ничего не найдено. Попробуйте изменить фильтр или сезон.</div></div>`}
      </div>

      <p class="hint" style="margin-top:14px">
        Показано ${totalTables} ${plural(totalTables, 'таблица', 'таблицы', 'таблиц')} · ${totalRows.toLocaleString('ru-RU')} ${plural(totalRows, 'строка', 'строки', 'строк')}
        ${S.season === 'all' ? 'за все сезоны' : 'за сезон ' + S.season}.
      </p>
    `;

    // обработчики
    app.querySelectorAll('[data-game]').forEach((b) => b.addEventListener('click', () => {
      S.game = b.dataset.game;
      S.season = 'all';
      S.open.clear();
      go('#/g/' + S.game);
    }));
    app.querySelectorAll('[data-season]').forEach((b) => b.addEventListener('click', () => {
      S.season = b.dataset.season === 'all' ? 'all' : Number(b.dataset.season);
      S.open.clear();
      go(S.season === 'all' ? '#/g/' + S.game : `#/g/${S.game}?s=${S.season}`);
    }));
    app.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', () => {
      const key = b.dataset.toggle;
      if (S.open.has(key)) S.open.delete(key); else S.open.add(key);
      const item = b.closest('.acc__item');
      item.classList.toggle('is-open');
      item.querySelector('.acc__body').hidden = !S.open.has(key);
    }));
    const ovSearch = $('#ovSearch');
    if (ovSearch) {
      let tId;
      ovSearch.addEventListener('input', (e) => {
        clearTimeout(tId);
        const v = e.target.value;
        tId = setTimeout(() => {
          S.q = v;
          const scroll = window.scrollY;
          renderOverview();
          window.scrollTo(0, scroll);
          const inp = $('#ovSearch');
          if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
        }, 220);
      });
    }
    const toggleEmpty = $('#toggleEmpty');
    if (toggleEmpty) toggleEmpty.addEventListener('click', () => {
      S.showEmpty = !S.showEmpty;
      S.q = S.q || '';
      renderOverview();
    });

    const expand = $('#expandAll');
    if (expand) {
      expand.addEventListener('click', () => {
        const items = [...app.querySelectorAll('.acc__item')];
        const allOpen = items.every((i) => i.classList.contains('is-open'));
        items.forEach((i) => {
          const key = i.dataset.sec;
          if (allOpen) S.open.delete(key); else S.open.add(key);
          i.classList.toggle('is-open', !allOpen);
          i.querySelector('.acc__body').hidden = allOpen;
        });
        expand.innerHTML = (allOpen ? icon('layers') + ' Раскрыть все' : icon('minus') + ' Свернуть все');
      });
    }
  }


  /* ---------------- таблица ---------------- */
  function renderTable(id, q) {
    const t = S.idx.byId.get(id);
    if (!t) { app.innerHTML = `<div class="panel"><div class="empty">Таблица не найдена. <a href="#/">← вернуться к обзору</a></div></div>`; return; }

    if (S.table.forId !== id) {
      S.table = { forId: id, sort: null, q: q || '', hidden: new Set(), metric: null, limit: 400 };
    } else if (q !== undefined) {
      S.table.q = q || '';
    }

    const nums = t.c.map((c, i) => ({ c, i })).filter(({ c }) => c[2] === 'n');
    const hasRows = t.r.length > 0;

    app.innerHTML = `
      <div class="crumbs">
        <a href="#/g/${t.g}">Обзор</a><span class="sep">/</span>
        <a href="#/g/${t.g}">${GAME_NAME[t.g]}</a><span class="sep">/</span>
        <span>${esc(t.sec)}</span>
      </div>
      <div class="pagehead">
        <div>
          <h1>${esc(t.n)}</h1>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[t.g]}</span>
            <span class="tag">${t.s ? 'Сезон ' + t.s : 'Все сезоны'}</span>
            <span class="tag">${esc(t.sec)}</span>
            <span class="tag">${TYPE_LABEL[t.ty] || t.ty}</span>
            <span class="tag">${t.r.length} ${plural(t.r.length, 'строка', 'строки', 'строк')}</span>
            <span class="tag">${t.c.length} ${plural(t.c.length, 'колонка', 'колонки', 'колонок')}</span>
            ${t.u ? `<span class="tag">обновлено ${t.u}</span>` : ''}
          </div>
        </div>
        <div class="pagehead__actions">
          <button class="btn" type="button" id="csvBtn">${icon('download')} Скачать CSV</button>
          <button class="btn" type="button" id="jsonBtn">${icon('download')} Скачать JSON</button>
          <button class="btn" type="button" id="linkBtn">${icon('link')} Ссылка</button>
        </div>
      </div>

      <div id="chartsBlock">${hasRows ? chartsHTML(t, nums) : ''}</div>

      <div class="panel">
        <div class="tabletools">
          <label class="searchfield" style="flex:1 1 220px">
            ${icon('search')}
            <input id="tSearch" type="search" placeholder="Поиск по таблице…" value="${esc(S.table.q)}">
          </label>
          <button class="btn" type="button" id="resetSort">${icon('sort')} Сброс сортировки</button>
          <div style="position:relative">
            <button class="btn" type="button" id="colsBtn">${icon('columns')} Колонки</button>
            <div id="colsMenu" hidden style="position:absolute;right:0;top:calc(100% + 6px);z-index:20;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:8px;min-width:230px;max-height:320px;overflow:auto;box-shadow:var(--shadow)">
              ${t.c.map((c, i) => `<label style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:7px;font-size:13px;cursor:pointer">
                <input type="checkbox" data-col="${i}" ${S.table.hidden.has(i) ? '' : 'checked'}>
                <span>${esc(labelOf(c))}</span></label>`).join('')}
            </div>
          </div>
          <button class="btn" type="button" id="jsonCopy">${icon('copy')} Скопировать JSON</button>
        </div>
        <div id="tableHost">${tableHTML(t)}</div>
        <div class="tablefoot">
          <span>Всего строк: <b>${t.r.length}</b> · отфильтровано: <b id="filteredCount">${t.r.length}</b> · источник: открытые данные</span>
          <span>Клик по заголовку — сортировка</span>
        </div>
      </div>
    `;

    // события
    $('#csvBtn').onclick = () => downloadFile(safeName(t.n) + '.csv', toCSV(t), 'text/csv;charset=utf-8');
    $('#jsonBtn').onclick = () => downloadFile(safeName(t.n) + '.json', tableJSON(t), 'application/json;charset=utf-8');
    $('#linkBtn').onclick = () => copyText(location.href);
    $('#jsonCopy').onclick = () => copyText(tableJSON(t));
    $('#resetSort').onclick = () => { S.table.sort = null; $('#tableHost').innerHTML = tableHTML(t); bindTable(); };
    const tSearch = $('#tSearch');
    let tid;
    tSearch.oninput = (e) => {
      clearTimeout(tid);
      tid = setTimeout(() => {
        S.table.q = e.target.value;
        $('#tableHost').innerHTML = tableHTML(t);
        bindTable();
        $('#filteredCount').textContent = filteredRows(t).length;
      }, 160);
    };
    const colsBtn = $('#colsBtn'), colsMenu = $('#colsMenu');
    colsBtn.onclick = (e) => { e.stopPropagation(); colsMenu.hidden = !colsMenu.hidden; };
    colsMenu.querySelectorAll('[data-col]').forEach((cb) => cb.addEventListener('change', () => {
      const i = Number(cb.dataset.col);
      if (cb.checked) S.table.hidden.delete(i); else S.table.hidden.add(i);
      $('#tableHost').innerHTML = tableHTML(t);
      bindTable();
    }));
    bindCharts();
    bindTable();
  }

  function bindTable() {
    document.querySelectorAll('#tableHost th[data-sort]').forEach((th) => {
      th.onclick = () => {
        const i = Number(th.dataset.sort);
        const cur = S.table.sort;
        if (cur && cur.i === i) S.table.sort = { i, dir: cur.dir === 'asc' ? 'desc' : 'asc' };
        else S.table.sort = { i, dir: 'desc' };
        const t = S.idx.byId.get(S.table.forId);
        $('#tableHost').innerHTML = tableHTML(t);
        bindTable();
      };
    });
    const more = $('#moreRows');
    if (more) more.onclick = () => {
      S.table.limit += 400;
      const t = S.idx.byId.get(S.table.forId);
      $('#tableHost').innerHTML = tableHTML(t);
      bindTable();
    };
  }

  function filteredRows(t) {
    let rows = t.r;
    const q = (S.table.q || '').toLowerCase().trim();
    if (q) rows = rows.filter((r) => r.some((v) => v !== null && String(v).toLowerCase().includes(q)));
    if (S.table.sort) {
      const { i, dir } = S.table.sort;
      rows = rows.slice().sort((a, b) => {
        const va = a[i], vb = b[i];
        if (va === null || va === '') return 1;
        if (vb === null || vb === '') return -1;
        let c;
        if (isNum(va) && isNum(vb)) c = va - vb;
        else c = String(va).localeCompare(String(vb), 'ru', { numeric: true });
        return dir === 'asc' ? c : -c;
      });
    }
    return rows;
  }

  function tableHTML(t) {
    const rows = filteredRows(t);
    const show = rows.slice(0, S.table.limit);
    const cols = t.c.map((c, i) => i).filter((i) => !S.table.hidden.has(i));
    const rankI = t.c.findIndex((c) => ['rank', 'position'].includes(c[0]));

    const agg = (i) => {
      const c = t.c[i];
      if (c[2] !== 'n') return '';
      const vals = rows.map((r) => r[i]).filter(isNum);
      if (!vals.length) return '';
      const isAvg = /%|оцен|рейтинг|avg|сред|OVR|сила|возр/i.test(labelOf(c));
      if (isAvg) return fmt(vals.reduce((a, b) => a + b, 0) / vals.length);
      return fmt(vals.reduce((a, b) => a + b, 0));
    };

    if (!t.r.length) {
      return `<div class="empty">В этой таблице пока нет данных.<br><span class="hint">Раздел существует в структуре, но строки ещё не заполнены. Данные других разделов доступны в обзоре.</span></div>`;
    }
    if (!rows.length) {
      return `<div class="empty">По запросу «${esc(S.table.q)}» ничего не найдено.</div>`;
    }

    return `<div class="tablewrap">
      <table class="data">
        <thead><tr>
          <th class="idx">#</th>
          ${cols.map((i) => {
            const c = t.c[i];
            const sorted = S.table.sort && S.table.sort.i === i;
            return `<th class="${c[2] === 'n' ? 'num' : ''} ${sorted ? 'is-sorted' : ''}" data-sort="${i}">
              ${esc(labelOf(c))}<span class="sortic">${sorted ? (S.table.sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
            </th>`;
          }).join('')}
        </tr></thead>
        <tbody>
          ${show.map((r, ri) => {
            const cls = '';
            return `<tr class="${cls}">
              <td class="idx">${ri + 1}</td>
              ${cols.map((i) => {
                const c = t.c[i];
                const v = r[i];
                const medal = i === rankI && isNum(v) && v >= 1 && v <= 3 ? ` medal-${v}` : '';
                const txt = cellHTML(c, v);
                return `<td class="${c[2] === 'n' ? 'num' : ''} ${v === null || v === '' ? 'dim' : ''}${medal}">${txt}</td>`;
              }).join('')}
            </tr>`;
          }).join('')}
        </tbody>
        <tfoot><tr>
          <td class="idx">Σ</td>
          ${cols.map((i) => `<td class="${t.c[i][2] === 'n' ? 'num' : ''}">${agg(i)}</td>`).join('')}
        </tr></tfoot>
      </table>
    </div>
    ${rows.length > show.length ? `<div style="padding:12px 14px;border-top:1px solid var(--line-soft)">
      <button class="btn" id="moreRows" type="button">Показать ещё ${Math.min(400, rows.length - show.length)} из ${rows.length - show.length}</button>
    </div>` : ''}`;
  }

  function cellHTML(c, v) {
    if (v === null || v === undefined || v === '') return '—';
    if (c[2] === 'n') return esc(fmt(v));
    const s = String(v);
    if (/^(В|W|Победа|Победа в матче)$/i.test(s)) return `<span class="win">${esc(s)}</span>`;
    if (/^(П|L|Поражение|Поражение в матче)$/i.test(s)) return `<span class="loss">${esc(s)}</span>`;
    if (/^(🏆|\+)$/.test(s)) return `<span class="badge badge--champ">${esc(s)}</span>`;
    if (/^(Прошёл|Прошла|Прошли|Победа|Выход)/i.test(s)) return `<span class="badge badge--go">${esc(s)}</span>`;
    if (/^(Вылет|Выбыл|Выбыла|❌)/i.test(s)) return `<span class="badge badge--out">${esc(s)}</span>`;
    return esc(s);
  }

  /* ---------------- графики ---------------- */
  const METRIC_PRIORITY = ['points', 'totalPoints', 'goalsFor', 'goals', 'ppg', 'pointsFor', 'wins', 'winPct', 'ovr', 'value', 'score', 'totalValue'];
  const LABEL_PRIORITY = ['team', 'player', 'name', 'team1', 'homeTeam', 'country', 'round'];

  function chartsHTML(t, nums) {
    if (!nums.length) return '';
    // для таблиц матчей графики не имеют смысла
    if (t.ty === 'matches' || t.c.some((c) => ['homeGoals', 'score1', 'homeTeam'].includes(c[0]))) return '';
    let mi = -1;
    for (const k of METRIC_PRIORITY) { mi = nums.findIndex(({ c }) => c[0] === k); if (mi >= 0) break; }
    if (mi < 0) mi = 0;
    let idx = nums[mi].i;
    if (S.table.metric !== null && nums.some((n) => n.i === S.table.metric)) idx = S.table.metric;
    S.table.metric = idx;
    let labelI = -1;
    for (const k of LABEL_PRIORITY) { labelI = t.c.findIndex((c) => c[0] === k && c[2] === 't'); if (labelI >= 0) break; }
    if (labelI < 0) labelI = t.c.findIndex((c) => c[2] === 't');
    const data = t.r
      .map((r) => ({ label: labelI >= 0 && r[labelI] ? String(r[labelI]) : '—', value: isNum(r[idx]) ? r[idx] : 0 }))
      .filter((x) => x.value > 0)
      .sort((a, b) => b.value - a.value);
    const top = data.slice(0, 10);
    const max = Math.max(1, ...top.map((x) => x.value));
    const sum = data.reduce((a, x) => a + x.value, 0) || 1;
    const donut = data.slice(0, 8);
    const rest = data.slice(8).reduce((a, x) => a + x.value, 0);

    const donutR = 54, donutC = 2 * Math.PI * donutR;
    let offset = 0;
    const segs = donut.map((x, i) => {
      const frac = x.value / sum;
      const seg = `<circle r="${donutR}" cx="70" cy="70" fill="none" stroke="${PALETTE[i % PALETTE.length]}"
        stroke-width="17" stroke-dasharray="${(frac * donutC).toFixed(2)} ${donutC.toFixed(2)}"
        stroke-dashoffset="${(-offset * donutC).toFixed(2)}" transform="rotate(-90 70 70)"/>`;
      offset += frac;
      return seg;
    }).join('');

    return `<div class="charts">
      <div class="chartcard">
        <div class="chartcard__head">
          <h3>Топ-10 · ${esc(labelOf(t.c[idx]))}</h3>
          <select id="metricSel">${nums.map(({ c, i }) => `<option value="${i}" ${i === idx ? 'selected' : ''}>${esc(labelOf(c))}</option>`).join('')}</select>
        </div>
        <div class="barchart">
          ${top.length ? top.map((x) => `<div class="bar">
            <span class="bar__label" title="${esc(x.label)}">${esc(x.label)}</span>
            <span class="bar__track"><span class="bar__fill" style="width:${Math.max(3, (x.value / max) * 100).toFixed(1)}%"></span></span>
            <span class="bar__val">${esc(fmt(x.value))}</span>
          </div>`).join('') : '<p class="hint">Нет положительных значений для графика.</p>'}
        </div>
      </div>
      <div class="chartcard">
        <div class="chartcard__head">
          <h3>Распределение · ${esc(labelOf(t.c[idx]))}</h3>
          <span>доли</span>
        </div>
        <div class="donut">
          <svg viewBox="0 0 140 140" width="140" height="140" aria-hidden="true">
            <circle r="${donutR}" cx="70" cy="70" fill="none" stroke="var(--line)" stroke-width="17" opacity=".35"/>
            ${segs}
          </svg>
          <div class="donut__legend">
            ${donut.map((x, i) => `<div class="donut__item"><span class="donut__sw" style="background:${PALETTE[i % PALETTE.length]}"></span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(x.label)}</span>
              <span class="donut__val">${((x.value / sum) * 100).toFixed(1)}%</span></div>`).join('')}
            ${rest > 0 ? `<div class="donut__item"><span class="donut__sw" style="background:#64748b"></span><span>Остальные</span><span class="donut__val">${((rest / sum) * 100).toFixed(1)}%</span></div>` : ''}
          </div>
        </div>
      </div>
    </div>`;
  }

  function bindCharts() {
    const sel = $('#metricSel');
    if (!sel) return;
    sel.onchange = () => {
      S.table.metric = Number(sel.value);
      const t = S.idx.byId.get(S.table.forId);
      const nums = t.c.map((c, i) => ({ c, i })).filter(({ c }) => c[2] === 'n');
      $('#chartsBlock').innerHTML = chartsHTML(t, nums);
      bindCharts();
    };
  }

  /* ---------------- страны ---------------- */
  function renderCountries() {
    const d = S.data;
    const cs = d.countries || [];
    const maxPts = Math.max(1, ...cs.map((c) => c.totalPoints || 0));
    const seasonList = d.seasons;
    const cur = S.season === 'all' ? String(d.currentSeason) : String(S.season);
    const quotas = (d.analytics.quotas[cur] || {}).quotas || [];
    const qual = (d.analytics.qualified[cur] || {}).applied || [];
    const champ = (d.analytics.championshipResults[cur] || {}).championships || [];

    app.innerHTML = `
      <div class="pagehead">
        <div>
          <h1>Страны и чемпионаты</h1>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${cs.length} ${plural(cs.length, 'страна', 'страны', 'стран')}</span>
            <span class="tag">таблица за всю историю</span>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel__head"><h2>${icon('flag')} Таблица стран — за всю историю</h2></div>
        <div class="tablewrap">
          <table class="data">
            <thead><tr>
              <th class="idx">#</th><th>Страна</th><th>Чемпионат</th>
              <th class="num">Участий</th><th class="num">Команд</th><th class="num">Очки СЛ</th>
              <th class="num">Бонусы</th><th class="num">Всего очков</th><th>Доля</th>
              <th>Лучшая стадия</th><th>Лучшая команда</th><th class="num">Лучший сезон</th>
            </tr></thead>
            <tbody>
              ${cs.map((c, i) => `<tr>
                <td class="idx"><span class="rank-badge ${i < 3 ? 'rank-badge--' + (i + 1) : ''}">${i + 1}</span></td>
                <td><strong>${esc(c.flag || '')} ${esc(c.countryName)}</strong></td>
                <td class="muted">${esc(c.leagueName || '—')}</td>
                <td class="num">${fmt(c.totalParticipants)}</td>
                <td class="num">${fmt(c.uniqueTeams)}</td>
                <td class="num">${fmt(c.standingsPoints)}</td>
                <td class="num">${fmt(c.stageBonus)}</td>
                <td class="num"><strong>${fmt(c.totalPoints)}</strong></td>
                <td style="min-width:120px"><span class="bar__track" style="display:block;height:8px;border-radius:4px;background:var(--panel3)">
                  <span class="bar__fill" style="display:block;height:100%;width:${((c.totalPoints || 0) / maxPts * 100).toFixed(1)}%"></span></span></td>
                <td><span class="badge badge--champ">${esc(c.bestStageLabel || '—')}</span></td>
                <td>${esc(c.bestTeam || '—')}</td>
                <td class="num">${fmt(c.bestSeason)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="toolbar" style="margin-top:16px">
        <span class="hint" style="margin-right:6px">Сезон:</span>
        <div class="chips">
          ${seasonList.map((s) => `<button class="chip ${String(s) === cur ? 'is-active' : ''}" data-cs="${s}">${s}</button>`).join('')}
        </div>
      </div>

      <div class="charts" style="grid-template-columns:1fr 1fr">
        <div class="chartcard">
          <div class="chartcard__head"><h3>Квоты стран · сезон ${cur}</h3><span>участники</span></div>
          <div class="barchart">
            ${quotas.slice().sort((a, b) => b.count - a.count).slice(0, 12).map((q) => {
              const max = Math.max(1, ...quotas.map((x) => x.count));
              return `<div class="bar"><span class="bar__label">${esc(q.flag || '')} ${esc(q.countryName)}</span>
                <span class="bar__track"><span class="bar__fill" style="width:${(q.count / max * 100).toFixed(1)}%"></span></span>
                <span class="bar__val">${q.count}</span></div>`;
            }).join('') || '<p class="hint">Нет данных о квотах за этот сезон.</p>'}
          </div>
        </div>
        <div class="chartcard">
          <div class="chartcard__head"><h3>Заявленные команды · сезон ${cur}</h3><span>${qual.reduce((a, q) => a + (q.teamsApplied || 0), 0)} команд</span></div>
          <div style="max-height:330px;overflow:auto;display:flex;flex-direction:column;gap:9px">
            ${qual.map((q) => `<div>
              <div style="font-size:12.5px;font-weight:600;margin-bottom:3px">${esc(q.countryName)} <span class="muted">· ${q.teamsApplied}</span></div>
              <div class="chips">${(q.teams || []).map((tm) => `<span class="tag">${esc(tm)}</span>`).join('')}</div>
            </div>`).join('') || '<p class="hint">Нет заявленных команд за этот сезон.</p>'}
          </div>
        </div>
      </div>

      ${champ.length ? `<div class="panel" style="margin-top:16px">
        <div class="panel__head"><h2>${icon('trophy')} Итоги чемпионатов · сезон ${cur}</h2></div>
        <div class="tablewrap">
          <table class="data">
            <thead><tr><th>Страна</th><th>Чемпионат</th><th class="num">Уровень</th><th>Топ-3</th></tr></thead>
            <tbody>${champ.map((c) => `<tr>
              <td><strong>${esc(c.countryName)}</strong></td>
              <td class="muted">${esc(c.leagueName)}</td>
              <td class="num">${c.tier}</td>
              <td>${(c.topTeams || []).map((tm) => `<span class="tag" style="margin-right:5px">${tm.position}. ${esc(tm.team)} · ${tm.points} очк.</span>`).join('')}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>
      </div>` : ''}
    `;

    app.querySelectorAll('[data-cs]').forEach((b) => b.addEventListener('click', () => {
      S.season = Number(b.dataset.cs);
      renderCountries();
    }));
  }

  /* ---------------- игроки ---------------- */
  function renderPlayers(query) {
    const d = S.data;
    const q = (query || '').toLowerCase().trim();
    const all = S.idx.players.filter((p) => p.game === S.game);
    let list = all;
    if (q) list = all.filter((p) => p.name.toLowerCase().includes(q) || (p.team || '').toLowerCase().includes(q));

    const val = (p, keys, mode = 'max') => {
      for (const k of keys) {
        const v = p.num[k];
        if (v && v.n) return mode === 'sum' ? v.sum : v.max;
      }
      return null;
    };
    const STAT_DEFS = [
      ['ovr', 'OVR'], ['ppg', 'О/И'], ['goals', 'Голы'], ['assists', 'Пасы'], ['cleanSheets', 'Сухари'],
      ['avgRating', 'Оценка'], ['rpg', 'П/И'], ['apg', 'Пер/И'], ['bestRating', 'Лучший матч'],
      ['points', 'Очки'], ['matches', 'Матчи'], ['age', 'Возр.'],
    ];

    const keyStats = (p) => {
      const out = [];
      for (const [k, label] of STAT_DEFS) {
        const v = p.num[k];
        if (v && v.n && v.max !== -Infinity) out.push([label, fmt(v.max)]);
      }
      return out.slice(0, 8);
    };

    list = list.sort((a, b) => {
      const score = (p) => (val(p, ['ovr']) || 0) * 2 + (val(p, ['goals']) || 0) * 3 +
        (val(p, ['assists']) || 0) * 2 + (val(p, ['ppg']) || 0) + (val(p, ['avgRating']) || 0) + (val(p, ['cleanSheets']) || 0) * 2;
      return score(b) - score(a);
    });

    app.innerHTML = `
      <div class="pagehead">
        <div>
          <h1>Игроки</h1>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${all.length} ${plural(all.length, 'игрок', 'игрока', 'игроков')}</span>
            <span class="tag">${GAME_NAME[S.game]}</span>
            <span class="tag">сводка по всем таблицам</span>
          </div>
        </div>
      </div>
      <div class="toolbar">
        <div class="chips">${GAME_IDS.map((g) => `<button class="chip ${S.game === g ? 'is-active' : ''}" data-pg="${g}">${GAME_NAME[g]}</button>`).join('')}</div>
        <label class="searchfield" style="flex:1 1 240px">
          ${icon('search')}
          <input id="pSearch" type="search" placeholder="Имя игрока или команда…" value="${esc(query || '')}">
        </label>
      </div>
      ${list.length ? `<div class="playerlist">
        ${list.slice(0, 240).map((p) => `<details class="playercard">
          <summary style="cursor:pointer;list-style:none">
            <div class="playercard__head">
              <span class="avatar">${esc(initials(p.name))}</span>
              <span style="min-width:0;flex:1">
                <span class="playercard__name" style="display:block">${esc(p.name)}</span>
                <span class="playercard__team">${esc(p.team || '—')} · сезон ${[...p.seasons].sort().join(', ') || '—'}</span>
              </span>
              <span style="flex:0 0 auto;text-align:right">
                ${keyStats(p).slice(0, 2).map(([k, v]) => `<span style="display:block;font:600 12px var(--mono);color:var(--text-dim)">${esc(v)} <span class="muted" style="font-weight:400">${k.toLowerCase()}</span></span>`).join('')}
              </span>
            </div>
          </summary>
          <div style="margin-top:10px">
            ${keyStats(p).map(([k, v]) => `<div class="kv"><span>${k}</span><span>${esc(v)}</span></div>`).join('') || '<p class="hint">Нет числовых показателей.</p>'}
            ${p.num.pos ? '' : ''}
          </div>
          <div style="margin-top:10px;font-size:11.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:700">Записи в таблицах</div>
          <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">
            ${p.entries.slice(0, 8).map((e) => {
              const nums = e.table.c.map((c, i) => ({ c, i })).filter(({ c, i }) => c[2] === 'n' && isNum(e.row[i]) && e.row[i] !== 0).slice(0, 3);
              return `<a href="#/t/${e.table.i}?q=${encodeURIComponent(p.name)}" style="display:flex;justify-content:space-between;gap:10px;font-size:12.5px;color:var(--text-dim);padding:6px 9px;border:1px solid var(--line);border-radius:8px">
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(e.table.n)}</span>
                <span class="muted" style="flex:0 0 auto;font-family:var(--mono);font-size:11.5px">${nums.map(({ c, i }) => esc(fmt(e.row[i])) + ' ' + esc(labelOf(c).toLowerCase())).join(' · ')}</span>
              </a>`;
            }).join('')}
            ${p.entries.length > 8 ? `<span class="hint">и ещё ${p.entries.length - 8} ${plural(p.entries.length - 8, 'запись', 'записи', 'записей')}</span>` : ''}
          </div>
        </details>`).join('')}
      </div>` : `<div class="panel"><div class="empty">Игроки не найдены. Попробуйте другой запрос или игру.</div></div>`}
      <p class="hint" style="margin-top:14px">Показано ${Math.min(list.length, 240)} из ${list.length}. Сводка собирается из таблиц бомбардиров, ассистентов, вратарей, ростеров и наград.</p>
    `;

    app.querySelectorAll('[data-pg]').forEach((b) => b.addEventListener('click', () => { S.game = b.dataset.pg; renderPlayers(query); }));
    const ps = $('#pSearch');
    let tid;
    ps.oninput = (e) => {
      clearTimeout(tid);
      const v = e.target.value;
      tid = setTimeout(() => {
        renderPlayers(v);
        const inp = $('#pSearch');
        inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
      }, 200);
    };
  }

  const initials = (name) => name.split(/\s+/).slice(0, 2).map((w) => (w[0] || '').toUpperCase()).join('');

  /* ---------------- аналитика ---------------- */
  function renderAnalytics() {
    const d = S.data;
    const a = d.analytics;
    const sKey = S.season === 'all' ? String(d.currentSeason) : String(S.season);
    const fcLike = S.game === 'fc27';
    const records = fcLike ? (a.records[sKey] || {}).records || [] : [];
    const gk = fcLike ? (a.goalkeepers[sKey] || {}).goalkeepers || [] : [];
    const pred = (a.predictions[S.game + '_' + sKey] || {}).predictions || [];
    const sos = (a.sos[S.game + '_' + sKey] || {}).teams || [];
    const timeline = (a.timeline[S.game + '_' + sKey] || {}).events || [];
    const trends = (a.trends[S.game] || {}).seasons || [];
    const transKey = sKey === '2028' ? '2027_2028' : '2026_2027';
    const trans = (a.transitions[transKey] || {}).movements || [];

    app.innerHTML = `
      <div class="pagehead">
        <div>
          <h1>Аналитика</h1>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[S.game]}</span>
            <span class="tag">сезон ${sKey}</span>
            <span class="tag">рекорды · прогнозы · хронология · переходы</span>
          </div>
        </div>
      </div>
      <div class="toolbar">
        <div class="chips">${GAME_IDS.map((g) => `<button class="chip ${S.game === g ? 'is-active' : ''}" data-ag="${g}">${GAME_NAME[g]}</button>`).join('')}</div>
        <div class="chips">${d.seasons.map((s) => `<button class="chip ${String(s) === sKey ? 'is-active' : ''}" data-as="${s}">${s}</button>`).join('')}</div>
      </div>

      ${records.length ? `<div class="panel" style="margin-bottom:16px">
        <div class="panel__head"><h2>${icon('trophy')} Рекорды сезона ${sKey}</h2></div>
        <div class="panel__body"><div class="cards-grid">
          ${records.map((r) => `<div class="minicard">
            <div class="minicard__top"><span class="badge badge--champ">${esc(r.title)}</span></div>
            <div class="minicard__val">${esc(r.value)}</div>
            <div class="minicard__sub">${esc(r.subtitle || '')}</div>
          </div>`).join('')}
        </div></div></div>` : ''}

      ${gk.length ? autoTable('Рейтинг вратарей · сезон ' + sKey, gk,
        ['player', 'team', 'cleanSheets', 'matches', 'cleanSheetPct', 'score']) : ''}

      ${pred.length ? autoTable('Прогноз чемпионов · сезон ' + sKey, pred.slice(0, 24),
        ['team', 'country', 'wins', 'losses', 'winPct', 'pointsFor', 'totalPoints', 'powerIndex', 'championshipProbability']) : ''}

      ${sos.length ? autoTable('Сила календаря (SOS) · сезон ' + sKey, sos.slice(0, 24),
        ['team', 'group', 'position', 'points', 'wins', 'losses', 'winPct', 'avgOppPoints', 'sos']) : ''}

      ${trends.length ? autoTable('Исторические тренды · ' + GAME_NAME[S.game], trends,
        ['season', 'totalTeams', 'totalGoals', 'totalWins', 'totalDraws', 'totalLosses', 'avgGoalsPerTeam']) : ''}

      ${trans.length ? autoTable('Переходы между сезонами ' + transKey.replace('_', ' → '), trans.slice(0, 40),
        ['team', 'lastSeasonStatus', 'currentStatus', 'note']) : ''}

      ${timeline.length ? `<div class="panel" style="margin-top:16px">
        <div class="panel__head"><h2>${icon('clock')} Хронология сезона ${sKey} · ${GAME_NAME[S.game]}</h2>
          <span class="hint">${timeline.length} ${plural(timeline.length, 'событие', 'события', 'событий')}</span></div>
        <div class="panel__body"><div class="timeline">
          ${timeline.slice(0, 60).map((e) => `<div class="tl">
            <div class="tl__date">${esc(e.date || '')}</div>
            <div><div class="tl__title">${esc(e.icon || '')} ${esc(e.title || '')}</div>
              <div class="tl__desc">${esc(e.description || '')}</div></div>
          </div>`).join('')}
        </div></div>
      </div>` : ''}

      ${!records.length && !gk.length && !pred.length && !sos.length && !timeline.length && !trans.length
        ? `<div class="panel"><div class="empty">За сезон ${sKey} по игре ${GAME_NAME[S.game]} аналитических выгрузок нет.<br>
           Попробуйте другой сезон или игру — таблицы с данными доступны в разделе «Обзор».</div></div>` : ''}
    `;

    app.querySelectorAll('[data-ag]').forEach((b) => b.addEventListener('click', () => { S.game = b.dataset.ag; renderAnalytics(); }));
    app.querySelectorAll('[data-as]').forEach((b) => b.addEventListener('click', () => { S.season = Number(b.dataset.as); renderAnalytics(); }));
  }

  const FIELD_LABELS = {
    team: 'Команда', country: 'Страна', group: 'Группа', position: 'Место', role: 'Роль',
    points: 'Очки', totalPoints: 'Всего очков', groupPoints: 'Очки группы', stageBonus: 'Бонусы',
    wins: 'В', losses: 'П', draws: 'Н', winPct: '% побед', pointsFor: 'Очки за', pointsAgainst: 'Очки против',
    goalsFor: 'Забито', goalsAgainst: 'Пропущено', avgOppPoints: 'Соперники, ср. очки', sos: 'SOS',
    powerIndex: 'Power Index', championshipProbability: 'Шанс, %', diff: 'Разница',
    player: 'Игрок', coach: 'Тренер', cleanSheets: 'Сухари', matches: 'Матчи', games: 'Игры',
    cleanSheetPct: '% сухих', score: 'Скор', season: 'Сезон', totalTeams: 'Команд', totalGoals: 'Голов',
    totalWins: 'Побед', totalDraws: 'Ничьих', totalLosses: 'Поражений', avgGoalsPerTeam: 'Голов/команда',
    lastSeasonStatus: 'Было', currentStatus: 'Стало', note: 'Примечание', date: 'Дата',
    teamGoalsAgainst: 'Пропущено (команда)', goalsAgainstPerGame: 'Пропущено/игра',
    cleanSheetPct: '% сухих матчей', minute: 'Минута', type: 'Тип', icon: 'Иконка',
    description: 'Описание', title: 'Событие', value2: 'Значение 2',
  };

  function autoTable(title, rows, preferred, opts = {}) {
    if (!rows || !rows.length) return '';
    const keys = new Set();
    for (const r of rows) for (const [k, v] of Object.entries(r)) {
      if (v === null || v === undefined || typeof v === 'object') continue;
      keys.add(k);
    }
    let cols = preferred.filter((k) => keys.has(k));
    // добавляем только «понятные» колонки, служебные ключи не показываем
    for (const k of keys) {
      if (cols.includes(k) || !FIELD_LABELS[k]) continue;
      if (cols.length < (opts.max || 9)) cols.push(k);
    }
    if (!cols.length) cols = [...keys].slice(0, 6);
    const pct = (v) => (typeof v === 'number' && v > 0 && v <= 1 ? (v * 100).toFixed(1) : v);
    return `<div class="panel" style="margin-bottom:16px">
      <div class="panel__head"><h2>${esc(title)}</h2><span class="hint">${rows.length} ${plural(rows.length, 'строка', 'строки', 'строк')}</span></div>
      <div class="tablewrap"><table class="data">
        <thead><tr><th class="idx">#</th>${cols.map((k) => `<th class="${typeof rows[0][k] === 'number' ? 'num' : ''}">${esc(FIELD_LABELS[k] || k)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((r, i) => `<tr><td class="idx">${i + 1}</td>${cols.map((k) => {
          const raw = r[k];
          const v = /pct$/i.test(k) && typeof raw === 'number'
            ? (raw <= 1 ? Math.round(raw * 1000) / 10 : Math.round(raw * 10) / 10)
            : (typeof raw === 'number' ? Math.round(raw * 100) / 100 : raw);
          const numeric = typeof v === 'number';
          return `<td class="${numeric ? 'num' : ''} ${raw === undefined || raw === null || raw === '' ? 'dim' : ''}">${raw === undefined || raw === null || raw === '' ? '—' : esc(numeric ? fmt(v) : v)}</td>`;
        }).join('')}</tr>`).join('')}</tbody>
      </table></div>
    </div>`;
  }

  function simpleTable(title, cols, rows) {
    return `<div class="panel" style="margin-bottom:16px">
      <div class="panel__head"><h2>${esc(title)}</h2><span class="hint">${rows.length} ${plural(rows.length, 'строка', 'строки', 'строк')}</span></div>
      <div class="tablewrap"><table class="data">
        <thead><tr>${cols.map((c) => `<th class="${c[2] === 'num' ? 'num' : ''}">${c[0]}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((r, i) => `<tr>${cols.map((c) => {
          const v = typeof c[1] === 'function' ? c[1](r, i) : r[c[1]];
          return `<td class="${c[2] === 'num' ? 'num' : ''} ${v === undefined || v === null ? 'dim' : ''}">${v === undefined || v === null ? '—' : esc(typeof v === 'number' ? fmt(v) : v)}</td>`;
        }).join('')}</tr>`).join('')}</tbody>
      </table></div>
    </div>`;
  }

  /* ---------------- данные ---------------- */
  function renderData() {
    const d = S.data;
    const secCount = S.data.stats.sections;
    app.innerHTML = `
      <div class="pagehead">
        <div>
          <h1>Открытые данные</h1>
          <div class="pagehead__meta">
            <span class="tag tag--accent">снимок от ${d.meta.generated}</span>
            <span class="tag">источник: ${esc(d.meta.source)}</span>
            <span class="tag">без регистрации и ключей</span>
          </div>
        </div>
      </div>

      <div class="stats">
        ${statCard('layers', 'Таблиц', d.stats.tables, `${d.stats.filled} с данными`)}
        ${statCard('db', 'Строк', d.stats.rows.toLocaleString('ru-RU'), 'все значения')}
        ${statCard('chart', 'Разделов', secCount, 'по трём играм')}
        ${statCard('calendar', 'Сезонов', d.seasons.length, d.seasons.join(' · '))}
      </div>

      <div class="panel">
        <div class="panel__head"><h2>${icon('download')} Скачать</h2></div>
        <div class="panel__body">
          <div class="dl-grid">
            <div class="dl">
              <h3>Полный JSON</h3>
              <p>Все ${d.stats.tables} таблиц со всеми строками, страны, рекорды, прогнозы и хронология в одном файле (~1 МБ).</p>
              <a class="btn btn--primary" id="dlData" href="data/data.json" download="sportstat27-data.json">${icon('download')} data.json</a>
            </div>
            <div class="dl">
              <h3>CSV текущей таблицы</h3>
              <p>Откройте любую таблицу и нажмите «Скачать CSV» — выгрузка совместима с Excel и Google Sheets.</p>
              <a class="btn" href="#/g/fc27">${icon('table')} Выбрать таблицу</a>
            </div>
            <div class="dl">
              <h3>CSV всех таблиц</h3>
              <p>Единый файл: игра, сезон, раздел, таблица и значения по колонкам (по одной строке на запись).</p>
              <button class="btn" id="allCsv">${icon('download')} Собрать CSV</button>
            </div>
            <div class="dl">
              <h3>Исходный API</h3>
              <p>Живой источник данных проекта — публичные эндпоинты <code>/api/tables</code>, <code>/api/countries-table</code>, <code>/api/seasons</code>.</p>
              <a class="btn" href="${esc(d.meta.source)}/api/tables" target="_blank" rel="noopener">${icon('link')} Открыть API</a>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel__head"><h2>${icon('db')} Что внутри</h2></div>
        <div class="tablewrap">
          <table class="data">
            <thead><tr><th>Игра</th><th class="num">Таблиц</th><th class="num">Строк</th><th class="num">С данными</th><th>Разделы</th></tr></thead>
            <tbody>
              ${d.games.map((g) => {
                const gi = S.idx.byGame[g.id];
                return `<tr>
                  <td><strong>${GAME_NAME[g.id]}</strong></td>
                  <td class="num">${gi.tables.length}</td>
                  <td class="num">${gi.rows.toLocaleString('ru-RU')}</td>
                  <td class="num">${gi.tables.filter((t) => t.r.length).length}</td>
                  <td style="white-space:normal">${gi.sectionList.map((s) => esc(s.name)).join(' · ')}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel__head"><h2>${icon('code')} Формат записи</h2></div>
        <div class="panel__body">
          <div class="codebox">{
  "meta":   { "generated": "${d.meta.generated}", "source": "${d.meta.source}" },
  "seasons": ${JSON.stringify(d.seasons)},
  "games":   [ { "id": "fc27", "name": "EA FC 27", "tables": 174, "rows": 11649 } ],
  "tables":  [ {
     "i": "идентификатор", "g": "fc27", "s": 2026, "ty": "standings",
     "sec": "Группы", "n": "Группа A",
     "c": [ ["team","Команда","t"], ["wins","В","n"] ],
     "r": [ ["🔴 Liverpool", 4] ]
  } ],
  "countries": [ … ], "analytics": { "records": {…}, "predictions": {…} }
}</div>
          <p class="hint" style="margin-top:10px">Лицензия: ${esc(d.meta.license)}. Указывайте источник «СпортСтат 27» при публикации.</p>
        </div>
      </div>

      <div class="panel">
        <div class="panel__head"><h2>${icon('layers')} Каталог всех таблиц</h2></div>
        <div class="panel__body">
          <div class="acc">
            ${GAME_IDS.map((g) => `<div class="acc__item">
              <button class="acc__btn" type="button" data-cat="${g}">
                <span class="acc__icon">${icon('table')}</span>
                <span class="acc__title">${GAME_NAME[g]}</span>
                <span class="acc__count">${S.idx.byGame[g].tables.length}</span>
                <span class="acc__chev">${icon('chev')}</span>
              </button>
              <div class="acc__body" hidden>
                ${S.idx.byGame[g].sectionList.map((s) => `<div>
                  <div class="hint" style="margin-bottom:6px">${esc(s.name)} · ${s.tables.length}</div>
                  <div class="tablegrid">${s.tables.map((t) => tableChip(t, true)).join('')}</div>
                </div>`).join('')}
              </div>
            </div>`).join('')}
          </div>
        </div>
      </div>
    `;

    app.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => {
      const item = b.closest('.acc__item');
      const body = item.querySelector('.acc__body');
      body.hidden = !body.hidden;
      item.classList.toggle('is-open', !body.hidden);
    }));

    const dlData = $('#dlData');
    if (dlData && window.__SPORTSTAT_DATA__) {
      // автономная сборка: данные встроены, отдаём их из памяти
      dlData.onclick = (e) => {
        e.preventDefault();
        downloadFile('sportstat27-data.json', JSON.stringify(S.data), 'application/json;charset=utf-8');
      };
    }

    const allCsv = $('#allCsv');
    if (allCsv) allCsv.onclick = () => {
      const lines = ['game;season;section;table;column;value'];
      for (const t of d.tables) {
        for (const row of t.r) {
          t.c.forEach((c, i) => {
            const v = row[i];
            if (v === null || v === undefined || v === '') return;
            lines.push([GAME_NAME[t.g], t.s, t.sec, t.n, labelOf(c), String(v)].map(csvCell).join(';'));
          });
        }
      }
      downloadFile('sportstat27-all-tables.csv', '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
    };
  }

  /* ---------------- поиск ---------------- */
  const modal = $('#searchModal');
  const searchInput = $('#searchInput');
  const searchResults = $('#searchResults');

  function openSearch(preset) {
    modal.hidden = false;
    searchInput.value = preset || '';
    doSearch(preset || '');
    setTimeout(() => searchInput.focus(), 30);
  }
  function closeSearch() { modal.hidden = true; }

  function doSearch(q) {
    const query = q.trim().toLowerCase();
    if (query.length < 2) {
      searchResults.innerHTML = `<div class="empty" style="padding:26px">Введите минимум 2 символа — поиск идёт по названиям таблиц и по всем строкам данных.</div>`;
      return;
    }
    const tables = S.data.tables.filter((t) => (t.n + ' ' + t.sec).toLowerCase().includes(query)).slice(0, 8);
    const rows = [];
    outer:
    for (const t of S.data.tables) {
      if (!t.r.length) continue;
      for (const row of t.r) {
        let hit = -1;
        for (let i = 0; i < row.length; i++) {
          const v = row[i];
          if (v !== null && v !== undefined && String(v).toLowerCase().includes(query)) { hit = i; break; }
        }
        if (hit >= 0) {
          rows.push({ t, row, hit });
          if (rows.length >= 40) break outer;
        }
      }
    }

    const mark = (s) => esc(String(s)).replace(new RegExp('(' + query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<span class="sres__mark">$1</span>');

    searchResults.innerHTML = `
      ${tables.length ? `<div class="sresgroup">Таблицы</div>${tables.map((t) => `
        <a class="sres" href="#/t/${t.i}" data-close-res>
          <span class="sres__ic">${icon('table')}</span>
          <span class="sres__body">
            <span class="sres__title">${mark(t.n)}</span>
            <span class="sres__sub">${GAME_NAME[t.g]} · ${t.s} · ${esc(t.sec)} · ${t.r.length} строк</span>
          </span>
        </a>`).join('')}` : ''}
      ${rows.length ? `<div class="sresgroup">Строки данных (${rows.length}${rows.length >= 40 ? '+' : ''})</div>${rows.map(({ t, row, hit }) => `
        <a class="sres" href="#/t/${t.i}?q=${encodeURIComponent(String(row[hit]))}" data-close-res>
          <span class="sres__ic">${icon('search')}</span>
          <span class="sres__body">
            <span class="sres__title">${mark(row[hit])}</span>
            <span class="sres__sub">${esc(t.n)} · ${GAME_NAME[t.g]} ${t.s} · ${row.slice(0, 4).filter((v) => v !== null && v !== '').map((v) => esc(String(v))).join(' · ')}</span>
          </span>
        </a>`).join('')}` : ''}
      ${!tables.length && !rows.length ? `<div class="empty">Ничего не найдено по запросу «${esc(q)}».</div>` : ''}
    `;
    searchResults.querySelectorAll('[data-close-res]').forEach((a) => a.addEventListener('click', () => closeSearch()));
  }

  $('#searchOpen').addEventListener('click', () => openSearch());
  $('#searchHints').addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]');
    if (b) { searchInput.value = b.dataset.q; doSearch(b.dataset.q); }
  });
  modal.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSearch(); });
  let stId;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(stId);
    const v = e.target.value;
    stId = setTimeout(() => doSearch(v), 160);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
    if (e.key === 'Escape' && !modal.hidden) closeSearch();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
  });

  /* ---------------- тема / меню ---------------- */
  try {
    const stored = localStorage.getItem('sportstat-theme');
    if (stored) document.documentElement.dataset.theme = stored;
  } catch (e) { /* приватный режим / sandbox */ }
  $('#themeToggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('sportstat-theme', next); } catch (e) { /* ignore */ }
  });
  $('#burger').addEventListener('click', () => $('#mainnav').classList.toggle('is-open'));

  document.addEventListener('click', (e) => {
    const menu = $('#colsMenu');
    if (menu && !menu.hidden && !e.target.closest('#colsMenu') && !e.target.closest('#colsBtn')) menu.hidden = true;
  });

  /* ---------------- файлы ---------------- */
  const safeName = (s) => s.replace(/[^\p{L}\p{N}\-]+/gu, '_').replace(/^_|_$/g, '').slice(0, 60) || 'table';
  const csvCell = (v) => {
    const s = String(v ?? '');
    return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  function toCSV(t) {
    const head = ['#'].concat(t.c.map((c) => labelOf(c)));
    const lines = [head.map(csvCell).join(';')];
    t.r.forEach((row, i) => lines.push([i + 1].concat(row.map((v) => (v === null ? '' : v))).map(csvCell).join(';')));
    return '\uFEFF' + lines.join('\n');
  }
  function tableJSON(t) {
    return JSON.stringify({
      game: GAME_NAME[t.g], season: t.s, section: t.sec, name: t.n, updated: t.u,
      columns: t.c.map((c) => ({ key: c[0], label: labelOf(c), type: c[2] === 'n' ? 'number' : 'text' })),
      rows: t.r.map((r) => Object.fromEntries(t.c.map((c, i) => [c[0], r[i]]))),
    }, null, 2);
  }
  function downloadFile(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
  }
  function copyText(text) {
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
  }
})();
