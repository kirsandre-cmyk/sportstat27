/* =========================================================
   СпортСтат 27 — открытая статистика
   SPA без зависимостей. Навигация: Игра → Сезон → Раздел → Таблица
   Данные: data/data.json (или window.__SPORTSTAT_DATA__ в автономной сборке)
   ========================================================= */
(() => {
  'use strict';

  /* ---------------- утилиты ---------------- */
  const PAGE_VERSION = (document.querySelector('meta[name="ss-version"]') || {}).content || '';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $('#app');

  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const fmt = (v) => {
    if (v === null || v === undefined || v === '') return '—';
    if (isNum(v)) return v.toLocaleString('ru-RU', { maximumFractionDigits: 2 });
    return String(v);
  };
  const plural = (n, one, few, many) => {
    const a = Math.abs(n), m10 = a % 10, m100 = a % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
  };
  const clean = (s) => String(s || '').replace(/^[\p{Extended_Pictographic}\uFE0F\s]+/u, '').trim();
  const initials = (name) => String(name || '?').split(/\s+/).slice(0, 2).map((w) => (w[0] || '').toUpperCase()).join('');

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
    'Лига конференций', 'Чемпионаты', 'Ростеры', 'Новости', 'Лучшие матчи', 'Страны', 'Рейтинг',
    'Исторические таблицы', 'Зал славы', 'MVP-трекер', 'Награды', 'Новости (все сезоны)', 'Лучшие матчи (все сезоны)',
  ];
  const SEC_ORDER_BY_GAME = {
    nba2k27: ['NBA Standings', 'Standings by Division', 'NBA Cup', 'Playoffs', 'Season Awards', 'Award Races',
      'Player of the Month', 'Player of the Week', 'Rookie of the Month', 'All-Star Voting', 'All-Star Game',
      'League Leaders', 'Rookie Leaders', 'By Position', 'Team Stats', 'Power Rankings', 'Home/Away Records',
      'Monthly Records', '40-Point Performances', 'Triple-Doubles Leaders', 'Play-in Tournament', 'Rosters',
      'NBA — News'],
    nhl27: ['Турнирная', 'Бомбардиры', 'Игроки'],
  };
  const secOrder = (g) => [...(SEC_ORDER_BY_GAME[g] || []), ...SEC_ORDER];
  const BEST_SEC = /^(Лучшие матчи|Best Games)/;
  const bestTable = (g = S.game, s = S.season) => tablesIn(g, s, 'Best Games')[0] || tablesIn(g, s, 'Лучшие матчи')[0];
  // старые русские адреса разделов NBA → английские
  const NBA_SEC_ALIAS = {
    'Плей-офф': 'Playoffs', 'Лучшие матчи': 'Best Games', 'NBA — Новости': 'NBA — News',
    'NBA — Рекорды': 'NBA — Records', 'NBA — Награды': 'NBA — Awards', 'NBA — Топ-команды': 'NBA — Top Teams',
    'NBA — Зал славы': 'NBA — Hall of Fame', 'NBA — MVP-трекер': 'NBA — MVP Tracker',
    'NBA — Исторические таблицы': 'NBA — Historical Tables', 'NBA — Игроки': 'NBA — Players',
    'NBA — 40+ очков за матч': 'NBA — 40+ Point Games',
    'NBA — League Leaders (за всю историю)': 'NBA — League Leaders (All-Time)',
    'NBA — Rookie Leaders (за всю историю)': 'NBA — Rookie Leaders (All-Time)',
    'NBA — Standings by Division (за всю историю)': 'NBA — Standings by Division (All-Time)',
    'NBA — Team Stats (за всю историю)': 'NBA — Team Stats (All-Time)',
  };
  const PLAYER_SECTIONS = /^(Общий топ-5|Исторические таблицы|Ростеры|Rosters|Season Awards|Award Races|All-Star Voting|All-Star Game|Player of the Month|Player of the Week|Rookie of the Month|40-Point Performances|NBA — 40\+ очков за матч|Triple-Doubles Leaders|MVP-трекер|Игроки|NBA — Игроки|NBA — Team Records|League Leaders|By Position|Rookie Leaders|Бомбардиры|NBA — Исторические таблицы|NBA — League History|NBA — All-Star Game History|NBA — Finals MVP History|NBA — Hall of Fame Inductees|NBA — Scoring Champions|NBA — Triple-Doubles History|NBA — Зал славы|NBA — MVP-трекер|NBA — All-Star Selections|NBA — League Leaders \(за всю историю\)|NBA — Rookie Leaders \(за всю историю\)|NBA — Players|NBA — 40\+ Point Games|NBA — Historical Tables|NBA — Hall of Fame|NBA — MVP Tracker|NBA — League Leaders \(All-Time\)|NBA — Rookie Leaders \(All-Time\)|NBA — Retired Jerseys)$/;

  const PALETTE = ['#22d3ee', '#34d399', '#60a5fa', '#a78bfa', '#f472b6', '#f59e0b', '#f87171', '#94a3b8'];
  const LABEL_FIX = {
    score1: 'Счёт хозяев', score2: 'Счёт гостей', homeGoals: 'Голы хозяев', awayGoals: 'Голы гостей',
    team1: 'Команда 1', team2: 'Команда 2', aggScore: 'Общий счёт', result: 'Результат',
    pointsFor: 'Очки за', pointsAgainst: 'Очки против', value: 'Значение', note: 'Примечание',
    winPct: '% побед', perMatch: 'За игру', avgRating: 'Средняя оценка', cleanSheets: 'Сухари',
  };
  // NBA 2K27 подписан по-английски: у таких колонок стоит c[3] === 'en'
  const labelOf = (c) => (c[3] === 'en' ? c[1] : (LABEL_FIX[c[0]] || c[1]));

  const ICONS = {
    home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/>',
    play: '<circle cx="12" cy="12" r="8.5"/><path d="m10 8.5 5.5 3.5L10 15.5z"/>',
    table: '<path d="M4 5h16v14H4zM4 10h16M10 10v9"/>',
    layers: '<path d="M12 3l8 4.5-8 4.5-8-4.5z"/><path d="M4 12l8 4.5 8-4.5"/><path d="M4 16.5L12 21l8-4.5"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    chevL: '<path d="m14 6-6 6 6 6"/>',
    chevR: '<path d="m10 6 6 6-6 6"/>',
    minus: '<path d="M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    download: '<path d="M12 3v12M7 11l5 5 5-5M4 20h16"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5H6a2 2 0 0 0-2 2v9"/>',
    columns: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 4v16"/>',
    sort: '<path d="M8 7v10M5 14l3 3 3-3M16 17V7M13 10l3-3 3 3"/>',
    crown: '<path d="M4 18h16l-1.5-9-4 3.5L12 6l-2.5 6.5-4-3.5z"/><path d="M5 21h14"/>',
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
    ball: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>',
    news: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    medal: '<circle cx="12" cy="14" r="5"/><path d="M8 4l2 5M16 4l-2 5"/>',
  };
  const icon = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  /* ---------------- состояние ---------------- */
  const S = {
    data: null,
    idx: null,
    game: 'fc27',
    season: null,
    view: 'home',
    sec: null,
    tableId: null,
    table: { forId: null, sort: null, q: '', hidden: new Set(), metric: null, limit: 400 },
    showEmptySide: false,
    cat: { game: 'all', season: 'all', sec: 'all', q: '', empty: false },
    players: { game: 'nba2k27', q: '' },
    countriesSeason: null,
  };

  /* ---------------- загрузка ---------------- */
  // ★ Матч тура: пары команд из «Лучших матчей», помеченные звёздочкой
  function registerRoundStars(d) {
    if (!window.SSNews || !window.SSNews.setRoundStars) return;
    const pairs = [];
    (d.tables || []).forEach((t) => {
      if (!BEST_SEC.test(t.sec || '') || !t.c || !t.r) return;
      const keys = t.c.map((c) => c[0]);
      const ih = keys.indexOf('homeTeam'), ia = keys.indexOf('awayTeam'), inote = keys.indexOf('note');
      if (ih < 0 || ia < 0 || inote < 0) return;
      t.r.forEach((row) => {
        if (String(row[inote] || '').indexOf('★') === 0) pairs.push([row[ih], row[ia]]);
      });
    });
    window.SSNews.setRoundStars(pairs);
  }

  function boot(d) {
    if (window.SSRu) d = window.SSRu.localize(d);
    (d.tables || []).forEach((t) => { if (t.g === 'nba2k27') (t.c || []).forEach((c) => { c[3] = 'en'; }); });
    S.data = d;
    window.SS_DATA = d;
    window.SS_LOGOS = d.logos || {};
    window.SS_PROFILES = d.profiles || { teams: {}, players: {} };
    window.SS_GOALS = d.goals || [];
    window.SS_SAVES = d.saves || [];
    buildIndex();
    registerRoundStars(d);
    try { if (window.SSFoot) window.SSFoot.build(d); } catch (e) { console.warn('SSFoot:', e); }
    if (!S.season) S.season = defaultSeason(S.game);
    window.addEventListener('hashchange', route);
    route();

    // автоперезагрузка: вернуть прокрутку и сообщить об обновлении
    try {
      const y = sessionStorage.getItem('ss-scroll');
      if (y !== null) {
        sessionStorage.removeItem('ss-scroll');
        requestAnimationFrame(() => window.scrollTo({ top: Number(y), behavior: 'instant' in window ? 'instant' : 'auto' }));
      }
      if (sessionStorage.getItem('ss-updated')) {
        sessionStorage.removeItem('ss-updated');
        toast('Сайт обновился — показаны свежие материалы');
      }
    } catch (e) { /* приватный режим */ }
    $('#footStats').textContent = `Данные: ${d.meta.source} · снимок от ${d.meta.generated} · ${d.stats.rows.toLocaleString('ru-RU')} строк`;
  }

  if (window.__SPORTSTAT_DATA__) {
    setTimeout(() => boot(window.__SPORTSTAT_DATA__), 0);
  } else {
    fetch('data/data.json?v=' + (PAGE_VERSION || Date.now()), { cache: 'no-store' })
      .then((r) => r.json())
      .then(boot)
      .catch((e) => {
        app.innerHTML = `<div class="empty">Не удалось загрузить данные: ${esc(e.message)}<br><br>
          <a class="btn" href="data/data.json" download>Скачать data.json</a></div>`;
      });
  }

  /* ---------------- индекс ---------------- */
  function buildIndex() {
    const d = S.data;
    const byId = new Map();
    const byGame = {};
    const players = new Map();
    for (const g of GAME_IDS) byGame[g] = { tables: [], rows: 0, seasons: new Map() };

    for (const t of d.tables) {
      byId.set(t.i, t);
      const G = byGame[t.g];
      G.tables.push(t);
      G.rows += t.r.length;
      if (!G.seasons.has(t.s)) G.seasons.set(t.s, { season: t.s, tables: [], rows: 0, sections: new Map() });
      const SE = G.seasons.get(t.s);
      SE.tables.push(t);
      SE.rows += t.r.length;
      if (!SE.sections.has(t.sec)) SE.sections.set(t.sec, { name: t.sec, tables: [], rows: 0, filled: 0 });
      const sec = SE.sections.get(t.sec);
      sec.tables.push(t);
      sec.rows += t.r.length;
      if (t.r.length) sec.filled++;

      const pi = t.c.findIndex((c) => c[0] === 'player' || c[0] === 'name');
      if (pi >= 0 && PLAYER_SECTIONS.test(t.sec) && t.r.length) {
        for (const row of t.r) {
          const name = row[pi];
          if (!name || typeof name !== 'string') continue;
          const nm = clean(name);
          if (!nm) continue;
          const key = t.g + '|' + nm.toLowerCase();
          let p = players.get(key);
          if (!p) { p = { game: t.g, name: nm, team: null, seasons: new Set(), entries: [], num: {} }; players.set(key, p); }
          p.seasons.add(t.s);
          const ti = t.c.findIndex((c, ci) => ci !== pi && ['team', 'team1', 'name'].includes(c[0]));
          const team = ti >= 0 ? row[ti] : null;
          p.entries.push({ table: t, row, team });
          if (team && typeof team === 'string') p.team = team;
          t.c.forEach((c, i) => {
            if (c[2] === 'n' && isNum(row[i])) {
              const acc = p.num[c[0]] || (p.num[c[0]] = { sum: 0, max: -Infinity, n: 0 });
              acc.sum += row[i]; acc.max = Math.max(acc.max, row[i]); acc.n += 1;
            }
          });
        }
      }
    }

    for (const g of GAME_IDS) {
      for (const se of byGame[g].seasons.values()) {
        se.sectionList = [...se.sections.values()].sort((a, b) => {
          const order = secOrder(g);
          const ia = order.indexOf(a.name), ib = order.indexOf(b.name);
          if (ia !== -1 && ib !== -1) return ia - ib;
          if (ia !== -1) return -1;
          if (ib !== -1) return 1;
          return a.name.localeCompare(b.name, 'ru');
        });
      }
    }

    // сезон по умолчанию: текущий, если в нём есть данные, иначе самый наполненный
    const defSeason = {};
    for (const g of GAME_IDS) {
      const seasons = byGame[g].seasons;
      const cur = d.currentSeason;
      if (seasons.has(cur) && seasons.get(cur).rows > 0) defSeason[g] = cur;
      else {
        let best = null;
        for (const se of seasons.values()) if (!best || se.rows > best.rows) best = se;
        defSeason[g] = best ? best.season : cur;
      }
    }

    S.idx = { byId, byGame, players: [...players.values()], defSeason };
  }

  const defaultSeason = (g) => (S.idx && S.idx.defSeason[g]) || S.data.currentSeason;
  const tableById = (id) => S.idx.byId.get(id);
  const seasonData = (g = S.game, s = S.season) => S.idx.byGame[g].seasons.get(Number(s)) || null;
  const tablesIn = (g, s, sec) => {
    const se = seasonData(g, s);
    if (!se) return [];
    return sec ? (se.sections.get(sec)?.tables || []) : se.tables;
  };
  const sectionsIn = (g, s) => seasonData(g, s)?.sectionList || [];
  const seasonRows = (g, s) => seasonData(g, s)?.rows || 0;

  /* ---------------- роутер ---------------- */
  function route() {
    if (location.hash && !location.hash.startsWith('#/')) return; // якорь внутри статьи — не трогаем страницу
    const raw = location.hash.replace(/^#\/?/, '');
    const [path, qs] = raw.split('?');
    const p = new URLSearchParams(qs || '');
    const parts = path.split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch { return x; } });

    let view = 'home';
    if (parts[0] === 'g' && parts[1] && GAME_IDS.includes(parts[1])) {
      S.game = parts[1];
      if (parts[2]) S.season = Number(parts[2]);
      else S.season = S.season && S.idx.byGame[S.game].seasons.has(Number(S.season)) ? Number(S.season) : defaultSeason(S.game);
      if (parts[3]) { view = 'section'; S.sec = (S.game === 'nba2k27' && NBA_SEC_ALIAS[parts[3]]) || parts[3]; } else { view = 'home'; S.sec = null; }
    } else if (parts[0] === 't' && parts[1]) {
      view = 'table'; S.tableId = parts[1];
      const t = tableById(parts[1]);
      if (t) { S.game = t.g; S.season = t.s; S.sec = t.sec; }
    } else if (parts[0] === 'news' && parts[1]) {
      view = 'article';
      S.tableId = parts[1];
      S.articleIdx = Number(parts[2] || 0);
      const t = tableById(parts[1]);
      if (t) { S.game = t.g; S.season = t.s; S.sec = t.sec; }
    } else if (parts[0] === 'common') {
      view = 'common';
      if (p.get('g') && GAME_IDS.includes(p.get('g'))) {
        S.game = p.get('g');
        S.season = defaultSeason(S.game);
      }
    } else if (parts[0] === 'tables') {
      view = 'tables';
    } else if (parts[0] === 'countries') {
      view = 'countries';
      if (p.get('s')) S.countriesSeason = Number(p.get('s'));
    } else if (parts[0] === 'vs') {
      view = 'vs';
      S.vs = { kind: parts[1] || '', a: parts[2] || '', b: parts[3] || '' };
    } else if (parts[0] === 'teams') {
      view = 'teams';
    } else if (parts[0] === 'team' && parts[1]) {
      view = 'team';
      S.teamId = parts[1];
    } else if (parts[0] === 'player' && parts[1]) {
      view = 'player';
      S.playerName = parts[1];
    } else if (parts[0] === 'players') {
      view = 'players';
      if (p.get('g') && GAME_IDS.includes(p.get('g'))) S.players.game = p.get('g');
      if (p.get('q') !== null) S.players.q = p.get('q') || '';
    } else if (parts[0] === 'matchday') {
      view = 'matchday';
      S.mdTab = parts[1] || 'tour';
    } else if (parts[0] === 'analytics') {
      view = 'analytics';
    } else if (parts[0] === 'goals') {
      view = 'goals';
    } else if (parts[0] === 'saves') {
      view = 'saves';
    } else if (parts[0] === 'chances') {
      view = 'chances';
    } else if (parts[0] === 'reviews') {
      view = 'reviews';
    } else if (parts[0] === 'review' && parts[1]) {
      view = 'review';
      S.reviewId = parts[1];
    } else if (parts[0] === 'awards') {
      view = 'awards';
      if (parts[1]) S.awardsSeason = Number(parts[1]);
    } else if (parts[0] === 'data') {
      view = 'data';
    }

    if (!S.season) S.season = defaultSeason(S.game);
    if (!S.idx.byGame[S.game].seasons.has(Number(S.season))) S.season = defaultSeason(S.game);

    S.view = view;
    markNav();
    renderSidebar();

    if (view === 'home') renderHome();
    else if (view === 'section') renderSection();
    else if (view === 'table') renderTable(parts[1], p.get('q') || '', p.get('raw') === '1');
    else if (view === 'article') renderArticle(parts[1], Number(parts[2] || 0));
    else if (view === 'common') renderCommon();
    else if (view === 'tables') renderCatalog();
    else if (view === 'countries') renderCountries();
    else if (view === 'players') renderPlayers();
    else if (view === 'teams') renderTeams();
    else if (view === 'vs') renderCompare(S.vs.kind, S.vs.a, S.vs.b);
    else if (view === 'team') { if (String(S.teamId || '').startsWith('nba-')) {
      // прямая ссылка на НБА-клуб: переключаем игру/сезон, иначе шапка и меню остаются футбольными
      S.game = 'nba2k27'; S.season = NBA_DATA().season || S.season;
      renderNbaTeamProfile(nbaTeamNameBySlug(String(S.teamId).slice(4)));
    } else renderTeamProfile(S.teamId); }
    else if (view === 'player') {
      const nk = nbaPlayerKey(S.playerName);
      if (nk && !(profiles().players || {})[nk]) {
        S.game = 'nba2k27'; S.season = NBA_DATA().season || S.season;
        renderNbaPlayerProfile(nk);
      }
      else renderPlayerProfile(S.playerName);
    }
    else if (view === 'matchday') renderMatchday(S.mdTab);
    else if (view === 'analytics') renderAnalytics();
    else if (view === 'goals') renderGoals();
    else if (view === 'saves') renderSaves();
    else if (view === 'chances') renderGoals('chances');
    else if (view === 'reviews') renderReviews();
    else if (view === 'review') renderReview(S.reviewId);
    else if (view === 'awards') renderAwards();
    else if (view === 'data') renderData();

    markScrollableTables();
    document.title = 'СпортСтат 27 — открытая статистика EA FC 27 · NHL 27 · NBA 2K27';
    document.body.classList.remove('drawer-open');
    $('#scrim').hidden = true;
    window.scrollTo(0, 0);
  }

  const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };
  const urlHome = (g = S.game, s = S.season) => `#/g/${g}/${s}`;
  const urlSection = (sec, g = S.game, s = S.season) => `#/g/${g}/${s}/${encodeURIComponent(sec)}`;
  const urlTable = (id) => `#/t/${id}`;

  function markNav() {
    const map = { saves: ['saves'], matchday: ['matchday'], home: ['home'], common: ['common'], tables: ['tables'], countries: ['countries'], players: ['players'], teams: ['teams'], team: ['teams'], player: ['players'], analytics: ['analytics'], data: ['data'], goals: ['goals'], chances: ['chances'], reviews: ['reviews'], review: ['reviews'], section: ['home'], table: ['home'], article: [] };
    const active = map[S.view] || [];
    $$('#mainnav a').forEach((a) => a.classList.toggle('is-active', active.includes(a.dataset.nav)));
  }

  /* ---------------- сайдбар ---------------- */
  function renderSidebar() {
    const side = $('#sidebar');
    if (!side || !S.idx) return;
    const g = S.game;
    const seasons = S.data.seasons;
    // общие разделы («за все сезоны», история, зал славы) вынесены отдельным блоком выше —
    // в списке сезона их не дублируем
    const secs = sectionsIn(g, S.season).filter((s) => !COMMON_SEC_RE.test(s.name));

    const visibleSecs = secs.filter((s) => s.rows > 0 || S.showEmptySide);
    const emptyCount = secs.filter((s) => !s.rows).length;

    side.innerHTML = `
      <div>
        <div class="side__label">Игра</div>
        <div class="seg seg--games">
          ${GAME_IDS.map((id) => {
            const G = S.idx.byGame[id];
            return `<button class="seg__btn ${id === g ? 'is-active' : ''}" data-game="${id}" style="--gaccent:${GAME_ACCENT[id]}">
              <span class="seg__dot"></span>
              <span>${GAME_NAME[id]}</span>
              <span class="seg__meta">${G.tables.length}</span>
            </button>`;
          }).join('')}
        </div>
      </div>

      ${g === 'fc27' ? `<div>
        <a class="side__item ${S.view === 'matchday' ? 'is-active' : ''}" href="#/matchday">
          ${icon('calendar')}<span>Матч-центр</span><span class="side__n">7</span>
        </a>
      </div>` : ''}

      <div class="side__common">
        <div class="side__label">Итоги и рейтинги</div>
        <a class="side__item ${S.view === 'common' ? 'is-active' : ''}" href="#/common">
          ${icon('layers')}<span>Вся сводка</span><span class="side__n">${commonSections(g).length}</span>
        </a>
        ${commonSections(g).map((c) => `<a class="side__item"
            href="#/g/${g}/${c.season}/${encodeURIComponent(c.name)}">
            ${icon('trophy')}<span>${esc(c.name)}</span><span class="side__n">${c.tables.length}</span>
          </a>`).join('')}
        ${g === 'fc27' ? `
        <a class="side__item ${S.view === 'goals' ? 'is-active' : ''}" href="#/goals">${icon('play')}<span>Голы в видео</span><span class="side__n">${(S.data.goals || []).length}</span></a>
        <a class="side__item ${S.view === 'saves' ? 'is-active' : ''}" href="#/saves">${icon('check')}<span>Сейвы в видео</span><span class="side__n">${(S.data.saves || []).length}</span></a>
        <a class="side__item ${S.view === 'chances' ? 'is-active' : ''}" href="#/chances">${icon('chart')}<span>Опасные моменты</span><span class="side__n">${(S.data.chances || []).length}</span></a>
        <a class="side__item ${S.view === 'reviews' || S.view === 'review' ? 'is-active' : ''}" href="#/reviews">${icon('ball')}<span>Обзоры матчей</span><span class="side__n">${(S.data.reviews || []).length}</span></a>
        <a class="side__item" href="#/awards">${icon('crown')}<span>Церемония наград</span></a>` : ''}
      </div>

      <div class="side__seasons">
        <div class="side__label">Сезон <span class="side__count">${seasons.length}</span></div>
        <div class="seg seg--seasons">
          ${seasons.map((s) => {
            const rows = seasonRows(g, s);
            const on = Number(s) === Number(S.season);
            return `<button class="seg__season ${on ? 'is-active' : ''} ${rows ? '' : 'is-empty'}"
              data-season="${s}" title="${rows ? rows.toLocaleString('ru-RU') + ' строк данных' : 'нет данных за этот сезон'}">
              <span class="seg__y">${s}</span>
              <span class="seg__meta">${rows ? rows.toLocaleString('ru-RU') + ' ' + plural(rows, 'строка', 'строки', 'строк') : 'нет данных'}</span>
              ${on ? '<span class="seg__dot" aria-hidden="true"></span>' : ''}
            </button>`;
          }).join('')}
        </div>
      </div>

      <div class="side__scroll">
        <div class="side__label">Разделы <span class="side__count">${visibleSecs.length}${emptyCount && !S.showEmptySide ? ' / ' + secs.length : ''}</span></div>
        <div class="side__list">
          ${visibleSecs.length ? visibleSecs.map((s) => `
            <a class="side__item ${S.view === 'section' && S.sec === s.name ? 'is-active' : ''} ${s.rows ? '' : 'is-empty'}"
               href="${urlSection(s.name)}">
              ${icon('layers')}<span>${esc(secRuName(s.name, S.game))}</span><span class="side__n">${s.rows ? s.tables.length : '—'}</span>
            </a>`).join('') : `<p class="hint" style="padding:6px 9px">За сезон ${S.season} данных нет — выберите другой сезон.</p>`}
        </div>
        ${emptyCount ? `<button class="side__link" id="toggleEmptySide" type="button" style="width:100%;text-align:left">
          ${icon(S.showEmptySide ? 'minus' : 'layers')} ${S.showEmptySide ? 'Скрыть пустые разделы' : 'Показать пустые (' + emptyCount + ')'}
        </button>` : ''}
      </div>

      <div class="side__foot">
        <div class="side__label" style="padding:0 0 6px">Ещё · все игры</div>
        <a class="side__link" href="#/tables">${icon('table')} Каталог всех таблиц <span class="side__n">${S.data.stats.tables}</span></a>
        <a class="side__link" href="#/countries">${icon('flag')} Страны и чемпионаты</a>
        <a class="side__link" href="#/teams">${icon('users')} Команды Суперлиги <span class="side__n">${Object.keys(profiles().teams || {}).length}</span></a>
        <a class="side__link" href="#/players">${icon('user')} Игроки</a>
        <a class="side__link" href="#/analytics">${icon('chart')} Аналитика</a>
        <a class="side__link" href="#/data">${icon('db')} Открытые данные</a>
      </div>
    `;

    $$('#sidebar [data-game]').forEach((b) => b.addEventListener('click', () => {
      const ng = b.dataset.game;
      S.game = ng;
      S.season = defaultSeason(ng);
      S.showEmptySide = false;
      go(urlHome(ng, S.season));
    }));
    $$('#sidebar [data-season]').forEach((b) => b.addEventListener('click', () => {
      S.season = Number(b.dataset.season);
      S.showEmptySide = false;
      go(S.view === 'section' && S.sec ? urlSection(S.sec) : urlHome());
    }));
    const te = $('#toggleEmptySide');
    if (te) te.addEventListener('click', () => { S.showEmptySide = !S.showEmptySide; renderSidebar(); });
  }

  /* ---------------- крошки ---------------- */
  const crumbs = (items) => `<nav class="crumbs">${items.map((it, i) => {
    const last = i === items.length - 1;
    return `${i ? '<span class="sep">/</span>' : ''}${it.href && !last
      ? `<a href="${it.href}">${esc(it.label)}</a>`
      : `<span class="${last ? 'cur' : ''}">${esc(it.label)}</span>`}`;
  }).join('')}</nav>`;

  const baseCrumbs = () => [{ label: 'Главная', href: '#/' }, { label: GAME_NAME[S.game], href: urlHome() }, { label: 'Сезон ' + S.season, href: urlHome() }];

  /* ---------------- ГЛАВНАЯ ---------------- */
  /* ---------------- ДАШБОРД СЕЗОНА (главная) ---------------- */
  const crestMini = (team) => {
    const src = logoFor(team);
    return src
      ? `<img class="race__crest" src="${esc(src)}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`
      : '<span class="race__crest race__crest--ph"></span>';
  };

  const numOf = (v) => {
    const n = parseFloat(String(v == null ? '' : v).replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  };

  function colIndex(t, keys) {
    for (const k of keys) {
      const i = t.c.findIndex((c) => c[0] === k);
      if (i >= 0) return i;
    }
    return -1;
  }

  // сколько туров группового этапа сыграно, сколько всего, сколько голов
  function seasonProgress(g, s) {
    const groups = tablesIn(g, s, 'Группы').filter((t) => t.r.length);
    if (!groups.length) return null;
    let played = 0;
    let teams = 0;
    let size = 0;
    let goals = 0;
    for (const t of groups) {
      const iW = colIndex(t, ['wins']);
      const iD = colIndex(t, ['draws']);
      const iL = colIndex(t, ['losses']);
      const iGF = colIndex(t, ['goalsFor']);
      teams += t.r.length;
      size = Math.max(size, t.r.length);
      for (const r of t.r) {
        played = Math.max(played, numOf(r[iW]) + numOf(r[iD]) + numOf(r[iL]));
        goals += numOf(r[iGF]);
      }
    }
    // в группе из 8 клубов каждый играет по одному матчу с каждым — 7 туров
    const roundsTotal = Math.max(size - 1, played, 1);
    return { played, roundsTotal, teams, groups: groups.length, goals };
  }

  // гонка за титул: рейтинг сезона, если он есть, иначе собираем из групп
  function titleRace(g, s, limit) {
    const out = [];
    const rating = tablesIn(g, s, 'Рейтинг').filter((t) => t.r.length)[0];
    if (rating) {
      const iTeam = colIndex(rating, ['team']);
      const iCountry = colIndex(rating, ['country']);
      const iGroup = colIndex(rating, ['group']);
      const iPts = colIndex(rating, ['groupPoints', 'points']);
      const iGd = colIndex(rating, ['goalsDiff', 'goalDiff']);
      const iGf = colIndex(rating, ['goalsFor']);
      const iW = colIndex(rating, ['wins']);
      const iD = colIndex(rating, ['draws']);
      const iL = colIndex(rating, ['losses']);
      const iPos = colIndex(rating, ['position']);
      for (const r of rating.r) {
        out.push({
          team: r[iTeam], country: iCountry >= 0 ? r[iCountry] : '',
          group: iGroup >= 0 ? String(r[iGroup] || '') : '',
          pts: numOf(r[iPts]), gd: numOf(r[iGd]), gf: numOf(r[iGf]),
          played: numOf(r[iW]) + numOf(r[iD]) + numOf(r[iL]),
          place: iPos >= 0 ? numOf(r[iPos]) : 0,
        });
      }
    } else {
      for (const t of tablesIn(g, s, 'Группы').filter((x) => x.r.length)) {
        const iTeam = colIndex(t, ['team']);
        const iCountry = colIndex(t, ['country']);
        const iW = colIndex(t, ['wins']);
        const iD = colIndex(t, ['draws']);
        const iL = colIndex(t, ['losses']);
        const iPts = colIndex(t, ['points']);
        const iGd = colIndex(t, ['goalDiff', 'goalsDiff']);
        const iGf = colIndex(t, ['goalsFor']);
        const group = String(t.n || '').replace(/^Группа\s*/i, '').trim();
        for (const r of t.r) {
          out.push({
            team: r[iTeam], country: iCountry >= 0 ? r[iCountry] : '', group,
            pts: numOf(r[iPts]), gd: numOf(r[iGd]), gf: numOf(r[iGf]),
            played: numOf(r[iW]) + numOf(r[iD]) + numOf(r[iL]), place: 0,
          });
        }
      }
    }
    out.sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);
    return limit ? out.slice(0, limit) : out;
  }

  // чемпион предыдущего сезона — для «прошлый титул» на дашборде
  function previousChampion(g, s) {
    const prev = (S.data.seasons || []).map(Number).filter((x) => x < Number(s)).sort((a, b) => b - a)[0];
    if (!prev) return null;
    const playoff = tablesIn(g, prev, 'Плей-офф')[0];
    if (playoff && playoff.r.length) {
      const iRound = colIndex(playoff, ['round']);
      const iWin = colIndex(playoff, ['winner']);
      const iT1 = colIndex(playoff, ['team1']);
      const iT2 = colIndex(playoff, ['team2']);
      const iS1 = colIndex(playoff, ['score1']);
      const iS2 = colIndex(playoff, ['score2']);
      const finals = playoff.r.filter((r) => /финал/i.test(String(r[iRound] || '')) && r[iWin]);
      if (finals.length) {
        const f = finals[finals.length - 1];
        return {
          season: prev, team: f[iWin],
          score: iS1 >= 0 && iS2 >= 0 ? `${f[iS1]}:${f[iS2]}` : '',
          against: iT1 >= 0 && iT2 >= 0
            ? (String(f[iWin]) === String(f[iT1]) ? f[iT2] : f[iT1]) : '',
        };
      }
    }
    const ch = findChampion(g, prev);
    return ch ? { season: prev, team: ch.team, score: '', against: '' } : null;
  }

  function renderHome() {
    const d = S.data;
    const g = S.game;
    const s = S.season;
    const se = seasonData(g, s);
    const secs = (se ? se.sectionList : []).filter((x) => x.rows > 0);
    const rows = se ? se.rows : 0;
    const tables = se ? se.tables.length : 0;
    const isFc = g === 'fc27';

    const champ = findChampion(g, s);
    const progress = isFc ? seasonProgress(g, s) : null;
    const race = isFc ? titleRace(g, s, 6) : [];
    const prevChamp = isFc ? previousChampion(g, s) : null;
    const playoffTable = isFc ? tablesIn(g, s, 'Плей-офф').filter((t) => t.r.length)[0] : null;

    const cards = [];
    if (champ && !isFc) cards.push(championCard(champ));
    for (const c of topCards(g, s)) cards.push(c);
    if (g === 'nba2k27') for (const c of standingsCards(g, s)) cards.push(c);

    const arts = mergedArticles(newsTables(g, s), '').slice(0, 3);

    const lead = race[0];
    const pct = progress ? Math.min(100, Math.round((progress.played / progress.roundsTotal) * 100)) : 0;
    const state = champ ? 'завершён' : (progress && progress.played ? 'идёт' : 'стартует');

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: GAME_NAME[g] }])}

      <section class="dash">
        <div class="dash__kicker">${esc(GAME_NAME[g])}${isFc ? ' · Суперлига' : ''} · сезон ${s}${g === 'nba2k27' ? quarterKicker(s) : ''}</div>
        <h1 class="dash__title">Сезон ${s} <span class="dash__state dash__state--${state === 'завершён' ? 'done' : 'live'}">${state}</span></h1>

        ${progress ? `<div class="dash__prog">
          <div class="dash__bar"><span style="width:${pct}%"></span></div>
          <div class="dash__progrow">
            <span>Групповой этап: <b>${progress.played}</b> из ${progress.roundsTotal} ${plural(progress.roundsTotal, 'тура', 'туров', 'туров')}</span>
            <span>${progress.teams} ${plural(progress.teams, 'клуб', 'клуба', 'клубов')} · ${progress.groups} ${plural(progress.groups, 'группа', 'группы', 'групп')}</span>
          </div>
        </div>` : ''}

        <div class="dash__metrics">
          ${progress ? `<div class="dash__m"><b>${progress.goals.toLocaleString('ru-RU')}</b><span>голов в группах</span></div>` : ''}
          <div class="dash__m"><b>${tables}</b><span>таблиц по сезону</span></div>
          <div class="dash__m"><b>${rows.toLocaleString('ru-RU')}</b><span>строк данных</span></div>
          <div class="dash__m"><b>${secs.length}</b><span>разделов</span></div>
        </div>

        <div class="dash__actions">
          <a class="btn btn--primary" href="#/tables">${icon('table')} Все таблицы</a>
          ${isFc ? `<a class="btn" href="#/matchday">${icon('calendar')} Матч-центр</a>` : ''}
          ${isFc ? `<a class="btn" href="${urlSection('Плей-офф')}">${icon('trophy')} Сетка плей-офф</a>` : ''}
          <a class="btn" href="#/teams">${icon('users')} Команды</a>
          <a class="btn" href="#/players">${icon('user')} Игроки</a>
          <a class="btn" href="#/data">${icon('download')} Данные</a>
          <a class="btn" href="#/awards" style="border-color:rgba(245,196,81,.45);color:#f5c451">${icon('crown')} Награды</a>
        </div>
      </section>

      ${!se || !rows ? `<div class="card"><div class="empty">
          <strong>За сезон ${s} по игре ${GAME_NAME[g]} данных пока нет</strong>
          <span class="hint">Выберите другой сезон в панели слева — например, ${d.seasons.filter((x) => seasonRows(g, x) > 0).join(' или ') || 'другую игру'}.</span>
        </div></div>` : ''}

      <div class="dashgrid">
        ${race.length ? `<div class="card dashcard">
          <div class="card__head"><span class="card__ic">${icon('crown')}</span><h2>Гонка за титул</h2>
            <a class="card__more" href="${urlSection('Рейтинг')}">весь рейтинг →</a></div>
          <div class="card__body">
            ${race.map((x, i) => `<div class="race">
              <span class="race__n${i === 0 ? ' is-lead' : ''}">${i + 1}</span>
              ${crestMini(x.team)}
              <span class="race__name">${esc(teamDisplay(stripColor(x.team)))}${x.group ? `<span class="race__g">гр. ${esc(x.group)}</span>` : ''}</span>
              <span class="race__gd">${x.gd > 0 ? '+' : ''}${x.gd}</span>
              <span class="race__pts">${x.pts}</span>
            </div>`).join('')}
            ${lead ? `<p class="hint" style="margin:10px 0 0">Лидер — ${esc(teamDisplay(stripColor(lead.team)))}: ${lead.pts} ${plural(lead.pts, 'очко', 'очка', 'очков')}${lead.gd ? ', разница ' + (lead.gd > 0 ? '+' : '') + lead.gd : ''}.</p>` : ''}
          </div>
        </div>` : ''}

        ${isFc && (champ || prevChamp) ? `<div class="card dashcard dashcard--champ">
          <div class="card__head"><span class="card__ic">${icon('trophy')}</span><h2>${champ ? 'Чемпион сезона' : 'Прошлый титул'}</h2>
            <a class="card__more" href="${urlSection('Плей-офф', g, champ ? s : prevChamp.season)}">сетка ${champ ? s : prevChamp.season} →</a></div>
          <div class="card__body">
            ${(() => {
              const c = champ ? { season: s, team: champ.team, score: '', against: '' } : prevChamp;
              const name = stripColor(c.team);
              return `<div class="champmini">
              <span class="champmini__crest">${logoFor(c.team) ? `<img src="${esc(logoFor(c.team))}" alt="" loading="lazy">` : ''}</span>
              <span class="champmini__txt">
                <span class="champmini__k">Чемпион Суперлиги ${c.season}</span>
                <span class="champmini__t">${esc(teamDisplay(name))}</span>
                ${c.against ? `<span class="champmini__s">Финал${c.score ? ' ' + esc(c.score) : ''} против ${esc(teamDisplay(stripColor(c.against)))}</span>` : ''}
              </span>
            </div>`;
            })()}
            ${playoffTable ? `<p class="hint" style="margin:12px 0 0">Плей-офф ${s} разыгран — в сетке виден весь путь к финалу.</p>` : `<p class="hint" style="margin:12px 0 0">Плей-офф ${s} стартует после группового этапа: сейчас ${progress ? progress.played : 0} из ${progress ? progress.roundsTotal : 0} туров.</p>`}
          </div>
        </div>` : ''}
        ${isFc ? mdDashCard() : ''}
      </div>

      ${cards.length ? `<div class="cards-grid" style="margin:18px 0">${cards.join('')}</div>` : ''}

      ${arts.length ? `<div class="card" style="margin-bottom:18px">
        <div class="card__head"><span class="card__ic">${icon('news')}</span><h2>Свежие обзоры и материалы</h2>
          <a class="card__more" href="${urlSection(arts[0].table.sec, g, s)}">все материалы →</a></div>
        <div class="card__body"><div class="newsgrid newsgrid--3">
          ${arts.map((a) => window.SSNews.cardHTML(a)).join('')}
        </div></div>
      </div>` : ''}
    `;
  }

  /* --- блоки главной --- */
  function findChampion(g, s) {
    const tables = tablesIn(g, s);
    for (const t of tables) {
      const iTitle = t.c.findIndex((c) => c[0] === 'title');
      const iWin = t.c.findIndex((c) => ['winner', 'team', 'champion'].includes(c[0]));
      const iSeason = t.c.findIndex((c) => c[0] === 'season');
      if (iTitle < 0 || iWin < 0) continue;
      for (const row of t.r) {
        const title = String(row[iTitle] || '');
        if (!/чемпион/i.test(title)) continue;
        if (/бомбардир|ассистент|перчатк|мяч|команд|тренер/i.test(title)) continue;
        if (iSeason >= 0 && row[iSeason] && String(row[iSeason]) !== String(s)) continue;
        const desc = t.c.findIndex((c) => c[0] === 'description');
        return { team: row[iWin], title, note: desc >= 0 ? row[desc] : '', table: t, icon: '👑' };
      }
    }
    // плей-офф: финал и победитель
    for (const t of tables) {
      const iRound = t.c.findIndex((c) => c[0] === 'round');
      const iWin = t.c.findIndex((c) => c[0] === 'winner');
      if (iRound < 0 || iWin < 0) continue;
      const finals = t.r.filter((r) => /финал/i.test(String(r[iRound] || '')) && r[iWin]);
      if (finals.length) {
        const f = finals[finals.length - 1];
        return { team: f[iWin], title: /конференц/i.test(String(f[iRound])) ? 'Победитель плей-офф' : 'Чемпион', note: String(f[iRound]), table: t, icon: '🏆' };
      }
    }
    return null;
  }

  function championCard(c) {
    return `<div class="card card--champ">
      <div class="card__head"><span class="card__ic">${icon('trophy')}</span><h2>${esc(c.title)}</h2>
        <a class="card__more" href="${urlTable(c.table.i)}">таблица →</a></div>
      <div class="card__body">
        <div class="champ">
          <span class="champ__ring">${icon('trophy')}</span>
          <span style="min-width:0">
            <span class="champ__team" style="display:block">${esc(clean(c.team))}</span>
            <span class="champ__note" style="display:block">${esc(c.note || c.title)}</span>
          </span>
        </div>
      </div>
    </div>`;
  }

  const TOP_SECTIONS = ['Общий топ-5', 'League Leaders', 'Rookie Leaders'];

  function topCards(g, s) {
    const out = [];
    for (const secName of TOP_SECTIONS) {
      for (const t of tablesIn(g, s, secName)) {
        if (!t.r.length) continue;
        const nameI = t.c.findIndex((c) => ['player', 'name'].includes(c[0]));
        const teamI = t.c.findIndex((c) => c[0] === 'team');
        const valI = t.c.findIndex((c) => c[2] === 'n');
        if (nameI < 0 || valI < 0) continue;
        out.push(topCard(t, nameI, teamI, valI));
      }
    }
    return out.slice(0, 4);
  }

  const METRIC_HINTS = [
    [/гол|бомбардир|scor|points|ppg/i, ['goals', 'points', 'totalPoints', 'ppg', 'value']],
    [/ассист|передач|assist|apg/i, ['assists', 'apg', 'value']],
    [/сухар|вратар|чист|clean/i, ['cleanSheets', 'cleanSheetPct', 'value']],
    [/оцен|рейтинг|rating/i, ['avgRating', 'rating', 'value']],
  ];

  function pickMetric(t) {
    for (const [re, keys] of METRIC_HINTS) {
      if (!re.test(t.n) && !re.test(t.sec)) continue;
      for (const k of keys) {
        const i = t.c.findIndex((c) => c[0] === k && c[2] === 'n');
        if (i >= 0) return i;
      }
    }
    for (const k of ['value', 'points', 'goals', 'avgRating', 'winPct', 'ovr', 'ppg']) {
      const i = t.c.findIndex((c) => c[0] === k && c[2] === 'n');
      if (i >= 0) return i;
    }
    return t.c.findIndex((c) => c[2] === 'n');
  }

  function topCard(t, nameI, teamI, valI) {
    const picked = pickMetric(t);
    if (picked >= 0) valI = picked;
    const title = t.n.replace(/\s*\(.*?\)\s*$/, '');
    const rows = t.r.slice(0, 5);
    return `<a class="card" href="${urlTable(t.i)}" style="text-decoration:none">
      <div class="card__head"><span class="card__ic">${icon('medal')}</span><h2>${esc(title)}</h2>
        ${clean(labelOf(t.c[valI])).toLowerCase() === clean(title).toLowerCase() ? '' : `<span class="card__more">${esc(labelOf(t.c[valI]))}</span>`}</div>
      <div class="card__body">
        <div class="toplist">
          ${rows.map((r, i) => `<div class="toprow">
            <span class="toprow__i">${i + 1}</span>
            <span style="min-width:0">
              <span class="toprow__name" style="display:block">${playerCell(clean(r[nameI]))}</span>
              ${teamI >= 0 ? `<span class="toprow__team" style="display:block">${teamCell(clean(r[teamI]))}</span>` : ''}
            </span>
            <span class="toprow__val">${esc(fmt(r[valI]))}</span>
          </div>`).join('')}
        </div>
      </div>
    </a>`;
  }

  function standingsCards(g, s) {
    return tablesIn(g, s, 'NBA Standings').filter((t) => t.r.length).map((t) => {
      const nameI = t.c.findIndex((c) => c[0] === 'team');
      const wI = t.c.findIndex((c) => c[0] === 'wins');
      const lI = t.c.findIndex((c) => c[0] === 'losses');
      const pI = t.c.findIndex((c) => c[0] === 'winPct');
      return `<a class="card" href="${urlTable(t.i)}">
        <div class="card__head"><span class="card__ic">${icon('table')}</span><h2>${esc(t.n)}</h2>
          <span class="card__more">${t.r.length} команд</span></div>
        <div class="card__body"><div class="toplist">
          ${t.r.slice(0, 5).map((r, i) => `<div class="toprow">
            <span class="toprow__i">${i + 1}</span>
            <span class="toprow__name" title="${esc(clean(r[nameI]))}">${esc(clean(r[nameI]))}</span>
            <span class="toprow__val">${wI >= 0 ? r[wI] + '–' + (lI >= 0 ? r[lI] : '?') : ''}<span class="muted" style="font-weight:400;font-size:11px"> ${pI >= 0 ? fmt(r[pI]) + '%' : ''}</span></span>
          </div>`).join('')}
        </div></div>
      </a>`;
    });
  }

  function recentTables(g, s, limit) {
    return tablesIn(g, s).filter((t) => t.r.length)
      .sort((a, b) => String(b.u || '').localeCompare(String(a.u || '')))
      .slice(0, limit);
  }

  /* ---------------- РАЗДЕЛ ---------------- */
  function renderSection() {
    const sec = S.sec;
    let se = seasonData();
    let section = se ? se.sections.get(sec) : null;
    let secSeason = S.season;
    let fallbackFrom = null;

    // «Исторические таблицы» и подобные: если в выбранном сезоне пусто — показываем сезон, где данные есть
    if (CROSS_SEASON_SEC.test(sec || '') && (!section || !section.tables.some((t) => t.r.length))) {
      const altS = seasonWithSection(sec);
      if (altS && Number(altS) !== Number(S.season)) {
        se = seasonData(S.game, altS);
        section = se ? se.sections.get(sec) : null;
        secSeason = altS;
        fallbackFrom = S.season;
      }
    }
    const list = section ? section.tables : [];
    const secs = sectionsIn().filter((x) => x.rows > 0);
    const idx = secs.findIndex((x) => x.name === sec);
    const prev = idx > 0 ? secs[idx - 1] : null;
    const next = idx >= 0 && idx < secs.length - 1 ? secs[idx + 1] : null;

    if (window.SSNews && window.SSNews.NEWS_SEC.test(sec || '')) return renderNewsSection(section ? section.tables[0] : null, sec);
    if (BEST_SEC.test(sec || '')) return renderBestSection(section ? section.tables[0] : null);
    if (S.game === 'fc27' && /^Плей-офф$/i.test(sec || '')) return renderPlayoffBracket(section ? section.tables[0] : null);
    if (S.game === 'nba2k27' && /^Rosters?$/i.test(sec || '')) return renderNbaRosters(list);
    if (S.game === 'nba2k27' && /^Playoff Picture$/i.test(sec || '')) return renderPlayoffPicture(list);
    if (S.game === 'nba2k27' && /^All-Star Game$/i.test(sec || '')) return renderNbaAllStar(list);
    if (S.game === 'nba2k27' && /^NBA — Title Contenders$/i.test(sec || '')) return renderTitleContenders(list);
    if (S.game === 'nba2k27' && /^NBA — Team Records$/i.test(sec || '')) return renderNbaTeamRecords(list);
    if (S.game === 'nba2k27' && /^NBA — Records \(All-Time\)$/i.test(sec || '')) return renderNbaRecords(list);

    if (!section) {
      app.innerHTML = `${crumbs([...baseCrumbs(), { label: sec || 'Раздел' }])}
        <div class="card"><div class="empty"><strong>Раздел «${esc(sec)}» не найден</strong>
          <span class="hint">Возможно, он относится к другому сезону.</span>
          <a class="btn" href="${urlHome()}">← К сезону ${S.season}</a></div></div>`;
      return;
    }

    const crumbPath = COMMON_SEC_RE.test(sec || '')
      ? [{ label: 'Главная', href: '#/' }, { label: 'Итоги и рейтинги', href: '#/common' }, { label: sec }]
      : [...baseCrumbs(), { label: sec }];
    app.innerHTML = `
      ${crumbs(crumbPath)}
      <div class="pagehead">
        <div>
          <h1>${esc(sec)}</h1>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[S.game]}</span>
            <span class="tag">сезон ${secSeason}</span>
            ${S.game === 'nba2k27' ? quarterTag(secSeason) : ''}
            <span class="tag">${list.length} ${plural(list.length, 'таблица', 'таблицы', 'таблиц')}</span>
            <span class="tag">${section.rows.toLocaleString('ru-RU')} ${plural(section.rows, 'строка', 'строки', 'строк')}</span>
          </div>
        </div>
        <div class="pagehead__actions">
          <a class="btn" href="#/common">${icon('layers')} Итоги и рейтинги</a>
          <a class="btn" href="#/tables">${icon('table')} Все таблицы</a>
        </div>
      </div>

      ${S.game === 'nba2k27' && /40|Triple-Doubles|20\+ Point/i.test(sec || '') ? eraLegend() : ''}
      ${S.game === 'nba2k27' && COMMON_SEC_RE.test(sec || '') ? quarterNote(secSeason) : ''}
      ${fallbackFrom ? noticeHTML(`Исторические таблицы не привязаны к сезону. В сезоне ${fallbackFrom} строк нет — показаны данные сезона ${secSeason}.`, sec, S.game, secSeason) : ''}
      ${list.length ? `<div class="tablecards">
        ${list.map((t) => tcard(t)).join('')}
      </div>` : `<div class="card"><div class="empty"><strong>В этом разделе пока нет данных</strong>
        <span class="hint">Структура таблиц есть, но строки не заполнены.</span></div></div>`}

      <div class="pos-nav">
        ${prev ? `<a class="btn" href="${urlSection(prev.name)}">${icon('chevL')} <span>${esc(prev.name)}</span></a>` : '<span></span>'}
        ${next ? `<a class="btn" href="${urlSection(next.name)}"><span>${esc(next.name)}</span> ${icon('chevR')}</a>` : '<span></span>'}
      </div>
    `;
  }

  const CARD_ROWS = 60;   // до 60 строк карточка показывает таблицу целиком

  // клик по эмблеме/лицу → профиль команды или игрока
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-team]');
    if (t && t.dataset.team) {
      e.preventDefault(); e.stopPropagation();
      go(urlTeam(t.dataset.team));
      return;
    }
    const p = e.target.closest('[data-player]');
    if (p && p.dataset.player) {
      e.preventDefault(); e.stopPropagation();
      go(urlPlayer(p.dataset.player));
    }
  }, true);

  // «Все N строк» — раскрываем прямо в карточке, без перехода на отдельную страницу
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.tcard__expand');
    if (!btn) return;
    e.preventDefault();
    const card = btn.closest('.tcard');
    const open = card.classList.toggle('tcard--expanded');
    btn.textContent = open ? 'Свернуть' : btn.dataset.full;
  });






  // пороги «событий» по эрам: 12 минут — 40+ и 10-10-10, 5 минут — 20+ и 5-5-5
  function eraLegend() {
    const q = QUARTERS();
    if (!q || !q.thresholds) return '';
    const pts = q.thresholds.points || {}, td = q.thresholds.tripleDouble || {}, mins = q.bySeason || {};
    const seasons = Object.keys(pts).map(Number).sort((a, b) => a - b).filter((x) => mins[String(x)]);
    const groups = [];
    seasons.forEach((x) => {
      const key = `${mins[String(x)]}|${pts[String(x)]}|${td[String(x)]}`;
      const last = groups[groups.length - 1];
      if (last && last.key === key) last.to = x;
      else groups.push({ key, from: x, to: x, m: mins[String(x)], p: pts[String(x)], t: td[String(x)] });
    });
    const rows = groups.map((g) => {
      const range = g.from === g.to ? String(g.from) : `${g.from}–${g.to}`;
      return `<span class="eralegend__row"><b>${range}</b><em>четверть ${g.m} мин</em> порог <b>${g.p}+ очков</b> · трипл-дабл <b>${g.t}-${g.t}-${g.t}</b></span>`;
    }).join('');
    const caveat = '<span class="eralegend__note">С 21 марта 2028 часть матчей сезона-2027 '
      + 'идёт в пятиминутном формате — для них порог <b>20+ очков</b> (раздел «20+ Point Performances»).</span>';
    return `<div class="eralegend">${rows}${caveat}</div>`;
  }

  /* ---------------- длина четверти по сезонам ---------------- */
  const QUARTERS = () => ((S.data && S.data.meta && S.data.meta.quarters) || null);
  function quarterTag(season) {
    const q = QUARTERS();
    const m = q && (q.bySeason || {})[String(season)];
    if (!m) return '';
    return `<span class="tag ${m <= 5 ? 'tag--gold' : ''}">четверть ${m} мин</span>`;
  }
  function quarterKicker(season) {
    const q = QUARTERS();
    const m = q && (q.bySeason || {})[String(season)];
    return m ? ` · четверть ${m} мин` : '';
  }
  function quarterNote(season) {
    const q = QUARTERS();
    if (!q) return '';
    return `<div class="qnote">${icon('clock')} <span>${esc(q.note)}</span></div>`;
  }

  /* ---------------- NBA: агрегаты клубов и игроков (data.nba) ---------------- */
  const NBA_DATA = () => (window.SS_DATA && window.SS_DATA.nba) || { teams: {}, players: {} };
  const nbaSlug = (x) => String(x).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const pidOf = (n) => {
    const p = String(n).trim().split(/\s+/);
    return p.length > 1 ? p[0][0].toUpperCase() + ' ' + p.slice(1).join(' ').toLowerCase() : String(n).trim().toLowerCase();
  };
  function nbaTeamId(name) {
    const T = NBA_DATA().teams || {};
    return T[name] ? 'nba-' + nbaSlug(name) : '';
  }
  function nbaTeamNameBySlug(slug) {
    const T = NBA_DATA().teams || {};
    for (const k in T) if (nbaSlug(k) === slug) return k;
    return '';
  }
  function nbaPlayerKey(raw, team) {
    const D = NBA_DATA();
    const P = D.players || {};
    const A = D.aliases || {};
    const id = pidOf(stripColor(String(raw)).trim());
    const cands = (A[id] || []).filter((k) => P[k]);
    if (!cands.length) return P[id] ? id : '';
    if (team) {
      const t = nbaSlug(String(team));
      const hit = cands.find((k) => nbaSlug(P[k].team || '') === t);
      if (hit) return hit;
    }
    return cands.find((k) => !/#\d+$/.test(k)) || cands[0];
  }
  const nbaUrlTeam = (name) => `#/team/${encodeURIComponent(nbaTeamId(name))}`;

  /* ---------------- РОСТЕРЫ NBA: карточки по клубам ---------------- */
  function renderNbaRosters(list) {
    if (!list || !list.length) {
      app.innerHTML = `${crumbs([...baseCrumbs(), { label: 'Rosters' }])}
        <div class="card"><div class="empty"><strong>Ростеров пока нет</strong></div></div>`;
      return;
    }
    const col = (t, k) => t.c.findIndex((c) => c[0] === k);
    const ovrClass = (v) => (v >= 90 ? 'is-elite' : v >= 85 ? 'is-great' : v >= 80 ? 'is-good' : v >= 75 ? '' : 'is-low');

    const teams = list.map((t) => {
      const I = {
        player: col(t, 'player'), pos: col(t, 'pos'), age: col(t, 'age'), ovr: col(t, 'ovr'),
        delta: col(t, 'delta'), role: col(t, 'role'), contract: col(t, 'contract'), status: col(t, 'status'),
      };
      const name = String(t.n || '').replace(/^Roster — /, '');
      const players = t.r.map((r) => ({
        name: String(r[I.player] ?? ''), pos: String(r[I.pos] ?? ''), age: r[I.age],
        ovr: Number(r[I.ovr] || 0), delta: r[I.delta],
        role: String(r[I.role] ?? ''), contract: String(r[I.contract] ?? ''), status: String(r[I.status] ?? ''),
      }));
      const avg = players.length ? players.reduce((a, p) => a + p.ovr, 0) / players.length : 0;
      return { name, players, avg, best: players.reduce((a, p) => Math.max(a, p.ovr), 0) };
    }).sort((a, b) => a.name.localeCompare(b.name, 'en'));

    const row = (p) => {
      const face = photoOf(p.name);
      const exists = !!(profiles().players || {})[p.name];
      return `<div class="rrow ${p.role === 'Starter' ? 'is-start' : ''}">
        <span class="rrow__pos">${esc(p.pos || '—')}</span>
        ${face ? `<img class="rrow__face" src="${esc(face)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : '<span class="rrow__face rrow__face--ph"></span>'}
        <span class="rrow__name"${exists ? ` data-player="${esc(p.name)}" role="link" tabindex="0" title="Профиль игрока"` : ''}>${esc(p.name)}</span>
        ${p.status ? `<span class="rrow__flag" title="${esc(p.status)}">${esc(p.status)}</span>` : ''}
        <span class="rrow__age">${p.age || ''}</span>
        <span class="rrow__ovr ${ovrClass(p.ovr)}">${p.ovr || '—'}</span>
      </div>`;
    };

    const card = (tm) => {
      const src = logoFor(tm.name);
      const starters = tm.players.filter((p) => p.role === 'Starter');
      const bench = tm.players.filter((p) => p.role !== 'Starter');
      return `<div class="rcard">
        <div class="rcard__head">
          ${src ? `<img class="rcard__logo" src="${esc(src)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : '<span class="rcard__logo rcard__logo--ph"></span>'}
          <span class="rcard__title">
            <span class="rcard__name">${esc(tm.name)}</span>
            <span class="rcard__sub">${tm.players.length} игроков · средний OVR ${fmt(Math.round(tm.avg * 10) / 10)}</span>
          </span>
          <span class="rcard__best ${ovrClass(tm.best)}">${tm.best}</span>
        </div>
        <div class="rcard__rows">
          <div class="rcard__grp">Starters</div>
          ${starters.map(row).join('')}
          ${bench.length ? `<div class="rcard__grp">Bench</div>${bench.map(row).join('')}` : ''}
        </div>
      </div>`;
    };

    const total = teams.reduce((a, t) => a + t.players.length, 0);
    app.innerHTML = `
      ${crumbs([...baseCrumbs(), { label: 'Rosters' }])}
      <div class="pagehead">
        <div>
          <h1>Rosters</h1>
          <div class="pagehead__sub">Составы всех клубов лиги: стартовая пятёрка и скамейка, OVR и возраст каждого игрока.</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[S.game]}</span>
            <span class="tag">сезон ${S.season}</span>
            <span class="tag">${teams.length} клубов</span>
            <span class="tag">${total} игроков</span>
          </div>
        </div>
        <div class="pagehead__actions">
          <a class="btn" href="#/tables">${icon('table')} Все таблицы</a>
        </div>
      </div>
      <div class="rostergrid">${teams.map(card).join('')}</div>`;
  }


  /* ---------------- РЕКОРДЫ: красиво и по клубам/категориям ---------------- */
  const REC_SCOPE_RU = { Game: 'Game', 'Game Playoffs': 'Playoffs', Season: 'Season', Career: 'Career' };

  function recHead(title, logo, tagText, sub) {
    return `<div class="reccard__head">
      ${logo ? `<img class="reccard__logo" src="${esc(logo)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
      <span class="reccard__title">
        <span class="reccard__name">${esc(title)}</span>
        ${sub ? `<span class="reccard__sub">${esc(sub)}</span>` : ''}
      </span>
      <span class="reccard__tag">${esc(tagText)}</span>
    </div>`;
  }

  function recLine(rank, cat, who, date, val, note, link) {
    return `<div class="rline">
      <span class="rline__rank">${esc(rank)}</span>
      <span class="rline__body">
        ${cat ? `<span class="rline__cat">${esc(cat)}</span>` : ''}
        <span class="rline__who"${link ? ` data-player="${esc(link)}" role="link" tabindex="0" title="Профиль игрока"` : ''}>${esc(who)}${date ? ` <em>${esc(date)}</em>` : ''}</span>
        ${note ? `<span class="rline__note">${esc(note)}</span>` : ''}
      </span>
      <span class="rline__val">${esc(val)}</span>
    </div>`;
  }

  function renderNbaTeamRecords(list) {
    const all = list.slice().sort((a, b) => b.r.length - a.r.length || String(a.n).localeCompare(String(b.n), 'en'));
    const clubs = all.length;
    let totalClubs = clubs;
    try {
      const se = seasonData(S.game, S.season);
      totalClubs = (se ? se.tables : []).filter((t) => t.sec === 'Rosters').length || clubs;
    } catch (e) { /* оставляем как есть */ }

    const cards = all.map((t) => {
      const club = String(t.n).replace(' — Team Records', '');
      const I = {}; t.c.forEach((c, n) => { I[c[0]] = n; });
      const byScope = new Map();
      t.r.forEach((r) => {
        const sc = String(r[I.scope] || 'Game');
        if (!byScope.has(sc)) byScope.set(sc, []);
        byScope.get(sc).push(r);
      });
      const order = ['Game', 'Game Playoffs', 'Season', 'Career'];
      const filled = [...byScope.keys()].sort((a, b) => (order.indexOf(a) + 1 || 9) - (order.indexOf(b) + 1 || 9));
      // внутри типа рекорда категории идут отдельными группами: трёшки, очки, подборы… не в общей куче
      const blocks = filled.map((sc) => {
        const cats = new Map();
        byScope.get(sc).forEach((r) => {
          const cat = String(r[I.category] ?? '');
          if (!cats.has(cat)) cats.set(cat, []);
          cats.get(cat).push(r);
        });
        const catBlocks = [...cats.entries()].map(([cat, rows]) => `<div class="rcat">
            <div class="rcat__t">${esc(cat)}<span class="rcat__n">${rows.length}</span></div>
            ${rows.map((r) => recLine(
              String(r[I.rank] ?? ''), '', String(r[I.player] ?? ''),
              String(r[I.date] ?? ''), fmt(r[I.value]), String(r[I.note] ?? ''), String(r[I.player] ?? ''))).join('')}
          </div>`).join('');
        return `<div class="rblock">
          <div class="rblock__t">${esc(REC_SCOPE_RU[sc] || sc)}</div>
          ${catBlocks}
        </div>`;
      }).join('');
      const missing = order.filter((sc) => !byScope.has(sc)).map((sc) => REC_SCOPE_RU[sc] || sc);
      return `<div class="reccard">
        ${recHead(club, logoFor(club), t.r.length + ' ' + plural(t.r.length, 'рекорд', 'рекорда', 'рекордов'))}
        ${blocks}
        ${missing.length ? `<div class="reccard__empty">Нет данных: ${esc(missing.join(' · '))}</div>` : ''}
      </div>`;
    }).join('');

    app.innerHTML = `
      ${crumbs([...baseCrumbs(), { label: 'NBA — Team Records' }])}
      <div class="pagehead">
        <div>
          <h1>NBA — Team Records</h1>
          <div class="pagehead__sub">Клубные рекорды: отдельная карточка на каждый клуб, внутри — по типам (игра, плей-офф, сезон, карьера). Кто держит рекорд, сколько набрал и когда.</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[S.game]}</span>
            <span class="tag">${clubs} из ${totalClubs} клубов с рекордами</span>
          </div>
        </div>
        <div class="pagehead__actions"><a class="btn" href="#/tables">${icon('table')} Все таблицы</a></div>
      </div>
      <div class="recgrid">${cards}</div>
      <div class="recfoot">Рекорды в источнике заполнены у ${clubs} из ${totalClubs} клубов — у остальных данных нет, поэтому карточек не показываем.</div>`;
  }

  function renderNbaRecords(list) {
    const all = list.slice().sort((a, b) => b.r.length - a.r.length || String(a.n).localeCompare(String(b.n), 'en'));
    const cards = all.map((t) => {
      const I = {}; t.c.forEach((c, n) => { I[c[0]] = n; });
      return `<div class="reccard">
        ${recHead(String(t.n), '', t.r.length + ' ' + plural(t.r.length, 'запись', 'записи', 'записей'), 'Рекорды клубов лиги')}
        <div class="rblock">
          ${t.r.map((r) => recLine(
            String(r[I.rank] ?? ''), String(r[I.club] ?? ''), String(r[I.player] ?? ''),
            String(r[I.date] ?? ''), fmt(r[I.value]), String(r[I.note] ?? ''), String(r[I.player] ?? ''))).join('')}
        </div>
      </div>`;
    }).join('');
    app.innerHTML = `
      ${crumbs([...baseCrumbs(), { label: 'NBA — Records (All-Time)' }])}
      <div class="pagehead">
        <div>
          <h1>NBA — Records (All-Time)</h1>
          <div class="pagehead__sub">Исторические рекорды лиги по категориям. Каждая категория — отдельная карточка: место, игрок, клуб, значение и дата.</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[S.game]}</span>
            <span class="tag">${all.length} категорий</span>
            <span class="tag">${all.reduce((a, t) => a + t.r.length, 0)} записей</span>
          </div>
        </div>
        <div class="pagehead__actions"><a class="btn" href="#/tables">${icon('table')} Все таблицы</a></div>
      </div>
      <div class="recgrid">${cards}</div>`;
  }


  /* ---------------- Гонка за плей-офф ---------------- */
  function renderPlayoffPicture(list) {
    const N = NBA_DATA();
    const confs = ['East', 'West'];
    const cardsFor = (conf) => {
      const name = conf === 'East' ? 'Eastern Conference' : 'Western Conference';
      const rows = list.filter((t) => String(t.n).startsWith(name)).map((t) => t.r)[0] || [];
      const I = {}; (list.find((t) => String(t.n).startsWith(name)) || { c: [] }).c.forEach((c, n) => { I[c[0]] = n; });
      const body = rows.map((r) => {
        const seed = Number(r[I.seed] || 0);
        const team = String(r[I.team] || '');
        const gap = Number(r[I.gap] || 0);
        const zone = seed <= 6 ? 'is-in' : seed <= 10 ? 'is-playin' : 'is-out';
        const logo = logoFor(team);
        return `<div class="prow ${zone}">
          <span class="prow__seed">${seed}</span>
          <span class="prow__team"${nbaTeamId(team) ? ` data-team="${esc(nbaTeamId(team))}" role="link" tabindex="0" title="Профиль клуба"` : ''}>
            ${logo ? `<img class="prow__logo" src="${esc(logo)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
            <span class="prow__name">${esc(team)}</span>
          </span>
          <span class="prow__rec">${esc(r[I.wins])}-${esc(r[I.losses])}</span>
          <span class="prow__pct">${esc(fmt(r[I.winPct]))}%</span>
          <span class="prow__gb">${Number(r[I.gb]) === 0 ? '—' : '-' + fmt(r[I.gb])}</span>
          <span class="prow__gap ${gap >= 0 ? 'is-up' : 'is-down'}">${gap > 0 ? '+' : ''}${fmt(gap)}</span>
          <span class="prow__streak">${esc(r[I.streak] || '')}</span>
        </div>`;
      }).join('');
      return `<div class="pcard">
        <div class="pcard__head"><h2>${name}</h2><span class="hint">${rows.length} клубов</span></div>
        <div class="pcard__cols"><span>#</span><span>Team</span><span>W-L</span><span>WIN %</span><span>GB</span><span>Playoff gap</span><span>Streak</span></div>
        ${body}
      </div>`;
    };
    app.innerHTML = `
      ${crumbs([...baseCrumbs(), { label: 'Playoff Picture' }])}
      <div class="pagehead">
        <div>
          <h1>Playoff Picture</h1>
          <div class="pagehead__sub">Гонка за плей-офф: посев в конференции, отставание от первого места и запас над зоной плей-ин. Считается из турнирных таблиц сезона ${S.season}.</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[S.game]}</span>
            <span class="tag">сезон ${S.season}</span>
            ${quarterTag(S.season)}
            <span class="tag tag--ok">1–6 — плей-офф</span>
            <span class="tag">7–10 — плей-ин</span>
          </div>
        </div>
        <div class="pagehead__actions"><a class="btn btn--sm" href="#/g/${S.game}/${S.season}/${encodeURIComponent('NBA — Title Contenders')}">${icon('trophy')} Претенденты на титул</a></div>
      </div>
      <div class="pgrid">${confs.map(cardsFor).join('')}</div>
      <div class="recfoot">GB — отставание от 1-го места. Playoff gap: для зоны плей-ин (+ запас над 11-м местом), для остальных (− отставание от 10-го).</div>`;
  }

  /* ---------------- Страница клуба NBA ---------------- */
  function renderNbaTeamProfile(name) {
    const tm = (NBA_DATA().teams || {})[name];
    if (!tm) {
      app.innerHTML = `${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Клубы', href: '#/teams' }, { label: 'Не найдено' }])}
        <div class="card"><div class="empty"><strong>Клуб не найден</strong><a class="btn" href="#/teams">← Все клубы</a></div></div>`;
      return;
    }
    const logo = logoFor(name);
    const idxCls = Number(tm.index) >= 72 ? 'is-elite' : Number(tm.index) >= 58 ? 'is-great' : Number(tm.index) >= 42 ? 'is-good' : 'is-low';
    const roster = (tm.roster || []).map((p) => `<div class="rrow ${p.role === 'Starter' ? 'is-start' : ''}">
        <span class="rrow__pos">${esc(p.pos || '—')}</span>
        <span class="rrow__name" data-player="${esc(p.key || nbaPlayerKey(p.name, name) || p.name)}" role="link" tabindex="0" title="Профиль игрока">${esc(p.name)}</span>
        ${p.status ? `<span class="rrow__flag">${esc(p.status)}</span>` : ''}
        <span class="rrow__age">${p.age || ''}</span>
        <span class="rrow__ovr ${Number(p.ovr) >= 90 ? 'is-elite' : Number(p.ovr) >= 85 ? 'is-great' : Number(p.ovr) >= 80 ? 'is-good' : 'is-low'}">${p.ovr || '—'}</span>
      </div>`).join('');
    const recs = (tm.records || []).map((r) => recLine(String(r.rank), String(r.category), String(r.player),
      String(r.date), fmt(r.value), String(r.note), String(r.player))).join('');
    const awards = (tm.awards || []).map((a) => `<div class="kv"><span data-player="${esc(a.name)}" role="link" tabindex="0" title="Профиль игрока">${esc(a.name)}</span>
        <span>${[a.potm ? 'POTM ×' + a.potm : '', a.potw ? 'POTW ×' + a.potw : '', a.rotm ? 'ROTM ×' + a.rotm : ''].filter(Boolean).join(' · ')}</span></div>`).join('');
    const stars = (tm.allStars || []).slice(0, 8).map((a) => `<div class="kv">
        <span data-player="${esc(a.name)}" role="link" tabindex="0" title="Профиль игрока">${esc(a.name)}</span>
        <span>${esc(a.conf)} · ${esc(a.slot)} · #${esc(a.rank)} · ${numRu(a.votes)} голосов</span></div>`).join('');

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: GAME_NAME[S.game], href: urlHome() }, { label: name }])}
      <div class="profilehero">
        <span class="profilehero__crest">${logo ? `<img src="${esc(logo)}" alt="" onerror="this.remove()">` : esc(initials(name))}</span>
        <div class="profilehero__body">
          <h1>${esc(name)}</h1>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${tm.conf === 'East' ? 'Eastern Conference' : 'Western Conference'}</span>
            ${tm.division ? `<span class="tag">${esc(tm.division)}</span>` : ''}
            <span class="tag tag--gold">#${tm.seed} в конференции</span>
            <span class="tag">${tm.wins}-${tm.losses} · ${fmt(tm.winPct)}%</span>
            ${tm.tier ? `<span class="tag">${esc(tm.tier)}</span>` : ''}
          </div>
        </div>
        <div class="profilehero__actions">
          <a class="btn btn--sm" href="#/g/${S.game}/${S.season}/${encodeURIComponent('Playoff Picture')}">${icon('chart')} Гонка</a>
          <a class="btn btn--sm" href="#/g/${S.game}/${S.season}/${encodeURIComponent('Rosters')}">${icon('layers')} Ростеры</a>
        </div>
      </div>

      <div class="grid2">
        <div class="card"><div class="card__head"><span class="card__ic">${icon('chart')}</span><h2>Сезон ${S.season}</h2></div>
          <div class="card__body">
            ${kvRow('Рекорд', `${tm.wins}-${tm.losses} (${fmt(tm.winPct)}%)`)}
            ${kvRow('Очки за игру · пропущено', `${fmt(tm.ppg)} · ${fmt(tm.oppPpg)}`)}
            ${kvRow('Разница очков', (tm.diff > 0 ? '+' : '') + fmt(tm.diff))}
            ${kvRow('Серия', tm.streak || '—')}
            ${kvRow('Отставание от 1-го места', Number(tm.gb) === 0 ? 'лидер конференции' : '-' + fmt(tm.gb))}
            ${kvRow('Запас над зоной плей-ин', (tm.gap > 0 ? '+' : '') + fmt(tm.gap))}
            ${tm.sos ? kvRow('Сила календаря (SOS)', fmt(tm.sos)) : ''}
          </div>
        </div>
        <div class="card"><div class="card__head"><span class="card__ic">${icon('trophy')}</span><h2>Рейтинг силы</h2></div>
          <div class="card__body">
            <div class="kv"><span>Power Index</span><span class="rrow__ovr ${idxCls}">${fmt(tm.index)}</span></div>
            <div class="kv"><span>Тир</span><span>${esc(tm.tier || '—')}</span></div>
            <div class="kv"><span>Место в лиге по индексу</span><span>${tm.leagueRank ? '#' + tm.leagueRank + ' из 30' : '—'}</span></div>
            ${tm.allTime ? kvRow('За всё время', `${tm.allTime.wins}-${tm.allTime.losses} · ${fmt(tm.allTime.winPct)}%`) : ''}
            ${tm.allTime ? kvRow('Очков за всё время', numRu(tm.allTime.totalPoints)) : ''}
            ${tm.cup ? kvRow('NBA Cup', `${esc(tm.cup.group)} · ${tm.cup.wins}-${tm.cup.losses}${tm.cup.status ? ' · ' + esc(tm.cup.status) : ''}`) : ''}
          </div>
        </div>
      </div>

      <div class="grid2" style="margin-top:12px">
        <div class="card"><div class="card__head"><span class="card__ic">${icon('layers')}</span><h2>Состав</h2>
          <span class="hint">${(tm.roster || []).length} игроков · средний OVR ${(tm.roster || []).length ? fmt(Math.round(tm.roster.reduce((a, p) => a + Number(p.ovr || 0), 0) / tm.roster.length * 10) / 10) : '—'}</span></div>
          <div class="card__body card__body--flush">
            <div class="rcard__grp">Starters</div>${roster}
          </div>
        </div>
        <div class="card"><div class="card__head"><span class="card__ic">${icon('medal')}</span><h2>Награды и All-Star</h2></div>
          <div class="card__body">
            ${awards || '<p class="hint" style="margin:0">Наград месяца у игроков клуба нет.</p>'}
            ${stars ? `<div class="divider"></div><div class="rcard__grp" style="padding-left:0">All-Star голосование</div>${stars}` : ''}
          </div>
        </div>
      </div>

      ${recs ? `<div class="reccard" style="margin-top:12px">
        ${recHead(name + ' — рекорды клуба', '', (tm.records || []).length + ' ' + plural((tm.records || []).length, 'рекорд', 'рекорда', 'рекордов'), 'Франшизные рекорды из источника')}
        <div class="rblock">${recs}</div>
      </div>` : ''}`;
  }

  /* ---------------- Страница игрока NBA ---------------- */
  function renderNbaPlayerProfile(name) {
    const PP = NBA_DATA().players || {};
    const p = PP[pidOf(name)] || PP[name];
    if (!p) {
      app.innerHTML = `${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Игроки', href: '#/players' }, { label: 'Не найдено' }])}
        <div class="card"><div class="empty"><strong>Игрок не найден</strong><a class="btn" href="#/players">← Все игроки</a></div></div>`;
      return;
    }
    const face = photoOf(p.name);
    const st = p.stats || {};
    const aw = p.awards || {};
    const g40 = p.games40 || [];
    const tds = p.tds || [];
    const recs = p.records || [];
    const avg = g40.length ? Math.round(g40.reduce((a, g) => a + Number(g.points || 0), 0) / g40.length * 10) / 10 : 0;

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: GAME_NAME[S.game], href: urlHome() }, { label: p.name }])}
      <div class="profilehero">
        <span class="profilehero__face">${face ? `<img src="${esc(face)}" alt="" onerror="this.remove()">` : esc(initials(p.name))}</span>
        <div class="profilehero__body">
          <h1>${esc(p.name)}</h1>
          <div class="pagehead__meta">
            ${p.team ? `<span class="tag tag--accent"${nbaTeamId(p.team) ? ` data-team="${esc(nbaTeamId(p.team))}" role="link" tabindex="0" title="Профиль клуба"` : ''}>${esc(p.team)}</span>` : ''}
            ${p.pos ? `<span class="tag">${esc(p.pos)}</span>` : ''}
            ${p.age ? `<span class="tag">${p.age} лет</span>` : ''}
            ${p.ovr ? `<span class="tag tag--gold">OVR ${p.ovr}</span>` : ''}
            ${p.role ? `<span class="tag">${esc(p.role)}</span>` : ''}
            ${p.allStar ? `<span class="tag tag--gold">All-Star · ${esc(p.allStar)}</span>` : ''}
            ${p.status ? `<span class="tag" style="color:#f87171">${esc(p.status)}</span>` : ''}
          </div>
        </div>
        <div class="profilehero__actions">
          ${p.team && nbaTeamId(p.team) ? `<a class="btn btn--sm" href="${nbaUrlTeam(p.team)}">${icon('users')} Клуб</a>` : ''}
        </div>
      </div>

      <div class="grid2">
        <div class="card"><div class="card__head"><span class="card__ic">${icon('chart')}</span><h2>Статистика сезона ${S.season}</h2></div>
          <div class="card__body">
            ${st.ppg !== undefined ? kvRow('Очки (PPG)', fmt(st.ppg)) : ''}
            ${st.rpg !== undefined ? kvRow('Подборы (RPG)', fmt(st.rpg)) : ''}
            ${st.apg !== undefined ? kvRow('Передачи (APG)', fmt(st.apg)) : ''}
            ${st.spg !== undefined ? kvRow('Перехваты (SPG)', fmt(st.spg)) : ''}
            ${st.bpg !== undefined ? kvRow('Блоки (BPG)', fmt(st.bpg)) : ''}
            ${!Object.keys(st).length ? '<p class="hint" style="margin:0">Развёрнутой статистики в источнике нет — только данные состава.</p>' : ''}
            ${p.contract ? `<div class="divider"></div>${kvRow('Контракт', p.contract)}` : ''}
          </div>
        </div>
        <div class="card"><div class="card__head"><span class="card__ic">${icon('medal')}</span><h2>Награды и All-Star</h2></div>
          <div class="card__body">
            ${aw.potm ? kvRow('Player of the Month', '×' + aw.potm) : ''}
            ${aw.potw ? kvRow('Player of the Week', '×' + aw.potw) : ''}
            ${aw.rotm ? kvRow('Rookie of the Month', '×' + aw.rotm) : ''}
            ${p.asg ? kvRow('All-Star голосование', `${p.asg.conf} · ${p.asg.slot} · #${p.asg.rank} · ${numRu(p.asg.votes)} голосов`) : ''}
            ${!aw.potm && !aw.potw && !aw.rotm && !p.asg ? '<p class="hint" style="margin:0">Наград и голосов в источнике нет.</p>' : ''}
            ${g40.length ? kvRow('Игр с 40+ очками', g40.length) : ''}
            ${tds.length ? kvRow('Трипл-даблов', tds.length) : ''}
          </div>
        </div>
      </div>

      ${g40.length ? `<div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('chart')}</span><h2>Матчи с 40+ очками</h2>
        <span class="hint">${g40.length} ${plural(g40.length, 'игра', 'игры', 'игр')} · в среднем ${fmt(avg)} очка</span></div>
        <div class="card__body card__body--flush"><div class="tablewrap"><table class="ptable">
          <thead><tr><th>Дата</th><th>Соперник</th><th>Счёт</th><th class="num">Очки</th><th>OT</th></tr></thead>
          <tbody>${g40.map((g) => `<tr><td>${esc(g.date)}</td><td>${esc(g.vs)}</td><td>${esc(g.score)}</td><td class="num"><b>${esc(g.points)}</b></td><td>${esc(g.ot || '')}</td></tr>`).join('')}</tbody>
        </table></div></div></div>` : ''}

      ${tds.length ? `<div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('layers')}</span><h2>Трипл-даблы</h2></div>
        <div class="card__body card__body--flush"><div class="tablewrap"><table class="ptable">
          <thead><tr><th>Дата</th><th>Соперник</th><th>Линия PTS-REB-AST</th></tr></thead>
          <tbody>${tds.map((t) => `<tr><td>${esc(t.date)}</td><td>${esc(t.vs)}</td><td><b>${esc(t.line)}</b></td></tr>`).join('')}</tbody>
        </table></div></div></div>` : ''}

      ${recs.length ? `<div class="reccard" style="margin-top:12px">
        ${recHead('Рекорды клуба', '', recs.length + ' ' + plural(recs.length, 'запись', 'записи', 'записей'), p.team)}
        <div class="rblock">${recs.map((r) => recLine('', String(r.category), String(r.club), String(r.date), fmt(r.value), '', '')).join('')}</div>
      </div>` : ''}`;
  }


  /* ---------------- Претенденты на титул ---------------- */
  function renderTitleContenders(list) {
    const t = list && list[0];
    if (!t) {
      app.innerHTML = `${crumbs([...baseCrumbs(), { label: 'NBA — Title Contenders' }])}
        <div class="card"><div class="empty"><strong>Нет данных</strong></div></div>`;
      return;
    }
    const I = {}; t.c.forEach((c, n) => { I[c[0]] = n; });
    const rows = t.r.map((r) => ({
      rank: r[I.rank], team: String(r[I.team]), tier: String(r[I.tier] || ''), seed: r[I.seed],
      wins: r[I.wins], losses: r[I.losses], pct: r[I.winPct], diff: r[I.diff], sos: r[I.sos], index: Number(r[I.index] || 0),
    }));
    const tiers = ['Contender', 'Dark horse', 'Playoff team', 'Play-in', 'Rebuild'];
    const color = (tier) => (tier === 'Contender' ? '#f5c451' : tier === 'Dark horse' ? '#34d399'
      : tier === 'Playoff team' ? '#60a5fa' : tier === 'Play-in' ? '#a78bfa' : '#8b93a7');
    const blocks = tiers.map((tier) => {
      const items = rows.filter((r) => r.tier === tier);
      if (!items.length) return '';
      return `<div class="reccard">
        ${recHead(tier, '', items.length + ' ' + plural(items.length, 'клуб', 'клуба', 'клубов'), 'Индекс силы: 55% побед + 30% разницы очков + 15% силы календаря')}
        <div class="rblock">${items.map((r) => `<div class="tcline">
          <span class="tcline__rank">${r.rank}</span>
          <span class="tcline__team"${nbaTeamId(r.team) ? ` data-team="${esc(nbaTeamId(r.team))}" role="link" tabindex="0" title="Профиль клуба"` : ''}>
            ${logoFor(r.team) ? `<img class="prow__logo" src="${esc(logoFor(r.team))}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
            ${esc(r.team)}
          </span>
          <span class="tcline__rec">${esc(r.wins)}-${esc(r.losses)} · ${esc(fmt(r.pct))}%</span>
          <span class="tcline__diff ${Number(r.diff) >= 0 ? 'is-up' : 'is-down'}">${Number(r.diff) > 0 ? '+' : ''}${esc(fmt(r.diff))}</span>
          <span class="tcline__bar"><i style="width:${Math.max(3, Math.round(r.index))}%;background:${color(r.tier)}"></i></span>
          <span class="tcline__idx">${esc(fmt(r.index))}</span>
        </div>`).join('')}</div>
      </div>`;
    }).join('');

    app.innerHTML = `
      ${crumbs([...baseCrumbs(), { label: 'NBA — Title Contenders' }])}
      <div class="pagehead">
        <div>
          <h1>Претенденты на титул</h1>
          <div class="pagehead__sub">Рейтинг силы клубов сезона ${S.season}: процент побед, разница очков за игру и сила календаря. Клубы разложены по тирам — от главных претендентов до перестройки.</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[S.game]}</span>
            <span class="tag">сезон ${S.season}</span>
            ${quarterTag(S.season)}
            <span class="tag">${rows.length} клубов</span>
            <a class="tag" href="#/analytics">Графики ${icon('chevR')}</a>
          </div>
        </div>
        <div class="pagehead__actions"><a class="btn btn--sm" href="#/g/${S.game}/${S.season}/${encodeURIComponent('Playoff Picture')}">${icon('chart')} Гонка за плей-офф</a></div>
      </div>
      <div class="recgrid">${blocks}</div>`;
  }


  /* ---------------- Звёздный уик-энд NBA ---------------- */
  function renderNbaAllStar(list) {
    const byName = {};
    list.forEach((t) => { byName[String(t.n)] = t; });
    const get = (n) => byName[n] || null;
    const col = (t, k) => (t ? t.c.findIndex((c) => c[0] === k) : -1);
    const rowOf = (t, r) => {
      const o = {};
      if (!t) return o;
      t.c.forEach((c, n) => { o[c[0]] = r[n]; });
      return o;
    };

    const tour = get('ASG — Mini-Tournament Results');
    const stand = get('ASG — Team Standings');
    const finW = get('ASG — Final Box Score — Team World');
    const finU = get('ASG — Final Box Score — Team USA');
    const rsGame = get('ASG — Rising Stars — Game');
    const rsU = get('ASG — Rising Stars — Team USA Box Score');
    const rsW = get('ASG — Rising Stars — Team World Box Score');
    const rsStats = get('ASG — Weekend Team Stats');
    const three = get('ASG — 3-Point Contest');
    const dunk = get('ASG — Slam Dunk Contest');
    const rosters = [get('ASG — Team USA Roster'), get('ASG — Team World Roster'), get('ASG — Team Stars Roster')].filter(Boolean);

    const boxRow = (t, r) => {
      const o = rowOf(t, r);
      const isDnp = String(o.player) === '—';
      if (isDnp) return `<div class="asg-dnp">${esc(o.note)}</div>`;
      return `<div class="asg-row">
        <span class="asg-row__name"${nbaPlayerKey(o.player) ? ` data-player="${esc(nbaPlayerKey(o.player))}" role="link" tabindex="0" title="Профиль игрока"` : ''}>${esc(o.player)}</span>
        <span class="asg-row__pts">${o.points === '' ? '—' : esc(o.points)}</span>
        <span class="asg-row__st">${[o.rebounds !== '' && o.rebounds !== undefined ? o.rebounds + ' REB' : '', o.assists !== '' && o.assists !== undefined ? o.assists + ' AST' : '', o.blocks !== '' && o.blocks !== undefined ? o.blocks + ' BLK' : '', o.steals !== '' && o.steals !== undefined ? o.steals + ' STL' : ''].filter(Boolean).join(' · ') || '—'}</span>
        <span class="asg-row__fg">${esc(o.fg || '')}${o.three ? ' · ' + esc(o.three) : ''}${o.note ? ' · ' + esc(o.note) : ''}</span>
      </div>`;
    };

    const boxTable = (t) => (t ? t.r.map((r) => boxRow(t, r)).join('') : '');

    const gameRow = (t, r) => {
      const o = rowOf(t, r);
      const w = Number(o.score1) > Number(o.score2);
      return `<div class="asg-game">
        <span class="asg-game__round">${esc(o.game)}</span>
        <span class="asg-game__t ${w ? 'is-win' : ''}">${esc(o.team1)}</span>
        <span class="asg-game__sc">${esc(o.score1)}:${esc(o.score2)}${o.overtime ? ' <em>' + esc(o.overtime) + '</em>' : ''}</span>
        <span class="asg-game__t ${!w ? 'is-win' : ''}">${esc(o.team2)}</span>
        ${o.note ? `<span class="asg-game__note">${esc(o.note)}</span>` : ''}
      </div>`;
    };

    const standRow = (t, r) => {
      const o = rowOf(t, r);
      return `<span class="asg-chip"><b>${esc(o.team)}</b> ${o.wins}-${o.losses} <em>${o.pointsFor}:${o.pointsAgainst}</em></span>`;
    };

    const rosterCard = (t) => {
      const o0 = t.r[0] || [];
      return `<div class="asg-roster">
        <div class="asg-roster__head">${esc(String(t.n).replace('ASG — ', '').replace(' Roster', ''))}<span>${t.r.length}</span></div>
        ${t.r.map((r) => { const o = rowOf(t, r); return `<div class="asg-rrow">
          <span class="asg-rrow__pos">${esc(o.position || '')}</span>
          <span class="asg-rrow__name"${nbaPlayerKey(o.player) ? ` data-player="${esc(nbaPlayerKey(o.player))}" role="link" tabindex="0" title="Профиль игрока"` : ''}>${esc(o.player)}</span>
          <span class="asg-rrow__team">${esc(o.team || '')}</span>
          ${o.ovr ? `<span class="asg-rrow__ovr">${esc(o.ovr)}</span>` : ''}
        </div>`; }).join('')}
      </div>`;
    };

    const rs = rsGame ? rowOf(rsGame, rsGame.r[0]) : null;

    app.innerHTML = `
      ${crumbs([...baseCrumbs(), { label: 'All-Star Game' }])}
      <div class="pagehead">
        <div>
          <h1>All-Star Game</h1>
          <div class="pagehead__sub">Звёздный уик-энд 18–20 февраля 2028: матч восходящих звёзд, мини-турнир Матча всех звёзд (Team USA · Team World · Team Stars) и конкурсы.</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[S.game]}</span>
            <span class="tag">сезон ${S.season}</span>
            ${quarterTag(S.season)}
            <span class="tag">18–20 Feb 2028</span>
          </div>
        </div>
        <div class="pagehead__actions"><a class="btn btn--sm" href="#/tables">${icon('table')} Все таблицы</a></div>
      </div>

      <div class="grid2">
        <div class="reccard">
          ${recHead('Матч всех звёзд · мини-турнир', '', '20 Feb 2028', 'Четыре матча по одной четверти')}
          <div class="rblock">${tour ? tour.r.map((r) => gameRow(tour, r)).join('') : ''}</div>
          <div class="asg-chips">${stand ? stand.r.map((r) => standRow(stand, r)).join('') : ''}</div>
        </div>
        <div class="reccard">
          ${recHead('Матч восходящих звёзд', '', rs ? `${rs.score1}:${rs.score2}` : '18 Feb 2028', rs ? `${rs.team1} — ${rs.team2}` : '')}
          <div class="rblock">
            ${rs ? `<div class="asg-quarters">${esc(rs.quarters)}<em>${esc(rs.note || '')}</em></div>` : ''}
            ${rsStats ? rsStats.r.map((r) => { const o = rowOf(rsStats, r); return `<div class="asg-stat"><span>${esc(o.category)}</span><b>${esc(o.teamUSA)}</b><b>${esc(o.teamWorld)}</b></div>`; }).join('') : ''}
          </div>
        </div>
      </div>

      <div class="grid2" style="margin-top:12px">
        <div class="reccard">
          ${recHead('Финал · Team World', '', finW ? finW.r.reduce((a, r) => a + Number(rowOf(finW, r).points || 0), 0) + ' PTS' : '', '33:31 против Team USA')}
          <div class="rblock">${boxTable(finW)}</div>
        </div>
        <div class="reccard">
          ${recHead('Финал · Team USA', '', finU ? finU.r.reduce((a, r) => a + Number(rowOf(finU, r).points || 0), 0) + ' PTS' : '', '31 очко в финале')}
          <div class="rblock">${boxTable(finU)}</div>
        </div>
      </div>

      <div class="grid2" style="margin-top:12px">
        <div class="reccard">
          ${recHead('Восходящие звёзды · Team USA', '', rsU ? rsU.r.length + ' игроков' : '', '110:106 против Team World')}
          <div class="rblock">${boxTable(rsU)}</div>
        </div>
        <div class="reccard">
          ${recHead('Восходящие звёзды · Team World', '', rsW ? rsW.r.length + ' игроков' : '', 'Лидеры матча 18 февраля')}
          <div class="rblock">${boxTable(rsW)}</div>
        </div>
      </div>

      <div class="secgrouphead">Составы Матча всех звёзд<span class="secgrouphead__n">${rosters.reduce((a, t) => a + t.r.length, 0)}</span></div>
      <div class="asg-rosters">${rosters.map(rosterCard).join('')}</div>

      <div class="grid2" style="margin-top:12px">
        <div class="reccard">
          ${recHead('Конкурс трёхочковых', '', 'Winner: B. Miller', 'Участники и их сезонный процент')}
          <div class="rblock">${three ? three.r.map((r) => { const o = rowOf(three, r); return `<div class="asg-row">
            <span class="asg-row__name"${nbaPlayerKey(o.player) ? ` data-player="${esc(nbaPlayerKey(o.player))}" role="link" tabindex="0" title="Профиль игрока"` : ''}>${esc(o.player)}${o.result ? ` <em class="asg-win">${esc(o.result)}</em>` : ''}</span>
            <span class="asg-row__pts">${esc(o.seasonThreePct)}</span>
            <span class="asg-row__st">${esc(o.team)}</span></div>`; }).join('') : ''}</div>
        </div>
        <div class="reccard">
          ${recHead('Слэм-данк контест', '', 'Winner: K. Sanders', 'Участники')}
          <div class="rblock">${dunk ? dunk.r.map((r) => { const o = rowOf(dunk, r); return `<div class="asg-row">
            <span class="asg-row__name"${nbaPlayerKey(o.player) ? ` data-player="${esc(nbaPlayerKey(o.player))}" role="link" tabindex="0" title="Профиль игрока"` : ''}>${esc(o.player)}${o.result ? ` <em class="asg-win">${esc(o.result)}</em>` : ''}</span>
            <span class="asg-row__st">${esc(o.team)}</span></div>`; }).join('') : ''}</div>
        </div>
      </div>`;
  }

  /* ---------------- СЕТКА ПЛЕЙ-ОФФ (NBA): визуальная, вместо таблицы ---------------- */
  const BRACKET_ROUND_ORDER = ['First Round', 'Quarterfinals', 'Conference Semifinals', 'Semifinals',
    'Conference Finals', 'Final', 'NBA Finals'];

  const isBracketTable = (t) => {
    if (!t || t.g !== 'nba2k27' || !t.c) return false;
    const k = t.c.map((c) => c[0]);
    return k.includes('round') && k.includes('team1') && k.includes('team2');
  };

  function bracketCard(t) {
    const col = (key) => t.c.findIndex((c) => c[0] === key);
    const I = {
      round: col('round'), conf: col('conference'), t1: col('team1'), t2: col('team2'),
      s1: col('seed1'), s2: col('seed2'), win: col('winner'), ss: col('seriesScore'),
      sc1: col('score1'), sc2: col('score2'), type: col('winType'), note: col('note'),
    };
    const gs = [1, 2, 3, 4, 5, 6, 7].map((n) => col('g' + n));
    const get = (r, i) => (i >= 0 && r[i] !== undefined && r[i] !== null ? r[i] : '');
    const clean = (v) => String(v == null ? '' : v).replace(/[\u{1F000}-\u{1FAFF}\u{FE0F}\u{200D}\u{20E3}]/gu, '').trim();

    const rowOf = (r) => ({
      round: clean(get(r, I.round)),
      conf: (clean(get(r, I.conf)) === '—' || clean(get(r, I.conf)) === '-' ? '' : clean(get(r, I.conf))),
      t1: clean(get(r, I.t1)), t2: clean(get(r, I.t2)),
      seed1: get(r, I.s1), seed2: get(r, I.s2),
      win: clean(get(r, I.win)),
      ss: clean(get(r, I.ss)),
      sc1: get(r, I.sc1), sc2: get(r, I.sc2),
      type: clean(get(r, I.type)),
      note: clean(get(r, I.note)),
      games: gs.map((i) => clean(get(r, i))).filter(Boolean),
    });
    const rows = t.r.map(rowOf);
    const hasTeams = rows.some((x) => x.t1 || x.t2);
    const sortRounds = (a, b) => {
      const ia = BRACKET_ROUND_ORDER.indexOf(a), ib = BRACKET_ROUND_ORDER.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    };

    const scoreLine = (x) => {
      const m = /^(\d+)\s*[-–:]\s*(\d+)$/.exec(x.ss);
      if (m) return { w1: m[1], w2: m[2], text: 'Series ' + m[1] + '–' + m[2] };
      const parts = [];
      if (x.type && !/regulation|ot/i.test(x.type)) parts.push(x.type);
      if (x.games.length) parts.push('Games: ' + x.games.join(' · '));
      if (/regulation|ot/i.test(x.type)) parts.unshift(x.type);
      return { w1: '', w2: '', text: parts.join(' · ') };
    };

    const teamLine = (name, seed, wins, isWin) => {
      const src = name ? logoFor(name) : '';
      const logo = src
        ? `<img class="nbr__logo" src="${esc(src)}" alt="" loading="lazy" decoding="async" onerror="this.style.visibility='hidden'">`
        : '<span class="nbr__logo nbr__logo--ph"></span>';
      return `<div class="nbr__team ${isWin ? 'is-win' : ''} ${name ? '' : 'is-tbd'}">
        <span class="nbr__seed">${seed ? esc(String(seed)) : '·'}</span>
        ${logo}
        <span class="nbr__name">${name ? esc(teamDisplay(name)) : 'TBD'}</span>
        <span class="nbr__w">${wins ? esc(String(wins)) : ''}</span>
      </div>`;
    };

    const seriesCard = (x, isFinal) => {
      const sc = scoreLine(x);
      const win1 = x.win && x.t1 && x.win === x.t1;
      const win2 = x.win && x.t2 && x.win === x.t2;
      const meta = [sc.text, x.note && x.note.length < 90 ? x.note : ''].filter(Boolean).join(' · ');
      return `<div class="nbr__series ${isFinal ? 'is-final' : ''} ${(x.t1 || x.t2) ? '' : 'is-empty'}">
        ${teamLine(x.t1, x.seed1, sc.w1, win1)}
        ${teamLine(x.t2, x.seed2, sc.w2, win2)}
        ${meta ? `<div class="nbr__meta">${esc(meta)}</div>` : ''}
      </div>`;
    };

    const roundBlock = (title, list, isFinal) => `<div class="nbr__round">
      <div class="nbr__rlabel">${esc(title)}</div>
      ${list.map((x) => seriesCard(x, isFinal)).join('')}
    </div>`;

    const confs = I.conf >= 0 ? [...new Set(rows.map((x) => x.conf).filter(Boolean))] : [];
    let body = '';

    if (confs.length) {
      const finals = rows.filter((x) => !x.conf);
      const confRounds = [...new Set(rows.filter((x) => x.conf).map((x) => x.round))].sort(sortRounds);
      body = confs.map((conf) => `<div class="nbr__conf">
        <div class="nbr__ctitle">${esc(conf === 'East' ? 'Eastern Conference' : conf === 'West' ? 'Western Conference' : conf)}</div>
        <div class="nbr__flow" style="--cols:${confRounds.length}">
          ${confRounds.map((rd) => roundBlock(rd, rows.filter((x) => x.conf === conf && x.round === rd))).join('')}
        </div>
      </div>`).join('');
      if (finals.length) {
        body += `<div class="nbr__conf nbr__conf--final">
          ${roundBlock('NBA Finals', finals, true)}
        </div>`;
      }
    } else {
      const rounds = [...new Set(rows.map((x) => x.round))].sort(sortRounds);
      body = `<div class="nbr__flow" style="--cols:${rounds.length}">
        ${rounds.map((rd) => roundBlock(rd, rows.filter((x) => x.round === rd), /final/i.test(rd))).join('')}
      </div>`;
    }

    return `<div class="tcard tcard--bracket">
      <div class="tcard__head">
        <span class="tcard__ic">${icon('trophy')}</span>
        <span class="tcard__name">${esc(viewName(t))}</span>
        <span class="tcard__rows">${rows.length ? rows.length + ' ' + plural(rows.length, 'серия', 'серии', 'серий') : 'нет данных'}</span>
      </div>
      <div class="nbr">
        ${hasTeams ? '' : `<div class="nbr__hint">${icon('calendar')} Сетка заполнится автоматически, когда определится посев — сейчас в источнике только слоты раундов.</div>`}
        ${body}
      </div>
    </div>`;
  }

  function tcard(t) {
    if (isBracketTable(t)) return bracketCard(t);
    const rows = t.r.length;
    const cols = t.c.map((c, i) => ({ c, i }));
    const showCols = cols;                       // все колонки — ничего не скрываем
    const previewRows = t.r.slice(0, 400);       // и все строки: ничего не прячем за «Открыть»
    const preview = rows
      ? `<div class="tcard__preview"><table><thead><tr>${showCols.map(({ c }) => `<th class="${c[2] === 'n' ? 'num' : ''}">${esc(labelOf(c))}</th>`).join('')}</tr></thead>
          <tbody>${previewRows.map((r, ri) => `<tr class="${ri >= CARD_ROWS ? 'tcard__row--more' : ''}">${showCols.map(({ c, i }) => {
            const v = r[i];
            const dim = v === null || v === undefined || v === '' ? ' dim' : '';
            return `<td class="${c[2] === 'n' ? 'num' : ''}${dim}">${cellHTML(c, v)}</td>`;
          }).join('')}</tr>`).join('')}</tbody></table></div>`
      : '';
    return `<div class="tcard ${rows ? '' : 'tcard--empty'}${cols.length > 7 ? ' tcard--wide' : ''}">
      <div class="tcard__head">
        <span class="tcard__ic">${icon(rows ? 'table' : 'minus')}</span>
        <span class="tcard__name">${esc(viewName(t))}</span>
        <span class="tcard__rows">${rows ? rows + ' ' + plural(rows, 'строка', 'строки', 'строк') : 'нет данных'}</span>
      </div>
      ${preview}
      <div class="tcard__foot">
        <span>${TYPE_LABEL[t.ty] || t.ty}${t.u ? ' · ' + t.u : ''}<span class="tcard__scroll"> · ↔ прокрутите</span></span>
        ${rows > CARD_ROWS ? `<button class="tcard__expand" type="button" data-full="Все ${rows} ${plural(rows, 'строка', 'строки', 'строк')}">Все ${rows} ${plural(rows, 'строка', 'строки', 'строк')}</button>` : ''}
        <a class="tcard__open" href="${urlTable(t.i)}">Открыть →</a>
      </div>
    </div>`;
  }

  /* ---------------- НОВОСТИ ---------------- */
  function newsTables(g = S.game, s = S.season) {
    return [
      ...tablesIn(g, s, 'Новости'),
      ...tablesIn(g, s, 'NBA — News'),
      ...tablesIn(g, s, 'NBA — Новости'),
      ...tablesIn(g, s, 'Новости (все сезоны)'),
      ...tablesIn(g, s, 'NBA — News (all seasons)'),
      ...tablesIn(g, s, 'NBA — Новости (все сезоны)'),
    ].filter((t) => t.r.length);
  }

  function articlesFor(g = S.game, s = S.season) {
    if (!window.SSNews) return [];
    return newsTables(g, s).flatMap((t) => window.SSNews.articlesOf(t));
  }

  // Самый свежий сезон того же раздела — для фолбэка, когда в текущем сезоне материалов нет
  function newestSectionTable(g, match) {
    const seasons = (S.data.seasons || []).slice().sort((a, b) => b - a);
    for (const s of seasons) {
      const t = (seasonData(g, s)?.tables || []).filter(match).filter((x) => x.r.length)[0];
      if (t) return t;
    }
    return null;
  }
  const isNewsSec = (t) => !!window.SSNews && window.SSNews.NEWS_SEC.test(t.sec || '');
  const isBestSec = (t) => BEST_SEC.test(t.sec || '');

  // Разделы, которые по смыслу не привязаны к одному сезону («за всю историю»)
  const CROSS_SEASON_SEC = /Историч|История|Зал славы|Рекорд|все сезоны|Historical|History|Hall of Fame|Record|All-Time|all seasons/i;
  const COMMON_SEC_RE = /Историч|История|Зал славы|Рекорд|все сезоны|League History|Hall of Fame|Historical|History|Record|All-Time|all seasons/i;

  // Итоги и рейтинги игры: берём самый свежий сезон, в котором раздел заполнен
  function commonSections(g = S.game) {
    const out = [];
    const seen = new Set();
    const seasons = (S.data.seasons || []).slice().sort((a, b) => b - a);
    for (const s of seasons) {
      const se = seasonData(g, s);
      if (!se) continue;
      se.sectionList.forEach((sec) => {
        if (!sec.rows || !COMMON_SEC_RE.test(sec.name) || seen.has(sec.name)) return;
        seen.add(sec.name);
        out.push({ name: sec.name, season: s, rows: sec.rows, tables: (sec.tables || []).filter((t) => t.r.length) });
      });
    }
    return out;
  }

  // Общие страницы, которые вообще не привязаны к сезону
  function commonBoards(g = S.game) {
    // клипы голов/сейвов, обзоры и церемония наград — только для футбола (EA FC 27)
    const football = g === 'fc27' ? [
      { href: '#/awards', ic: 'crown', title: 'Церемония наград', sub: 'Итоги и призы сезонов' },
      { href: '#/goals', ic: 'play', title: 'Голы в видео', sub: (S.data.goals || []).length + ' клипов' },
      { href: '#/chances', ic: 'chart', title: 'Опасные моменты', sub: (S.data.chances || []).length + ' клипов' },
      { href: '#/reviews', ic: 'ball', title: 'Обзоры матчей в видео', sub: (S.data.reviews || []).length + ' матчей' },
    ] : [];
    return [
      ...football,
      { href: '#/countries', ic: 'flag', title: 'Страны и чемпионаты', sub: 'Все лиги проекта' },
      { href: '#/tables', ic: 'table', title: 'Каталог всех таблиц', sub: S.data.stats.tables + ' таблиц проекта' },
      { href: '#/data', ic: 'db', title: 'Открытые данные', sub: 'JSON и CSV без регистрации' },
    ];
  }


  // «Итоги и рейтинги»: раскладываем разделы по смысловым блокам
  const COMMON_GROUPS = [
    { title: 'Рекорды и история', re: /Record|History|Рекорд|Истори/i },
    { title: 'Игроки', re: /Player|Stat Leaders|Awards Leaders|Triple|40\+|Scoring Champions|Leader/i },
    { title: 'Команды и турнир', re: /Standings|Team|Division|Schedule|Scoring|Conference|Cup|Tournament/i },
  ];
  function groupCommonSections(secs) {
    const groups = new Map();
    secs.forEach((sec) => {
      const grp = COMMON_GROUPS.find((g) => g.re.test(sec.name));
      const title = grp ? grp.title : 'Прочее';
      if (!groups.has(title)) groups.set(title, []);
      groups.get(title).push(sec);
    });
    const order = [...COMMON_GROUPS.map((g) => g.title), 'Прочее'];
    return order.filter((t) => groups.has(t)).map((t) => ({ title: t, items: groups.get(t) }));
  }

  function renderCommon() {
    const g = S.game;
    const secs = commonSections(g);
    const boards = commonBoards(g);
    const seasonNow = defaultSeason(g);
    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Итоги и рейтинги' }])}
      <div class="pagehead">
        <div>
          <h1>Итоги и рейтинги</h1>
          <div class="pagehead__sub">Всё, что не относится к одному сезону: история турнира, зал славы, материалы «за все сезоны» и общие справочники. Эти таблицы одинаковы для любого сезона — поэтому они выше сезонов, а не внутри них.</div>
          <div class="pagehead__meta">
            ${GAME_IDS.map((id) => `<a class="tag ${id === g ? 'tag--accent' : ''}" href="#/common?g=${id}" data-cgame="${id}">${GAME_NAME[id]}</a>`).join('')}
            <span class="tag">${secs.length} ${plural(secs.length, 'раздел', 'раздела', 'разделов')}</span>
          </div>
        </div>
        <div class="pagehead__actions">
          <a class="btn" href="${urlHome(g, seasonNow)}">${icon('chevR')} К сезону ${seasonNow}</a>
        </div>
      </div>

      <div class="boardgrid">
        ${boards.map((b) => `<a class="boardcard" href="${b.href}">
          <span class="boardcard__ic">${icon(b.ic)}</span>
          <span class="boardcard__t">${esc(b.title)}</span>
          <span class="boardcard__s">${esc(b.sub)}</span>
        </a>`).join('')}
      </div>

      ${secs.length ? groupCommonSections(secs).map((grp) => `<div class="secgrouphead">${esc(grp.title)}<span class="secgrouphead__n">${grp.items.length}</span></div>` + grp.items.map((sec) => `<section class="panel">
        <div class="panel__head">
          <h2>${icon('layers')} ${esc(sec.name)}</h2>
          <span class="hint">${sec.tables.length} ${plural(sec.tables.length, 'таблица', 'таблицы', 'таблиц')} · ${sec.rows.toLocaleString('ru-RU')} ${plural(sec.rows, 'строка', 'строки', 'строк')}</span>
          <a class="btn btn--sm" href="#/g/${g}/${sec.season}/${encodeURIComponent(sec.name)}">Открыть раздел ${icon('chevR')}</a>
        </div>
        <div class="linklist">
          ${sec.tables.map((t) => `<a class="linklist__item" href="${urlTable(t.i)}">
            <span class="linklist__t">${esc(viewName(t))}</span>
            <span class="linklist__n">${t.r.length} ${plural(t.r.length, 'строка', 'строки', 'строк')}</span>
          </a>`).join('')}
        </div>
      </section>`).join('')).join('') : `<div class="card"><div class="empty"><strong>Общих таблиц для ${GAME_NAME[g]} пока нет</strong>
        <span class="hint">Выберите другую игру или откройте каталог таблиц.</span>
        <a class="btn" href="#/tables">${icon('table')} Все таблицы</a></div></div>`}
    `;
    $$('[data-cgame]').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      const id = a.dataset.cgame;
      S.game = id;
      S.season = defaultSeason(id);
      renderCommon();
      renderSidebar();
      history.replaceState(null, '', '#/common?g=' + id);
    }));
  }

  function seasonWithSection(name, g = S.game) {
    const seasons = (S.data.seasons || []).slice().sort((a, b) => b - a);
    for (const s of seasons) {
      const sec = seasonData(g, s)?.sections.get(name);
      if (sec && sec.rows > 0) return s;
    }
    return null;
  }

  function noticeHTML(text, sec, g, s) {
    return `<div class="notice"><span class="notice__text">${text}</span>
      <a class="btn btn--sm" href="#/g/${g}/${s}/${encodeURIComponent(sec)}">Открыть сезон ${s} →</a></div>`;
  }

  // все новостные таблицы раздела в текущем сезоне (в data.json свежие — выше)
  function newsPool(sec, g = S.game, s = S.season) {
    const own = S.data.tables.filter((x) => x.g === g && Number(x.s) === Number(s)
      && x.sec === sec && isNewsSec(x) && window.SSNews.articlesOf(x).length);
    // материалы «за всю историю» показываем в ленте любого сезона
    if (/\(все сезоны\)/i.test(sec || '')) return own;
    const seen = new Set(own.map((x) => x.i));
    const cross = S.data.tables.filter((x) => x.g === g && /^Новости \(все сезоны\)$/i.test(x.sec || '')
      && isNewsSec(x) && !seen.has(x.i) && window.SSNews.articlesOf(x).length);
    return own.concat(cross);
  }
  // сливаем статьи из всех таблиц раздела: сортировка по туру, затем по «свежести» таблицы
  function mergedArticles(pool, sec) {
    const roundOf = (a) => {
      const m = String((a && (a.stage || a.title)) || '').match(/(\d+)\s*-?\s*й\s*тур/i);
      return m ? Number(m[1]) : 0;
    };
    const items = [];
    // материалы выбранного сезона показываем раньше архивных «за всю историю»
    const cross = /все сезоны/i.test(sec || '');
    const ownRank = (a, tb) => (/все сезоны/i.test(tb.sec || '')
      ? (cross ? 0 : 2)
      : (String(a.season ?? tb.s ?? '') === String(S.season) ? 0 : 1));
    // в «Новостях (все сезоны)» сначала аналитика, потом архив матчевых отчётов — от свежих туров к старым
    const roundKey = cross ? ((a) => { const r = roundOf(a); return r ? 1000 - r : 0; }) : ((a) => -roundOf(a));
    pool.forEach((tb, ti) => window.SSNews.articlesOf(tb).forEach((a, ri) => items.push({ a, ti, ri, rank: ownRank(a, tb) })));
    // порядок ленты: материалы сезона → свежие туры → архив «за всю историю»;
    // внутри тура и таблицы — новые сверху (строки в таблицу дописываются в конец)
    items.sort((x, y) => (x.rank - y.rank) || (roundKey(x.a) - roundKey(y.a)) || (y.ti - x.ti) || (y.ri - x.ri));
    return items.map((x) => x.a);
  }

  function renderNewsSection(t, secArg) {
    const secName = secArg || (t ? t.sec : 'Новости');
    const pool = newsPool(secName);
    const arts = mergedArticles(pool, secName);
    const head = pool[0] || t;   // самая свежая таблица раздела

    // в этом сезоне материалов нет — берём свежие из другого сезона
    if (!arts.length) {
      const alt = newestSectionTable(S.game, isNewsSec);
      if (alt) {
        const altArts = window.SSNews.articlesOf(alt);
        app.innerHTML = `
          ${crumbs([{ label: 'Главная', href: '#/' }, { label: GAME_NAME[alt.g], href: urlHome(alt.g, alt.s) },
            { label: 'Сезон ' + S.season, href: urlHome(alt.g, S.season) }, { label: alt.sec }])}
          <div class="pagehead">
            <div>
              <h1>${esc(alt.sec)}</h1>
              <div class="pagehead__sub">Матчевые отчёты: счёт, голы, статистика и разбор игры.</div>
              <div class="pagehead__meta">
                <span class="tag tag--accent">${GAME_NAME[alt.g]}</span>
                <span class="tag">сезон ${alt.s}</span>
                <span class="tag">${altArts.length} ${plural(altArts.length, 'материал', 'материала', 'материалов')}</span>
              </div>
            </div>
          </div>
          ${noticeHTML(`В сезоне ${S.season} материалов пока нет — ниже свежие отчёты сезона ${alt.s}.`, alt.sec, alt.g, alt.s)}
          <div class="newsfeed">${window.SSNews.listHTML(altArts.slice().reverse())}</div>`;
        return;
      }
      app.innerHTML = `${crumbs([...baseCrumbs(), { label: secName }])}
        <div class="card"><div class="empty"><strong>За сезон ${S.season} новостей нет</strong>
          <span class="hint">Выберите другой сезон в панели слева.</span>
          <a class="btn" href="${urlHome()}">← К сезону</a></div></div>`;
      return;
    }

    const game = S.game;
    const season = S.season;
    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: GAME_NAME[game], href: urlHome(game, season) },
        { label: 'Сезон ' + season, href: urlHome(game, season) }, { label: secName }])}
      <div class="pagehead">
        <div>
          <h1>${esc(secName)}</h1>
          <div class="pagehead__sub">${game === 'nba2k27'
            ? 'Разборы трансферов, сделок и сезонных сюжетов — в формате журнальных статей.'
            : 'Матчевые отчёты сезона: счёт, голы, статистика и разбор игры.'}</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[game]}</span>
            <span class="tag">сезон ${season}</span>
            <span class="tag">${arts.length} ${plural(arts.length, 'материал', 'материала', 'материалов')}</span>
            ${head ? `<a class="tag" href="${urlTable(head.i)}?raw=1">исходная таблица</a>` : ''}
          </div>
        </div>
      </div>
      <div class="newsfeed">${window.SSNews.listHTML(arts)}</div>
    `;
  }

  const bestKey = (home, away, score, season) => [home, away, score, season].map((x) => String(x || '').trim()).join('|');

  function articleIndex(game) {
    const map = new Map();
    for (const s of S.data.seasons) {
      for (const nt of newsTables(game, s)) {
        for (const a of window.SSNews.articlesOf(nt)) {
          if (a.home || a.away) map.set(bestKey(a.home, a.away, a.score, a.season), a);
          map.set(bestKey(a.home, a.away, a.score, ''), a);
        }
      }
    }
    return map;
  }

  function renderBestSection(t) {
    if (!t) t = bestTable(S.game, S.season);
    let foreign = null;
    if (!t || !t.r.length) {
      // в этом сезоне лучших матчей нет — берём ближайший сезон, где они есть
      const alt = newestSectionTable(S.game, isBestSec);
      if (alt && alt.s !== S.season) { t = alt; foreign = alt.s; }
    }
    if (!t || !t.r.length) {
      app.innerHTML = `${crumbs([...baseCrumbs(), { label: 'Лучшие матчи' }])}
        <div class="card"><div class="empty"><strong>Лучших матчей за сезон ${S.season} пока нет</strong>
          <a class="btn" href="${urlHome()}">← К сезону</a></div></div>`;
      return;
    }
    const col = (k) => t.c.findIndex((c) => c[0] === k);
    const iStage = col('stage'), iHome = col('homeTeam'), iScore = col('score'), iAway = col('awayTeam'), iNote = col('note'), iSeason = col('season');
    const idxMap = articleIndex(t.g);
    // 🔥 и подобные эмодзи в подписях не отрисовываются шрифтом сайта — убираем, «★» оставляем
    const cleanNote = (v) => String(v == null ? '' : v)
      .replace(/[\u{1F000}-\u{1FAFF}\u{FE0F}\u{200D}\u{20E3}]/gu, '')
      .replace(/\s{2,}/g, ' ').trim();
    const rows = t.r.map((r, i) => {
      const home = iHome >= 0 ? r[iHome] : '', away = iAway >= 0 ? r[iAway] : '', score = iScore >= 0 ? r[iScore] : '';
      const season = iSeason >= 0 ? r[iSeason] : t.s;
      const art = idxMap.get(bestKey(home, away, score, season)) || idxMap.get(bestKey(home, away, score, ''));
      return { row: r, i, stage: iStage >= 0 ? r[iStage] : '', home, away, score, season, note: iNote >= 0 ? r[iNote] : '', art };
    }).reverse(); // свежие матчи — сверху
    rows.forEach((x, k) => { x.num = k + 1; });

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: GAME_NAME[t.g], href: urlHome(t.g, t.s) },
        { label: 'Сезон ' + t.s, href: urlHome(t.g, t.s) }, { label: t.sec }])}
      <div class="pagehead">
        <div>
          <h1>${esc(t.sec)}</h1>
          <div class="pagehead__sub">Матчи, которые стоит пересмотреть: камбэки, развязки на последних минутах, крупные счёта. У каждого — отчёт с голами и цифрами.</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[t.g]}</span>
            <span class="tag">сезон ${t.s}</span>
            <span class="tag">${rows.length} ${plural(rows.length, 'матч', 'матча', 'матчей')}</span>
            <a class="tag" href="${urlTable(t.i)}?raw=1">исходная таблица</a>
          </div>
        </div>
      </div>
      ${foreign ? noticeHTML(`В сезоне ${S.season} лучших матчей пока нет — показаны матчи сезона ${foreign}.`, t.sec, t.g, foreign) : ''}
      <div class="bestlist">
        ${rows.map((x) => {
          const href = x.art ? x.art.url : urlTable(t.i) + '?q=' + encodeURIComponent(String(x.home || ''));
          // фон карточки: обложка отчёта, иначе — домашний стадион хозяев
          const stad = !x.art && window.SSNews && window.SSNews.stadiumCover ? window.SSNews.stadiumCover(x.home) : null;
          const img = x.art ? x.art.cover.src : (stad ? stad.src : '');
          const arena = stad ? stad.stadium : (x.art && x.art.cover.stadium ? x.art.cover.stadium : '');
          return `<a class="bestitem ${img ? 'bestitem--poster' : 'bestitem--plain'}" href="${href}"${arena ? ` title="${esc(arena)}"` : ''}>
            ${img ? `<img class="bestitem__bg" src="${img}" alt="" loading="lazy" decoding="async">` : ''}
            <span class="bestitem__shade"></span>
            <span class="bestitem__num">${x.num}</span>
            ${arena ? `<span class="bestitem__arena">${esc(arena)}</span>` : ''}
            <span class="bestitem__body">
              <span class="bestitem__stage">${esc(cleanNote(x.stage) || '')}${x.season ? (t.g === 'nba2k27' ? ' · season ' : ' · сезон ') + esc(x.season) : ''}</span>
              <span class="bestitem__teams">${teamCell(x.home)} <b>${esc(x.score)}</b> ${teamCell(x.away)}</span>
              <span class="bestitem__note">${esc(cleanNote(x.note))}</span>
              <span class="bestitem__go">${x.art ? 'Читать отчёт →' : 'Открыть таблицу →'}</span>
            </span>
          </a>`;
        }).join('')}
      </div>
    `;
  }

  /* ---------------- ПЛЕЙ-ОФФ: СЕТКА В СТИЛЕ ЛИГИ ЧЕМПИОНОВ ---------------- */
  const PO_NORM = (v) => String(v == null ? '' : v)
    .replace(/[«»"']/g, '').replace(/ё/g, 'е')
    .replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\u200D\u20E3]/gu, '')
    .replace(/\s+/g, ' ').trim().toLowerCase();

  const PO_UNIT = 112;       // высота первого (самого частого) слота, px
  const PO_COLS = 4;         // раундов на сторону (1/16 → 1/2)

  function playoffMatches(t) {
    const ci = (k) => (t.c || []).findIndex((c) => c[0] === k);
    const iR = ci('round'), iT1 = ci('team1'), iS1 = ci('score1'), iS2 = ci('score2'),
      iT2 = ci('team2'), iAgg = ci('aggScore'), iWin = ci('winner'), iTy = ci('winType');
    if (iR < 0 || iT1 < 0 || iT2 < 0) return null;
    const list = [];
    t.r.forEach((r, i) => {
      if (!r[iT1] && !r[iT2]) return;
      list.push({
        i, key: 'po' + i,
        round: String(r[iR] || '').trim(),
        t1: String(r[iT1] || ''), s1: r[iS1] == null ? '' : String(r[iS1]),
        t2: String(r[iT2] || ''), s2: r[iS2] == null ? '' : String(r[iS2]),
        agg: iAgg >= 0 ? String(r[iAgg] || '') : '',
        win: iWin >= 0 ? String(r[iWin] || '') : '',
        type: iTy >= 0 ? String(r[iTy] || '') : '',
      });
    });
    const order = [];
    list.forEach((m) => { if (m.round && !order.includes(m.round)) order.push(m.round); });
    return { list, order };
  }

  function buildBracket(t) {
    const pm = playoffMatches(t);
    if (!pm || !pm.list.length) return null;
    let rounds = pm.order.map((name) => ({ name, matches: pm.list.filter((m) => m.round === name) }));
    // если сыгран только первый раунд — дорисовываем дерево до финала пустыми слотами,
    // чтобы сетка выглядела сеткой, а не таблицей
    if (rounds.length < 2 && rounds.length) {
      const LADDER = ['1/8 финала', '1/4 финала', '1/2 финала', 'Финал'];
      let n = rounds[0].matches.length;
      let li = 0;
      while (n > 1 && li < LADDER.length) {
        n = Math.ceil(n / 2);
        const name = LADDER[li];
        rounds.push({
          name,
          skeleton: true,
          matches: Array.from({ length: n }, (_, j) => ({
            round: name, key: `ph-${li}-${j}`, skeleton: true,
            t1: '', t2: '', s1: '', s2: '', agg: '', win: '', type: '',
          })),
        });
        li += 1;
      }
    }
    if (rounds.length < 2) return null;
    // пустые слоты связываем с предыдущим раундом по порядку — чтобы у сетки были линии
    for (let k = 1; k < rounds.length; k++) {
      const prev = rounds[k - 1].matches;
      rounds[k].matches.forEach((m, j) => {
        if (m.skeleton) m.src = [prev[j * 2] || null, prev[j * 2 + 1] || null];
      });
    }
    // кто откуда пришёл: победитель прошлого раунда → участник следующего
    for (let k = 1; k < rounds.length; k++) {
      const prev = rounds[k - 1].matches;
      for (const m of rounds[k].matches) {
        if (m.skeleton) continue;   // связи уже расставлены по порядку
        m.src = [m.t1, m.t2].map((tm) => (tm ? (prev.find((p) => p.win && PO_NORM(p.win) === PO_NORM(tm)) || null) : null));
      }
    }
    // вертикальный порядок: листья — по порядку таблицы, выше — среднее позиций детей
    rounds[0].matches.forEach((m, i) => { m.pos = i; });
    for (let k = 1; k < rounds.length; k++) {
      const step = Math.pow(2, k);
      rounds[k].matches.forEach((m, j) => {
        const ps = (m.src || []).filter(Boolean).map((p) => p.pos).filter((v) => v != null);
        m.pos = ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : (j * step + step / 2 - 0.5);
      });
      rounds[k].matches.sort((a, b) => a.pos - b.pos);
    }
    const finalM = rounds[rounds.length - 1].matches[0] || null;
    const collect = (m, acc) => { if (!m || acc.has(m)) return acc; acc.add(m); (m.src || []).forEach((p) => collect(p, acc)); return acc; };
    let leftSet, rightSet;
    if (finalM && finalM.src && finalM.src[0] && finalM.src[1] && finalM.src[0] !== finalM.src[1]) {
      leftSet = collect(finalM.src[0], new Set());
      rightSet = collect(finalM.src[1], new Set());
    } else {
      const all = rounds.slice(0, -1).reduce((a, r) => a.concat(r.matches), []);
      const half = rounds[0].matches.length / 2;
      leftSet = new Set(all.filter((m) => m.pos != null && m.pos < half));
      rightSet = new Set(all.filter((m) => m.pos != null && m.pos >= half));
    }
    return { rounds, finalM, leftSet, rightSet };
  }

  function renderPlayoffBracket(t) {
    const built = t ? buildBracket(t) : null;
    const crumbPath = [...baseCrumbs(), { label: 'Плей-офф' }];
    if (!built) {
      // сезон без сетки — показываем, где она есть
      const others = (S.data.seasons || [])
        .map((s) => ({ s, rows: (tablesIn(S.game, s, 'Плей-офф')[0] || { r: [] }).r.length }))
        .filter((x) => x.rows > 0);
      app.innerHTML = `
        ${crumbs(crumbPath)}
        <div class="pagehead"><div>
          <h1>Плей-офф</h1>
          <div class="pagehead__sub">Сетка плей-офф появится, когда завершится групповой этап сезона ${S.season}.</div>
        </div></div>
        <div class="card"><div class="empty">
          <strong>Плей-офф ${S.season} ещё не начался</strong>
          <span class="hint">Сейчас идут групповые этапы. Сетка строится автоматически, как только появляются результаты серий.</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:6px">
            <a class="btn" href="${urlSection('Группы')}">${icon('layers')} Группы ${S.season}</a>
            ${others.map((x) => `<a class="btn" href="#/g/${S.game}/${x.s}/${encodeURIComponent('Плей-офф')}">Сетка ${x.s}</a>`).join('')}
          </div>
        </div></div>`;
      return;
    }

    const { rounds, finalM, leftSet, rightSet } = built;
    const season = String(t.s || S.season);
    const total = rounds.reduce((a, r) => a + r.matches.length, 0);
    const playedAll = rounds.reduce((a, r) => a + r.matches.filter((m) => !m.skeleton && (m.s1 !== '' || m.s2 !== '')).length, 0);
    const sideRounds = rounds.slice(0, -1);

    // отчёт о матче из ленты новостей (если он есть)
    let REPORT = null;
    const reportFor = (m) => {
      if (!window.SSNews) return null;
      if (!REPORT) REPORT = articleIndex(t.g);
      for (const s of [season, '']) {
        const pairs = [[m.t1, m.t2, m.s1, m.s2], [m.t2, m.t1, m.s2, m.s1]];
        for (const [a, b, x, y] of pairs) {
          const hit = REPORT.get(bestKey(a, b, `${x}:${y}`, s));
          if (hit && hit.kind === 'match') return hit;
        }
      }
      return null;
    };

    const cardOf = (m) => {
      if (!m.t1 && !m.t2) {
        return `<div class="pm pm--empty" data-key="${m.key}" data-src="${(m.src || []).map((p) => (p ? p.key : '')).filter(Boolean).join(',')}">
          <div class="pm__row"><span class="dim">победитель пары</span><b class="pm__score"></b></div>
          <div class="pm__row"><span class="dim">—</span><b class="pm__score"></b></div>
        </div>`;
      }
      const winN = PO_NORM(m.win);
      const row = (team, score) => `<div class="pm__row${winN && PO_NORM(team) === winN ? ' is-win' : ''}">${teamCell(team)}<b class="pm__score">${esc(score)}</b></div>`;
      const rep = reportFor(m);
      const notes = [];
      if (m.type && !/^основн/i.test(m.type)) notes.push(m.type);
      if (m.agg && m.agg !== `${m.s1}:${m.s2}`) notes.push(/перв/i.test(m.agg) ? '1-й матч' : m.agg);
      const foot = (notes.length || rep)
        ? `<div class="pm__foot">${notes.map((n) => `<span>${esc(n)}</span>`).join('')}${rep ? `<a class="pm__rep" href="${rep.url}">отчёт →</a>` : ''}</div>`
        : '';
      return `<div class="pm${m.win ? '' : ' pm--live'}" data-key="${m.key}" data-src="${(m.src || []).map((p) => (p ? p.key : '')).filter(Boolean).join(',')}">
        ${row(m.t1, m.s1)}${row(m.t2, m.s2)}${foot}
      </div>`;
    };

    const column = (r, k, set) => {
      const items = r.matches.filter((m) => set.has(m));
      if (!items.length) return '';
      const h = PO_UNIT * Math.pow(2, k);
      return `<div class="bcol">
        <div class="bcol__head"><span>${esc(r.name)}</span></div>
        <div class="bcol__body">${items.map((m) => `<div class="bx" style="height:${h}px"><div class="bx__in">${cardOf(m)}</div></div>`).join('')}</div>
      </div>`;
    };

    const leftCols = sideRounds.map((r, k) => column(r, k, leftSet)).join('');
    const rightCols = sideRounds.map((r, k) => column(r, k, rightSet)).reverse().join('');
    const totalH = PO_UNIT * Math.pow(2, PO_COLS - 1);

    const champ = finalM ? finalM.win : '';
    const champId = champ ? teamIdOf(champ) : '';
    const champLogo = champ ? logoFor(champ) : '';
    const finalRep = finalM ? reportFor(finalM) : null;

    app.innerHTML = `
      ${crumbs(crumbPath)}
      <div class="pagehead">
        <div>
          <h1>Плей-офф</h1>
          <div class="pagehead__sub">Сетка плей-офф Суперлиги ${season}: ${rounds[0].matches.length} ${plural(rounds[0].matches.length, 'серия', 'серии', 'серий')} 1/16 финала, сыграно ${playedAll}. Победители подсвечиваются, пустые слоты заполнятся по ходу раундов.</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[t.g]}</span>
            <span class="tag">сезон ${season}</span>
            <span class="tag">${playedAll} из ${total} сыграно</span>
            ${champ ? `<span class="tag tag--gold">${icon('trophy')} ${esc(teamDisplay(champ))}</span>` : ''}
            <a class="tag" href="${urlTable(t.i)}?raw=1">исходная таблица</a>
          </div>
        </div>
        <div class="pagehead__actions">
          <button class="btn" id="poFull">${icon('columns')} Во весь экран</button>
          <a class="btn" href="${urlSection('Группы')}">${icon('layers')} Группы</a>
          <a class="btn" href="${urlSection('Лучшие матчи')}">${icon('crown')} Лучшие матчи</a>
        </div>
      </div>

      <div class="bracketwrap">
        <div class="bracketwrap__hint">${icon('chevR')} сетку можно прокрутить вбок</div>
        <div class="bracket" id="bracket">
          <div class="bracket__canvas">
            <div class="bracket__side">${leftCols}</div>
            <div class="bcol bcol--final">
              <div class="bcol__head"><span>Финал</span></div>
              <div class="bcol__body">
                ${finalM ? `<div class="bx" style="height:${totalH}px"><div class="bx__in">
                  <div class="finalcard">
                    <div class="finalcard__cap">${icon('trophy')} Финал · сезон ${season}</div>
                    ${cardOf(finalM)}
                    ${finalRep ? `<a class="finalcard__rep" href="${finalRep.url}">Читать отчёт о финале →</a>` : ''}
                  </div>
                </div></div>` : ''}
              </div>
            </div>
            <div class="bracket__side">${rightCols}</div>
            <svg class="bracket__svg" aria-hidden="true"></svg>
          </div>
        </div>
      </div>

      ${champ ? `<div class="champbox">
        <div class="champbox__crest">${champLogo ? `<img src="${esc(champLogo)}" alt="" loading="lazy" decoding="async">` : ''}</div>
        <div class="champbox__txt">
          <div class="champbox__k">Чемпион Суперлиги · сезон ${season}</div>
          <div class="champbox__t">${esc(teamDisplay(champ))}</div>
          ${finalM ? `<div class="champbox__s">Финал: ${esc(teamDisplay(finalM.t1))} — ${esc(teamDisplay(finalM.t2))} · ${esc(finalM.s1)}:${esc(finalM.s2)}${finalM.type && !/^основн/i.test(finalM.type) ? ' · ' + esc(finalM.type) : ''}${finalM.agg && finalM.agg !== finalM.s1 + ':' + finalM.s2 ? ' · ' + esc(finalM.agg) : ''}</div>` : ''}
        </div>
        ${champId ? `<a class="btn btn--primary" href="${urlTeam(champId)}">Профиль команды →</a>` : ''}
      </div>` : ''}

      <div style="margin-top:16px">
        <div class="card"><div class="card__head"><span class="card__ic">${icon('table')}</span><h2>Таблица серий</h2></div>
          <div class="tcard__preview"><table>
            <thead><tr><th>Стадия</th><th>Пара</th><th class="num">Счёт</th><th>Прошёл</th><th>Как</th></tr></thead>
            <tbody>${rounds.map((r) => r.matches.map((m) => `<tr>
              <td>${esc(m.round)}</td>
              <td>${teamCell(m.t1)} — ${teamCell(m.t2)}</td>
              <td class="num">${esc(m.s1)}:${esc(m.s2)}</td>
              <td>${m.win ? teamCell(m.win) : '<span class="dim">—</span>'}</td>
              <td>${esc(m.agg && m.agg !== m.s1 + ':' + m.s2 ? m.agg : (m.type || ''))}</td>
            </tr>`).join('')).join('')}</tbody>
          </table></div>
        </div>
      </div>
    `;

    // линии между парами + вписывание сетки в экран
    const draw = () => {
      const box = document.getElementById('bracket');
      if (!box) return;
      const canvas = box.querySelector('.bracket__canvas');
      const svg = box.querySelector('.bracket__svg');
      if (!canvas || !svg) return;
      const slot = (el) => {
        let x = 0; let y = 0; let n = el;
        while (n && n !== canvas) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
        return { x, y, w: el.offsetWidth, h: el.offsetHeight };
      };
      const cards = new Map();
      box.querySelectorAll('.pm').forEach((el) => cards.set(el.dataset.key, el));
      const canvasW = canvas.offsetWidth;
      const canvasH = canvas.offsetHeight;
      const mid = canvasW / 2;
      let d = '';
      box.querySelectorAll('.pm').forEach((el) => {
        const srcs = String(el.dataset.src || '').split(',').filter(Boolean);
        if (!srcs.length) return;
        const to = slot(el);
        const y2 = to.y + to.h / 2;
        const mirrored = to.x + to.w / 2 > mid;
        srcs.forEach((k) => {
          const p = cards.get(k);
          if (!p) return;
          const pr = slot(p);
          const y1 = pr.y + pr.h / 2;
          const x1 = mirrored ? pr.x : pr.x + pr.w;
          const x2 = mirrored ? to.x + to.w : to.x;
          const xm = (x1 + x2) / 2;
          d += `M${x1} ${y1} H${xm} V${y2} H${x2} `;
        });
      });
      svg.setAttribute('viewBox', `0 0 ${canvasW} ${canvasH}`);
      svg.setAttribute('width', canvasW);
      svg.setAttribute('height', canvasH);
      svg.style.width = canvasW + 'px';
      svg.style.height = canvasH + 'px';
      svg.innerHTML = d ? `<path d="${d}" fill="none" stroke="rgba(120,205,235,.4)" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>` : '';

      // вся сетка целиком: уменьшаем масштаб, если не влезает по ширине
      const avail = box.clientWidth - 22;
      const scale = Math.min(1, avail / canvasW);
      const fit = scale >= 0.6;
      const hint = box.parentElement && box.parentElement.querySelector('.bracketwrap__hint');
      if (fit) {
        canvas.style.transform = `scale(${scale})`;
        box.style.height = canvasH * scale + 8 + 'px';
        box.classList.add('bracket--fit');
        if (hint) hint.style.display = 'none';
      } else {
        canvas.style.transform = 'none';
        box.style.height = '';
        box.classList.remove('bracket--fit');
        if (hint) hint.style.display = '';
      }
    };
    // «во весь экран»: сетка раскрывается на всё окно и вписывается целиком
    const wrapEl = document.querySelector('.bracketwrap');
    const fullBtn = document.getElementById('poFull');
    if (wrapEl && fullBtn) {
      const toggleFull = () => {
        const on = wrapEl.classList.toggle('is-full');
        fullBtn.innerHTML = on ? 'Свернуть' : 'Во весь экран';
        document.body.classList.toggle('bracket-full', on);
        setTimeout(draw, 60);
      };
      fullBtn.addEventListener('click', toggleFull);
      if (!wrapEl.dataset.escReady) {
        wrapEl.dataset.escReady = '1';
        document.addEventListener('keydown', (e) => {
          if (e.key !== 'Escape') return;
          const w = document.querySelector('.bracketwrap.is-full');
          if (!w) return;
          w.classList.remove('is-full');
          document.body.classList.remove('bracket-full');
          const b = document.getElementById('poFull');
          if (b) b.textContent = 'Во весь экран';
          setTimeout(draw, 60);
        });
      }
    }

    const boxEl = document.getElementById('bracket');
    if (boxEl && !boxEl.dataset.dragReady) {
      boxEl.dataset.dragReady = '1';
      let down = false, sx = 0, sl = 0;
      boxEl.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') return;
        down = true; sx = e.clientX; sl = boxEl.scrollLeft;
        boxEl.classList.add('is-drag');
      });
      const stop = () => { down = false; boxEl.classList.remove('is-drag'); };
      boxEl.addEventListener('pointermove', (e) => { if (down) boxEl.scrollLeft = sl - (e.clientX - sx); });
      window.addEventListener('pointerup', stop);
      boxEl.addEventListener('pointerleave', stop);
    }
    if (window.__bracketResize) window.removeEventListener('resize', window.__bracketResize);
    window.__bracketResize = () => draw();
    window.addEventListener('resize', window.__bracketResize);
    requestAnimationFrame(draw);
    setTimeout(draw, 260);
  }

  function renderArticle(tableId, idx) {
    const t = tableById(tableId);
    const arts = t ? window.SSNews.articlesOf(t) : [];
    const a = arts[idx] || arts[0];
    if (!a) {
      app.innerHTML = `${crumbs([{ label: 'Главная', href: '#/' }])}
        <div class="card"><div class="empty"><strong>Материал не найден</strong>
          <a class="btn" href="#/tables">Каталог таблиц</a></div></div>`;
      return;
    }
    S.game = t.g; S.season = t.s; S.sec = t.sec;
    const listUrl = urlSection(t.sec, t.g, t.s);
    // «ещё материалы» — по всей ленте раздела, а не только по своей таблице
    let siblings = arts;
    let nextArt = arts[idx + 1] || null;
    let prevArt = arts[idx - 1] || null;
    if (isNewsSec(t)) {
      const merged = mergedArticles(newsPool(t.sec, t.g, t.s), t.sec);
      const pos = merged.findIndex((x) => x.id === a.id);
      if (pos >= 0) {
        siblings = merged;
        nextArt = merged[pos + 1] || null;
        prevArt = merged[pos - 1] || null;
      }
    }
    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: GAME_NAME[t.g], href: urlHome(t.g, t.s) },
        { label: 'Сезон ' + t.s, href: urlHome(t.g, t.s) }, { label: t.sec, href: listUrl },
        { label: a.title.length > 52 ? a.title.slice(0, 52) + '…' : a.title }])}
      ${window.SSNews.articleHTML(a, {
        gameName: GAME_NAME[t.g],
        listUrl,
        listLabel: 'Все материалы',
        tableUrl: urlTable(t.i) + '?raw=1',
        siblings,
        next: nextArt,
        prev: prevArt,
      })}
    `;
    const share = $('#artShare');
    if (share) share.onclick = () => { copyText(location.href); share.textContent = 'Ссылка скопирована ✓'; };
    $$('.sidecard__toc [data-toc]').forEach((btn) => {
      btn.onclick = () => {
        const el = document.getElementById(btn.dataset.toc);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    });
    document.title = a.title.slice(0, 70) + ' — СпортСтат 27';
  }

  /* ---------------- ТАБЛИЦА ---------------- */
  function renderTable(id, q, raw) {
    const t = tableById(id);
    if (t && !raw && window.SSNews && window.SSNews.isNewsTable(t)) return renderNewsSection(t);
    if (!t) {
      app.innerHTML = `${crumbs([{ label: 'Главная', href: '#/' }])}
        <div class="card"><div class="empty"><strong>Таблица не найдена</strong>
        <a class="btn" href="#/tables">Каталог таблиц</a></div></div>`;
      return;
    }

    if (S.table.forId !== id) {
      S.table = { forId: id, sort: null, q: q || '', hidden: new Set(), metric: null, limit: 400 };
    } else {
      S.table.q = q || '';
    }

    S.game = t.g; S.season = t.s; S.sec = t.sec;

    const siblings = tablesIn(t.g, t.s, t.sec);
    const pos = siblings.findIndex((x) => x.i === t.i);
    const prev = pos > 0 ? siblings[pos - 1] : null;
    const next = pos >= 0 && pos < siblings.length - 1 ? siblings[pos + 1] : null;
    const nums = t.c.map((c, i) => ({ c, i })).filter(({ c }) => c[2] === 'n');

    app.innerHTML = `
      ${crumbs(COMMON_SEC_RE.test(t.sec || '')
        ? [{ label: 'Главная', href: '#/' }, { label: 'Итоги и рейтинги', href: '#/common' },
           { label: t.sec, href: urlSection(t.sec, t.g, t.s) }, { label: t.n }]
        : [{ label: 'Главная', href: '#/' }, { label: GAME_NAME[t.g], href: urlHome(t.g, t.s) },
           { label: 'Сезон ' + t.s, href: urlHome(t.g, t.s) }, { label: t.sec, href: urlSection(t.sec, t.g, t.s) }, { label: t.n }])}

      <div class="pagehead">
        <div>
          <h1>${esc(t.n)}</h1>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[t.g]}</span>
            <span class="tag">сезон ${t.s}</span>
            <a class="tag" href="${urlSection(t.sec, t.g, t.s)}">${esc(t.sec)}</a>
            <span class="tag">${TYPE_LABEL[t.ty] || t.ty}</span>
            <span class="tag">${t.r.length} ${plural(t.r.length, 'строка', 'строки', 'строк')}</span>
            <span class="tag">${t.c.length} ${plural(t.c.length, 'колонка', 'колонки', 'колонок')}</span>
            ${t.u ? `<span class="tag">обновлено ${t.u}</span>` : ''}
          </div>
        </div>
        <div class="pagehead__actions">
          <button class="btn" type="button" id="csvBtn">${icon('download')} CSV</button>
          <button class="btn" type="button" id="jsonBtn">${icon('download')} JSON</button>
          <button class="btn" type="button" id="linkBtn">${icon('link')} Ссылка</button>
        </div>
      </div>

      <div id="chartsBlock">${t.r.length ? chartsHTML(t, nums) : ''}</div>

      <div class="panel">
        <div class="tabletools">
          <label class="searchfield" style="flex:1 1 220px">
            ${icon('search')}
            <input id="tSearch" type="search" placeholder="Поиск по таблице…" value="${esc(S.table.q)}">
          </label>
          <button class="btn" type="button" id="resetSort">${icon('sort')} Сброс сортировки</button>
          <div class="dropdown">
            <button class="btn" type="button" id="colsBtn">${icon('columns')} Колонки</button>
            <div class="dropdown__menu" id="colsMenu" hidden>
              ${t.c.map((c, i) => `<label><input type="checkbox" data-col="${i}" ${S.table.hidden.has(i) ? '' : 'checked'}><span>${esc(labelOf(c))}</span></label>`).join('')}
            </div>
          </div>
          <button class="btn" type="button" id="jsonCopy">${icon('copy')} JSON</button>
        </div>
        <div id="tableHost">${tableHTML(t)}</div>
        <div class="tablefoot">
          <span>Всего строк: <b>${t.r.length}</b> · отфильтровано: <b id="filteredCount">${t.r.length}</b></span>
          <span>Клик по заголовку — сортировка</span>
        </div>
      </div>

      <div class="relrow">
        ${siblings.map((x) => `<a class="${x.i === t.i ? 'is-cur' : ''}" href="${urlTable(x.i)}">${esc(x.n)}</a>`).join('')}
      </div>

      <div class="pos-nav">
        ${prev ? `<a class="btn" href="${urlTable(prev.i)}">${icon('chevL')} <span>${esc(prev.n)}</span></a>` : '<span></span>'}
        ${next ? `<a class="btn" href="${urlTable(next.i)}"><span>${esc(next.n)}</span> ${icon('chevR')}</a>` : '<span></span>'}
      </div>
    `;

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
      }, 150);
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
    $$('#tableHost th[data-sort]').forEach((th) => {
      th.onclick = () => {
        const i = Number(th.dataset.sort);
        const cur = S.table.sort;
        S.table.sort = cur && cur.i === i ? { i, dir: cur.dir === 'asc' ? 'desc' : 'asc' } : { i, dir: 'desc' };
        const t = tableById(S.table.forId);
        $('#tableHost').innerHTML = tableHTML(t);
        bindTable();
      };
    });
    const more = $('#moreRows');
    if (more) more.onclick = () => {
      S.table.limit += 400;
      $('#tableHost').innerHTML = tableHTML(tableById(S.table.forId));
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
        const c = isNum(va) && isNum(vb) ? va - vb : String(va).localeCompare(String(vb), 'ru', { numeric: true });
        return dir === 'asc' ? c : -c;
      });
    }
    return rows;
  }

  function tableHTML(t) {
    if (!t.r.length) {
      return `<div class="empty"><strong>В таблице пока нет данных</strong>
        <span class="hint">Раздел существует в структуре, но строки не заполнены.</span></div>`;
    }
    const rows = filteredRows(t);
    if (!rows.length) return `<div class="empty">По запросу «${esc(S.table.q)}» ничего не найдено.</div>`;

    const show = rows.slice(0, S.table.limit);
    const cols = t.c.map((c, i) => i).filter((i) => !S.table.hidden.has(i));
    const rankI = t.c.findIndex((c) => ['rank', 'position'].includes(c[0]));

    const agg = (i) => {
      const c = t.c[i];
      if (c[2] !== 'n') return '';
      const vals = rows.map((r) => r[i]).filter(isNum);
      if (!vals.length) return '';
      const isAvg = /%|оцен|рейтинг|avg|сред|OVR|сила|возр/i.test(labelOf(c));
      return fmt(isAvg ? vals.reduce((a, b) => a + b, 0) / vals.length : vals.reduce((a, b) => a + b, 0));
    };

    return `<div class="tablewrap">
      <table class="data">
        <thead><tr>
          <th class="idx">#</th>
          ${cols.map((i) => {
            const sorted = S.table.sort && S.table.sort.i === i;
            return `<th class="${t.c[i][2] === 'n' ? 'num' : ''} ${sorted ? 'is-sorted' : ''}" data-sort="${i}">
              ${esc(labelOf(t.c[i]))}<span class="sortic">${sorted ? (S.table.sort.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
            </th>`;
          }).join('')}
        </tr></thead>
        <tbody>
          ${show.map((r, ri) => `<tr>
            <td class="idx">${ri + 1}</td>
            ${cols.map((i) => {
              const c = t.c[i], v = r[i];
              const medal = i === rankI && isNum(v) && v >= 1 && v <= 3 ? ` medal-${v}` : '';
              return `<td class="${c[2] === 'n' ? 'num' : ''} ${v === null || v === '' ? 'dim' : ''}${medal}">${cellHTML(c, v)}</td>`;
            }).join('')}
          </tr>`).join('')}
        </tbody>
        <tfoot><tr><td class="idx">Σ</td>${cols.map((i) => `<td class="${t.c[i][2] === 'n' ? 'num' : ''}">${agg(i)}</td>`).join('')}</tr></tfoot>
      </table>
    </div>
    ${rows.length > show.length ? `<div style="padding:12px 14px;border-top:1px solid var(--line-soft)">
      <button class="btn" id="moreRows" type="button">Показать ещё ${Math.min(400, rows.length - show.length)} из ${rows.length - show.length}</button>
    </div>` : ''}`;
  }

  // таблицы, которые не влезли в контейнер: помечаем, чтобы на телефоне показать подсказку о прокрутке
  function markScrollableTables() {
    document.querySelectorAll('.tablewrap').forEach((w) => {
      const over = w.scrollWidth - w.clientWidth > 2;
      w.classList.toggle('is-scrollable', over && window.innerWidth <= 900);
    });
  }
  window.addEventListener('resize', () => {
    clearTimeout(markScrollableTables._t);
    markScrollableTables._t = setTimeout(markScrollableTables, 200);
  });

  /* ---------------- клубные эмблемы ---------------- */
  const COLOR_EMOJI = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF}\uFE0F\u200D\u20E3]/gu;
  const stripColor = (s) => String(s).replace(COLOR_EMOJI, '').replace(/\s+/g, ' ').trim();
  const TEAM_COL_RE = /team|club|opponent|хозя|гости|команда|победител|против/i;

  const viewName = (t) => (window.SSRu && t.nRu ? t.nRu : t.n);
  // NBA 2K27 — английские названия разделов как есть, остальные игры — по-русски
  const secRuName = (n, g) => (g === 'nba2k27' ? n : (window.SSRu && window.SSRu.toRu ? window.SSRu.toRu(n) : n));
  const viewSec = (t) => (window.SSRu && t.secRu ? t.secRu : t.sec);

  function logoFor(name) {
    const logos = window.SS_LOGOS || {};
    const raw = String(name || '');
    const plain = stripColor(raw).replace(/[«»"']/g, '').trim();
    const back = window.SSRu ? window.SSRu.rev[plain] : '';
    return logos[raw] || logos[stripColor(raw)] || logos[plain] || (back && logos[back]) || '';
  }

  /* ---------------- профили команд и игроков ---------------- */
  function profiles() { return window.SS_PROFILES || { teams: {}, players: {} }; }
  let TEAM_LOOKUP = null;
  // NBA 2K27 — клубы латиницей, остальные игры — русские названия
  const teamDisplay = (name, g = (typeof S !== 'undefined' && S ? S.game : null)) =>
    (g === 'nba2k27' ? name : (window.SSRu && window.SSRu.toRu ? window.SSRu.toRu(name) : name));

  function teamLookup() {
    if (TEAM_LOOKUP) return TEAM_LOOKUP;
    TEAM_LOOKUP = {};
    const teams = profiles().teams || {};
    for (const id in teams) {
      const t = teams[id];
      [t.name, t.ru, teamDisplay(t.name)].filter(Boolean).forEach((k) => {
        TEAM_LOOKUP[stripColor(k).replace(/[«»"']/g, '').trim().toLowerCase()] = id;
      });
    }
    return TEAM_LOOKUP;
  }

  function teamIdOf(raw) {
    const map = teamLookup();
    const plain = stripColor(raw).replace(/[«»"']/g, '').trim();
    const low = plain.toLowerCase();
    if (map[low]) return map[low];
    const back = window.SSRu ? window.SSRu.rev[plain] : '';
    return (back && map[String(back).toLowerCase()]) || '';
  }

  function playerNameOf(raw) {
    const P = profiles().players || {};
    const names = splitPeople(raw);
    for (const n of names) if (P[n]) return n;
    const whole = stripColor(raw).trim();
    return P[whole] ? whole : '';
  }
  const urlTeam = (id) => `#/team/${encodeURIComponent(id)}`;
  const urlPlayer = (name) => `#/player/${encodeURIComponent(name)}`;

  // «эмблема + название»; если эмблемы нет — исходная строка как есть
  function teamCell(v) {
    const raw = String(v);
    const name = stripColor(raw).replace(/^[«»"']+|[«»"']+$/g, '').trim();
    const src = logoFor(raw);
    const id = teamIdOf(raw) || nbaTeamId(stripColor(raw).replace(/^[«»"']+|[«»"']+$/g, '').trim());
    const attrs = id ? ` data-team="${esc(id)}" role="link" tabindex="0" title="Профиль команды"` : '';
    if (!src) return id ? `<span class="team team--link"${attrs}>${esc(name)}</span>` : esc(raw);
    return `<span class="team${id ? ' team--link' : ''}"${attrs}><img class="team__logo" src="${src}" alt="" loading="lazy" decoding="async" onerror="this.remove()"><span class="team__name">${esc(name)}</span></span>`;
  }
  const isTeamCol = (c) => c && c[2] !== 'n' && TEAM_COL_RE.test((c[0] || '') + ' ' + (c[1] || ''));

  /* ---------------- лица игроков ---------------- */
  const PLAYER_KEYS = new Set(['player', 'name', 'mvp', 'topscorer', 'scorer', 'goalkeeper', 'bestplayer', 'author', 'winner']);
  const PLAYER_LABEL_RE = /игрок|бомбардир|снайпер|вратар|ассист|новичок|автор|player|scorer|assist|keeper/i;
  const isPlayerCol = (c) => !!c && c[2] !== 'n'
    && (PLAYER_KEYS.has(String(c[0] || '').toLowerCase()) || PLAYER_LABEL_RE.test(c[1] || ''));

  // «Джонатан Дэвид («Атлетико Мадрид») — 8.2» → «Джонатан Дэвид»
  const splitPeople = (s) => String(s).split(/[,;]/)
    .map((part) => stripColor(part).split(/[«(—–]| - /)[0].trim())
    .filter(Boolean);

  function photoOf(name) {
    const P = window.SS_PLAYERS || {};
    const src = P[name] || P[stripColor(name)] || '';
    return src ? src.replace('/players/', '/players/mini/') : '';
  }

  function playerCell(v) {
    const raw = String(v);
    const src = splitPeople(raw).map(photoOf).find(Boolean) || photoOf(stripColor(raw)) || '';
    const who = playerNameOf(raw) || nbaPlayerKey(raw);
    const attrs = who ? ` data-player="${esc(who)}" role="link" tabindex="0" title="Профиль игрока"` : '';
    if (!src) {
      if (who) return `<span class="pl pl--link"${attrs}><span class="pl__name">${esc(raw)}</span></span>`;
      return logoFor(raw) ? teamCell(raw) : esc(raw);
    }   // «Победитель» может быть клубом
    return `<span class="pl${who ? ' pl--link' : ''}"${attrs}><img class="pl__face" src="${src}" alt="" loading="lazy" decoding="async" onerror="this.remove()"><span class="pl__name">${esc(raw)}</span></span>`;
  }

  function cellHTML(c, v) {
    if (v === null || v === undefined || v === '') return '—';
    if (c[2] === 'n') return esc(fmt(v));
    const s = String(v);
    if (/^(В|W|Победа)$/i.test(s)) return `<span class="win">${esc(s)}</span>`;
    if (/^(П|L|Поражение)$/i.test(s)) return `<span class="loss">${esc(s)}</span>`;
    if (/^(🏆|\+)$/.test(s)) return `<span class="badge badge--champ">${esc(s)}</span>`;
    if (/^(Прошёл|Прошла|Прошли|Выход)/i.test(s)) return `<span class="badge badge--go">${esc(s)}</span>`;
    if (/^(Вылет|Выбыл|Выбыла|❌)/i.test(s)) return `<span class="badge badge--out">${esc(s)}</span>`;
    if (isPlayerCol(c)) return playerCell(s);
    if (isTeamCol(c)) return teamCell(s);
    return esc(s);
  }

  /* ---------------- КОМАНДЫ И ИГРОКИ: каталог и профили ---------------- */
  let teamsQuery = '';
  const numRu = (v) => (v === null || v === undefined || v === '' ? '—' : Number(v).toLocaleString('ru-RU'));
  const diffRu = (v) => (v === null || v === undefined ? '—' : (v > 0 ? '+' + v : String(v)));
  const kvRow = (label, value) => `<div class="kv"><span>${esc(label)}</span><span>${value}</span></div>`;

  function crestFor(team) {
    return (team && team.logo) || (team ? logoFor(team.name) : '') || '';
  }

  function miniTeam(name, id, note) {
    const team = id ? (profiles().teams || {})[id] : null;
    const src = crestFor(team) || logoFor(name);
    const label = team ? teamDisplay(team.name) : teamDisplay(name);
    return `<span class="miniteam"${id ? ` data-team="${esc(id)}" role="link" tabindex="0"` : ''}>
      ${src ? `<img class="miniteam__logo" src="${src}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
      <span class="miniteam__body"><span class="miniteam__name">${esc(label)}</span>${note ? `<span class="miniteam__note">${esc(note)}</span>` : ''}</span>
    </span>`;
  }

  function miniPlayer(name, note) {
    const src = photoOf(name);
    const exists = !!(profiles().players || {})[name];
    return `<span class="miniteam"${exists ? ` data-player="${esc(name)}" role="link" tabindex="0"` : ''}>
      ${src ? `<img class="miniteam__face" src="${src}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}
      <span class="miniteam__body"><span class="miniteam__name">${esc(name)}</span>${note ? `<span class="miniteam__note">${esc(note)}</span>` : ''}</span>
    </span>`;
  }

  const UNITS = { 'очка': 'очков', 'очко': 'очков', 'очков': 'очков', 'гол': 'голов', 'передача': 'передач' };

  function awardRows(player) {
    const seen = new Set();
    const out = [];
    (player.awards || []).forEach((a) => {
      const unit = UNITS[String(a.unit || '').trim()] || a.unit || '';
      const key = `${a.season}|${a.title}|${a.value}|${unit}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ ...a, unit });
    });
    return out.sort((a, b) => (b.season || 0) - (a.season || 0));
  }

  function stageLabel(rec) {
    if (rec.stage) return rec.stage;
    if (rec.state === 'live') return 'сезон идёт';
    return '';
  }

  function renderTeams() {
    const teams = Object.values(profiles().teams || {}).filter((t) => t.seasons && t.seasons.length);
    teams.sort((a, b) => (b.totals.titles || 0) - (a.totals.titles || 0)
      || (b.totals.matches || 0) - (a.totals.matches || 0));
    const q = teamsQuery.toLowerCase().trim();
    const shown = q ? teams.filter((t) => `${t.name} ${teamDisplay(t.name)} ${t.country}`.toLowerCase().includes(q)) : teams;
    const countries = [...new Set(teams.map((t) => t.country).filter(Boolean))].sort();

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Команды Суперлиги' }])}
      <div class="pagehead">
        <div>
          <h1>Команды Суперлиги</h1>
          <div class="pagehead__sub">История каждой команды за все сезоны: группы, плей-офф, титулы, лучшие игроки, принципиальные соперники и дерби.</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${teams.length} ${plural(teams.length, 'команда', 'команды', 'команд')}</span>
            <span class="tag">${countries.length} ${plural(countries.length, 'страна', 'страны', 'стран')}</span>
          </div>
        </div>
      </div>
      <div class="filters">
        <label class="searchfield" style="flex:1 1 260px">${icon('search')}
          <input id="teamsSearch" type="search" placeholder="Название команды или страна…" value="${esc(teamsQuery)}"></label>
      </div>
      ${shown.length ? `<div class="teamgrid">${shown.map((t) => `
        <a class="teamcard" href="${urlTeam(t.id)}">
          <span class="teamcard__crest">${crestFor(t) ? `<img src="${esc(crestFor(t))}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : esc(initials(teamDisplay(t.name)))}</span>
          <span class="teamcard__body">
            <span class="teamcard__name">${esc(teamDisplay(t.name))}</span>
            <span class="teamcard__meta">${esc(t.country || '—')} · ${t.totals.seasons} ${plural(t.totals.seasons, 'сезон', 'сезона', 'сезонов')}</span>
            <span class="teamcard__tags">
              ${t.totals.titles ? `<span class="pill pill--gold">${icon('trophy')} ${t.totals.titles}</span>` : ''}
              <span class="pill">${numRu(t.totals.matches)} ${plural(t.totals.matches, 'матч', 'матча', 'матчей')}</span>
              <span class="pill">${t.totals.wins}-${t.totals.draws}-${t.totals.losses}</span>
            </span>
          </span>
        </a>`).join('')}</div>` : `<div class="card"><div class="empty"><strong>Команды не найдены</strong><span class="hint">Попробуйте другое название.</span></div></div>`}
    `;
    const inp = $('#teamsSearch');
    if (inp) {
      inp.addEventListener('input', (e) => {
        const v = e.target.value;
        clearTimeout(renderTeams._t);
        renderTeams._t = setTimeout(() => { teamsQuery = v; renderTeams(); const i = $('#teamsSearch'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } }, 220);
      });
    }
  }

  function renderTeamProfile(id) {
    const team = (profiles().teams || {})[id];
    if (!team) {
      app.innerHTML = `${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Команды', href: '#/teams' }, { label: 'Не найдено' }])}
        <div class="card"><div class="empty"><strong>Команда не найдена</strong>
        <span class="hint">Возможно, у неё не было матчей в Суперлиге.</span>
        <a class="btn" href="#/teams">← Все команды</a></div></div>`;
      return;
    }
    const name = teamDisplay(team.name);
    const tot = team.totals || {};
    const seasons = (team.seasons || []).slice().sort((a, b) => b.season - a.season);
    const playoff = (team.playoff || []).slice().sort((a, b) => b.season - a.season);
    const rivals = team.rivals || [];
    const derbies = team.derbies || [];
    const friends = team.friends || [];
    const h2h = (team.h2h || []).slice(0, 25);

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Команды', href: '#/teams' }, { label: name }])}
      <div class="profilehero">
        <span class="profilehero__crest">${crestFor(team) ? `<img src="${esc(crestFor(team))}" alt="" onerror="this.remove()">` : esc(initials(name))}</span>
        <div class="profilehero__body">
          <h1>${esc(name)}</h1>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${esc(team.country || '—')}</span>
            <span class="tag">${tot.seasons} ${plural(tot.seasons, 'сезон', 'сезона', 'сезонов')} в Суперлиге</span>
            ${tot.titles ? `<span class="tag tag--gold">${icon('trophy')} ${tot.titles} ${plural(tot.titles, 'титул', 'титула', 'титулов')}</span>` : ''}
            ${team.strength ? `<span class="tag">Сила состава ${team.strength}</span>` : ''}
          </div>
        </div>
        <div class="profilehero__actions">
          <a class="btn btn--sm" href="#/tables?q=${encodeURIComponent(team.name)}">${icon('table')} Таблицы</a>
          <a class="btn btn--sm" href="${vsUrl('team', team.id)}">${icon('chart')} Сравнить</a>
        </div>
      </div>

      <div class="grid2">
        <div class="card"><div class="card__head"><span class="card__ic">${icon('chart')}</span><h2>Итоги за все сезоны</h2></div>
          <div class="card__body">
            ${kvRow('Матчей всего', numRu(tot.matches))}
            ${kvRow('Победы · ничьи · поражения', `${tot.wins || 0} · ${tot.draws || 0} · ${tot.losses || 0}`)}
            ${kvRow('Забито · пропущено', `${numRu(tot.goalsFor)} · ${numRu(tot.goalsAgainst)}`)}
            ${kvRow('Разница мячей', diffRu((tot.goalsFor || 0) - (tot.goalsAgainst || 0)))}
            ${kvRow('Очки группового этапа', numRu(tot.groupPoints))}
            ${kvRow('Серий в плей-офф', numRu((team.playoff || []).length))}
            ${tot.bestSeason ? kvRow('Лучший сезон', `Сезон ${tot.bestSeason.season} · ${tot.bestSeason.place} место в группе ${esc(tot.bestSeason.group || '')}`) : ''}
          </div>
        </div>

        <div class="card"><div class="card__head"><span class="card__ic">${icon('trophy')}</span><h2>Трофеи и достижения</h2></div>
          <div class="card__body">
            ${(team.trophies || []).length
              ? (team.trophies || []).map((x) => `<div class="kv"><span>${esc(x.title)}</span><span>сезон ${x.season}</span></div>`).join('')
              : '<p class="hint">Титулов чемпиона Суперлиги пока нет.</p>'}
            ${playoff.filter((p) => p.round.toLowerCase().indexOf('финал') === 0).length
              ? `<div class="divider"></div><p class="hint" style="margin:0">Финал: ${playoff.filter((p) => p.round.toLowerCase().indexOf('финал') === 0).map((p) => `${p.season} — ${p.result === 'win' ? 'победа' : 'поражение'} (${esc(p.score)})`).join(' · ')}</p>` : ''}
          </div>
        </div>
      </div>

      <div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('calendar')}</span><h2>Сезоны</h2></div>
        <div class="card__body card__body--flush">
          <div class="tablewrap"><table class="ptable">
            <thead><tr><th>Сезон</th><th>Группа</th><th class="num">Место</th><th class="num">И</th><th class="num">В</th><th class="num">Н</th><th class="num">П</th><th class="num">Голы</th><th class="num">±</th><th class="num">Очки</th><th>Плей-офф</th></tr></thead>
            <tbody>${seasons.map((r) => `<tr>
              <td>${r.season}${r.state === 'live' ? ' <span class="pill pill--live">идёт</span>' : ''}</td>
              <td>${esc(r.group || '—')}</td>
              <td class="num">${r.place || '—'}</td>
              <td class="num">${numRu(r.matches)}</td>
              <td class="num">${r.wins || 0}</td>
              <td class="num">${r.draws || 0}</td>
              <td class="num">${r.losses || 0}</td>
              <td class="num">${r.goalsFor || 0}:${r.goalsAgainst || 0}</td>
              <td class="num">${diffRu((r.goalsFor || 0) - (r.goalsAgainst || 0))}</td>
              <td class="num">${numRu(r.groupPoints)}</td>
              <td>${esc(stageLabel(r) || '—')}</td>
            </tr>`).join('')}</tbody>
          </table></div>
        </div>
      </div>

      ${playoff.length ? `<div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('medal')}</span><h2>Плей-офф: все серии</h2></div>
        <div class="card__body card__body--flush"><div class="tablewrap"><table class="ptable">
          <thead><tr><th>Сезон</th><th>Стадия</th><th>Соперник</th><th class="num">Счёт</th><th>Итог</th></tr></thead>
          <tbody>${playoff.map((p) => `<tr>
            <td>${p.season}</td>
            <td>${esc(p.round)}</td>
            <td>${miniTeam(p.opponent, p.opponentId)}</td>
            <td class="num">${esc(p.score)}</td>
            <td>${p.result === 'win' ? '<span class="win">прошёл</span>' : p.result === 'loss' ? '<span class="loss">вылет</span>' : '—'}</td>
          </tr>`).join('')}</tbody>
        </table></div></div></div>` : ''}

      ${(team.topPlayers || []).length ? `<div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('user')}</span><h2>Лучшие игроки клуба по Суперлиге</h2></div>
        <div class="card__body">${team.topPlayers.map((p) => `
          <div class="playerrow">${miniPlayer(p.player, `Сезон ${p.season}${p.position ? ' · ' + p.position.toLowerCase() : ''}`)}
            <span class="playerrow__stats"><b>${numRu(p.goals)}</b> гол · <b>${numRu(p.assists)}</b> пас${p.cleanSheets ? ` · <b>${numRu(p.cleanSheets)}</b> сух.` : ''}${p.rating ? ` · оценка ${p.rating}` : ''}</span>
          </div>`).join('')}</div></div>` : ''}

      <div class="grid2" style="margin-top:12px">
        <div class="card"><div class="card__head"><span class="card__ic">${icon('ball')}</span><h2>Принципиальные соперники</h2></div>
          <div class="card__body">
            ${rivals.length ? rivals.map((r) => `<div class="relrow">${miniTeam(r.name, r.id, r.note)}${r.record ? `<span class="relrow__rec">${esc(r.record)}</span>` : ''}</div>`).join('')
              : '<p class="hint">Соперники подтягиваются из Википедии и по данным личных встреч.</p>'}
          </div>
        </div>
        <div class="card"><div class="card__head"><span class="card__ic">${icon('flag')}</span><h2>Дерби</h2></div>
          <div class="card__body">
            ${derbies.length ? derbies.map((d) => `<div class="relrow">${miniTeam(d.name, d.id, d.note)}</div>`).join('')
              : '<p class="hint">Дерби своего города/страны подсвечиваются автоматически.</p>'}
          </div>
        </div>
      </div>

      <div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('users')}</span><h2>Дружеские клубы</h2></div>
        <div class="card__body">
          ${friends.length ? friends.map((f) => `<div class="relrow">${miniTeam(f.name, f.id, f.note)}</div>`).join('')
            : '<p class="hint">Дружеские связи: кураторский список плюс клубы, с которыми больше всего общих игроков.</p>'}
        </div>
      </div>

      ${h2h.length ? `<div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('table')}</span><h2>Личные встречи по данным Суперлиги</h2>
        <span class="card__more">${h2h.length} ${plural(h2h.length, 'соперник', 'соперника', 'соперников')}</span></div>
        <div class="card__body card__body--flush"><div class="tablewrap"><table class="ptable">
          <thead><tr><th>Соперник</th><th class="num">И</th><th class="num">В</th><th class="num">Н</th><th class="num">П</th><th class="num">Голы</th><th class="num">Последняя</th></tr></thead>
          <tbody>${h2h.map((x) => `<tr>
            <td>${miniTeam(x.opponent, x.opponentId)}</td>
            <td class="num">${x.meets}</td>
            <td class="num">${x.wins}</td>
            <td class="num">${x.draws}</td>
            <td class="num">${x.losses}</td>
            <td class="num">${x.goalsFor}:${x.goalsAgainst}</td>
            <td class="num">${x.last || '—'}</td>
          </tr>`).join('')}</tbody>
        </table></div></div></div>` : ''}

      ${footTeamBlock(team)}

      ${(team.wiki && (team.wiki.extract || team.wiki.url)) ? `<div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('news')}</span><h2>Из Википедии</h2>
        ${team.wiki.url ? `<a class="card__more" href="${esc(team.wiki.url)}" target="_blank" rel="noopener">Открыть статью ↗</a>` : ''}</div>
        <div class="card__body"><p class="wikitext">${esc(team.wiki.extract || '')}</p></div></div>` : ''}
    `;
  }

  function renderPlayerProfile(rawName) {
    const P = profiles().players || {};
    const player = P[rawName];
    if (!player) {
      app.innerHTML = `${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Игроки', href: '#/players' }, { label: 'Не найдено' }])}
        <div class="card"><div class="empty"><strong>Игрок не найден</strong>
        <span class="hint">Попробуйте найти его через раздел «Игроки».</span>
        <a class="btn" href="#/players">← Все игроки</a></div></div>`;
      return;
    }
    const statless = !!player.squad && !(player.tables || []).length;
    const nums = (v) => (statless ? '—' : numRu(v));
    const totals = player.totals || {};
    const seasons = Object.keys(player.bySeason || {}).map(Number).sort((a, b) => b - a);
    const clubs = player.clubs || [];
    const photo = player.photo || photoOf(player.name);
    const wiki = player.wiki || {};
    const tablesList = (player.tables || []).slice().sort((a, b) => (b.season || 0) - (a.season || 0));

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Игроки', href: '#/players' }, { label: player.name }])}
      <div class="profilehero">
        <span class="profilehero__face">${photo ? `<img src="${esc(photo)}" alt="" onerror="this.remove()">` : esc(initials(player.name))}</span>
        <div class="profilehero__body">
          <h1>${esc(player.name)}</h1>
          <div class="pagehead__meta">
            ${clubs.length ? clubs.map((c) => `<span class="tag tag--accent" data-team="${esc(c.id)}" role="link" tabindex="0" title="${(c.seasons || []).join(', ')}">${esc(teamDisplay(c.name))}${(c.seasons || []).length ? ' · ' + c.seasons.join(', ') : ''}</span>`).join('') : ''}
            ${(player.seasons || []).map((s) => `<span class="tag">${s}</span>`).join('')}
            ${statless ? `<span class="tag tag--accent">в составе клуба</span>` : ''}
            ${wiki.position ? `<span class="tag">${esc(wiki.position)}</span>` : ''}
            ${wiki.citizenship ? `<span class="tag">${esc(wiki.citizenship)}</span>` : ''}
            ${wiki.birth ? `<span class="tag">${icon('calendar')} ${esc(wiki.birth)}</span>` : ''}
          </div>
        </div>
        <div class="profilehero__actions">
          <a class="btn btn--sm" href="${vsUrl('player', player.name)}">${icon('chart')} Сравнить</a>
        </div>
      </div>

      ${statless ? `<div class="notice">${icon('users')}
        <div><b>Профиль из состава клуба.</b> Игрок пока не появлялся в таблицах Суперлиги — собраны позиция, клуб и справка.
        Статистика подтянется автоматически, как только он попадёт в турнирные таблицы.
        <a href="#/vs/player">Сравнить с другим игроком →</a></div></div>` : ''}

      <div class="grid2">
        <div class="card"><div class="card__head"><span class="card__ic">${icon('chart')}</span><h2>${statless ? 'Статистика' : 'Итоги по Суперлиге'}</h2></div>
          <div class="card__body">
            ${kvRow('Голы', nums(totals.goals))}
            ${kvRow('Передачи', nums(totals.assists))}
            ${kvRow('Сухие матчи', nums(totals.cleanSheets))}
            ${kvRow('Матчи', nums(totals.matches))}
            ${kvRow('Средняя оценка', totals.avgRating ? String(totals.avgRating) : '—')}
          </div>
        </div>
        <div class="card"><div class="card__head"><span class="card__ic">${icon('trophy')}</span><h2>Награды</h2></div>
          <div class="card__body">
            ${awardRows(player).length
              ? awardRows(player).map((a) => `<div class="kv"><span>${esc(a.title)}${a.value ? ` — ${esc(String(a.value))}${a.unit ? ' ' + esc(a.unit) : ''}` : ''}</span><span class="muted">${a.season ? 'сезон ' + a.season : ''}</span></div>`).join('')
              : '<p class="hint">Индивидуальных наград в базе нет.</p>'}
          </div>
        </div>
      </div>

      ${clubs.length ? `<div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('trophy')}</span><h2>${statless ? 'Клуб в базе' : 'Клубы в Суперлиге'}</h2></div>
        <div class="card__body">${clubs.map((c) => `<div class="relrow">${miniTeam(c.name, c.id, (c.seasons || []).length ? 'сезоны ' + c.seasons.join(', ') : '')}</div>`).join('')}</div></div>` : ''}

      ${seasons.length ? `<div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('calendar')}</span><h2>По сезонам</h2></div>
        <div class="card__body card__body--flush"><div class="tablewrap"><table class="ptable">
          <thead><tr><th>Сезон</th><th class="num">Голы</th><th class="num">Передачи</th><th class="num">Сухие</th><th class="num">Матчи</th><th class="num">Оценка</th></tr></thead>
          <tbody>${seasons.map((s) => { const v = player.bySeason[String(s)] || {}; return `<tr>
            <td>${s}</td><td class="num">${numRu(v.goals)}</td><td class="num">${numRu(v.assists)}</td>
            <td class="num">${numRu(v.cleanSheets)}</td><td class="num">${numRu(v.matches)}</td><td class="num">${v.rating ? v.rating : '—'}</td>
          </tr>`; }).join('')}</tbody>
        </table></div></div></div>` : ''}

      ${tablesList.length ? `<div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('layers')}</span><h2>Все таблицы с этим игроком</h2>
        <span class="card__more">${tablesList.length}</span></div>
        <div class="card__body">${tablesList.slice(0, 40).map((x) => `<a class="tablerow" href="${urlTable(x.tableId)}?q=${encodeURIComponent(player.name)}">
          <span class="tablerow__name">${esc(x.table || '')}</span>
          <span class="tablerow__meta">${esc(x.section || '')}${x.season ? ' · ' + x.season : ''}</span>
        </a>`).join('')}${tablesList.length > 40 ? `<p class="hint">и ещё ${tablesList.length - 40}</p>` : ''}</div></div>` : ''}

      ${footPlayerBlock(rawName, player)}

      ${(wiki.extract || wiki.url) ? `<div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('news')}</span><h2>Из Википедии</h2>
        ${wiki.url ? `<a class="card__more" href="${esc(wiki.url)}" target="_blank" rel="noopener">Открыть статью ↗</a>` : ''}</div>
        <div class="card__body"><p class="wikitext">${esc(wiki.extract || '')}</p></div></div>` : ''}
    `;
  }

  /* ---------------- графики ---------------- */
  const METRIC_PRIORITY = ['points', 'totalPoints', 'goalsFor', 'goals', 'ppg', 'pointsFor', 'wins', 'winPct', 'ovr', 'value', 'totalValue'];
  const LABEL_PRIORITY = ['team', 'player', 'name', 'team1', 'homeTeam', 'country', 'round'];

  function chartsHTML(t, nums) {
    if (!nums.length) return '';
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
      .map((r) => ({ label: labelI >= 0 && r[labelI] ? clean(r[labelI]) : '—', value: isNum(r[idx]) ? r[idx] : 0 }))
      .filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
    const top = data.slice(0, 10);
    if (!top.length) return '';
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
          ${top.map((x) => `<div class="bar">
            <span class="bar__label" title="${esc(x.label)}">${esc(x.label)}</span>
            <span class="bar__track"><span class="bar__fill" style="width:${Math.max(3, (x.value / max) * 100).toFixed(1)}%"></span></span>
            <span class="bar__val">${esc(fmt(x.value))}</span>
          </div>`).join('')}
        </div>
      </div>
      <div class="chartcard">
        <div class="chartcard__head"><h3>Распределение · ${esc(labelOf(t.c[idx]))}</h3><span>доли</span></div>
        <div class="donut">
          <svg viewBox="0 0 140 140" aria-hidden="true">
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
      const t = tableById(S.table.forId);
      const nums = t.c.map((c, i) => ({ c, i })).filter(({ c }) => c[2] === 'n');
      $('#chartsBlock').innerHTML = chartsHTML(t, nums);
      bindCharts();
    };
  }

  /* ---------------- КАТАЛОГ ТАБЛИЦ ---------------- */
  function renderCatalog() {
    const C = S.cat;
    const all = S.data.tables;
    const q = C.q.toLowerCase().trim();
    const games = C.game === 'all' ? GAME_IDS : [C.game];
    const seasons = C.season === 'all' ? S.data.seasons : [Number(C.season)];
    const secs = [...new Set(all.map((t) => t.sec))].sort((a, b) => a.localeCompare(b, 'ru'));
    const secLabel = {};
    all.forEach((t) => { if (secLabel[t.sec] === undefined) secLabel[t.sec] = viewSec(t); });

    let list = all.filter((t) => games.includes(t.g) && seasons.includes(Number(t.s)));
    if (C.sec !== 'all') list = list.filter((t) => t.sec === C.sec);
    if (!C.empty) list = list.filter((t) => t.r.length);
    if (q) list = list.filter((t) => (t.n + ' ' + t.sec + ' ' + GAME_NAME[t.g]).toLowerCase().includes(q));
    list = list.sort((a, b) => a.g.localeCompare(b.g) || a.s - b.s || a.sec.localeCompare(b.sec, 'ru') || a.n.localeCompare(b.n, 'ru'));

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Все таблицы' }])}
      <div class="pagehead">
        <div>
          <h1>Каталог таблиц</h1>
          <div class="pagehead__sub">Единый список всех ${all.length} таблиц проекта: фильтруйте по игре, сезону и разделу.</div>
        </div>
      </div>

      <div class="commonstrip">
        <span class="commonstrip__label">${icon('layers')} Итоги и рейтинги</span>
        <span class="hint">не привязаны к сезону — история, зал славы, «все сезоны»</span>
        <a class="btn btn--sm" href="#/common">Открыть раздел ${icon('chevR')}</a>
      </div>

      <div class="filters">
        <div class="chips">
          <button class="chip ${C.game === 'all' ? 'is-active' : ''}" data-cg="all">Все игры</button>
          ${GAME_IDS.map((g) => `<button class="chip ${C.game === g ? 'is-active' : ''}" data-cg="${g}">${GAME_NAME[g]}</button>`).join('')}
        </div>
        <div class="chips">
          <button class="chip ${C.season === 'all' ? 'is-active' : ''}" data-cs="all">Все сезоны</button>
          ${S.data.seasons.map((s) => `<button class="chip ${String(C.season) === String(s) ? 'is-active' : ''}" data-cs="${s}">${s}</button>`).join('')}
        </div>
        <select id="catSec" class="btn" style="max-width:230px">
          <option value="all">Все разделы</option>
          ${secs.map((s) => `<option value="${esc(s)}" ${C.sec === s ? 'selected' : ''}>${esc(secLabel[s] || s)}</option>`).join('')}
        </select>
        <label class="searchfield" style="flex:1 1 200px">${icon('search')}
          <input id="catQ" type="search" placeholder="Название таблицы…" value="${esc(C.q)}"></label>
        <button class="btn ${C.empty ? 'is-on' : ''}" id="catEmpty" type="button">${icon(C.empty ? 'check' : 'minus')} Пустые</button>
      </div>

      <div class="panel">
        <div class="panel__head"><h2>${icon('table')} Найдено: ${list.length}</h2>
          <span class="hint">${list.reduce((a, t) => a + t.r.length, 0).toLocaleString('ru-RU')} строк</span></div>
        ${list.length ? `<div class="tablewrap"><table class="data data--stack">
          <thead><tr><th>Таблица</th><th>Раздел</th><th>Игра</th><th class="num">Сезон</th><th class="num">Строк</th><th class="num">Обновлено</th></tr></thead>
          <tbody>${list.slice(0, 400).map((t) => `<tr>
            <td data-label="Таблица"><a href="${urlTable(t.i)}" style="color:var(--accent)">${esc(viewName(t))}</a></td>
            <td class="dim" data-label="Раздел">${esc(viewSec(t))}</td>
            <td class="dim" data-label="Игра">${GAME_NAME[t.g]}</td>
            <td class="num" data-label="Сезон">${t.s}</td>
            <td class="num" data-label="Строк">${t.r.length || '—'}</td>
            <td class="num dim" data-label="Обновлено">${esc(t.u || '')}</td>
          </tr>`).join('')}</tbody>
        </table></div>` : `<div class="empty">Ничего не найдено — измените фильтры.</div>`}
        ${list.length > 400 ? `<div class="tablefoot"><span>Показано 400 из ${list.length} — уточните фильтр</span></div>` : ''}
      </div>
    `;

    $$('[data-cg]').forEach((b) => b.addEventListener('click', () => { C.game = b.dataset.cg; renderCatalog(); }));
    $$('[data-cs]').forEach((b) => b.addEventListener('click', () => { C.season = b.dataset.cs === 'all' ? 'all' : Number(b.dataset.cs); renderCatalog(); }));
    $('#catSec').onchange = (e) => { C.sec = e.target.value; renderCatalog(); };
    $('#catEmpty').onclick = () => { C.empty = !C.empty; renderCatalog(); };
    const cq = $('#catQ');
    let tid;
    cq.oninput = (e) => {
      clearTimeout(tid);
      const v = e.target.value;
      tid = setTimeout(() => { C.q = v; renderCatalog(); const i = $('#catQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 220);
    };
  }

  /* ---------------- СТРАНЫ ---------------- */
  function renderCountries() {
    const d = S.data;
    const cs = d.countries || [];
    const maxPts = Math.max(1, ...cs.map((c) => c.totalPoints || 0));
    const cur = String(S.countriesSeason || d.currentSeason);
    const quotas = (d.analytics.quotas[cur] || {}).quotas || [];
    const qual = (d.analytics.qualified[cur] || {}).applied || [];
    const champ = (d.analytics.championshipResults[cur] || {}).championships || [];

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Страны' }])}
      <div class="pagehead">
        <div>
          <h1>Страны и чемпионаты</h1>
          <div class="pagehead__sub">Историческая таблица стран Суперлиги, квоты и итоги национальных чемпионатов.</div>
          <div class="pagehead__meta"><span class="tag tag--accent">${cs.length} ${plural(cs.length, 'страна', 'страны', 'стран')}</span><span class="tag">за всю историю</span></div>
        </div>
      </div>

      ${countriesMapHTML(cs)}

      <div class="panel">
        <div class="panel__head"><h2>${icon('flag')} Таблица стран — за всю историю</h2></div>
        <div class="tablewrap"><table class="data">
          <thead><tr><th class="idx">#</th><th>Страна</th><th>Чемпионат</th><th class="num">Участий</th><th class="num">Команд</th>
            <th class="num">Очки СЛ</th><th class="num">Бонусы</th><th class="num">Всего</th><th>Доля</th><th>Лучшая стадия</th><th>Лучшая команда</th><th class="num">Сезон</th></tr></thead>
          <tbody>${cs.map((c, i) => `<tr>
            <td class="idx"><span class="rank-badge ${i < 3 ? 'rank-badge--' + (i + 1) : ''}">${i + 1}</span></td>
            <td><strong>${esc(c.flag || '')} ${esc(c.countryName)}</strong></td>
            <td class="dim">${esc(c.leagueName || '—')}</td>
            <td class="num">${fmt(c.totalParticipants)}</td>
            <td class="num">${fmt(c.uniqueTeams)}</td>
            <td class="num">${fmt(c.standingsPoints)}</td>
            <td class="num">${fmt(c.stageBonus)}</td>
            <td class="num"><strong>${fmt(c.totalPoints)}</strong></td>
            <td style="min-width:110px"><span class="bar__track" style="display:block;height:8px"><span class="bar__fill" style="display:block;width:${((c.totalPoints || 0) / maxPts * 100).toFixed(1)}%"></span></span></td>
            <td><span class="badge badge--champ">${esc(c.bestStageLabel || '—')}</span></td>
            <td>${esc(c.bestTeam || '—')}</td>
            <td class="num">${fmt(c.bestSeason)}</td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>

      <div class="filters" style="margin-top:16px">
        <span class="hint">Сезон:</span>
        <div class="chips">${d.seasons.map((s) => `<button class="chip ${String(s) === cur ? 'is-active' : ''}" data-cs="${s}">${s}</button>`).join('')}</div>
      </div>

      <div class="grid grid--2">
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
          <div style="max-height:320px;overflow:auto;display:flex;flex-direction:column;gap:9px">
            ${qual.map((q) => `<div>
              <div style="font-size:12.5px;font-weight:600;margin-bottom:3px">${esc(q.countryName)} <span class="muted">· ${q.teamsApplied}</span></div>
              <div class="chips">${(q.teams || []).map((tm) => `<span class="tag">${esc(tm)}</span>`).join('')}</div>
            </div>`).join('') || '<p class="hint">Нет заявленных команд за этот сезон.</p>'}
          </div>
        </div>
      </div>

      ${champ.length ? `<div class="panel" style="margin-top:16px">
        <div class="panel__head"><h2>${icon('trophy')} Итоги чемпионатов · сезон ${cur}</h2></div>
        <div class="tablewrap"><table class="data">
          <thead><tr><th>Страна</th><th>Чемпионат</th><th class="num">Уровень</th><th>Топ-3</th></tr></thead>
          <tbody>${champ.map((c) => `<tr>
            <td><strong>${esc(c.countryName)}</strong></td>
            <td class="dim">${esc(c.leagueName)}</td>
            <td class="num">${c.tier}</td>
            <td>${(c.topTeams || []).map((tm) => `<span class="tag" style="margin-right:5px">${tm.position}. ${esc(tm.team)} · ${tm.points}</span>`).join('')}</td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>` : ''}
    `;

    $$('[data-cs]').forEach((b) => b.addEventListener('click', () => { S.countriesSeason = Number(b.dataset.cs); renderCountries(); }));
  }

  /* ---------------- ИГРОКИ ---------------- */
  function renderPlayers() {
    const val = (p, keys, mode = 'max') => {
      for (const k of keys) { const v = p.num[k]; if (v && v.n) return mode === 'sum' ? v.sum : v.max; }
      return null;
    };
    const score = (p) => (val(p, ['ovr']) || 0) * 2 + (val(p, ['goals']) || 0) * 3 + (val(p, ['assists']) || 0) * 2 +
      (val(p, ['ppg']) || 0) + (val(p, ['avgRating']) || 0) + (val(p, ['cleanSheets']) || 0) * 2;

    const all = S.idx.players.filter((p) => p.game === S.players.game);
    const q = S.players.q.toLowerCase().trim();
    const list = (q ? all.filter((p) => p.name.toLowerCase().includes(q) || (p.team || '').toLowerCase().includes(q)) : all.slice())
      .sort((a, b) => score(b) - score(a));
    const STAT_DEFS = [
      ['ovr', 'OVR'], ['ppg', 'О/И'], ['goals', 'Голы'], ['assists', 'Пасы'], ['cleanSheets', 'Сухари'],
      ['avgRating', 'Оценка'], ['rpg', 'П/И'], ['apg', 'Пер/И'], ['bestRating', 'Лучший матч'],
      ['points', 'Очки'], ['matches', 'Матчи'], ['age', 'Возр.'],
    ];
    const keyStats = (p) => STAT_DEFS.filter(([k]) => p.num[k] && p.num[k].n).map(([k, l]) => [l, fmt(p.num[k].max)]).slice(0, 8);

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Игроки' }])}
      <div class="pagehead">
        <div>
          <h1>Игроки</h1>
          <div class="pagehead__sub">Сводка по всем таблицам: команда, сезон, показатели и ссылки на записи.</div>
          <div class="pagehead__meta"><span class="tag tag--accent">${all.length} ${plural(all.length, 'игрок', 'игрока', 'игроков')} в таблицах</span>
            <span class="tag">${GAME_NAME[S.players.game]}</span>
            ${Object.values(profiles().players || {}).length ? `<span class="tag">${Object.values(profiles().players || {}).length} ${plural(Object.values(profiles().players || {}).length, 'профиль', 'профиля', 'профилей')} всего</span>` : ''}</div>
        </div>
      </div>

      <div class="filters">
        <div class="chips">${GAME_IDS.map((g) => `<button class="chip ${S.players.game === g ? 'is-active' : ''}" data-pg="${g}">${GAME_NAME[g]}</button>`).join('')}</div>
        <label class="searchfield" style="flex:1 1 240px">${icon('search')}
          <input id="pSearch" type="search" placeholder="Имя игрока или команда…" value="${esc(S.players.q)}"></label>
      </div>

      ${list.length ? `<div class="playerlist">
        ${list.slice(0, 240).map((p) => `<details class="playercard">
          <summary style="cursor:pointer;list-style:none">
            <div class="playercard__head">
              <span class="avatar">${photoOf(p.name) ? `<img class="avatar__img" src="${esc(photoOf(p.name))}" alt="" loading="lazy" decoding="async">` : esc(initials(p.name))}</span>
              <span style="min-width:0;flex:1">
                <span class="playercard__name" style="display:block">${esc(p.name)}</span>
                <span class="playercard__team">${esc(p.team || '—')} · ${[...p.seasons].sort().join(', ')}</span>
              </span>
              <span style="flex:0 0 auto;text-align:right">
                ${keyStats(p).slice(0, 2).map(([k, v]) => `<span style="display:block;font:600 12px var(--mono);color:var(--text-dim)">${esc(v)} <span class="muted" style="font-weight:400">${esc(k)}</span></span>`).join('')}
                ${(profiles().players || {})[p.name] ? `<a class="plink" href="${urlPlayer(p.name)}" onclick="event.stopPropagation()">профиль →</a>` : ''}
              </span>
            </div>
          </summary>
          <div style="margin-top:9px">
            ${keyStats(p).map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join('') || '<p class="hint">Нет числовых показателей.</p>'}
          </div>
          <div style="margin-top:10px;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:700">Записи в таблицах</div>
          <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">
            ${p.entries.slice(0, 8).map((e) => {
              const nums = e.table.c.map((c, i) => ({ c, i })).filter(({ c, i }) => c[2] === 'n' && isNum(e.row[i]) && e.row[i] !== 0).slice(0, 3);
              return `<a href="${urlTable(e.table.i)}?q=${encodeURIComponent(p.name)}" style="display:flex;justify-content:space-between;gap:10px;font-size:12.5px;color:var(--text-dim);padding:6px 9px;border:1px solid var(--line);border-radius:8px">
                <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(e.table.n)}</span>
                <span class="muted" style="flex:0 0 auto;font-family:var(--mono);font-size:11.5px">${nums.map(({ c, i }) => esc(fmt(e.row[i])) + ' ' + esc(labelOf(c).toLowerCase())).join(' · ')}</span>
              </a>`;
            }).join('')}
            ${p.entries.length > 8 ? `<span class="hint">и ещё ${p.entries.length - 8}</span>` : ''}
          </div>
        </details>`).join('')}
      </div>` : `<div class="card"><div class="empty"><strong>Игроки не найдены</strong><span class="hint">Попробуйте другую игру или запрос.</span></div></div>`}

      ${S.players.game === 'fc27' ? (() => {
        const withStats = new Set(all.map((x) => x.name));
        const extra = Object.values(profiles().players || {})
          .filter((x) => x.squad && !withStats.has(x.name))
          .filter((x) => !q || x.name.toLowerCase().includes(q) || ((x.clubs || [])[0] || {}).name && ((x.clubs || [])[0].name || '').toLowerCase().includes(q))
          .sort((a, b) => a.name.localeCompare(b.name, 'ru'));
        if (!extra.length) return '';
        const shown = extra.slice(0, 120);
        return `<div class="card" style="margin-bottom:16px">
          <div class="card__head"><span class="card__ic">${icon('users')}</span><h2>Игроки из составов клубов</h2>
            <span class="card__more">${extra.length} ${plural(extra.length, 'профиль', 'профиля', 'профилей')} · без статистики Суперлиги</span></div>
          <div class="card__body">
            <div class="sqgrid">
              ${shown.map((x) => {
                const club = (x.clubs || [])[0] || {};
                const pos = (x.wiki || {}).position || '';
                return `<a class="sqcard" href="${urlPlayer(x.name)}">
                  <span class="sqcard__face">${x.photo ? `<img src="${esc(x.photo)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : esc(initials(x.name))}</span>
                  <span class="sqcard__txt"><span class="sqcard__name">${esc(x.name)}</span>
                  <span class="sqcard__meta">${esc(teamDisplay(stripColor(club.name || '')))}${pos ? ' · ' + esc(pos) : ''}</span></span>
                </a>`;
              }).join('')}
            </div>
            ${extra.length > shown.length ? `<p class="hint" style="margin:10px 0 0">Показаны первые ${shown.length} — уточните поиск, чтобы найти остальных.</p>` : ''}
          </div>
        </div>`;
      })() : ''}
      <p class="hint" style="margin-top:14px">Показано ${Math.min(list.length, 240)} из ${list.length}. Сводка собирается из таблиц бомбардиров, ассистентов, вратарей, ростеров и наград.</p>
    `;

    $$('[data-pg]').forEach((b) => b.addEventListener('click', () => { S.players.game = b.dataset.pg; renderPlayers(); }));
    const ps = $('#pSearch');
    let tid;
    ps.oninput = (e) => {
      clearTimeout(tid);
      const v = e.target.value;
      tid = setTimeout(() => { S.players.q = v; renderPlayers(); const i = $('#pSearch'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200);
    };
  }

  /* ---------------- АНАЛИТИКА ---------------- */
  const FIELD_LABELS = {
    team: 'Команда', country: 'Страна', group: 'Группа', position: 'Место', role: 'Роль',
    points: 'Очки', totalPoints: 'Всего очков', groupPoints: 'Очки группы', stageBonus: 'Бонусы',
    wins: 'В', losses: 'П', draws: 'Н', winPct: '% побед', pointsFor: 'Очки за', pointsAgainst: 'Очки против',
    goalsFor: 'Забито', goalsAgainst: 'Пропущено', avgOppPoints: 'Соперники, ср. очки', sos: 'SOS',
    powerIndex: 'Power Index', championshipProbability: 'Шанс, %', diff: 'Разница',
    player: 'Игрок', coach: 'Тренер', cleanSheets: 'Сухари', matches: 'Матчи', games: 'Игры',
    cleanSheetPct: '% сухих матчей', score: 'Скор', season: 'Сезон', totalTeams: 'Команд', totalGoals: 'Голов',
    totalWins: 'Побед', totalDraws: 'Ничьих', totalLosses: 'Поражений', avgGoalsPerTeam: 'Голов/команда',
    lastSeasonStatus: 'Было', currentStatus: 'Стало', note: 'Примечание', date: 'Дата',
    teamGoalsAgainst: 'Пропущено (команда)', goalsAgainstPerGame: 'Пропущено/игра',
  };

  function autoTable(title, rows, preferred, opts = {}) {
    if (!rows || !rows.length) return '';
    const keys = new Set();
    for (const r of rows) for (const [k, v] of Object.entries(r)) {
      if (v === null || v === undefined || typeof v === 'object') continue;
      keys.add(k);
    }
    let cols = preferred.filter((k) => keys.has(k));
    for (const k of keys) {
      if (cols.includes(k) || !FIELD_LABELS[k]) continue;
      if (cols.length < (opts.max || 9)) cols.push(k);
    }
    if (!cols.length) cols = [...keys].slice(0, 6);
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


  /* ---------------- Аналитика NBA: графики ---------------- */
  function svgBars(items, opts = {}) {
    const w = 860, rowH = opts.rowH || 22, padL = opts.padL || 190, padR = 52;
    const h = items.length * rowH + 10;
    const vals = items.map((i) => Number(i.value) || 0);
    const hi = opts.max || Math.max(...vals, 1);
    const lo = opts.base !== undefined ? opts.base : Math.min(0, ...vals);
    const span = (hi - lo) || 1;
    const innerW = w - padL - padR;
    return `<svg class="chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMinYMin meet" role="img">
      ${items.map((it, n) => {
        const y = n * rowH + 4;
        const bw = Math.max(2, Math.round(((Number(it.value) - lo) / span || 0) * innerW));
        return `<g>
          <text x="0" y="${y + 13}" class="chart__lab">${esc(it.label)}</text>
          <rect x="${padL}" y="${y + 2}" width="${bw}" height="${rowH - 7}" rx="4" fill="${it.color || '#22d3ee'}" opacity=".85"></rect>
          <text x="${padL + bw + 6}" y="${y + 13}" class="chart__val">${esc(it.note !== undefined ? it.note : it.value)}</text>
        </g>`;
      }).join('')}
    </svg>`;
  }

  function svgScatter(points, opts = {}) {
    const w = 860, h = 420, padL = 54, padR = 18, padT = 16, padB = 34;
    const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const X = (v) => padL + (v - x0) / (x1 - x0 || 1) * (w - padL - padR);
    const Y = (v) => h - padB - (v - y0) / (y1 - y0 || 1) * (h - padT - padB);
    const gridX = [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const v = x0 + (x1 - x0) * f;
      return `<line x1="${X(v)}" y1="${padT}" x2="${X(v)}" y2="${h - padB}" stroke="rgba(255,255,255,.07)"></line>
        <text x="${X(v)}" y="${h - padB + 16}" text-anchor="middle" class="chart__ax">${fmt(Math.round(v * 10) / 10)}</text>`;
    }).join('');
    const gridY = [0, 0.5, 1].map((f) => {
      const v = y0 + (y1 - y0) * f;
      return `<line x1="${padL}" y1="${Y(v)}" x2="${w - padR}" y2="${Y(v)}" stroke="rgba(255,255,255,.07)"></line>
        <text x="${padL - 8}" y="${Y(v) + 4}" text-anchor="end" class="chart__ax">${fmt(Math.round(v * 10) / 10)}</text>`;
    }).join('');
    const zero = y0 < 0 && y1 > 0 ? `<line x1="${padL}" y1="${Y(0)}" x2="${w - padR}" y2="${Y(0)}" stroke="rgba(255,255,255,.18)" stroke-dasharray="3 3"></line>` : '';
    return `<svg class="chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMinYMin meet" role="img">
      ${gridX}${gridY}${zero}
      <text x="${padL}" y="12" class="chart__ax">${esc(opts.yLabel || '')}</text>
      ${points.map((p) => `<g>
        <circle cx="${X(p.x)}" cy="${Y(p.y)}" r="5" fill="${p.color || '#22d3ee'}" opacity=".9"></circle>
        ${p.label ? `<text x="${X(p.x) + 7}" y="${Y(p.y) + 4}" class="chart__dot">${esc(p.label)}</text>` : ''}
      </g>`).join('')}
      <text x="${w - padR}" y="${h - 6}" text-anchor="end" class="chart__ax">${esc(opts.xLabel || '')}</text>
    </svg>`;
  }

  function renderNbaAnalytics() {
    const N = NBA_DATA();
    const teams = Object.entries(N.teams || {}).map(([name, t]) => ({ name, ...t }));
    const players = Object.values(N.players || {});
    const byPpg = teams.slice().sort((a, b) => b.ppg - a.ppg);
    const byIndex = teams.slice().sort((a, b) => Number(b.index) - Number(a.index));
    const tierColor = (tier) => (tier === 'Contender' ? '#f5c451' : tier === 'Dark horse' ? '#34d399'
      : tier === 'Playoff team' ? '#60a5fa' : tier === 'Play-in' ? '#a78bfa' : '#8b93a7');

    // распределение OVR
    const bins = [70, 75, 80, 85, 90, 95];
    const hist = bins.map((b, n) => {
      const hi = bins[n + 1] || 100;
      return { label: `${b}–${hi - 1}`, value: players.filter((p) => Number(p.ovr) >= b && Number(p.ovr) < hi).length, color: b >= 90 ? '#f5c451' : b >= 85 ? '#34d399' : b >= 80 ? '#60a5fa' : '#8b93a7' };
    });
    const top40 = players.map((p) => ({ label: p.name, value: (p.games40 || []).length, color: '#f5c451' }))
      .filter((x) => x.value > 0).sort((a, b) => b.value - a.value).slice(0, 10);

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: GAME_NAME[S.game], href: urlHome() }, { label: 'Аналитика' }])}
      <div class="pagehead">
        <div>
          <h1>Аналитика · NBA 2K27</h1>
          <div class="pagehead__sub">Сезон ${S.season} в цифрах: результативность клубов, баланс побед и разницы очков, индекс претендентов на титул и распределение силы составов.</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[S.game]}</span>
            <span class="tag">сезон ${S.season}</span>
            ${quarterTag(S.season)}
            <span class="tag">${teams.length} клубов</span>
            <span class="tag">${players.length} игроков</span>
          </div>
        </div>
        <div class="pagehead__actions">
          <a class="btn btn--sm" href="#/g/${S.game}/${S.season}/${encodeURIComponent('Playoff Picture')}">${icon('chart')} Playoff Picture</a>
          <a class="btn btn--sm" href="#/g/${S.game}/${S.season}/${encodeURIComponent('NBA — Title Contenders')}">${icon('trophy')} Претенденты</a>
        </div>
      </div>

      <div class="chartgrid">
        <div class="reccard">
          ${recHead('Претенденты на титул', '', 'Power index', 'Индекс: 55% побед + 30% разницы очков + 15% силы календаря')}
          <div class="chartbody">${svgBars(byIndex.slice(0, 15).map((t) => ({
            label: t.name, value: Number(t.index), note: fmt(t.index), color: tierColor(t.tier),
          })))}</div>
        </div>
        <div class="reccard">
          ${recHead('Очки за игру', '', 'PPG', 'Результативность атаки, все 30 клубов')}
          <div class="chartbody">${svgBars(byPpg.map((t) => ({
            label: t.name, value: t.ppg, note: fmt(t.ppg), color: t.ppg >= 124 ? '#f5c451' : t.ppg >= 119 ? '#34d399' : '#60a5fa',
          })), { rowH: 19, base: Math.max(0, Math.min(...byPpg.map((t) => t.ppg)) - 6) })}</div>
        </div>
      </div>

      <div class="reccard" style="margin-top:12px">
        ${recHead('Победы и разница очков', '', 'scatter', 'По горизонтали — процент побед, по вертикали — разница очков за игру')}
        <div class="chartbody">${svgScatter(byPpg.map((t, n) => ({
          x: Number(t.winPct), y: Number(t.diff),
          label: n < 8 || n > byPpg.length - 5 ? t.name.split(' ').slice(-1)[0] : '',
          color: t.conf === 'East' ? '#22d3ee' : '#f5c451',
        })), { xLabel: 'WIN %', yLabel: '+/-' })}</div>
        <div class="chartlegend"><span><i style="background:#22d3ee"></i> Восток</span><span><i style="background:#f5c451"></i> Запад</span></div>
      </div>

      <div class="chartgrid" style="margin-top:12px">
        <div class="reccard">
          ${recHead('Распределение OVR', '', 'игроки', 'Сколько игроков в каждой вилке рейтинга')}
          <div class="chartbody">${svgBars(hist, { padL: 90, rowH: 30, base: 0 })}</div>
        </div>
        <div class="reccard">
          ${recHead('Больше всех игр с 40+', '', 'топ-10', 'По количеству матчей с 40 и более очками')}
          <div class="chartbody">${top40.length ? svgBars(top40, { padL: 170, rowH: 26, base: 0 }) : '<p class="hint" style="padding:12px">Нет данных.</p>'}</div>
        </div>
      </div>`;
  }

  function renderAnalytics() {
    if (S.game === 'nba2k27' && window.SS_DATA && window.SS_DATA.nba) return renderNbaAnalytics();
    const d = S.data, a = d.analytics, sKey = String(S.season), fcLike = S.game === 'fc27';
    const records = fcLike ? (a.records[sKey] || {}).records || [] : [];
    const gk = fcLike ? (a.goalkeepers[sKey] || {}).goalkeepers || [] : [];
    const pred = (a.predictions[S.game + '_' + sKey] || {}).predictions || [];
    const sos = (a.sos[S.game + '_' + sKey] || {}).teams || [];
    const timeline = (a.timeline[S.game + '_' + sKey] || {}).events || [];
    const trends = (a.trends[S.game] || {}).seasons || [];
    const transKey = sKey === '2028' ? '2027_2028' : '2026_2027';
    const trans = (a.transitions[transKey] || {}).movements || [];

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: GAME_NAME[S.game], href: urlHome() }, { label: 'Аналитика' }])}
      <div class="pagehead">
        <div>
          <h1>Аналитика</h1>
          <div class="pagehead__sub">Рекорды, прогнозы, сила календаря, переходы и хронология. Игра и сезон берутся из панели слева.</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${GAME_NAME[S.game]}</span>
            <span class="tag">сезон ${sKey}</span>
            <a class="tag" href="${urlHome()}">сменить сезон</a>
          </div>
        </div>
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

      ${autoTable('Рейтинг вратарей · сезон ' + sKey, gk, ['player', 'team', 'cleanSheets', 'matches', 'cleanSheetPct', 'score'])}
      ${autoTable('Прогноз чемпионов · сезон ' + sKey, pred.slice(0, 24), ['team', 'country', 'wins', 'losses', 'winPct', 'pointsFor', 'totalPoints', 'powerIndex', 'championshipProbability'])}
      ${autoTable('Сила календаря (SOS) · сезон ' + sKey, sos.slice(0, 24), ['team', 'group', 'position', 'points', 'wins', 'losses', 'winPct', 'avgOppPoints', 'sos'])}
      ${autoTable('Исторические тренды · ' + GAME_NAME[S.game], trends, ['season', 'totalTeams', 'totalGoals', 'totalWins', 'totalDraws', 'totalLosses', 'avgGoalsPerTeam'])}
      ${autoTable('Переходы между сезонами ' + transKey.replace('_', ' → '), trans.slice(0, 40), ['team', 'lastSeasonStatus', 'currentStatus', 'note'])}

      ${timeline.length ? `<div class="panel">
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
        ? `<div class="card"><div class="empty"><strong>Для ${GAME_NAME[S.game]} · сезон ${sKey} аналитических выгрузок нет</strong>
           <span class="hint">Выберите другой сезон слева — например, 2027.</span></div></div>` : ''}
    `;
  }

  /* =========================================================
     МАТЧ-ЦЕНТР (футбол, EA FC 27)
     Все расчёты — из window.SSFoot (site/football.js).
     Табы: тур · форма · дом и гости · голы по минутам ·
           профиль игры · рейтинг лиг · прогнозы
     ========================================================= */
  const MD_TABS = [
    ['tour', 'Тур', 'calendar'],
    ['form', 'Форма', 'chart'],
    ['homeaway', 'Дом и гости', 'home'],
    ['minutes', 'Голы по минутам', 'clock'],
    ['profile', 'Профиль игры', 'ball'],
    ['leagues', 'Рейтинг лиг', 'flag'],
    ['predict', 'Прогнозы', 'crown'],
  ];

  function footLib() {
    const F = window.SSFoot;
    if (!F || !S.data) return null;
    try { F.build(S.data); } catch (e) { console.warn('SSFoot:', e); return null; }
    return F;
  }

  const mdState = () => (S.md || (S.md = { tab: 'tour', season: null, league: null, tour: null, team: '', predLeague: null, predTour: null }));

  function mdSeason(F) {
    const st = mdState();
    if (!st.season || !F.hasData(st.season)) {
      const withLeagues = F.seasons().filter((s) => F.leagues(s).length).pop();
      st.season = withLeagues || F.seasons().filter((s) => F.hasData(s)).pop() || String(S.season);
    }
    return String(st.season);
  }

  const formBadges = (str, extra = '') => {
    const chars = String(str || '').split('');
    if (!chars.length) return '<span class="hint">—</span>';
    return `<span class="fb ${extra}">${chars.map((c) => {
      const k = c.toLowerCase();
      const t = k === 'w' ? 'победа' : k === 'd' ? 'ничья' : 'поражение';
      return `<span class="fb__i fb__i--${k}" title="${t}">${k === 'w' ? 'В' : k === 'd' ? 'Н' : 'П'}</span>`;
    }).join('')}</span>`;
  };

  const mdEmpty = (text, hint) => `<div class="card"><div class="empty"><strong>${esc(text)}</strong>${hint ? `<span class="hint">${esc(hint)}</span>` : ''}</div></div>`;

  const mdSelect = (name, options, value) => `<label class="mdctl__f"><select data-md="${name}">${options.map((o) => `<option value="${esc(o[0])}" ${String(o[0]) === String(value) ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label>`;

  const mdTopLeague = (F, season) => {
    const best = F.leagueRatings(season)[0];
    return best ? best.key : '';
  };

  const mdSeasonChips = (F, season) => `<div class="chips">${F.seasons().filter((s) => F.hasData(s)).reverse().map((s) => `<button class="chip ${s === season ? 'is-active' : ''}" data-mdseason="${s}" type="button">${s}</button>`).join('')}</div>`;

  const fxRow = (m) => {
    const hw = m.hg > m.ag;
    const aw = m.ag > m.hg;
    const href = m.src === 'report' ? `#/news/${m.tableId}/${m.idx}` : `#/t/${m.tableId}`;
    return `<a class="fx" href="${href}" title="${esc(m.comp)}${m.tour ? ' · ' + m.tour + '-й тур' : ''}">
      <span class="fx__t fx__t--h ${hw ? 'is-win' : ''}">${esc(teamDisplay(stripColor(m.home)))}</span>
      <span class="fx__sc"><b>${m.hg}</b><i>:</i><b>${m.ag}</b></span>
      <span class="fx__t fx__t--a ${aw ? 'is-win' : ''}">${esc(teamDisplay(stripColor(m.away)))}</span>
    </a>`;
  };

  function mdDashCard() {
    const F = footLib();
    if (!F) return '';
    const season = F.seasons().filter((x) => F.leagues(x).length).pop();
    if (!season) return '';
    const lg = F.leagueRatings(season)[0];
    if (!lg) return '';
    const tours = F.toursList(season, lg.key);
    const last = tours[tours.length - 1];
    if (!last) return '';
    const list = F.round(season, last.tour, lg.key);
    return `<div class="card dashcard">
      <div class="card__head"><span class="card__ic">${icon('calendar')}</span><h2>${last.tour}-й тур · ${esc(lg.league)}</h2>
        <a class="card__more" href="#/matchday/tour">матч-центр →</a></div>
      <div class="card__body"><div class="fxlist fxlist--tight">${list.slice(0, 6).map(fxRow).join('')}</div>
        <p class="hint" style="margin:10px 0 0">${esc(lg.country)} · ${list.length} ${plural(list.length, 'матч', 'матча', 'матчей')} в туре, сезон ${season}</p></div>
    </div>`;
  }

  /* ---------- экран ---------- */
  function renderMatchday(tab) {
    const F = footLib();
    const st = mdState();
    st.tab = MD_TABS.some((t) => t[0] === tab) ? tab : 'tour';
    if (!F) {
      app.innerHTML = mdEmpty('Футбольная аналитика не загрузилась', 'Модуль site/football.js не подключён.');
      return;
    }
    const season = mdSeason(F);
    if (Number(S.season) !== Number(season)) { S.season = Number(season); renderSidebar(); }
    const sum = F.summary(season);
    const body = st.tab === 'tour' ? mdTourHTML(F, season)
      : st.tab === 'form' ? mdFormHTML(F, season)
      : st.tab === 'homeaway' ? mdHomeAwayHTML(F, season)
      : st.tab === 'minutes' ? mdMinutesHTML(F, season)
      : st.tab === 'profile' ? mdProfileHTML(F, season)
      : st.tab === 'leagues' ? mdLeaguesHTML(F, season)
      : mdPredictHTML(F, season);

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: GAME_NAME[S.game], href: urlHome() }, { label: 'Матч-центр' }])}
      <div class="pagehead">
        <div>
          <h1>Матч-центр</h1>
          <div class="pagehead__sub">Календарь туров, форма, дом и гости, минуты голов, профиль игры, рейтинг лиг и прогнозы — всё считается по матчам из открытых данных.</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">${numRu(sum.matches)} ${plural(sum.matches, 'матч', 'матча', 'матчей')}</span>
            <span class="tag">${numRu(sum.goals)} ${plural(sum.goals, 'гол', 'гола', 'голов')}</span>
            <span class="tag">${sum.goalsPerMatch.toFixed(2)} гола за матч</span>
            <span class="tag">${sum.leagues} ${plural(sum.leagues, 'лига', 'лиги', 'лиг')} · ${sum.tours} туров</span>
            <span class="tag">${sum.reports} ${plural(sum.reports, 'обзор', 'обзора', 'обзоров')}</span>
          </div>
        </div>
        <div class="pagehead__side">${mdSeasonChips(F, season)}</div>
      </div>
      <div class="md-tabs">${MD_TABS.map(([k, label, ic]) => `<a class="md-tab ${k === st.tab ? 'is-active' : ''}" href="#/matchday/${k}">${icon(ic)} ${label}</a>`).join('')}</div>
      ${body}
    `;

    $$('[data-mdseason]').forEach((b) => b.addEventListener('click', () => {
      st.season = b.dataset.mdseason;
      st.league = null; st.tour = null; st.team = ''; st.predLeague = null; st.predTour = null;
      renderMatchday(st.tab);
    }));
    $$('[data-md]').forEach((sel) => sel.addEventListener('change', () => {
      const k = sel.dataset.md;
      st[k] = k === 'tour' || k === 'predTour' ? Number(sel.value) : sel.value;
      if (k === 'league') { st.tour = null; }
      if (k === 'predLeague') { st.predTour = null; }
      if (k === 'predLeague') st.predLeague = sel.value;
      renderMatchday(st.tab);
    }));
  }

  /* ---------- тур ---------- */
  function mdTourHTML(F, season) {
    const st = mdState();
    const leagues = F.leagues(season);
    if (!leagues.length && !F.summary(season).reports) return mdEmpty('За сезон ' + season + ' матчей нет', 'Выберите другой сезон.');
    const comps = [['', 'Все турниры'], ...leagues.map((l) => [l.key, l.key])];
    if (st.league == null) st.league = mdTopLeague(F, season) || '';
    if (!comps.some((c) => c[0] === st.league)) st.league = '';
    if (!st.league) {
      // обзоры Суперлиги тоже матчи — добавим отдельным пунктом
      const rep = F.summary(season).reports;
      if (rep) comps.splice(1, 0, ['Суперлига', 'Суперлига (обзоры)']);
    }
    const tours = F.toursList(season, st.league || null);
    if (!tours.length) return mdEmpty('В выбранном турнире нет туров', 'Смените турнир.');
    let tour = Number(st.tour);
    if (!tours.some((t) => t.tour === tour)) { tour = tours[tours.length - 1].tour; st.tour = tour; }
    const list = F.round(season, tour, st.league || null);
    const byComp = new Map();
    list.forEach((m) => { if (!byComp.has(m.comp)) byComp.set(m.comp, []); byComp.get(m.comp).push(m); });
    const goals = list.reduce((a, m) => a + m.hg + m.ag, 0);
    const draws = list.filter((m) => m.hg === m.ag).length;
    const big = list.slice().sort((a, b) => Math.abs(b.hg - b.ag) - Math.abs(a.hg - a.ag))[0];

    return `
      <div class="mdctl">
        ${mdSelect('league', comps, st.league)}
        ${mdSelect('tour', tours.map((t) => [t.tour, `${t.tour}-й тур · ${t.count} матчей`]), tour)}
        <span class="mdctl__sum">${list.length} ${plural(list.length, 'матч', 'матча', 'матчей')} · ${goals} ${plural(goals, 'гол', 'гола', 'голов')}${list.length ? ` · ${(goals / list.length).toFixed(2)} за матч` : ''} · ${draws} ${plural(draws, 'ничья', 'ничьи', 'ничьих')}</span>
      </div>
      ${[...byComp.entries()].map(([comp, ms]) => `
        <div class="panel">
          <div class="panel__head"><h2>${esc(comp)}</h2><span class="hint">${ms.length} ${plural(ms.length, 'матч', 'матча', 'матчей')}</span></div>
          <div class="fxlist">${ms.map(fxRow).join('')}</div>
        </div>`).join('')}
      ${big && Math.abs(big.hg - big.ag) >= 2 ? `<p class="hint">Крупнейшая победа тура: ${esc(teamDisplay(stripColor(big.home)))} — ${esc(teamDisplay(stripColor(big.away)))} ${big.hg}:${big.ag}.</p>` : ''}
    `;
  }

  /* ---------- форма ---------- */
  function mdFormHTML(F, season) {
    const st = mdState();
    const leagues = F.leagues(season);
    if (!leagues.length) return mdEmpty('Форма строится по матчам лиг', 'За сезон ' + season + ' календаря лиг нет — выберите 2028.');
    if (st.league == null || !leagues.some((l) => l.key === st.league)) st.league = mdTopLeague(F, season);
    const table = F.leagueTable(st.league, season);
    if (!table) return mdEmpty('Нет таблицы для этой лиги');
    const points5 = (s) => s.split('').reduce((a, c) => a + (c === 'W' ? 3 : c === 'D' ? 1 : 0), 0);
    const streakOf = (team) => {
      const all = F.form(team, { season, comp: st.league, all: true });
      if (!all.length) return '—';
      const last = all[all.length - 1].res;
      let n = 0;
      for (let i = all.length - 1; i >= 0 && all[i].res === last; i--) n++;
      return `${n} ${plural(n, 'матч', 'матча', 'матчей')} ${last === 'W' ? 'побед' : last === 'D' ? 'ничьих' : 'поражений'} подряд`;
    };
    const best5 = table.rows.slice().sort((a, b) => points5(b.form) - points5(a.form))[0];
    return `
      <div class="mdctl">${mdSelect('league', leagues.map((l) => [l.key, `${l.country} — ${l.league}`]), st.league)}
        <span class="mdctl__sum">последние 5 матчей в лиге · ${table.rows.length} команд</span></div>
      <div class="panel"><div class="panel__head"><h2>${esc(st.league)} · форма</h2><span class="hint">В / Н / П</span></div>
        <div class="tablewrap"><table class="data">
          <thead><tr><th class="idx">#</th><th>Команда</th><th>Форма</th><th class="num">Очки за 5</th><th class="num">Голы за 5</th><th>Серия</th><th class="num">Сила</th><th class="num">Очки</th><th class="num">±</th></tr></thead>
          <tbody>${table.rows.map((r) => {
            const f = F.form(r.team, { season, comp: st.league, n: 5 });
            const gf = f.reduce((a, x) => a + Number(x.score.split(':')[0]), 0);
            return `<tr>
              <td class="idx"><span class="rank-badge ${r.pos <= 3 ? 'rank-badge--' + r.pos : ''}">${r.pos}</span></td>
              <td><strong>${esc(teamDisplay(stripColor(r.team)))}</strong></td>
              <td>${formBadges(r.form)}</td>
              <td class="num"><strong>${points5(r.form)}</strong></td>
              <td class="num">${gf}</td>
              <td class="dim">${esc(streakOf(r.team))}</td>
              <td class="num dim">${r.strength ? r.strength.toFixed(2) : '—'}</td>
              <td class="num">${r.pts}</td>
              <td class="num">${diffRu(r.gd)}</td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>
      ${best5 ? `<p class="hint">Лучшая форма в лиге — ${esc(teamDisplay(stripColor(best5.team)))}: ${points5(best5.form)} ${plural(points5(best5.form), 'очко', 'очка', 'очков')} за 5 матчей (${formBadges(best5.form)}).</p>` : ''}
    `;
  }

  /* ---------- дом и гости ---------- */
  function mdHomeAwayHTML(F, season) {
    const st = mdState();
    const leagues = F.leagues(season);
    if (!leagues.length) return mdEmpty('Дом и гости считаются по матчам лиг', 'Выберите сезон 2028.');
    if (st.league == null || !leagues.some((l) => l.key === st.league)) st.league = mdTopLeague(F, season);
    const table = F.leagueTable(st.league, season);
    if (!table) return mdEmpty('Нет таблицы для этой лиги');
    const rows = table.rows.slice().sort((a, b) => (b.home.ppg - b.away.ppg) - (a.home.ppg - a.away.ppg));
    const homeBest = table.rows.slice().sort((a, b) => b.home.ppg - a.home.ppg)[0];
    const awayBest = table.rows.slice().sort((a, b) => b.away.ppg - a.away.ppg)[0];
    return `
      <div class="mdctl">${mdSelect('league', leagues.map((l) => [l.key, `${l.country} — ${l.league}`]), st.league)}
        <span class="mdctl__sum">отсортировано по разнице «дом минус гости»</span></div>
      <div class="panel"><div class="panel__head"><h2>${esc(st.league)} · дом и гости</h2><span class="hint">очки за игру</span></div>
        <div class="tablewrap"><table class="data">
          <thead><tr><th>Команда</th><th class="num">Дома: И</th><th class="num">В</th><th class="num">Н</th><th class="num">П</th><th class="num">Голы</th><th class="num">Очки</th><th class="num">За игру</th>
            <th class="num">В гостях: И</th><th class="num">В</th><th class="num">Н</th><th class="num">П</th><th class="num">Голы</th><th class="num">Очки</th><th class="num">За игру</th><th class="num">Δ</th></tr></thead>
          <tbody>${rows.map((r) => {
            const d = r.home.ppg - r.away.ppg;
            return `<tr>
              <td><strong>${esc(teamDisplay(stripColor(r.team)))}</strong></td>
              <td class="num">${r.home.p}</td><td class="num">${r.home.w}</td><td class="num">${r.home.d}</td><td class="num">${r.home.l}</td>
              <td class="num">${r.home.gf}:${r.home.ga}</td><td class="num">${r.home.pts}</td><td class="num"><strong>${r.home.ppg.toFixed(2)}</strong></td>
              <td class="num">${r.away.p}</td><td class="num">${r.away.w}</td><td class="num">${r.away.d}</td><td class="num">${r.away.l}</td>
              <td class="num">${r.away.gf}:${r.away.ga}</td><td class="num">${r.away.pts}</td><td class="num"><strong>${r.away.ppg.toFixed(2)}</strong></td>
              <td class="num ${d > 0 ? 'win' : d < 0 ? 'loss' : 'dim'}">${d > 0 ? '+' : ''}${d.toFixed(2)}</td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>
      <p class="hint">Лучше всех дома играет ${esc(teamDisplay(stripColor(homeBest.team)))} (${homeBest.home.ppg.toFixed(2)} очка за матч), в гостях — ${esc(teamDisplay(stripColor(awayBest.team)))} (${awayBest.away.ppg.toFixed(2)}).</p>
    `;
  }

  /* ---------- голы по минутам ---------- */
  function minutesChart(own, opp, maxVal) {
    const max = Math.max(1, maxVal || 1);
    const buckets = window.SSFoot.buckets;
    return `<div class="minchart">${buckets.map((b, i) => {
      const a = own[i] || 0;
      const c = opp[i] || 0;
      const bar = (v, cls) => (v ? `<span class="minchart__bar ${cls}" style="height:${Math.max(6, (v / max) * 100).toFixed(1)}%"><b>${v}</b></span>` : '');
      return `<div class="minchart__col" title="${b.label} мин: забито ${a}, пропущено ${c}">
        <div class="minchart__bars">${bar(a, 'minchart__bar--own')}${bar(c, 'minchart__bar--opp')}</div>
        <div class="minchart__lab">${b.label}</div>
      </div>`;
    }).join('')}</div>`;
  }

  function mdMinutesHTML(F, season) {
    const st = mdState();
    const teams = F.reportTeams(season);
    if (!teams.length) return mdEmpty('Голов по минутам за этот сезон нет', 'Разбор минут есть в обзорах Суперлиги — попробуйте 2026 или 2028.');
    if (!teams.includes(st.team)) st.team = teams.slice().sort((a, b) => F.minutes(b, season).goals - F.minutes(a, season).goals)[0] || teams[0];
    const m = F.minutes(st.team, season);
    const lg = F.leagueMinutes(season);
    const max = Math.max(...m.for, ...m.against, 1);
    const total = m.goals;
    const topBucket = F.buckets.reduce((best, b, i) => (m.for[i] > (best.n || 0) ? { n: m.for[i], label: b.label } : best), { n: 0, label: '—' });
    const late = m.scored.filter((x) => x >= 76).length;
    const early = m.scored.filter((x) => x <= 15).length;
    const oppLate = m.concededList.filter((x) => x >= 76).length;
    return `
      <div class="mdctl">${mdSelect('team', teams.slice().sort((a, b) => a.localeCompare(b, 'ru')).map((t) => [t, t]), st.team)}
        <span class="mdctl__sum">${m.matches} ${plural(m.matches, 'матч', 'матча', 'матчей')} с разбором минут · ${total} ${plural(total, 'гол', 'гола', 'голов')}</span></div>
      <div class="grid2">
        <div class="card"><div class="card__head"><span class="card__ic">${icon('clock')}</span><h2>${esc(st.team)}: когда забивает</h2></div>
          <div class="card__body">
            ${minutesChart(m.for, m.against, max)}
            <div class="legend"><span class="legend__i"><i style="background:var(--accent)"></i>забитые</span><span class="legend__i"><i style="background:var(--danger)"></i>пропущенные</span></div>
            <div class="kv"><span>Любимый отрезок</span><span>${topBucket.n ? topBucket.label + ' мин · ' + topBucket.n + ' ' + plural(topBucket.n, 'гол', 'гола', 'голов') : '—'}</span></div>
            <div class="kv"><span>Голы в концовке (76+)</span><span>${late} из ${total || 0}${total ? ' · ' + Math.round(late / total * 100) + '%' : ''}</span></div>
            <div class="kv"><span>Ранние голы (1–15)</span><span>${early}${total ? ' · ' + Math.round(early / total * 100) + '%' : ''}</span></div>
            <div class="kv"><span>Пропущено в концовке (76+)</span><span>${oppLate} из ${m.conceded || 0}</span></div>
          </div>
        </div>
        <div class="card"><div class="card__head"><span class="card__ic">${icon('chart')}</span><h2>Минуты голов в турнире</h2><span class="card__more">${lg.matches} ${plural(lg.matches, 'матч', 'матча', 'матчей')}</span></div>
          <div class="card__body">
            <div class="barlist">${F.buckets.map((b, i) => {
              const share = lg.goals ? (lg.for[i] / lg.goals * 100) : 0;
              return `<div class="bar"><span class="bar__label">${b.label}</span><span class="bar__track"><span class="bar__fill" style="width:${share.toFixed(1)}%"></span></span><span class="bar__val">${share.toFixed(0)}%</span></div>`;
            }).join('')}</div>
          </div>
        </div>
      </div>
    `;
  }

  /* ---------- профиль игры ---------- */
  function mdProfileHTML(F, season) {
    const st = mdState();
    const teams = F.reportTeams(season);
    if (!teams.length) return mdEmpty('Профиль игры строится по статистике обзоров', 'Есть только обзоры Суперлиги — выберите другой сезон.');
    if (!teams.includes(st.team)) st.team = teams.slice().sort((a, b) => F.minutes(b, season).goals - F.minutes(a, season).goals)[0] || teams[0];
    const p = F.profile(st.team, season);
    const lg = F.leagueAverages(season);
    if (!p) return mdEmpty('Нет статистики по этой команде');
    const keys = Object.keys(p.avg).filter((k) => F.statLabel[k]).sort((a, b) => Object.keys(F.statLabel).indexOf(a) - Object.keys(F.statLabel).indexOf(b));
    const maxByKey = {};
    keys.forEach((k) => { maxByKey[k] = Math.max(p.avg[k] || 0, lg.avg[k] || 0, 1); });
    return `
      <div class="mdctl">${mdSelect('team', teams.slice().sort((a, b) => a.localeCompare(b, 'ru')).map((t) => [t, t]), st.team)}
        <span class="mdctl__sum">${p.matches} ${plural(p.matches, 'матч', 'матча', 'матчей')} с расширенной статистикой · ${p.goalsFor}:${p.goalsAgainst}</span></div>
      <div class="grid2">
        <div class="card"><div class="card__head"><span class="card__ic">${icon('ball')}</span><h2>${esc(st.team)}: профиль игры</h2><span class="card__more">средние за матч</span></div>
          <div class="card__body">
            ${keys.map((k) => {
              const v = p.avg[k];
              const avg = lg.avg[k] || 0;
              const diff = v - avg;
              return `<div class="mdmetric">
                <span class="mdmetric__k">${esc(F.statLabel[k])}</span>
                <span class="mdmetric__v">${v.toFixed(v >= 10 ? 0 : 2)}</span>
                <span class="bar__track mdmetric__bar"><span class="bar__fill" style="width:${Math.min(100, v / maxByKey[k] * 100).toFixed(1)}%"></span></span>
                <span class="mdmetric__d ${diff > 0 ? 'win' : diff < 0 ? 'loss' : 'dim'}">${diff > 0 ? '+' : ''}${diff.toFixed(diff >= 10 ? 0 : 1)} к среднему</span>
              </div>`;
            }).join('') || '<p class="hint">Статистика матчей пустая.</p>'}
          </div>
        </div>
        <div class="card"><div class="card__head"><span class="card__ic">${icon('table')}</span><h2>Дисциплина и итог</h2></div>
          <div class="card__body">
            ${kvRow('Матчей в выборке', numRu(p.matches))}
            ${kvRow('Забито · пропущено', `${p.goalsFor} · ${p.goalsAgainst}`)}
            ${kvRow('Жёлтые карточки', numRu(p.cards))}
            ${kvRow('Красные карточки', numRu(p.reds))}
            ${kvRow('Карточки соперников', numRu(p.cardsFor))}
            ${lg.avg.poss ? kvRow('Владение', `${(p.avg.poss || 0).toFixed(0)}% · в турнире ${lg.avg.poss.toFixed(0)}%`) : ''}
            ${lg.avg.xg ? kvRow('xG', `${(p.avg.xg || 0).toFixed(2)} · в турнире ${lg.avg.xg.toFixed(2)}`) : ''}
            <p class="hint" style="margin:10px 0 0">Средние считаются по матчам с расширенной статистикой в обзорах (владение, удары, xG, пасы, сейвы, угловые, фолы).</p>
          </div>
        </div>
      </div>
    `;
  }

  /* ---------- рейтинг лиг ---------- */
  function mdLeaguesHTML(F, season) {
    const rows = F.leagueRatings(season);
    if (!rows.length) return mdEmpty('Рейтинг лиг доступен для сезона с календарём', 'Выберите 2028.');
    const maxStrength = Math.max(...rows.map((r) => r.strength), 1);
    return `
      <div class="panel"><div class="panel__head"><h2>${icon('flag')} Рейтинг лиг · сезон ${season}</h2><span class="hint">${rows.length} ${plural(rows.length, 'лига', 'лиги', 'лиг')} · по средней силе составов</span></div>
        <div class="tablewrap"><table class="data">
          <thead><tr><th class="idx">#</th><th>Страна</th><th>Лига</th><th class="num">Команд</th><th class="num">Матчей</th><th>Сила</th>
            <th class="num">Голов за матч</th><th class="num">Победы дома</th><th class="num">Ничьи</th><th class="num">Победы в гостях</th><th>Лидер</th><th class="num">Очки</th></tr></thead>
          <tbody>${rows.map((r, i) => `<tr>
            <td class="idx"><span class="rank-badge ${i < 3 ? 'rank-badge--' + (i + 1) : ''}">${i + 1}</span></td>
            <td><strong>${esc(r.country)}</strong></td>
            <td class="dim">${esc(r.league)}</td>
            <td class="num">${r.teams}</td>
            <td class="num">${r.matches}</td>
            <td style="min-width:120px"><span class="bar__track" style="display:block;height:8px"><span class="bar__fill" style="display:block;width:${(r.strength / maxStrength * 100).toFixed(1)}%"></span></span>
              <span class="dim" style="font:600 11px var(--mono)">${r.strength.toFixed(2)}</span></td>
            <td class="num">${r.goalsPerMatch.toFixed(2)}</td>
            <td class="num">${r.homeWinPct.toFixed(0)}%</td>
            <td class="num">${r.drawPct.toFixed(0)}%</td>
            <td class="num">${r.awayWinPct.toFixed(0)}%</td>
            <td>${esc(teamDisplay(stripColor(r.topTeam)))}</td>
            <td class="num"><strong>${r.topPoints}</strong></td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>
      <p class="hint">Сила — средняя оценка составов из турнирных таблиц. Доли исходов посчитаны по всем ${F.summary(season).matches.toLocaleString('ru-RU')} матчам сезона.</p>
    `;
  }

  /* ---------- прогнозы ---------- */
  function mdPredictHTML(F, season) {
    const st = mdState();
    const leagues = F.leagues(season);
    if (!leagues.length) return mdEmpty('Прогнозы считаются по матчам лиг', 'Выберите сезон 2028.');
    if (st.predLeague == null || !leagues.some((l) => l.key === st.predLeague)) st.predLeague = mdTopLeague(F, season);
    const tours = F.toursList(season, st.predLeague);
    let tour = Number(st.predTour);
    if (!tours.some((t) => t.tour === tour)) { tour = tours[0] ? tours[0].tour : 1; st.predTour = tour; }
    const rows = F.predictRound(season, tour, st.predLeague);
    const done = rows.filter((r) => r.hit !== null);
    const hits = done.filter((r) => r.hit).length;
    const exact = rows.filter((r) => r.pred && r.pred.likely === `${r.match.hg}:${r.match.ag}`).length;
    return `
      <div class="mdctl">
        ${mdSelect('predLeague', leagues.map((l) => [l.key, `${l.country} — ${l.league}`]), st.predLeague)}
        ${mdSelect('predTour', tours.map((t) => [t.tour, `${t.tour}-й тур`]), tour)}
        <span class="mdctl__sum">модель: пуассоновская по домашним и гостевым показателям · исход угадан в ${hits} из ${done.length}${exact ? ` · точный счёт — ${exact}` : ''}</span>
      </div>
      <div class="panel"><div class="panel__head"><h2>${esc(st.predLeague)} · ${tour}-й тур</h2><span class="hint">1 · X · 2 в процентах</span></div>
        <div class="tablewrap"><table class="data">
          <thead><tr><th>Матч</th><th class="num">Счёт</th><th>Прогноз</th><th class="num">xG</th><th class="num">Ожидаемый счёт</th><th>Исход</th></tr></thead>
          <tbody>${rows.map((r) => {
            const p = r.pred;
            return `<tr>
              <td><a href="#/t/${r.match.tableId}">${esc(teamDisplay(stripColor(r.match.home)))} — ${esc(teamDisplay(stripColor(r.match.away)))}</a></td>
              <td class="num"><strong>${r.match.hg}:${r.match.ag}</strong></td>
              <td style="min-width:190px">${p ? `<span class="pbars" title="1 — ${p.p1.toFixed(0)}%, X — ${p.px.toFixed(0)}%, 2 — ${p.p2.toFixed(0)}%">
                  <span class="pbars__seg pbars__seg--1" style="width:${p.p1.toFixed(1)}%"></span>
                  <span class="pbars__seg pbars__seg--x" style="width:${p.px.toFixed(1)}%"></span>
                  <span class="pbars__seg pbars__seg--2" style="width:${p.p2.toFixed(1)}%"></span>
                </span>
                <span class="pbars__txt">${p.p1.toFixed(0)} · ${p.px.toFixed(0)} · ${p.p2.toFixed(0)}</span>` : '<span class="hint">нет данных</span>'}</td>
              <td class="num dim">${p ? `${p.xgHome.toFixed(2)} — ${p.xgAway.toFixed(2)}` : '—'}</td>
              <td class="num">${p ? esc(p.likely) : '—'}</td>
              <td>${r.hit === null ? '<span class="hint">—</span>' : r.hit ? '<span class="win">угадано</span>' : '<span class="loss">мимо</span>'}</td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>
      <p class="hint">Модель сравнивает результативность хозяев дома и гостей на выезде с силой обороны соперника: чем больше голов ждём, тем выше шансы. Это ретро-проверка модели на уже сыгранных турах.</p>
    `;
  }

  /* =========================================================
     Футбольные блоки в профилях клуба и игрока + карта стран
     ========================================================= */
  function footNames(team) {
    const out = [];
    const push = (v) => { if (v && !out.includes(v)) out.push(v); };
    push(teamDisplay(team.name));
    push(team.name);
    (team.aliases || []).forEach((a) => push(teamDisplay(a)));
    (team.wiki && team.wiki.title ? [team.wiki.title] : []).forEach((a) => push(a));
    return out;
  }

  function footTeamData(team) {
    const F = footLib();
    if (!F) return null;
    for (const s of F.seasons().slice().reverse()) {
      for (const n of footNames(team)) {
        if (!n) continue;
        if (!F.teamMatches(n, s).length) continue;
        const comp = F.teamLeague(n, s);
        return { F, season: s, name: n, comp };
      }
    }
    return null;
  }

  function footTeamBlock(team) {
    const d = footTeamData(team);
    if (!d) return '';
    const { F, season, name, comp } = d;
    const league = comp ? F.teamMatches(name, season, comp) : [];
    const reports = F.teamMatches(name, season).filter((m) => m.src === 'report');
    const sp = comp ? F.splits(name, season, comp) : null;
    const mins = reports.length ? F.minutes(name, season) : null;
    const prof = reports.length ? F.profile(name, season) : null;
    const lgAvg = reports.length ? F.leagueAverages(season) : null;
    const leagueForm = comp ? F.form(name, { season, comp, n: 5 }) : [];
    const supForm = reports.length ? F.form(name, { season, n: 5 }) : [];
    const lastMatches = (comp ? league : reports).slice(-8).reverse();

    return `<div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('calendar')}</span><h2>Матч-аналитика · сезон ${season}</h2>
        <a class="card__more" href="#/matchday/form">матч-центр →</a></div>
      <div class="card__body">
        <div class="footcols">
          <div>
            <div class="footsub">Форма и результаты</div>
            ${comp ? `<div class="kv"><span>Чемпионат</span><span>${esc(comp)}</span></div>
            <div class="kv"><span>Форма в лиге (5)</span><span>${formBadges(leagueForm.map((x) => x.res).join(''))}</span></div>
            <div class="kv"><span>Матчей в лиге</span><span>${league.length}</span></div>` : ''}
            ${reports.length ? `<div class="kv"><span>Форма в Суперлиге (5)</span><span>${formBadges(supForm.map((x) => x.res).join(''))}</span></div>
            <div class="kv"><span>Обзоров с разбором</span><span>${reports.length}</span></div>` : ''}
            ${sp ? `<div class="divider"></div>
            <div class="kv"><span>Дома</span><span>${sp.home.w}–${sp.home.d}–${sp.home.l} · ${sp.home.gf}:${sp.home.ga} · ${sp.home.ppg.toFixed(2)} очка за матч</span></div>
            <div class="kv"><span>В гостях</span><span>${sp.away.w}–${sp.away.d}–${sp.away.l} · ${sp.away.gf}:${sp.away.ga} · ${sp.away.ppg.toFixed(2)} очка за матч</span></div>` : ''}
          </div>
          <div>
            ${mins && mins.matches ? `<div class="footsub">Голы по минутам</div>
            <div class="kv"><span>Выборка</span><span>${mins.matches} ${plural(mins.matches, 'матч', 'матча', 'матчей')} · ${mins.goals} забито · ${mins.conceded} пропущено</span></div>
            ${minutesChart(mins.for, mins.against, Math.max(...mins.for, ...mins.against, 1))}
            <div class="legend"><span class="legend__i"><i style="background:var(--accent)"></i>забитые</span><span class="legend__i"><i style="background:var(--danger)"></i>пропущенные</span></div>` : ''}
            ${prof ? `<div class="footsub">Профиль игры</div>
              ${['poss', 'xg', 'shots', 'saves', 'corners'].filter((k) => prof.avg[k] != null).map((k) => `<div class="kv"><span>${esc(F.statLabel[k])} за матч</span><span>${prof.avg[k].toFixed(prof.avg[k] >= 10 ? 0 : 2)}${lgAvg && lgAvg.avg[k] != null ? ` <span class="muted">· в турнире ${lgAvg.avg[k].toFixed(lgAvg.avg[k] >= 10 ? 0 : 2)}</span>` : ''}</span></div>`).join('')}
              ${prof.cards ? `<div class="kv"><span>Карточки</span><span>${prof.cards} жёлтых${prof.reds ? ` · ${prof.reds} красных` : ''}</span></div>` : ''}` : ''}
          </div>
        </div>
      </div>
      ${lastMatches.length ? `<div class="card__body card__body--flush"><div class="tablewrap"><table class="ptable">
        <thead><tr><th>Тур</th><th>Матч</th><th class="num">Счёт</th><th>Итог</th></tr></thead>
        <tbody>${lastMatches.map((m) => {
          const home = F.norm(m.home) === F.norm(name);
          const my = home ? m.hg : m.ag;
          const opp = home ? m.ag : m.hg;
          const res = my > opp ? 'W' : my < opp ? 'L' : 'D';
          return `<tr>
            <td class="dim">${m.tour ? m.tour + '-й' : '—'}</td>
            <td>${home ? '<span class="muted">дома</span> ' : '<span class="muted">в гостях</span> '}${esc(teamDisplay(stripColor(home ? m.away : m.home)))}</td>
            <td class="num">${home ? `${m.hg}:${m.ag}` : `${m.ag}:${m.hg}`}</td>
            <td><span class="fb__i fb__i--${res.toLowerCase()}">${res === 'W' ? 'В' : res === 'D' ? 'Н' : 'П'}</span></td>
          </tr>`;
        }).join('')}</tbody>
      </table></div></div>` : ''}
    </div>`;
  }

  function radarSVG(items) {
    const n = items.length;
    const R = 56;
    const cx = 90, cy = 84;
    const pt = (i, r) => {
      const a = (Math.PI * 2 * i) / n - Math.PI / 2;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    };
    const rings = [0.25, 0.5, 0.75, 1].map((k) => `<polygon points="${items.map((_, i) => pt(i, R * k).map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--line)" stroke-width="1"/>`).join('');
    const axis = items.map((_, i) => `<line x1="${cx}" y1="${cy}" x2="${pt(i, R)[0].toFixed(1)}" y2="${pt(i, R)[1].toFixed(1)}" stroke="var(--line)"/>`).join('');
    const shape = items.map((it, i) => pt(i, R * Math.max(0.06, Math.min(1, it.v))).map((v) => v.toFixed(1)).join(',')).join(' ');
    const labels = items.map((it, i) => {
      const [x, y] = pt(i, R + 17);
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="var(--muted)">${esc(it.k)}</text>`;
    }).join('');
    return `<svg class="radar" viewBox="0 0 180 170" aria-hidden="true">${rings}${axis}
      <polygon points="${shape}" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.6"/>${labels}</svg>`;
  }

  function footPlayerBlock(rawName, player) {
    const F = footLib();
    if (!F) return '';
    const names = [player && player.name, rawName, teamDisplay(rawName)].filter(Boolean);
    let season = null, data = null;
    for (const s of F.seasons().slice().reverse()) {
      for (const n of names) {
        const p = F.player(n, s);
        if (p && (p.matches || p.goals.length)) { season = s; data = p; break; }
      }
      if (data) break;
    }
    if (!data) return '';
    const last = data.ratings.slice(-8).reverse();
    const g = data.goals;
    const items = [
      { k: 'оценка', v: (data.avg || 0) / 10 },
      { k: 'голы', v: g.length / 8 },
      { k: 'матчи', v: data.matches / 20 },
      { k: '8+', v: data.eight / 5 },
      { k: 'MVP', v: data.mvps / 3 },
    ];
    const minuteBuckets = new Array(F.buckets.length).fill(0);
    g.forEach((x) => { minuteBuckets[F.bucketOf(x.minute)] += 1; });
    const maxB = Math.max(...minuteBuckets, 1);
    return `<div class="card" style="margin-top:12px"><div class="card__head"><span class="card__ic">${icon('chart')}</span><h2>Оценки и голы по обзорам · ${season}</h2>
        <a class="card__more" href="#/matchday/minutes">минуты голов →</a></div>
      <div class="card__body">
        <div class="grid2">
          <div>
            <div class="kv"><span>Матчей с оценкой</span><span>${data.matches}</span></div>
            <div class="kv"><span>Средняя оценка</span><span><strong>${data.avg ? data.avg.toFixed(2) : '—'}</strong></span></div>
            <div class="kv"><span>Лучший матч</span><span>${data.best ? `${data.best.rating} · ${esc(data.best.opp)}${data.best.tour ? ' (' + data.best.tour + '-й тур)' : ''}` : '—'}</span></div>
            <div class="kv"><span>Матчей с 8,0+</span><span>${data.eight}</span></div>
            <div class="kv"><span>MVP матча</span><span>${data.mvps}</span></div>
            <div class="kv"><span>Голы в обзорах</span><span>${g.length ? g.map((x) => x.minute.toFixed(0) + "'").join(', ') : '—'}</span></div>
            ${last.length ? `<div class="divider"></div>
            <div class="barlist">${last.map((r) => `<div class="bar"><span class="bar__label">${r.tour ? r.tour + '-й тур' : 'матч'} · ${esc(r.opp)}</span>
              <span class="bar__track"><span class="bar__fill" style="width:${(r.rating / 10 * 100).toFixed(0)}%"></span></span>
              <span class="bar__val">${r.rating.toFixed(1)}</span></div>`).join('')}</div>` : ''}
          </div>
          <div class="radarbox">
            ${radarSVG(items)}
            <div class="radarbox__legend"><span>оценка ${data.avg ? data.avg.toFixed(2) : '—'}</span><span>голы ${g.length}</span><span>матчи ${data.matches}</span><span>8,0+ ${data.eight}</span><span>MVP ${data.mvps}</span></div>
            ${g.length >= 2 ? minutesChart(minuteBuckets, minuteBuckets.map(() => 0), maxB) : ''}
          </div>
        </div>
      </div>
    </div>`;
  }

  /* ---------- карта стран ---------- */
  const COUNTRY_POS = {
    'Англия': [1, 2], 'Шотландия': [2, 1], 'Норвегия': [3, 1], 'Дания': [4, 1],
    'Нидерланды': [2, 2], 'Германия': [3, 2], 'Польша': [4, 2], 'Бельгия': [2, 3],
    'Франция': [1, 3], 'Швейцария': [3, 3], 'Австрия': [4, 3], 'Болгария': [5, 3],
    'Испания': [1, 4], 'Италия': [3, 4], 'Греция': [5, 4], 'Турция': [6, 4],
    'Португалия': [1, 5], 'Саудовская Аравия': [6, 5],
  };
  const COUNTRY_BEYOND = ['Бразилия', 'Аргентина', 'США', 'Другие'];

  function countriesMapHTML(cs) {
    if (!cs || !cs.length) return '';
    const maxPts = Math.max(...cs.map((c) => c.totalPoints || 0), 1);
    const tile = (c) => {
      const pos = COUNTRY_POS[c.countryName];
      const share = (c.totalPoints || 0) / maxPts;
      const style = pos ? `grid-column:${pos[0]};grid-row:${pos[1]}` : '';
      return `<div class="cmap__tile" style="${style};--heat:${(0.12 + share * 0.88).toFixed(2)}"
          title="${esc(c.countryName)} · ${c.totalPoints} очков СЛ · лучшая команда: ${esc(c.bestTeam || '—')}">
        <span class="cmap__flag">${esc(c.flag || '')}</span>
        <span class="cmap__name">${esc(c.countryName)}</span>
        <span class="cmap__pts">${numRu(c.totalPoints)}</span>
        <span class="cmap__sub">${c.uniqueTeams} ${plural(c.uniqueTeams, 'клуб', 'клуба', 'клубов')}</span>
      </div>`;
    };
    const overseas = cs.filter((c) => !COUNTRY_POS[c.countryName]);
    return `<div class="panel" style="margin-bottom:16px">
      <div class="panel__head"><h2>${icon('flag')} Карта стран Суперлиги</h2><span class="hint">размер и насыщенность — очки за всю историю</span></div>
      <div class="panel__body">
        <div class="cmap">${cs.filter((c) => COUNTRY_POS[c.countryName]).map(tile).join('')}</div>
        ${overseas.length ? `<div class="cmap__beyond"><span class="hint">Вне Европы</span><div class="cmap__row">${overseas.map(tile).join('')}</div></div>` : ''}
        <div class="legend"><span class="legend__i"><i style="background:var(--accent);opacity:.25"></i>меньше очков</span><span class="legend__i"><i style="background:var(--accent)"></i>больше очков</span></div>
      </div>
    </div>`;
  }

  /* ---------------- ДАННЫЕ ---------------- */
  /* ---------------- ГОЛЫ В ВИДЕО ---------------- */
  // наборы клипов: голы и опасные моменты — один и тот же фид с разными подписями
  const CLIP_FEEDS = {
    goals: {
      key: 'goals', crumb: 'Голы', title: 'Голы в видео', hero: 'свежий гол', more: 'голы', tag: '',
      sub: 'Клипы прямо с консоли. Каждый ролик привязан к отчёту — минута, автор, счёт.',
      empty: 'пока ни одного клипа',
      emptyHint: 'Клипы с консоли приходят в OneDrive, оттуда я забираю их по ссылке на папку. Каждый ролик получает превью, минуту и автора и встаёт в отчёт о матче.',
    },
    chances: {
      key: 'chances', crumb: 'Опасные моменты', title: 'Опасные моменты в видео', hero: 'свежий момент', more: 'моменты', tag: 'момент',
      sub: 'Удары, выходы один на один, спасения на ленточке — всё, что не стало голом, но решило матч.',
      empty: 'пока ни одного клипа',
      emptyHint: 'Папка «Опасные моменты» в OneDrive пока пустая. Записи оттуда забираются так же, как голы и сейвы, и раздел заполнится сам.',
    },
  };

  function renderGoals(kind = 'goals') {
    const FEED = CLIP_FEEDS[kind] || CLIP_FEEDS.goals;
    const clips = (S.data[FEED.key] || []).slice().reverse();   // свежие сверху
    const matchUrl = (c) => {
      if (!window.SSNews) return null;
      const norm = (x) => String(x || '').trim().toLowerCase();
      const seasons = [c.season, ...(S.data.seasons || []).filter((s) => Number(s) !== Number(c.season))];
      for (const s of seasons) {
        for (const t of tablesIn(c.game || S.game, s, 'Новости')) {
          for (const a of window.SSNews.articlesOf(t)) {
            if (norm(a.home) === norm(c.homeTeam) && norm(a.away) === norm(c.awayTeam)
              && norm(a.score) === norm(c.score)) return a.url;
          }
        }
      }
      return null;
    };
    const secs = clips.reduce((a, c) => a + (c.duration || 0), 0);
    const mb = clips.reduce((a, c) => a + (c.size || 0), 0) / 1048576;
    const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c));

    const playBadge = `<div class="gmedia__play" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></div>`;

    const media = (c) => `<div class="gmedia" data-src="${c.video}">
        <video class="gmedia__video" preload="none" playsinline poster="${c.poster}" muted data-src="${c.video}"${c.mobile ? ` data-src-mobile="${c.mobile}"` : ''}></video>
        ${playBadge}
        ${c.duration ? `<span class="gmedia__dur">${Math.round(c.duration)} c</span>` : ''}
        ${FEED.tag ? `<span class="gmedia__tag">${FEED.tag}</span>` : ''}
      </div>`;

    const hero = clips[0];
    const heroUrl = hero ? matchUrl(hero) : null;
    const rest = clips.slice(1);

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: FEED.crumb }])}
      <div class="pagehead pagehead--goals">
        <div>
          <h1>${FEED.title}</h1>
          <div class="pagehead__sub">${FEED.sub}</div>
          <div class="pagehead__meta">
            <span class="chip chip--accent">${clips.length} ${plural(clips.length, 'клип', 'клипа', 'клипов')}</span>
            ${secs ? `<span class="chip">${Math.round(secs)} ${plural(Math.round(secs), 'секунда', 'секунды', 'секунд')}</span>` : ''}
            ${mb ? `<span class="chip">${mb.toFixed(1)} МБ</span>` : ''}
            <a class="chip chip--link" href="#/g/${S.game}/${S.season}/${encodeURIComponent('Новости')}">отчёты о матчах →</a>
            ${kind === 'goals'
              ? `<a class="chip chip--link" href="#/saves">сейвы в видео · ${(S.data.saves || []).length} →</a>`
              : `<a class="chip chip--link" href="#/chances">опасные моменты · ${(S.data.chances || []).length} →</a>`}
            <a class="chip chip--link" href="#/reviews">обзоры матчей · ${(S.data.reviews || []).length} →</a>
          </div>
        </div>
      </div>
      ${clips.length ? `
      <section class="ghero">
        ${media(hero)}
        <div class="ghero__side">
          <div class="ghero__label">${FEED.hero}</div>
          <div class="ghero__teams">
            ${hero.homeTeam ? `<div class="ghero__team-row">${teamCell(hero.homeTeam)}</div>` : ''}
            ${hero.score ? `<div class="ghero__score">${esc(hero.score)}</div>` : ''}
            ${hero.awayTeam ? `<div class="ghero__team-row">${teamCell(hero.awayTeam)}</div>` : ''}
          </div>
          <div class="ghero__row">
            ${hero.minute ? `<span class="gmin">${esc(hero.minute)}</span>` : ''}
            ${hero.author ? `<span class="ghero__author">${esc(hero.author)}</span>` : ''}
            ${hero.team && hero.author ? `<span class="ghero__team">${esc(hero.team)}</span>` : ''}
          </div>
          ${hero.caption ? `<p class="ghero__cap">${esc(hero.caption)}</p>` : ''}
          <div class="ghero__actions">
            ${heroUrl ? `<a class="gbtn gbtn--primary" href="${heroUrl}">Читать отчёт о матче</a>` : ''}
            <a class="gbtn" href="#/g/${S.game}/${S.season}/${encodeURIComponent('Новости')}">Все отчёты</a>
          </div>
          <div class="ghero__src">${esc(hero.source || 'OneDrive (Xbox)')} · ${hero.duration ? Math.round(hero.duration) + ' c · ' : ''}${((hero.size || 0) / 1048576).toFixed(1)} МБ</div>
        </div>
      </section>` : ''}
      ${rest.length ? `<div class="gsection"><div class="gsection__title">Ещё ${FEED.more} <span class="gsection__n">${rest.length}</span></div>` : ''}
      ${rest.length ? `<div class="ggrid">${rest.map((c) => {
        const url = matchUrl(c);
        return `<article class="gcard">
          ${media(c)}
          <div class="gcard__body">
            <div class="gcard__match">
              ${c.homeTeam ? teamCell(c.homeTeam) : ''}
              ${c.score ? `<b>${esc(c.score)}</b>` : ''}
              ${c.awayTeam ? teamCell(c.awayTeam) : ''}
            </div>
            <div class="gcard__row">
              ${c.minute ? `<span class="gmin gmin--sm">${esc(c.minute)}</span>` : ''}
              ${c.author ? `<span class="gcard__author">${esc(c.author)}</span>` : ''}
              ${url ? `<a class="gcard__link" href="${url}">отчёт →</a>` : ''}
            </div>
            ${c.caption ? `<p class="gcard__cap">${esc(c.caption)}</p>` : ''}
          </div>
        </article>`;
      }).join('')}</div></div>` : ''}
      ${clips.length ? '' : `<div class="card"><div class="empty">
        <strong>${FEED.empty}</strong>
        <span class="hint">${FEED.emptyHint}</span>
        <a class="btn" href="#/">← На главную</a>
      </div></div>`}
    `;

    // клик по превью — включаем плеер; наведение — тихий предпросмотр
    app.querySelectorAll('.gmedia').forEach((box) => {
      const v = box.querySelector('video');
      const load = () => { if (!v.getAttribute('src')) { const u = pickVideoSrc(v); if (u) v.src = u; } };
      v.addEventListener('canplay', () => box.classList.remove('is-loading'));
      const start = () => {
        box.classList.add('is-playing');
        if (!v.getAttribute('src')) box.classList.add('is-loading');
        load();
        v.controls = true;
        v.muted = false;
        v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
      };
      box.addEventListener('click', (e) => { if (!box.classList.contains('is-playing')) { e.preventDefault(); start(); } });
      box.addEventListener('mouseenter', () => {
        if (box.classList.contains('is-playing')) return;
        if (!window.matchMedia('(hover:hover)').matches) return;
        box._previewT = setTimeout(() => { load(); v.muted = true; v.play().catch(() => {}); }, 220);
      });
      box.addEventListener('mouseleave', () => {
        clearTimeout(box._previewT);
        if (box.classList.contains('is-playing')) return;
        v.pause();
        try { v.currentTime = 0; } catch (e) { /* ignore */ }
      });
    });
  }

  /* ---------------- ОБЗОРЫ МАТЧЕЙ В ВИДЕО ---------------- */
  // отчёт о матче по командам/счёту (как в «Голах»)
  function reportUrlFor(home, away, score, season) {
    if (!window.SSNews) return null;
    const norm = (x) => String(x || '').trim().toLowerCase();
    const seasons = [season, ...(S.data.seasons || []).filter((s) => Number(s) !== Number(season))];
    for (const s of seasons) {
      for (const t of tablesIn('fc27', s, 'Новости')) {
        for (const a of window.SSNews.articlesOf(t)) {
          if (norm(a.home) === norm(home) && norm(a.away) === norm(away)
            && (!score || score === '—' || norm(a.score) === norm(score))) return a.url;
        }
      }
    }
    return null;
  }

  const KIND_LABEL = { goal: 'гол', save: 'сейв', chance: 'момент' };
  const clipSrc = (c) => {
    const small = window.matchMedia('(max-width: 760px)').matches;
    const saveData = navigator.connection && navigator.connection.saveData;
    return (c.mobile && (small || saveData)) ? c.mobile : c.video;
  };

  function renderReviews() {
    const list = S.data.reviews || [];
    const clips = list.reduce((a, r) => a + r.count, 0);
    const secs = list.reduce((a, r) => a + (r.duration || 0), 0);
    const mb = list.reduce((a, r) => a + (r.size || 0), 0) / 1048576;
    const card = (r) => {
      const url = `#/review/${encodeURIComponent(r.id)}`;
      const kinds = ['goal', 'save', 'chance'].filter((k) => r.kinds && r.kinds[k])
        .map((k) => `<span class="chip chip--sm">${r.kinds[k]} ${KIND_LABEL[k]}</span>`).join('');
      return `<a class="gcard" href="${url}">
        <div class="gmedia" style="cursor:pointer">
          <video class="gmedia__video" preload="none" playsinline poster="${esc(r.poster || '')}" muted></video>
          <div class="gmedia__play" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></div>
          ${r.duration ? `<span class="gmedia__dur">${Math.round(r.duration)} c</span>` : ''}
          <span class="gmedia__tag">обзор</span>
        </div>
        <div class="gcard__body">
          <div class="gcard__match">
            ${teamCell(r.home)}${r.score && r.score !== '—' ? `<b>${esc(r.score)}</b>` : '<b>—</b>'}${teamCell(r.away)}
          </div>
          <div class="gcard__row">
            <span class="gmin gmin--sm">${r.count} ${plural(r.count, 'клип', 'клипа', 'клипов')}</span>
            ${r.stage ? `<span class="gcard__author">${esc(r.stage)}</span>` : ''}
          </div>
          ${kinds ? `<div class="gcard__row" style="gap:6px;flex-wrap:wrap">${kinds}</div>` : ''}
          <span class="gcard__link">смотреть обзор →</span>
        </div>
      </a>`;
    };
    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Обзоры матчей в видео' }])}
      <div class="pagehead pagehead--goals">
        <div>
          <h1>Обзоры матчей в видео</h1>
          <div class="pagehead__sub">Матч в движении: голы, сейвы и опасные моменты одной игры идут подряд в одном плеере — как телевизионный обзор, только собранный из твоих же клипов.</div>
          <div class="pagehead__meta">
            <span class="chip chip--accent">${list.length} ${plural(list.length, 'матч', 'матча', 'матчей')}</span>
            <span class="chip">${clips} ${plural(clips, 'клип', 'клипа', 'клипов')}</span>
            ${secs ? `<span class="chip">${Math.round(secs)} ${plural(Math.round(secs), 'секунда', 'секунды', 'секунд')}</span>` : ''}
            ${mb ? `<span class="chip">${mb.toFixed(1)} МБ</span>` : ''}
            <a class="chip chip--link" href="#/goals">голы в видео · ${(S.data.goals || []).length} →</a>
            <a class="chip chip--link" href="#/saves">сейвы в видео · ${(S.data.saves || []).length} →</a>
            <a class="chip chip--link" href="#/chances">опасные моменты · ${(S.data.chances || []).length} →</a>
          </div>
        </div>
      </div>
      ${list.length ? `<div class="ggrid">${list.map(card).join('')}</div>` : `<div class="card"><div class="empty">
        <strong>обзоров пока нет</strong>
        <span class="hint">Обзор собирается сам: как только у матча есть хотя бы один клип (гол, сейв или опасный момент) с известными командами, матч появляется здесь.</span>
        <a class="btn" href="#/">← На главную</a>
      </div></div>`}
    `;
  }

  function renderReview(id) {
    const list = S.data.reviews || [];
    const r = list.find((x) => x.id === id);
    if (!r) {
      app.innerHTML = `${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Обзоры матчей в видео', href: '#/reviews' }, { label: 'не найдено' }])}
        <div class="card"><div class="empty"><strong>такого обзора нет</strong>
        <span class="hint">Возможно, клипы этого матча переехали. Открой список обзоров.</span>
        <a class="btn" href="#/reviews">← Все обзоры</a></div></div>`;
      return;
    }
    const clips = r.clips || [];
    const url = reportUrlFor(r.home, r.away, r.score, r.season);
    const playBadge = `<div class="gmedia__play" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></div>`;
    const item = (c, i) => `<button class="rv-item" data-i="${i}">
        <span class="rv-item__n">${i + 1}</span>
        <span class="rv-item__main">
          <span class="rv-item__t">${esc([c.minute, c.author || c.keeper].filter(Boolean).join(' · ') || KIND_LABEL[c.type] || 'клип')}</span>
          <span class="rv-item__c">${esc(c.caption || '')}</span>
        </span>
        <span class="rv-item__k">${KIND_LABEL[c.type] || ''}</span>
        <span class="rv-item__d">${c.duration ? Math.round(c.duration) + ' c' : ''}</span>
      </button>`;

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Обзоры матчей в видео', href: '#/reviews' }, { label: `${r.home} — ${r.away}` }])}
      <div class="pagehead pagehead--goals">
        <div>
          <h1>${esc(r.home)} — ${esc(r.away)}${r.score && r.score !== '—' ? ` · ${esc(r.score)}` : ''}</h1>
          <div class="pagehead__sub">Обзор в видео: ${clips.length} ${plural(clips.length, 'клип', 'клипа', 'клипов')} по ходу матча — голы, сейвы и опасные моменты подряд.</div>
          <div class="pagehead__meta">
            ${r.stage ? `<span class="chip chip--accent">${esc(r.stage)}</span>` : ''}
            ${r.duration ? `<span class="chip">${Math.round(r.duration)} ${plural(Math.round(r.duration), 'секунда', 'секунды', 'секунд')}</span>` : ''}
            ${r.kinds?.goal ? `<span class="chip">${r.kinds.goal} ${plural(r.kinds.goal, 'гол', 'гола', 'голов')}</span>` : ''}
            ${r.kinds?.save ? `<span class="chip">${r.kinds.save} ${plural(r.kinds.save, 'сейв', 'сейва', 'сейвов')}</span>` : ''}
            ${r.kinds?.chance ? `<span class="chip">${r.kinds.chance} ${plural(r.kinds.chance, 'момент', 'момента', 'моментов')}</span>` : ''}
            ${url ? `<a class="chip chip--link" href="${url}">читать отчёт о матче →</a>` : ''}
            <a class="chip chip--link" href="#/reviews">все обзоры →</a>
          </div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:minmax(0,1.55fr) minmax(280px,1fr);gap:16px;align-items:start" class="rv-wrap">
        <div class="card" style="padding:0;overflow:hidden">
          <div class="gmedia is-playing" style="border-radius:0;aspect-ratio:16/9">
            <video id="rvPlayer" class="gmedia__video" controls playsinline preload="metadata" poster="${esc(r.poster || '')}" src="${esc(clipSrc(clips[0]))}" style="object-fit:contain"></video>
            ${clips.length > 1 ? '' : playBadge}
          </div>
          <div style="padding:14px 16px;display:flex;flex-direction:column;gap:8px">
            <div id="rvTitle" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <span class="gmin">${esc(clips[0].minute || '')}</span>
              <strong style="font-size:15px">${esc([clips[0].author || clips[0].keeper].filter(Boolean).join(' ') || '')}</strong>
              <span class="chip chip--sm">${KIND_LABEL[clips[0].type] || 'клип'}</span>
              <span class="muted" style="font-size:12px">клип 1 из ${clips.length}</span>
            </div>
            <p id="rvCaption" class="ghero__cap" style="margin:0">${esc(clips[0].caption || '')}</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="gbtn" id="rvPrev">← предыдущий</button>
              <button class="gbtn gbtn--primary" id="rvNext">следующий клип →</button>
              <button class="gbtn" id="rvAuto">автопереход: вкл</button>
            </div>
          </div>
        </div>
        <div class="card" style="padding:0">
          <div style="padding:12px 16px;border-bottom:1px solid var(--line)"><strong>Плейлист матча</strong>
            <span class="hint" style="margin-left:6px">${clips.length} ${plural(clips.length, 'клип', 'клипа', 'клипов')}</span></div>
          <div id="rvList" style="max-height:520px;overflow:auto">${clips.map(item).join('')}</div>
        </div>
      </div>
      <style>
        .rv-item{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;background:transparent;border:0;border-bottom:1px solid var(--line);padding:10px 14px;cursor:pointer;color:inherit}
        .rv-item:hover{background:rgba(34,211,238,.07)}
        .rv-item.is-active{background:rgba(34,211,238,.14);box-shadow:inset 3px 0 0 var(--accent)}
        .rv-item__n{font-variant-numeric:tabular-nums;opacity:.55;font-size:12px;min-width:16px;padding-top:2px}
        .rv-item__main{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
        .rv-item__t{font-size:13px;font-weight:600}
        .rv-item__c{font-size:12px;opacity:.7;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
        .rv-item__k{font-size:11px;opacity:.6;text-transform:uppercase;letter-spacing:.04em}
        .rv-item__d{font-size:11px;opacity:.5;font-variant-numeric:tabular-nums}
        @media (max-width: 900px){ .rv-wrap{grid-template-columns:1fr !important} }
      </style>
    `;

    const player = document.getElementById('rvPlayer');
    const titleEl = document.getElementById('rvTitle');
    const capEl = document.getElementById('rvCaption');
    const listEl = document.getElementById('rvList');
    const autoBtn = document.getElementById('rvAuto');
    let i = 0;
    let auto = true;
    const show = (n) => {
      i = (n + clips.length) % clips.length;
      const c = clips[i];
      player.src = clipSrc(c);
      player.poster = c.poster || '';
      if (auto) player.play().catch(() => {});
      titleEl.innerHTML = `<span class="gmin">${esc(c.minute || '')}</span>
        <strong style="font-size:15px">${esc([c.author || c.keeper].filter(Boolean).join(' ') || '')}</strong>
        <span class="chip chip--sm">${KIND_LABEL[c.type] || 'клип'}</span>
        <span class="muted" style="font-size:12px">клип ${i + 1} из ${clips.length}</span>`;
      capEl.textContent = c.caption || '';
      listEl.querySelectorAll('.rv-item').forEach((b, k) => b.classList.toggle('is-active', k === i));
      const on = listEl.querySelector('.rv-item.is-active');
      if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
    };
    listEl.querySelectorAll('.rv-item').forEach((b) => b.addEventListener('click', () => show(Number(b.dataset.i))));
    document.getElementById('rvPrev').addEventListener('click', () => show(i - 1));
    document.getElementById('rvNext').addEventListener('click', () => show(i + 1));
    autoBtn.addEventListener('click', () => { auto = !auto; autoBtn.textContent = `автопереход: ${auto ? 'вкл' : 'выкл'}`; });
    player.addEventListener('ended', () => { if (auto && clips.length > 1) show(i + 1); });
    listEl.querySelector('.rv-item')?.classList.add('is-active');
  }

  // на телефоне/при экономии трафика берём облегчённый клип (~1 МБ вместо 2–3 МБ)
  function pickVideoSrc(el) {
    const saveData = navigator.connection && navigator.connection.saveData;
    const small = window.matchMedia('(max-width: 760px)').matches;
    const mobile = el.dataset.srcMobile;
    return (mobile && (small || saveData)) ? mobile : el.dataset.src;
  }

  /* ---------------- СЕЙВЫ В ВИДЕО ---------------- */
  const savePlayBadge = `<div class="gmedia__play" aria-hidden="true"><svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></div>`;

  const saveMedia = (c, cls = '') => `<div class="gmedia ${cls}" data-src="${esc(c.video)}">
      <video class="gmedia__video" preload="none" playsinline poster="${esc(c.poster || '')}" muted data-src="${esc(c.video)}"${c.mobile ? ` data-src-mobile="${esc(c.mobile)}"` : ''}></video>
      ${savePlayBadge}
      ${c.duration ? `<span class="gmedia__dur">${Math.round(c.duration)} c</span>` : ''}
      <span class="gmedia__tag">сейв</span>
    </div>`;

  function saveReportUrl(c) {
    if (c.reportUrl) return c.reportUrl;
    if (!window.SSNews) return null;
    const norm = (x) => String(x || '').trim().toLowerCase();
    const seasons = [c.season, ...(S.data.seasons || []).filter((s) => Number(s) !== Number(c.season))];
    for (const s of seasons) {
      for (const t of tablesIn(c.game || 'fc27', s, 'Новости')) {
        for (const a of window.SSNews.articlesOf(t)) {
          if (norm(a.home) === norm(c.homeTeam) && norm(a.away) === norm(c.awayTeam)
            && norm(a.score) === norm(c.score)) return a.url;
        }
      }
    }
    return null;
  }

  /* кто больше всех тащит — по строке «Сейвы вратарей» из обзоров */
  function savesLeaders(limit = 5) {
    const F = footLib();
    if (!F) return null;
    const season = F.seasons().filter((s) => F.summary(s).reports).pop();
    if (!season) return null;
    const teams = F.reportTeams(season)
      .map((t) => {
        const p = F.profile(t, season);
        return p && p.avg.saves != null ? { team: t, saves: p.avg.saves, matches: p.played } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b.saves - a.saves)
      .slice(0, limit);
    const lg = F.leagueAverages(season);
    return { season, teams, avg: lg.avg.saves != null ? lg.avg.saves : null };
  }

  function renderSaves() {
    const clips = (S.data.saves || []).slice().reverse();   // свежие сверху
    const secs = clips.reduce((a, c) => a + (c.duration || 0), 0);
    const mb = clips.reduce((a, c) => a + (c.size || 0), 0) / 1048576;
    const keepers = [...new Set(clips.map((c) => c.keeper).filter(Boolean))];
    const lead = savesLeaders();

    const hero = clips[0];
    const heroUrl = hero ? saveReportUrl(hero) : null;
    const rest = clips.slice(1);

    const card = (c) => {
      const url = saveReportUrl(c);
      return `<article class="savecard">
        <div class="savecard__media">${saveMedia(c)}</div>
        <div class="savecard__body">
          <div class="savecard__teams">
            <span>${esc(teamDisplay(stripColor(c.homeTeam || '')))}</span>
            <b>${esc(c.score || '')}</b>
            <span>${esc(teamDisplay(stripColor(c.awayTeam || '')))}</span>
          </div>
          <div class="savecard__row">
            ${c.minute ? `<span class="gmin">${esc(c.minute)}</span>` : ''}
            ${c.keeper ? `<span class="savecard__keeper">${icon('check')}${esc(c.keeper)}</span>` : ''}
            ${c.team ? `<span class="savecard__team">${esc(c.team)}</span>` : ''}
          </div>
          ${c.caption ? `<p class="savecard__cap">${esc(c.caption)}</p>` : ''}
          <div class="savecard__foot">
            ${c.stage ? `<span class="hint">${esc(c.stage)}</span>` : ''}
            ${url ? `<a class="savecard__link" href="${url}">отчёт о матче →</a>` : ''}
          </div>
        </div>
      </article>`;
    };

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Сейвы' }])}
      <div class="pagehead pagehead--goals">
        <div>
          <h1>Сейвы в видео</h1>
          <div class="pagehead__sub">Клипы прямо с консоли: вратарь, минута, счёт. Каждый сейв привязан к матчу и отчёту.</div>
          <div class="pagehead__meta">
            <span class="chip chip--accent">${clips.length} ${plural(clips.length, 'клип', 'клипа', 'клипов')}</span>
            ${secs ? `<span class="chip">${Math.round(secs)} ${plural(Math.round(secs), 'секунда', 'секунды', 'секунд')}</span>` : ''}
            ${mb ? `<span class="chip">${mb.toFixed(1)} МБ</span>` : ''}
            ${keepers.length ? `<span class="chip">${keepers.length} ${plural(keepers.length, 'вратарь', 'вратаря', 'вратарей')}</span>` : ''}
            <a class="chip chip--link" href="#/goals">голы в видео →</a>
          </div>
        </div>
      </div>

      ${clips.length ? `
      <section class="ghero">
        ${saveMedia(hero)}
        <div class="ghero__side">
          <div class="ghero__label">свежий сейв</div>
          <div class="ghero__teams">
            ${hero.homeTeam ? `<div class="ghero__team-row">${teamCell(hero.homeTeam)}</div>` : ''}
            ${hero.score ? `<div class="ghero__score">${esc(hero.score)}</div>` : ''}
            ${hero.awayTeam ? `<div class="ghero__team-row">${teamCell(hero.awayTeam)}</div>` : ''}
          </div>
          <div class="ghero__row">
            ${hero.minute ? `<span class="gmin">${esc(hero.minute)}</span>` : ''}
            ${hero.keeper ? `<span class="ghero__author">${esc(hero.keeper)}</span>` : ''}
            ${hero.team ? `<span class="ghero__team">${esc(hero.team)}</span>` : ''}
          </div>
          ${hero.caption ? `<p class="ghero__cap">${esc(hero.caption)}</p>` : ''}
          <div class="ghero__actions">
            ${heroUrl ? `<a class="gbtn gbtn--primary" href="${heroUrl}">Читать отчёт о матче</a>` : ''}
            <a class="gbtn" href="#/goals">Голы в видео</a>
          </div>
          <div class="ghero__src">${esc(hero.source || 'OneDrive (Xbox)')} · ${hero.duration ? Math.round(hero.duration) + ' c · ' : ''}${((hero.size || 0) / 1048576).toFixed(1)} МБ</div>
        </div>
      </section>` : ''}

      ${rest.length ? `<section class="saves-grid" style="margin-top:18px">${rest.map(card).join('')}</section>` : ''}

      ${clips.length ? `${lead && lead.teams.length ? `<div class="panel" style="margin-top:18px">
        <div class="panel__head"><h2>${icon('chart')} Кто больше всех тащит · сезон ${lead.season}</h2>
          <span class="hint">сейвы за матч по обзорам Суперлиги</span></div>
        <div class="tablewrap"><table class="data">
          <thead><tr><th class="idx">#</th><th>Команда</th><th class="num">Сейвов за матч</th><th>Сравнение с турниром</th><th class="num">Матчей</th></tr></thead>
          <tbody>${lead.teams.map((x, i) => `<tr>
            <td class="idx"><span class="rank-badge ${i < 3 ? 'rank-badge--' + (i + 1) : ''}">${i + 1}</span></td>
            <td>${miniTeam(x.team)}</td>
            <td class="num"><strong>${x.saves.toFixed(2)}</strong></td>
            <td style="min-width:160px"><span class="bar__track" style="display:block;height:8px"><span class="bar__fill" style="display:block;width:${Math.min(100, (x.saves / Math.max(...lead.teams.map((t) => t.saves), 1)) * 100).toFixed(1)}%"></span></span></td>
            <td class="num">${x.matches}</td>
          </tr>`).join('')}</tbody>
        </table></div>
        ${lead.avg != null ? `<div class="panel__body"><p class="hint" style="margin:0">Среднее по турниру — ${lead.avg.toFixed(2)} сейва за матч. Данные из строки «Сейвы вратарей» в обзорах.</p></div>` : ''}
      </div>` : ''}
      <div class="panel" style="margin-top:16px"><div class="panel__body">
        <p class="hint" style="margin:0">Клипы попадают сюда из папки OneDrive (Xbox) — так же, как голы: <code>python3 tools/add_save_clip.py --video … --keeper "…" --tour 10</code>.
        Запись хранится в <code>data/editorial/saves.json</code>, поэтому обновление данных её не затирает.</p>
      </div></div>` : `<div class="card"><div class="empty">
          <strong>Сейвов пока нет</strong>
          <span class="hint">Добавьте клип: <code>python3 tools/add_save_clip.py --video clip.mp4 --keeper "…"</code></span>
          <a class="btn" href="#/goals">← Голы в видео</a></div></div>`}
    `;

    // клик по превью — включаем плеер; наведение — тихий предпросмотр
    app.querySelectorAll('.gmedia').forEach((box) => {
      const v = box.querySelector('video');
      if (!v) return;
      const load = () => { if (!v.getAttribute('src')) { const u = pickVideoSrc(v); if (u) v.src = u; } };
      v.addEventListener('canplay', () => box.classList.remove('is-loading'));
      const start = () => {
        box.classList.add('is-playing', 'is-loading');
        box.classList.remove('is-loading');
        load();
        v.controls = true;
        v.muted = false;
        v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
      };
      box.addEventListener('click', (e) => { if (!box.classList.contains('is-playing')) { e.preventDefault(); start(); } });
      box.addEventListener('mouseenter', () => {
        if (box.classList.contains('is-playing')) return;
        if (!window.matchMedia('(hover:hover)').matches) return;
        box._previewT = setTimeout(() => { load(); v.muted = true; v.play().catch(() => {}); }, 220);
      });
      box.addEventListener('mouseleave', () => {
        clearTimeout(box._previewT);
        if (box.classList.contains('is-playing')) return;
        v.pause();
        try { v.currentTime = 0; } catch (e) { /* ignore */ }
      });
    });
  }

  /* ---------- церемония наград (ceremony.js) ---------- */
  function renderAwards() {
    // сезон с настоящими наградами: берём самый свежий, где есть таблица «Награды сезона»
    const withAwards = S.data.tables
      .filter((t) => t && t.g === 'fc27' && /^Награды сезона/.test(t.n || '') && (t.r || []).length)
      .map((t) => Number(t.s));
    const season = Number(S.awardsSeason) || (withAwards.length ? Math.max(...withAwards) : defaultSeason('fc27'));
    if (Number(S.season) !== season) { S.season = season; renderSidebar(); }
    const se = ['#/awards', '#/x'];
    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Церемония наград' }])}
      ${window.SSCeremony ? window.SSCeremony.html({ season }) : '<p>Церемония недоступна.</p>'}`;
    if (window.SSCeremony) window.SSCeremony.init(app);
  }

  function renderData() {
    const d = S.data;
    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Открытые данные' }])}
      <div class="pagehead">
        <div>
          <h1>Открытые данные</h1>
          <div class="pagehead__sub">Всё, что есть на сайте — доступно файлом. Без регистрации, ключей и ограничений.</div>
          <div class="pagehead__meta">
            <span class="tag tag--accent">снимок от ${d.meta.generated}</span>
            <span class="tag">источник: ${esc(d.meta.source)}</span>
          </div>
        </div>
      </div>

      <div class="grid grid--4" style="margin-bottom:16px">
        ${statCard('layers', 'Таблиц', d.stats.tables, `${d.stats.filled} с данными`)}
        ${statCard('db', 'Строк', d.stats.rows.toLocaleString('ru-RU'), 'все значения')}
        ${statCard('chart', 'Разделов', d.stats.sections, 'по трём играм')}
        ${statCard('calendar', 'Сезонов', d.seasons.length, d.seasons.join(' · '))}
      </div>

      <div class="panel">
        <div class="panel__head"><h2>${icon('download')} Скачать</h2></div>
        <div class="panel__body"><div class="dl-grid">
          <div class="dl"><h3>Полный JSON</h3>
            <p>Все ${d.stats.tables} таблиц со строками, страны, рекорды, прогнозы и хронология (~1 МБ).</p>
            <a class="btn btn--primary" id="dlData" href="data/data.json" download="sportstat27-data.json">${icon('download')} data.json</a></div>
          <div class="dl"><h3>CSV таблицы</h3>
            <p>Откройте любую таблицу и нажмите «CSV» — выгрузка совместима с Excel и Google Sheets.</p>
            <a class="btn" href="#/tables">${icon('table')} Выбрать таблицу</a></div>
          <div class="dl"><h3>CSV всех таблиц</h3>
            <p>Один файл: игра, сезон, раздел, таблица, колонка и значение.</p>
            <button class="btn" id="allCsv">${icon('download')} Собрать CSV</button></div>
          <div class="dl"><h3>Исходный API</h3>
            <p>Живой источник — публичные эндпоинты <code>/api/tables</code>, <code>/api/countries-table</code>.</p>
            <a class="btn" href="${esc(d.meta.source)}/api/tables" target="_blank" rel="noopener">${icon('link')} Открыть API</a></div>
        </div></div>
      </div>

      <div class="panel">
        <div class="panel__head"><h2>${icon('db')} Что внутри</h2></div>
        <div class="tablewrap"><table class="data">
          <thead><tr><th>Игра</th><th class="num">Таблиц</th><th class="num">Строк</th><th class="num">С данными</th><th>Разделы</th></tr></thead>
          <tbody>${GAME_IDS.map((g) => {
            const G = S.idx.byGame[g];
            return `<tr>
              <td><strong>${GAME_NAME[g]}</strong></td>
              <td class="num">${G.tables.length}</td>
              <td class="num">${G.rows.toLocaleString('ru-RU')}</td>
              <td class="num">${G.tables.filter((t) => t.r.length).length}</td>
              <td style="white-space:normal" class="dim">${[...new Set(G.tables.map((t) => t.sec))].map((n) => secRuName(n, G.tables[0] && G.tables[0].g)).join(' · ')}</td>
            </tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>

      <div class="panel">
        <div class="panel__head"><h2>${icon('code')} Формат записи</h2></div>
        <div class="panel__body">
          <div class="codebox">{
  "meta":   { "generated": "${d.meta.generated}", "source": "${d.meta.source}" },
  "seasons": ${JSON.stringify(d.seasons)},
  "tables":  [ {
     "i": "id", "g": "fc27", "s": 2026, "ty": "standings",
     "sec": "Группы", "n": "Группа A",
     "c": [ ["team","Команда","t"], ["wins","В","n"] ],
     "r": [ ["🔴 Liverpool", 4] ]
  } ],
  "countries": [ … ], "analytics": { "records": {…}, "predictions": {…} }
}</div>
          <p class="hint" style="margin-top:10px">${esc(d.meta.license)}</p>
        </div>
      </div>
    `;

    const dlData = $('#dlData');
    if (dlData && window.__SPORTSTAT_DATA__) {
      dlData.onclick = (e) => { e.preventDefault(); downloadFile('sportstat27-data.json', JSON.stringify(S.data), 'application/json;charset=utf-8'); };
    }
    const allCsv = $('#allCsv');
    if (allCsv) allCsv.onclick = () => {
      const lines = ['game;season;section;table;column;value'];
      for (const t of S.data.tables) {
        for (const row of t.r) t.c.forEach((c, i) => {
          const v = row[i];
          if (v === null || v === undefined || v === '') return;
          lines.push([GAME_NAME[t.g], t.s, t.sec, t.n, labelOf(c), String(v)].map(csvCell).join(';'));
        });
      }
      downloadFile('sportstat27-all-tables.csv', '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8');
    };
  }

  const statCard = (ic, label, value, sub) => `<div class="stat">
      <div class="stat__label">${icon(ic)} ${label}</div>
      <div class="stat__value">${value}</div>
      <div class="stat__sub">${sub}</div>
    </div>`;

  /* ---------------- поиск ---------------- */
  const modal = $('#searchModal');
  const searchInput = $('#searchInput');
  const searchResults = $('#searchResults');

  /* ---------------- СРАВНЕНИЕ КОМАНД И ИГРОКОВ ---------------- */
  const vsUrl = (kind, a, b) => (b
    ? `#/vs/${kind}/${encodeURIComponent(a)}/${encodeURIComponent(b)}`
    : `#/vs/${kind}/${encodeURIComponent(a)}`);
  const fmtNum = (v) => (Number.isFinite(Number(v)) ? Number(v).toLocaleString('ru-RU') : '—');
  const bioCut = (txt) => {
    const clean = String(txt || '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    if (!clean) return 'Нет справки из Википедии.';
    const sentences = clean.match(/[^.!?]+[.!?]+/g) || [clean];
    let out = '';
    for (const x of sentences) {
      if (out.length + x.length > 320) break;
      out += x;
    }
    return (out || clean.slice(0, 300)).trim();
  };

  function vsBarRow(label, a, b, fmt) {
    const av = Number(a) || 0;
    const bv = Number(b) || 0;
    const total = Math.abs(av) + Math.abs(bv);
    const ap = total ? Math.round((Math.abs(av) / total) * 100) : 50;
    const f = fmt || fmtNum;
    return `<div class="vsrow">
      <span class="vsrow__a${av > bv ? ' is-better' : ''}">${f(a)}</span>
      <span class="vsrow__mid">
        <span class="vsrow__label">${esc(label)}</span>
        <span class="vsrow__bar"><i style="width:${ap}%"></i><b style="width:${100 - ap}%"></b></span>
      </span>
      <span class="vsrow__b${bv > av ? ' is-better' : ''}">${f(b)}</span>
    </div>`;
  }

  function vsChooser(kind, a, b) {
    const P = profiles();
    const isTeam = kind !== 'player';
    const options = isTeam
      ? Object.values(P.teams || {}).filter((t) => (t.seasons || []).length)
        .sort((x, y) => teamDisplay(x.name).localeCompare(teamDisplay(y.name), 'ru'))
        .map((t) => ({ v: t.id, label: `${teamDisplay(t.name)}${t.country ? ' — ' + t.country : ''}` }))
      : Object.keys(P.players || {}).sort((x, y) => x.localeCompare(y, 'ru'))
        .map((n) => ({ v: n, label: n }));
    const opts = (sel) => options.map((o) => `<option value="${esc(o.v)}"${String(sel) === String(o.v) ? ' selected' : ''}>${esc(o.label)}</option>`).join('');

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Сравнение' }])}
      <div class="pagehead">
        <div>
          <h1>Сравнение</h1>
          <div class="pagehead__sub">Поставьте рядом двух соперников: итоги, личные встречи и общие игроки — для клубов; сезоны, голы, оценки и награды — для игроков.</div>
        </div>
      </div>
      <div class="vstabs">
        <a class="schip ${isTeam ? 'is-on' : ''}" href="#/vs/team">Команды</a>
        <a class="schip ${!isTeam ? 'is-on' : ''}" href="#/vs/player">Игроки</a>
      </div>
      <div class="card"><div class="card__body" style="padding:18px">
        <div class="vspick">
          <label class="vspick__field">Первая сторона
            <select id="vsA">${opts(a || (options[0] && options[0].v))}</select>
          </label>
          <span class="vspick__vs">vs</span>
          <label class="vspick__field">Вторая сторона
            <select id="vsB">${opts(b || (options[1] && options[1].v))}</select>
          </label>
          <button class="btn btn--primary" type="button" id="vsGo">Сравнить →</button>
        </div>
        ${!options.length ? '<p class="hint">Профили ещё не собраны.</p>' : ''}
      </div></div>
      <div class="card" style="margin-top:14px"><div class="card__body" style="padding:18px">
        <p class="hint" style="margin:0">Подсказка: сравнивать можно и из профилей — там есть кнопка «Сравнить».</p>
      </div></div>`;

    const go = () => {
      const a1 = $('#vsA').value;
      const b1 = $('#vsB').value;
      if (a1 === b1) { return; }
      location.hash = vsUrl(isTeam ? 'team' : 'player', a1, b1);
    };
    $('#vsGo').addEventListener('click', go);
    $('#vsA').addEventListener('change', () => { if ($('#vsA').value === $('#vsB').value) $('#vsB').selectedIndex = ($('#vsA').selectedIndex + 1) % options.length; });
  }

  function vsMissing(what) {
    app.innerHTML = `${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Сравнение', href: '#/vs' }, { label: 'Не найдено' }])}
      <div class="card"><div class="empty"><strong>${esc(what)} не найден</strong>
        <a class="btn" href="#/vs">← Выбрать другого</a></div></div>`;
  }

  function compareTeams(aId, bId) {
    const P = profiles();
    const A = (P.teams || {})[aId];
    const B = (P.teams || {})[bId];
    if (!A || !B) return vsMissing('Клуб');

    const tA = A.totals || {};
    const tB = B.totals || {};
    const plA = (A.playoff || []).length;
    const plB = (B.playoff || []).length;

    // личные встречи
    const h2hA = (A.h2h || []).find((x) => x.opponentId === bId);
    const h2hB = (B.h2h || []).find((x) => x.opponentId === aId);
    const meet = h2hA || h2hB || null;
    const meets = meet ? Number(meet.meets) || 0 : 0;
    const wA = meet ? Number(meet.wins) || 0 : 0;
    const dA = meet ? Number(meet.draws) || 0 : 0;
    const lA = meet ? Number(meet.losses) || 0 : 0;

    // серии плей-офф друг против друга
    const seriesA = (A.playoff || []).filter((x) => x.opponentId === bId);
    const seriesB = (B.playoff || []).filter((x) => x.opponentId === aId);

    // общие игроки
    const common = Object.values(P.players || {}).filter((p) => {
      const clubs = (p.clubs || []).map((c) => c.id);
      return clubs.indexOf(aId) >= 0 && clubs.indexOf(bId) >= 0;
    });

    const crest = (t) => (crestFor(t) ? `<img src="${esc(crestFor(t))}" alt="" loading="lazy" onerror="this.remove()">` : '');
    const nameA = teamDisplay(stripColor(A.name));
    const nameB = teamDisplay(stripColor(B.name));

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Сравнение', href: '#/vs' }, { label: `${nameA} — ${nameB}` }])}
      <h1 class="sr-only">Сравнение клубов: ${esc(nameA)} и ${esc(nameB)}</h1>
      <div class="vshero">
        <a class="vshero__side" href="${urlTeam(aId)}">
          <span class="vshero__crest">${crest(A)}</span>
          <span class="vshero__name">${esc(nameA)}</span>
          <span class="vshero__sub">${esc(A.country || '')}</span>
        </a>
        <span class="vshero__vs">vs</span>
        <a class="vshero__side vshero__side--r" href="${urlTeam(bId)}">
          <span class="vshero__crest">${crest(B)}</span>
          <span class="vshero__name">${esc(nameB)}</span>
          <span class="vshero__sub">${esc(B.country || '')}</span>
        </a>
      </div>

      <div class="vsgrid">
        <div class="card"><div class="card__head"><span class="card__ic">${icon('chart')}</span><h2>Итоги за все сезоны</h2></div>
          <div class="card__body vsrows">
            ${vsBarRow('Сезонов в Суперлиге', tA.seasons, tB.seasons)}
            ${vsBarRow('Матчей', tA.matches, tB.matches)}
            ${vsBarRow('Победы', tA.wins, tB.wins)}
            ${vsBarRow('Ничьи', tA.draws, tB.draws)}
            ${vsBarRow('Поражения', tA.losses, tB.losses)}
            ${vsBarRow('Забито', tA.goalsFor, tB.goalsFor)}
            ${vsBarRow('Пропущено', tA.goalsAgainst, tB.goalsAgainst)}
            ${vsBarRow('Очков в группах', tA.groupPoints, tB.groupPoints)}
            ${vsBarRow('Титулы', tA.titles, tB.titles)}
            ${vsBarRow('Серий в плей-офф', plA, plB)}
          </div>
        </div>

        <div class="card"><div class="card__head"><span class="card__ic">${icon('flag')}</span><h2>Личные встречи</h2></div>
          <div class="card__body">
            ${meets ? `<div class="h2hsum">
              <div class="h2hsum__rec"><b>${wA}</b><span>${plural(wA, 'победа', 'победы', 'побед')}</span></div>
              <div class="h2hsum__rec"><b>${dA}</b><span>${plural(dA, 'ничья', 'ничьи', 'ничьих')}</span></div>
              <div class="h2hsum__rec"><b>${lA}</b><span>${plural(lA, 'поражение', 'поражения', 'поражений')}</span></div>
              <p class="hint" style="margin:8px 0 0">По голам ${esc(nameA)} ${fmtNum(meet.goalsFor)} : ${fmtNum(meet.goalsAgainst)} ${esc(nameB)}. Последняя встреча — сезон ${esc(meet.last || '—')}.</p>
            </div>` : '<p class="hint" style="margin:0">В данных Суперлиги прямых встреч не было.</p>'}
            ${seriesA.length || seriesB.length ? `<div class="divider"></div>
              <div class="kvlist">
                ${seriesA.map((x) => `<div class="kv"><span>${esc(x.season)} · ${esc(x.round)}</span><b>${esc(x.score)} ${x.result === 'win' ? '✔' : '✘'}</b></div>`).join('')}
              </div>` : ''}
          </div>
        </div>

        <div class="card"><div class="card__head"><span class="card__ic">${icon('users')}</span><h2>Общие игроки</h2>
          <span class="card__more">${common.length}</span></div>
          <div class="card__body">
            ${common.length ? common.map((p) => `<a class="vsplayer" href="${urlPlayer(p.name)}">
                ${p.photo ? `<img src="${esc(p.photo)}" alt="" loading="lazy">` : `<span class="vsplayer__ph">${esc(initials(p.name))}</span>`}
                <span class="vsplayer__name">${esc(p.name)}</span>
                <span class="vsplayer__meta">${p.totals && p.totals.goals ? p.totals.goals + ' гол.' : ''}${(p.seasons || []).length ? ' · ' + p.seasons.join(', ') : ''}</span>
              </a>`).join('') : '<p class="hint" style="margin:0">Общих игроков в базе нет — она пока охватывает тех, кто попал в топ-таблицы.</p>'}
          </div>
        </div>

        <div class="card"><div class="card__head"><span class="card__ic">${icon('crown')}</span><h2>Дерби и соперники</h2></div>
          <div class="card__body">
            ${(A.derbies || []).some((d) => d.id === bId) || (B.derbies || []).some((d) => d.id === aId)
              ? `<p class="hint" style="margin:0 0 8px">Это принципиальные соперники: ${esc(((A.derbies || []).find((d) => d.id === bId) || (B.derbies || []).find((d) => d.id === aId) || {}).note || 'дерби')}.</p>`
              : '<p class="hint" style="margin:0 0 8px">Кураторских дерби между клубами нет.</p>'}
            ${(A.rivals || []).length ? `<div class="chips">${(A.rivals || []).slice(0, 4).map((r) => `<span class="tag">${esc(teamDisplay(stripColor(r.name)))}</span>`).join('')}</div>` : ''}
            <div class="divider"></div>
            <div class="chips">
              <a class="btn btn--sm" href="${vsUrl('team', bId, aId)}">Поменять местами</a>
              <a class="btn btn--sm" href="#/vs/team">Другое сравнение</a>
            </div>
          </div>
        </div>
      </div>`;
  }

  function comparePlayers(aName, bName) {
    const P = profiles().players || {};
    const A = P[aName];
    const B = P[bName];
    if (!A || !B) return vsMissing('Игрок');

    const tA = A.totals || {};
    const tB = B.totals || {};
    const clubA = (A.clubs || [])[0];
    const clubB = (B.clubs || [])[0];
    const seasons = [...new Set([...(A.seasons || []), ...(B.seasons || [])])].sort();

    const face = (p) => (p.photo ? `<img src="${esc(p.photo)}" alt="" loading="lazy" onerror="this.remove()">` : `<span class="vshero__ph">${esc(initials(p.name))}</span>`);

    app.innerHTML = `
      ${crumbs([{ label: 'Главная', href: '#/' }, { label: 'Сравнение', href: '#/vs' }, { label: `${A.name} — ${B.name}` }])}
      <h1 class="sr-only">Сравнение игроков: ${esc(A.name)} и ${esc(B.name)}</h1>
      <div class="vshero">
        <a class="vshero__side" href="${urlPlayer(A.name)}">
          <span class="vshero__face">${face(A)}</span>
          <span class="vshero__name">${esc(A.name)}</span>
          <span class="vshero__sub">${clubA ? esc(teamDisplay(stripColor(clubA.name))) : ''}${(A.wiki || {}).position ? ' · ' + esc(A.wiki.position) : ''}</span>
        </a>
        <span class="vshero__vs">vs</span>
        <a class="vshero__side vshero__side--r" href="${urlPlayer(B.name)}">
          <span class="vshero__face">${face(B)}</span>
          <span class="vshero__name">${esc(B.name)}</span>
          <span class="vshero__sub">${clubB ? esc(teamDisplay(stripColor(clubB.name))) : ''}${(B.wiki || {}).position ? ' · ' + esc(B.wiki.position) : ''}</span>
        </a>
      </div>

      <div class="vsgrid">
        <div class="card"><div class="card__head"><span class="card__ic">${icon('chart')}</span><h2>Итоги по Суперлиге</h2></div>
          <div class="card__body vsrows">
            ${vsBarRow('Голы', tA.goals, tB.goals)}
            ${vsBarRow('Передачи', tA.assists, tB.assists)}
            ${vsBarRow('Сухие матчи', tA.cleanSheets, tB.cleanSheets)}
            ${vsBarRow('Матчи', tA.matches, tB.matches)}
            ${vsBarRow('Средняя оценка', tA.avgRating, tB.avgRating, (v) => (v ? Number(v).toFixed(2) : '—'))}
            ${vsBarRow('Награды', (A.awards || []).length, (B.awards || []).length)}
          </div>
        </div>

        <div class="card"><div class="card__head"><span class="card__ic">${icon('calendar')}</span><h2>По сезонам</h2></div>
          <div class="card__body">
            <table class="vstable">
              <thead><tr><th>Сезон</th><th class="num">${esc(A.name.split(' ')[0])}</th><th class="num">${esc(B.name.split(' ')[0])}</th></tr></thead>
              <tbody>
                ${seasons.map((s) => {
                  const x = (A.bySeason || {})[s] || {};
                  const y = (B.bySeason || {})[s] || {};
                  const stats = (v) => [v.goals ? v.goals + ' г' : '', v.assists ? v.assists + ' п' : '', v.matches ? v.matches + ' м' : '', v.rating ? Number(v.rating).toFixed(1) : ''].filter(Boolean).join(' · ') || '—';
                  return `<tr><td>${esc(s)}</td><td class="num">${stats(x)}</td><td class="num">${stats(y)}</td></tr>`;
                }).join('')}
              </tbody>
            </table>
            <p class="hint" style="margin:10px 0 0">г — голы, п — передачи, м — матчи; последняя цифра — средняя оценка.</p>
          </div>
        </div>

        <div class="card"><div class="card__head"><span class="card__ic">${icon('crown')}</span><h2>Награды</h2></div>
          <div class="card__body">
            <div class="vsaw">
              <div class="vsaw__h">${esc(A.name)}</div>
              <div class="vsaw__h">${esc(B.name)}</div>
              <div>${(A.awards || []).slice(0, 6).map((x) => `<div class="vsaw__row"><span>${esc(x.title)}</span><b>${esc(x.season || '')}</b></div>`).join('') || '<p class="hint" style="margin:0">—</p>'}</div>
              <div>${(B.awards || []).slice(0, 6).map((x) => `<div class="vsaw__row"><span>${esc(x.title)}</span><b>${esc(x.season || '')}</b></div>`).join('') || '<p class="hint" style="margin:0">—</p>'}</div>
            </div>
          </div>
        </div>

        <div class="card"><div class="card__head"><span class="card__ic">${icon('user')}</span><h2>Справка</h2></div>
          <div class="card__body">
            <div class="vsbio">
              <div><b>${esc(A.name)}</b><p class="hint">${esc(bioCut((A.wiki || {}).extract))}</p></div>
              <div><b>${esc(B.name)}</b><p class="hint">${esc(bioCut((B.wiki || {}).extract))}</p></div>
            </div>
            <div class="divider"></div>
            <div class="chips">
              <a class="btn btn--sm" href="${vsUrl('player', B.name, A.name)}">Поменять местами</a>
              <a class="btn btn--sm" href="#/vs/player">Другое сравнение</a>
            </div>
          </div>
        </div>
      </div>`;
  }

  function renderCompare(kind, a, b) {
    if (!kind) return vsChooser('team');
    if (kind === 'team') {
      if (!a || !b) return vsChooser('team', a, b);
      return compareTeams(a, b);
    }
    if (kind === 'player') {
      if (!a || !b) return vsChooser('player', a, b);
      return comparePlayers(a, b);
    }
    return vsChooser('team');
  }

  /* ---------------- УМНЫЙ ПОИСК ---------------- */
  const norm = (s) => String(s == null ? '' : s).toLowerCase()
    .replace(/ё/g, 'е').replace(/[«»"'`]/g, '').replace(/\s+/g, ' ').trim();

  let SEARCH_INDEX = null;
  let SEARCH_FILTER = 'all';
  let SEARCH_ACTIVE = -1;
  const RECENT_KEY = 'ss-recent-searches';

  const TYPE_META = {
    team: { label: 'Команды', ic: 'users', weight: 9 },
    player: { label: 'Игроки', ic: 'user', weight: 8 },
    news: { label: 'Новости и обзоры', ic: 'news', weight: 6 },
    section: { label: 'Разделы', ic: 'layers', weight: 5 },
    table: { label: 'Таблицы', ic: 'table', weight: 3 },
    row: { label: 'Строки данных', ic: 'search', weight: 1 },
  };

  function buildSearchIndex() {
    if (SEARCH_INDEX) return SEARCH_INDEX;
    const idx = [];
    const P = profiles();

    for (const id in (P.teams || {})) {
      const t = P.teams[id];
      if (!(t.seasons || []).length) continue;
      const seasons = (t.seasons || []).length;
      idx.push({
        type: 'team', title: teamDisplay(t.name),
        sub: [t.country, seasons + ' ' + plural(seasons, 'сезон', 'сезона', 'сезонов'),
          t.totals && t.totals.titles ? '🏆 ' + t.totals.titles : ''].filter(Boolean).join(' · '),
        url: urlTeam(id), img: t.logo || logoFor(t.name),
        keys: [t.name, t.ru, teamDisplay(t.name), t.country].filter(Boolean),
      });
    }

    for (const name in (P.players || {})) {
      const p = P.players[name];
      const club = p.clubs && p.clubs[0] ? teamDisplay(p.clubs[0].name) : '';
      idx.push({
        type: 'player', title: name,
        sub: [club, (p.seasons || []).join(', ')].filter(Boolean).join(' · '),
        url: urlPlayer(name), img: p.photo || '',
        keys: [name],
      });
    }

    const PAGES = [
      { title: 'Сравнение клубов и игроков', sub: 'раздел · ставим двух соперников рядом', url: '#/vs', keys: ['сравнение', 'сравнить', 'vs', 'дуэль'] },
      { title: 'Главная — дашборд сезона', sub: 'раздел · прогресс, гонка за титул, лидеры', url: '#/', keys: ['главная', 'дашборд', 'сезон'] },
      { title: 'Все таблицы', sub: 'раздел · каталог 815 таблиц', url: '#/tables', keys: ['таблицы', 'каталог'] },
      { title: 'Команды Суперлиги', sub: 'раздел · 106 клубов', url: '#/teams', keys: ['команды', 'клубы'] },
      { title: 'Игроки', sub: 'раздел · статистика и профили', url: '#/players', keys: ['игроки', 'профили'] },
      { title: 'Голы в видео', sub: 'раздел · клипы туров', url: '#/goals', keys: ['голы', 'видео', 'клипы'] },
      { title: 'Опасные моменты', sub: 'раздел · клипы моментов', url: '#/chances', keys: ['опасные', 'моменты', 'видео', 'клипы'] },
      { title: 'Обзоры матчей в видео', sub: 'раздел · клипы одного матча подряд', url: '#/reviews', keys: ['обзор', 'матч', 'видео', 'плейлист'] },
      { title: 'Награды', sub: 'раздел · церемонии сезонов', url: '#/awards', keys: ['награды', 'церемония', 'золотой мяч'] },
      { title: 'Аналитика', sub: 'раздел · графики и срезы', url: '#/analytics', keys: ['аналитика', 'графики'] },
      { title: 'Данные', sub: 'раздел · скачать датасет', url: '#/data', keys: ['данные', 'csv', 'json', 'скачать'] },
    ];
    for (const pg of PAGES) idx.push({ type: 'section', title: pg.title, sub: pg.sub, url: pg.url, keys: pg.keys });

    const seenSec = new Set();
    for (const t of S.data.tables) {
      if (seenSec.has(t.sec)) continue;
      seenSec.add(t.sec);
      idx.push({
        type: 'section', title: t.sec,
        sub: 'раздел · ' + (GAME_NAME[t.g] || t.g),
        url: urlSection(t.sec, t.g, t.s), keys: [t.sec],
      });
    }

    for (const t of S.data.tables) {
      const nm = viewName(t);
      idx.push({
        type: 'table', title: nm,
        sub: [GAME_NAME[t.g] || t.g, t.s, t.sec, t.r.length + ' ' + plural(t.r.length, 'строка', 'строки', 'строк')].join(' · '),
        url: urlTable(t.i), keys: [nm, t.sec],
      });
    }

    if (window.SSNews) {
      for (const s of S.data.seasons) {
        const tables = newsTables('fc27', s).concat(newsTables('nba2k27', s));
        for (const nt of tables) {
          for (const a of window.SSNews.articlesOf(nt)) {
            idx.push({
              type: 'news', title: a.title,
              sub: [a.stage, 'сезон ' + a.season, a.kind === 'match' ? 'обзор матча' : 'лонгрид'].filter(Boolean).join(' · '),
              url: a.url, img: a.cover && a.cover.src,
              keys: [a.title, a.home, a.away].filter(Boolean),
            });
          }
        }
      }
    }

    SEARCH_INDEX = idx.map((x) => Object.assign({}, x, { hay: norm(x.keys.join(' ')) }));
    return SEARCH_INDEX;
  }

  function searchScore(item, tokens, raw) {
    const title = norm(item.title);
    let score = 0;
    for (const tok of tokens) {
      const at = item.hay.indexOf(tok);
      if (at < 0) return 0;
      score += 10;
      const tat = title.indexOf(tok);
      if (tat === 0) score += 26;
      else if (tat > 0 && /[\s·\-—«(/,]/.test(title[tat - 1])) score += 16;
      else if (tat > 0) score += 8;
    }
    if (title === raw) score += 44;
    else if (title.indexOf(raw) === 0) score += 22;
    score += (TYPE_META[item.type] || { weight: 1 }).weight;
    return score;
  }

  function rowSearch(tokens, limit) {
    const out = [];
    outer:
    for (const t of S.data.tables) {
      if (!t.r.length) continue;
      for (let ri = 0; ri < t.r.length; ri++) {
        const row = t.r[ri];
        const hay = norm(row.map((v) => (v == null ? '' : String(v))).join(' '));
        if (!tokens.every((tok) => hay.indexOf(tok) >= 0)) continue;
        const hitIdx = row.findIndex((v) => v != null && tokens.every((tok) => norm(v).indexOf(tok) >= 0));
        const i = hitIdx >= 0 ? hitIdx : row.findIndex((v) => v != null && norm(v));
        out.push({
          type: 'row',
          title: String(row[i] == null ? '' : row[i]),
          sub: [t.n, GAME_NAME[t.g], t.s, row.slice(0, 4).filter((v) => v !== null && v !== '').map(String).join(' · ')].join(' · '),
          url: window.SSNews && window.SSNews.isNewsTable(t)
            ? '#/news/' + encodeURIComponent(t.i) + '/' + ri
            : urlTable(t.i) + '?q=' + encodeURIComponent(String(row[i] == null ? '' : row[i])),
          keys: [],
        });
        if (out.length >= limit) break outer;
      }
    }
    return out;
  }

  const markTokens = (text, tokens) => {
    let html = esc(String(text));
    tokens.forEach((tok) => {
      if (tok.length < 2) return;
      const re = new RegExp('(' + tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      html = html.replace(re, '<span class="sres__mark">$1</span>');
    });
    return html;
  };

  const recentQueries = () => {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch (e) { return []; }
  };
  const pushRecent = (q) => {
    const v = String(q || '').trim();
    if (v.length < 2) return;
    const list = recentQueries().filter((x) => x.toLowerCase() !== v.toLowerCase());
    list.unshift(v);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 6))); } catch (e) { /* приватный режим */ }
  };

  function searchIconHTML(item) {
    if (item.img) {
      const round = item.type === 'player';
      return `<img src="${esc(item.img)}" alt="" loading="lazy" style="width:18px;height:18px;object-fit:contain${round ? ';border-radius:50%' : ''}">`;
    }
    return icon((TYPE_META[item.type] || {}).ic || 'search');
  }

  function resultHTML(item, tokens) {
    return `<a class="sres" href="${item.url}" data-close-res>
      <span class="sres__ic">${searchIconHTML(item)}</span>
      <span class="sres__body">
        <span class="sres__title">${markTokens(item.title, tokens)}</span>
        <span class="sres__sub">${esc(item.sub || '')}</span>
      </span></a>`;
  }

  function renderRecents() {
    const list = recentQueries();
    if (!list.length) {
      searchResults.innerHTML = `<div class="empty" style="padding:22px 18px">Начните вводить название — поиск идёт по командам, игрокам, новостям, разделам и таблицам.</div>`;
      return;
    }
    searchResults.innerHTML = `<div class="sresgroup">Недавние запросы</div>
      <div class="srecent">${list.map((q) => `<button type="button" data-recent="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      <div class="empty" style="padding:6px 18px 18px">Клавиши <kbd>↑</kbd> <kbd>↓</kbd> — выбор, <kbd>Enter</kbd> — открыть.</div>`;
    searchResults.querySelectorAll('[data-recent]').forEach((btn) => {
      btn.addEventListener('click', () => { searchInput.value = btn.dataset.recent; doSearch(btn.dataset.recent); searchInput.focus(); });
    });
  }

  function bindResults() {
    searchResults.querySelectorAll('[data-close-res]').forEach((a) => {
      a.addEventListener('click', () => { pushRecent(searchInput.value); closeSearch(); });
    });
  }

  function doSearch(q) {
    const raw = norm(q);
    SEARCH_ACTIVE = -1;
    if (raw.length < 2) { renderRecents(); return; }
    const tokens = raw.split(' ').filter(Boolean);
    const idx = buildSearchIndex();
    const hits = idx
      .map((item) => ({ item, s: searchScore(item, tokens, raw) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s);
    const byType = {};
    hits.forEach(({ item, s }) => {
      if (SEARCH_FILTER !== 'all' && item.type !== SEARCH_FILTER) return;
      (byType[item.type] = byType[item.type] || []).push({ item, s });
    });
    // группы идут по силе лучшего совпадения: точное имя раздела выше случайной новости
    const order = Object.keys(byType).sort((a, b) => {
      const bestA = byType[a][0] ? byType[a][0].s : 0;
      const bestB = byType[b][0] ? byType[b][0].s : 0;
      return bestB - bestA;
    });
    const take = { team: 6, player: 8, news: 6, section: 4, table: 6 };
    let html = '';
    let total = 0;
    order.forEach((type) => {
      const list = (byType[type] || []).slice(0, take[type] || 5);
      if (!list.length) return;
      total += list.length;
      const all = (byType[type] || []).length;
      html += `<div class="sresgroup">${(TYPE_META[type] || {}).label || type}<span class="sresgroup__n">${all}</span></div>
        ${list.map(({ item }) => resultHTML(item, tokens)).join('')}`;
    });
    if (SEARCH_FILTER === 'all') {
      const rows = rowSearch(tokens, 8);
      if (rows.length) {
        total += rows.length;
        html += `<div class="sresgroup">${TYPE_META.row.label}<span class="sresgroup__n">${rows.length}</span></div>
          ${rows.map((item) => resultHTML(item, tokens)).join('')}`;
      }
    }
    searchResults.innerHTML = total ? html
      : `<div class="empty" style="padding:24px 18px">Ничего не найдено по запросу «${esc(q)}».</div>`;
    bindResults();
  }

  function moveActive(step) {
    const items = [...searchResults.querySelectorAll('.sres')];
    if (!items.length) return;
    SEARCH_ACTIVE = (SEARCH_ACTIVE + step + items.length) % items.length;
    items.forEach((el, i) => el.classList.toggle('sres--active', i === SEARCH_ACTIVE));
    const cur = items[SEARCH_ACTIVE];
    if (cur) cur.scrollIntoView({ block: 'nearest' });
  }

  function openSearch(preset) {
    modal.hidden = false;
    searchInput.value = preset || '';
    doSearch(preset || '');
    setTimeout(() => searchInput.focus(), 30);
  }

  const closeSearch = () => { modal.hidden = true; };

  $('#searchOpen').addEventListener('click', () => openSearch());
  $$('#searchFilters .schip').forEach((chip) => chip.addEventListener('click', () => {
    SEARCH_FILTER = chip.dataset.filter;
    $$('#searchFilters .schip').forEach((c) => c.classList.toggle('is-on', c === chip));
    doSearch(searchInput.value);
    searchInput.focus();
  }));
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); moveActive(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveActive(-1); }
    else if (e.key === 'Enter') {
      const cur = searchResults.querySelector('.sres--active') || searchResults.querySelector('.sres');
      if (cur) { pushRecent(searchInput.value); cur.click(); }
    }
  });
  $('#searchHints').addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]');
    if (b) { searchInput.value = b.dataset.q; doSearch(b.dataset.q); }
  });
  modal.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSearch(); });
  let stId;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(stId);
    const v = e.target.value;
    stId = setTimeout(() => doSearch(v), 150);
  });
  document.addEventListener('keydown', (e) => {
    const typing = /input|textarea|select/i.test(document.activeElement.tagName);
    if (e.key === '/' && !typing) { e.preventDefault(); openSearch(); }
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); openSearch(); }
    if (e.key === 'Escape' && !modal.hidden) closeSearch();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
  });

  /* ---------------- авто-обновление страницы ----------------
     GitHub Pages отдаёт файлы с cache-control: max-age=600, поэтому браузер
     может держать старую копию. Страница сама сверяет version.json (без кэша)
     и, если вышла новая сборка, перезагружается — с сохранением прокрутки. */
  function toast(text) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-visible'));
    setTimeout(() => { el.classList.remove('is-visible'); setTimeout(() => el.remove(), 400); }, 4200);
  }

  let reloading = false;
  const tries = {
    get: () => { try { return Number(sessionStorage.getItem('ss-update-tries') || 0); } catch (e) { return 0; } },
    set: (n) => { try { sessionStorage.setItem('ss-update-tries', String(n)); } catch (e) { /* ignore */ } },
  };

  function checkVersion() {
    if (reloading || !PAGE_VERSION || PAGE_VERSION.indexOf('__V__') >= 0) return;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j || !j.v) return;
        if (j.v === PAGE_VERSION) { tries.set(0); return; }   // страница актуальна
        if (tries.get() >= 3) {                               // браузер упорно отдаёт старое
          toast('Браузер держит старую копию — нажмите Ctrl + Shift + R');
          return;
        }
        reloading = true;
        tries.set(tries.get() + 1);
        try {
          sessionStorage.setItem('ss-scroll', String(Math.round(window.scrollY)));
          sessionStorage.setItem('ss-updated', '1');
        } catch (e) { /* ignore */ }
        // перезагружаем с новым адресом, чтобы браузер не отдал index.html из кеша
        try {
          const u = new URL(location.href);
          u.searchParams.set('u', j.v);
          location.replace(u.toString());
        } catch (e) { location.reload(); }
      })
      .catch(() => {});
  }
  setInterval(checkVersion, 45000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVersion(); });
  window.addEventListener('focus', checkVersion);
  window.addEventListener('online', checkVersion);
  setTimeout(checkVersion, 3000);

  /* ---------------- тема / меню / наверх ---------------- */
  try {
    const stored = localStorage.getItem('sportstat-theme');
    if (stored) document.documentElement.dataset.theme = stored;
  } catch (e) { /* sandbox / приватный режим */ }

  $('#themeToggle').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('sportstat-theme', next); } catch (e) { /* ignore */ }
  });

  const openDrawer = (open) => {
    document.body.classList.toggle('drawer-open', open);
    $('#scrim').hidden = !open;
  };
  $('#burger').addEventListener('click', () => openDrawer(!document.body.classList.contains('drawer-open')));
  $('#scrim').addEventListener('click', () => openDrawer(false));

  const toTop = $('#toTop');
  window.addEventListener('scroll', () => { toTop.hidden = window.scrollY < 600; }, { passive: true });
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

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
