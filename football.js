/* =========================================================
   СпортСтат 27 — футбольная матч-аналитика (EA FC 27)
   Матчи, форма, дом/гости, минуты голов, профиль игры,
   рейтинг лиг и прогнозы считаются прямо из data.json.
   Модуль ничего не рисует: только индексы и расчёты.
   window.SSFoot.build(data) → true, дальше см. API внизу.
   ========================================================= */
(function () {
  'use strict';

  const norm = (s) => String(s == null ? '' : s)
    .replace(/^[^\wА-Яа-яЁё]+/u, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  const numOf = (v) => {
    const n = parseFloat(String(v == null ? '' : v).replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  };

  const minutesOf = (s) => {
    const m = String(s).match(/(\d{1,3})(?:\s*\+\s*(\d))?/);
    if (!m) return null;
    return Number(m[1]) + (m[2] ? Number(m[2]) / 10 : 0);
  };

  let DATA = null;
  let READY = false;

  const seasons = [];                 // ['2026','2027','2028']
  const matchesBySeason = {};         // season -> [match]
  const leaguesBySeason = {};         // season -> [{key, country, league, name, matches:[...]}]
  const reportsBySeason = {};         // season -> [report]
  const teamIdx = new Map();          // `${season}|${team}` -> [match]
  const teamLeague = new Map();       // `${season}|${team}` -> league key
  const strengthIdx = new Map();     // `${season}|${team}` -> сила состава
  const profileIdx = new Map();       // `${season}|${team}` -> суммы статистики
  const playerIdx = new Map();        // `${season}|${player}` -> матчи, оценки, голы
  const leagueAvgCache = new Map();

  /* ---------- разбор ---------- */

  const SIDE_SPLIT = /\s+[—–]\s+/;

  function parseScore(v) {
    if (typeof v === 'number') return null;
    const m = String(v == null ? '' : v).match(/(\d+)\s*[:\-–—]\s*(\d+)/);
    return m ? { hg: Number(m[1]), ag: Number(m[2]) } : null;
  }

  // «— Джонатан Дэвид 88'» или «Салах 12', 45+2' — Нуньес 70'»
  function parseGoals(str) {
    const s = String(str == null ? '' : str).trim();
    if (!s) return null;
    const out = { home: [], away: [], ok: false };
    let homePart = '';
    let awayPart = s;
    const cut = s.search(SIDE_SPLIT);
    if (cut > 0) {
      homePart = s.slice(0, cut);
      awayPart = s.slice(cut).replace(/^\s+[—–]\s+/, '');
    } else if (/^[—–]/.test(s)) {
      awayPart = s.replace(/^[—–]\s*/, '');
    }
    const grab = (part, arr) => {
      if (!part) return;
      let lastName = '';
      part.split(/[,;]/).forEach((chunk) => {
        const c = chunk.trim();
        if (!c) return;
        const mm = c.match(/(\d{1,3})(?:\s*\+\s*(\d))?\s*['′’]/);
        if (!mm) return;
        const minute = Number(mm[1]) + (mm[2] ? Number(mm[2]) / 10 : 0);
        let name = c.slice(0, mm.index).replace(/[()]/g, '').trim();
        name = name.replace(/^(и|а также)\s+/i, '').trim();
        if (name) lastName = name;
        arr.push({ name: name || lastName, minute });
      });
    };
    grab(homePart, out.home);
    grab(awayPart, out.away);
    if (!out.home.length && !out.away.length && s.indexOf("'") === -1) out.ok = false;
    return out;
  }

  const TIMELINE_SPLIT = /\n/;

  function parseTimeline(str, home, away) {
    const res = { goals: [], cards: [], subs: [] };
    const s = String(str == null ? '' : str);
    if (!s) return res;
    let score = { hg: 0, ag: 0 };
    s.split(TIMELINE_SPLIT).forEach((line) => {
      const parts = line.split('|').map((x) => x.trim());
      if (parts.length < 2) return;
      const minute = minutesOf(parts[0]);
      if (minute == null) return;
      const type = parts[1] || '';
      const text = parts[2] || '';
      const tail = parts[3] || '';
      const sc = parseScore(tail) || (parts.length > 3 ? parseScore(parts[3]) : null);
      const teamInText = (String(text).match(/«([^»]+)»\s*\)?\s*$/) || [])[1] || null;
      const typeLow = type.toLowerCase();
      if (typeLow.indexOf('гол') >= 0 || typeLow.indexOf('пенальти') >= 0 || typeLow.indexOf('автогол') >= 0) {
        let side = null;
        if (sc) {
          if (sc.hg > score.hg && sc.ag === score.ag) side = 'home';
          else if (sc.ag > score.ag && sc.hg === score.hg) side = 'away';
          score = sc;
        }
        if (!side && teamInText) side = norm(teamInText) === norm(home) ? 'home' : norm(teamInText) === norm(away) ? 'away' : null;
        const nm = String(text).split(/\s+(находит|забивает|открывает|оформляет|отвечает|приносит|выводит|дожимает|добивает|сравнивает|замыкает|реализует|переигрывает|заколачивает|вколачивает|бьёт|бьет|отправляет|делает|ставит|врывается|завершает|подбирает)/)[0] || '';
        res.goals.push({ minute, side, name: nm.trim().split(/[,(«]/)[0].trim(), text });
      } else if (typeLow.indexOf('карточка') >= 0) {
        let side = null;
        if (teamInText) side = norm(teamInText) === norm(home) ? 'home' : norm(teamInText) === norm(away) ? 'away' : null;
        res.cards.push({ minute, side, red: typeLow.indexOf('красн') >= 0, team: teamInText, text });
      } else if (typeLow.indexOf('замена') >= 0) {
        res.subs.push({ minute, text });
      }
    });
    return res;
  }

  const STAT_KEYS = [
    ['poss', /владение/i],
    ['xg', /^xg$|xg\s*[:)]|ожидаемые голы/i],
    ['chances', /опасн/i],
    ['saves', /сейв/i],
    ['corners', /углов/i],
    ['fouls', /фол/i],
    ['cards', /карточ/i],
    ['passes', /пас|передач/i],
    ['dribbles', /обводк|дрибл/i],
    ['tackles', /отбор/i],
    ['interceptions', /перехват/i],
    ['sot', /в створ/i],
    ['shots', /удар/i],
  ];

  function statKeyOf(label) {
    const l = String(label).toLowerCase();
    for (const [k, re] of STAT_KEYS) if (re.test(l)) {
      if (k === 'shots' && /в створ/.test(l)) return 'sot';
      return k;
    }
    return null;
  }

  const statNumbers = (part) => {
    const nums = [];
    const re = /(\d+(?:[.,]\d+)?)/g;
    let m;
    while ((m = re.exec(part))) nums.push(Number(m[1].replace(',', '.')));
    return nums;
  };

  function parseStats(str) {
    const out = {};
    const s = String(str == null ? '' : str);
    if (!s) return out;
    s.split(TIMELINE_SPLIT).forEach((line) => {
      const ci = line.indexOf(':');
      if (ci < 0) return;
      const label = line.slice(0, ci).trim();
      const rest = line.slice(ci + 1);
      const pieces = rest.split(SIDE_SPLIT);
      if (pieces.length < 2) return;
      const key = statKeyOf(label);
      if (!key) return;
      const a = statNumbers(pieces[0]);
      const b = statNumbers(pieces[1]);
      if (!a.length || !b.length) return;
      if (out[key] == null) out[key] = [a[0], b[0]];
      if (a[1] != null && b[1] != null && out[key + 'Pct'] == null) out[key + 'Pct'] = [a[1], b[1]];
    });
    return out;
  }

  function parseRatings(str) {
    const out = [];
    String(str == null ? '' : str).split(TIMELINE_SPLIT).forEach((line) => {
      const p = line.split('|').map((x) => x.trim());
      if (p.length < 3) return;
      const rating = numOf(p[2]);
      if (rating == null) return;
      out.push({ team: p[0], player: p[1], rating, note: p[3] || '' });
    });
    return out;
  }

  /* ---------- построение индексов ---------- */

  function leagueKeyOf(tableName) {
    return String(tableName || '').replace(/\s*[—–-]\s*Матчи\s*$/i, '').trim();
  }

  function addMatch(m) {
    const season = String(m.season);
    if (!matchesBySeason[season]) matchesBySeason[season] = [];
    matchesBySeason[season].push(m);
    for (const side of ['home', 'away']) {
      const team = m[side];
      if (!team) continue;
      const key = season + '|' + norm(team);
      if (!teamIdx.has(key)) teamIdx.set(key, []);
      teamIdx.get(key).push(m);
    }
  }

  function build(data) {
    if (READY) return true;
    DATA = data;
    const tables = (data && data.tables) || [];

    for (const t of tables) {
      if (t.g !== 'fc27') continue;
      const s = String(t.s);
      if (!seasons.includes(s)) seasons.push(s);
      const cols = (t.c || []).map((c) => c[0]);
      const rows = t.r || [];
      if (!rows.length) continue;

      // 1) матчи национальных чемпионатов
      if (t.sec === 'Чемпионаты' && cols.includes('home') && cols.includes('away')) {
        const lk = leagueKeyOf(t.n);
        const dash = lk.split(/\s*[—–]\s*/);
        const country = dash.length > 1 ? dash[0] : '';
        const league = dash.length > 1 ? dash.slice(1).join(' — ') : lk;
        const iT = cols.indexOf('tour');
        const iH = cols.indexOf('home');
        const iA = cols.indexOf('away');
        const iHG = cols.indexOf('homeGoals');
        const iAG = cols.indexOf('awayGoals');
        const list = [];
        rows.forEach((r, ri) => {
          const m = {
            season: s, src: 'league', comp: lk, league, country,
            tour: Number(r[iT]) || null,
            home: r[iH], away: r[iA],
            hg: Number(r[iHG]), ag: Number(r[iAG]),
            tableId: t.i, idx: ri,
          };
          if (!m.home || !m.away) return;
          if (!Number.isFinite(m.hg) || !Number.isFinite(m.ag)) return;
          list.push(m);
          addMatch(m);
          teamLeague.set(s + '|' + norm(m.home), lk);
          teamLeague.set(s + '|' + norm(m.away), lk);
        });
        if (!leaguesBySeason[s]) leaguesBySeason[s] = [];
        leaguesBySeason[s].push({ key: lk, country, league, season: s, matches: list, teams: [...new Set(list.flatMap((m) => [m.home, m.away]))] });
        continue;
      }

      // 1б) сила составов из турнирных таблиц лиг
      if (t.sec === 'Чемпионаты' && cols.includes('team') && cols.includes('strength')) {
        const iTe = cols.indexOf('team');
        const iSt = cols.indexOf('strength');
        rows.forEach((r) => {
          const v = numOf(r[iSt]);
          if (r[iTe] && v != null) strengthIdx.set(s + '|' + norm(r[iTe]), v);
        });
        continue;
      }

      // 2) обзоры Суперлиги: счёт, голы, таймлайн, статистика, оценки
      if (/^Новости/.test(t.sec) && cols.includes('homeTeam') && cols.includes('score')) {
        const iH = cols.indexOf('homeTeam');
        const iA = cols.indexOf('awayTeam');
        const iS = cols.indexOf('score');
        const iSt = cols.indexOf('stage');
        const iG = cols.indexOf('goals');
        const iTl = cols.indexOf('timeline');
        const iStats = cols.indexOf('stats');
        const iRat = cols.indexOf('ratings');
        const iMvp = cols.indexOf('mvp');
        const iHead = cols.indexOf('headline');
        if (!reportsBySeason[s]) reportsBySeason[s] = [];
        rows.forEach((r, ri) => {
          const home = r[iH], away = r[iA];
          if (!home || !away) return;
          const sc = parseScore(r[iS]);
          const stage = iSt >= 0 ? String(r[iSt] || '') : '';
          const tourM = stage.match(/(\d+)\s*-?\s*(?:й|ый|ой)\s*тур/i);
          const comp = stage.split('·')[0].trim() || 'Суперлига';
          const rep = {
            season: s, src: 'report', comp,
            league: comp, country: 'Суперлига',
            tour: tourM ? Number(tourM[1]) : null,
            home, away, hg: sc ? sc.hg : null, ag: sc ? sc.ag : null,
            goalsText: iG >= 0 ? r[iG] : '',
            timelineText: iTl >= 0 ? r[iTl] : '',
            statsText: iStats >= 0 ? r[iStats] : '',
            ratingsText: iRat >= 0 ? r[iRat] : '',
            mvp: iMvp >= 0 ? r[iMvp] : '',
            headline: iHead >= 0 ? r[iHead] : '',
            stage, tableId: t.i, idx: ri,
          };
          rep.goals = parseGoals(rep.goalsText);
          rep.timeline = parseTimeline(rep.timelineText, home, away);
          rep.stats = parseStats(rep.statsText);
          rep.ratings = parseRatings(rep.ratingsText);
          reportsBySeason[s].push(rep);
          if (rep.hg != null && rep.ag != null) addMatch(rep);
        });
      }
    }

    // голы по минутам: у матчей из обзоров — из текста голов, иначе из таймлайна
    for (const s of seasons) {
      for (const rep of reportsBySeason[s] || []) {
        if (rep.hg == null) continue;
        const g = rep.goals;
        const hOk = g && g.home.length === rep.hg;
        const aOk = g && g.away.length === rep.ag;
        rep.minutes = { home: [], away: [], reliable: !!(hOk && aOk) };
        if (hOk && aOk) {
          rep.minutes.home = g.home.map((x) => x.minute);
          rep.minutes.away = g.away.map((x) => x.minute);
          rep.scorers = { home: g.home, away: g.away };
        } else {
          // запасной вариант — таймлайн с бегущим счётом
          const tl = rep.timeline.goals || [];
          rep.minutes.home = tl.filter((x) => x.side === 'home').map((x) => x.minute);
          rep.minutes.away = tl.filter((x) => x.side === 'away').map((x) => x.minute);
          rep.minutes.reliable = rep.minutes.home.length === rep.hg && rep.minutes.away.length === rep.ag;
        }
      }
    }

    // карточки и профиль игры по командам
    for (const s of seasons) {
      for (const rep of reportsBySeason[s] || []) {
        const st = rep.stats || {};
        const push = (team, side) => {
          const key = s + '|' + norm(team);
          if (!profileIdx.has(key)) {
            profileIdx.set(key, { season: s, team, matches: 0, played: 0, goalsFor: 0, goalsAgainst: 0, stats: {}, cards: 0, reds: 0, cardsFor: 0 });
          }
          const p = profileIdx.get(key);
          p.matches += 1;
          if (rep.hg != null) {
            p.played += 1;
            p.goalsFor += side === 'home' ? rep.hg : rep.ag;
            p.goalsAgainst += side === 'home' ? rep.ag : rep.hg;
          }
          Object.keys(st).forEach((k) => {
            if (k.endsWith('Pct')) return;
            const v = st[k][side === 'home' ? 0 : 1];
            if (v == null) return;
            if (!p.stats[k]) p.stats[k] = { sum: 0, n: 0 };
            p.stats[k].sum += v;
            p.stats[k].n += 1;
          });
          const cards = (rep.timeline.cards || []).filter((c) => !c.side || (c.side === side));
          p.cards += cards.filter((c) => !c.red).length;
          p.reds += cards.filter((c) => c.red).length;
          p.cardsFor += cards.length;
        };
        push(rep.home, 'home');
        push(rep.away, 'away');
      }
    }

    // игроки: оценки по матчам, голы, MVP
    for (const s of seasons) {
      for (const rep of reportsBySeason[s] || []) {
        const mvpName = String(rep.mvp || '').split('(')[0].split('—')[0].trim();
        const mvpTeam = (String(rep.mvp || '').match(/«([^»]+)»/) || [])[1] || '';
        (rep.ratings || []).forEach((r) => {
          const key = s + '|' + norm(r.player);
          if (!playerIdx.has(key)) {
            playerIdx.set(key, { season: s, name: r.player, team: r.team, ratings: [], goals: [], cards: 0, mvps: 0, reds: 0 });
          }
          const p = playerIdx.get(key);
          p.team = p.team || r.team;
          const opp = norm(r.team) === norm(rep.home) ? rep.away : rep.home;
          const score = norm(r.team) === norm(rep.home) ? rep.hg + ':' + rep.ag : rep.ag + ':' + rep.hg;
          const list = p.ratings;
          const found = list.find((x) => x.tableId === rep.tableId && x.idx === rep.idx);
          if (!found) list.push({ rating: r.rating, opp, score, tour: rep.tour, comp: rep.comp, tableId: rep.tableId, idx: rep.idx, note: r.note, season: s, home: norm(r.team) === norm(rep.home) });
          if (mvpName && norm(mvpName) === norm(r.player)) p.mvps += 1;
        });
        const addGoals = (arr, team) => (arr || []).forEach((g) => {
          if (!g.name) return;
          const key = s + '|' + norm(g.name);
          if (!playerIdx.has(key)) playerIdx.set(key, { season: s, name: g.name, team, ratings: [], goals: [], cards: 0, mvps: 0, reds: 0 });
          const p = playerIdx.get(key);
          const opp = norm(team) === norm(rep.home) ? rep.away : rep.home;
          p.goals.push({ minute: g.minute, opp, tour: rep.tour, comp: rep.comp, tableId: rep.tableId, idx: rep.idx });
        });
        if (rep.minutes && rep.minutes.reliable) {
          addGoals(rep.scorers && rep.scorers.home, rep.home);
          addGoals(rep.scorers && rep.scorers.away, rep.away);
        }
      }
    }

    seasons.sort();
    for (const s of seasons) {
      (matchesBySeason[s] || []).forEach((m) => {});
    }
    READY = true;
    return true;
  }

  /* ---------- выборки ---------- */

  const seasonOf = (s) => String(s == null ? '' : s);
  const teamMatches = (team, season, comp) => {
    const list = teamIdx.get(seasonOf(season) + '|' + norm(team)) || [];
    const filtered = comp ? list.filter((m) => m.comp === comp) : list;
    return filtered.slice().sort((a, b) => (a.tour || 0) - (b.tour || 0) || (a.idx - b.idx));
  };

  const resultOf = (m, team) => {
    if (m.hg == null || m.ag == null) return null;
    const home = norm(m.home) === norm(team);
    const my = home ? m.hg : m.ag;
    const opp = home ? m.ag : m.hg;
    return my > opp ? 'W' : my < opp ? 'L' : 'D';
  };

  function form(team, opts = {}) {
    const season = opts.season;
    const list = teamMatches(team, season, opts.comp);
    const slice = opts.all ? list : list.slice(-(opts.n || 5));
    return slice.map((m) => ({
      res: resultOf(m, team),
      resFor: resultOf(m, m.home),
      home: norm(m.home) === norm(team),
      opp: norm(m.home) === norm(team) ? m.away : m.home,
      score: norm(m.home) === norm(team) ? `${m.hg}:${m.ag}` : `${m.ag}:${m.hg}`,
      tour: m.tour,
      comp: m.comp,
      tableId: m.tableId,
      idx: m.idx,
      src: m.src,
    })).filter((x) => x.res);
  }

  const formString = (team, opts = {}) => form(team, opts).map((x) => x.res).join('');

  function splits(team, season, comp) {
    const list = teamMatches(team, season, comp).filter((m) => m.hg != null);
    const acc = { all: { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }, home: { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }, away: { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 } };
    list.forEach((m) => {
      const isHome = norm(m.home) === norm(team);
      const gf = isHome ? m.hg : m.ag;
      const ga = isHome ? m.ag : m.hg;
      for (const k of ['all', isHome ? 'home' : 'away']) {
        const a = acc[k];
        a.p += 1; a.gf += gf; a.ga += ga;
        if (gf > ga) a.w += 1; else if (gf < ga) a.l += 1; else a.d += 1;
      }
    });
    for (const k of Object.keys(acc)) {
      const a = acc[k];
      a.pts = a.w * 3 + a.d;
      a.ppg = a.p ? a.pts / a.p : 0;
    }
    return acc;
  }

  function leagueTable(leagueKey, season) {
    const lg = (leaguesBySeason[seasonOf(season)] || []).find((x) => x.key === leagueKey);
    if (!lg) return null;
    const rows = new Map();
    const touch = (team) => {
      if (!rows.has(team)) rows.set(team, { team, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, home: { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }, away: { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 } });
      return rows.get(team);
    };
    lg.matches.forEach((m) => {
      const h = touch(m.home);
      const a = touch(m.away);
      const bump = (r, gf, ga, side) => {
        r.p += 1; r.gf += gf; r.ga += ga;
        const b = r[side];
        b.p += 1; b.gf += gf; b.ga += ga;
        if (gf > ga) { r.w += 1; b.w += 1; } else if (gf < ga) { r.l += 1; b.l += 1; } else { r.d += 1; b.d += 1; }
      };
      bump(h, m.hg, m.ag, 'home');
      bump(a, m.ag, m.hg, 'away');
    });
    const list = [...rows.values()].map((r) => {
      r.pts = r.w * 3 + r.d;
      r.gd = r.gf - r.ga;
      r.home.pts = r.home.w * 3 + r.home.d;
      r.home.gd = r.home.gf - r.home.ga;
      r.away.pts = r.away.w * 3 + r.away.d;
      r.away.gd = r.away.gf - r.away.ga;
      r.home.ppg = r.home.p ? r.home.pts / r.home.p : 0;
      r.away.ppg = r.away.p ? r.away.pts / r.away.p : 0;
      r.form = formString(r.team, { season, comp: lg.key, n: 5 });
      r.strength = strengthIdx.get(seasonOf(season) + '|' + norm(r.team)) || 0;
      return r;
    }).sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.team.localeCompare(b.team, 'ru'));
    list.forEach((r, i) => { r.pos = i + 1; });
    return { league: lg, rows: list };
  }

  function toursList(season, comp) {
    const s = seasonOf(season);
    const src = comp
      ? (matchesBySeason[s] || []).filter((m) => m.comp === comp)
      : (matchesBySeason[s] || []);
    const map = new Map();
    src.forEach((m) => { if (m.tour) map.set(m.tour, (map.get(m.tour) || 0) + 1); });
    return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([tour, count]) => ({ tour, count }));
  }

  function round(season, tour, comp) {
    const s = seasonOf(season);
    return (matchesBySeason[s] || []).filter((m) => Number(m.tour) === Number(tour) && (!comp || m.comp === comp));
  }

  const BUCKETS = [
    { from: 1, to: 15, label: '1–15' },
    { from: 16, to: 30, label: '16–30' },
    { from: 31, to: 45, label: '31–45' },
    { from: 46, to: 60, label: '46–60' },
    { from: 61, to: 75, label: '61–75' },
    { from: 76, to: 90.99, label: '76–90+' },
  ];
  const bucketOf = (minute) => {
    for (let i = 0; i < BUCKETS.length; i++) if (minute >= BUCKETS[i].from && minute <= BUCKETS[i].to) return i;
    return BUCKETS.length - 1;
  };

  function minutes(team, season) {
    const s = seasonOf(season);
    const out = { for: new Array(BUCKETS.length).fill(0), against: new Array(BUCKETS.length).fill(0), matches: 0, goals: 0, conceded: 0, scored: [], concededList: [] };
    for (const rep of reportsBySeason[s] || []) {
      if (rep.hg == null || !rep.minutes) continue;
      const isHome = norm(rep.home) === norm(team);
      const isAway = norm(rep.away) === norm(team);
      if (!isHome && !isAway) continue;
      const mine = isHome ? rep.minutes.home : rep.minutes.away;
      const theirs = isHome ? rep.minutes.away : rep.minutes.home;
      if (!rep.minutes.reliable) continue;
      out.matches += 1;
      mine.forEach((mn) => { out.for[bucketOf(mn)] += 1; out.scored.push(mn); out.goals += 1; });
      theirs.forEach((mn) => { out.against[bucketOf(mn)] += 1; out.concededList.push(mn); out.conceded += 1; });
    }
    return out;
  }

  function leagueMinutes(season, comp) {
    const s = seasonOf(season);
    const out = { for: new Array(BUCKETS.length).fill(0), matches: 0, goals: 0 };
    for (const rep of reportsBySeason[s] || []) {
      if (rep.hg == null || !rep.minutes || !rep.minutes.reliable) continue;
      if (comp && rep.comp !== comp) continue;
      out.matches += 1;
      [...rep.minutes.home, ...rep.minutes.away].forEach((mn) => { out.for[bucketOf(mn)] += 1; out.goals += 1; });
    }
    return out;
  }

  const STAT_LABEL = {
    poss: 'Владение, %', xg: 'xG', shots: 'Удары', sot: 'Удары в створ', chances: 'Опасные моменты',
    passes: 'Пасы', corners: 'Угловые', fouls: 'Фолы', cards: 'Карточки', saves: 'Сейвы',
    tackles: 'Отборы', interceptions: 'Перехваты', dribbles: 'Обводки',
  };

  function profile(team, season) {
    const p = profileIdx.get(seasonOf(season) + '|' + norm(team));
    if (!p) return null;
    const avg = {};
    Object.keys(p.stats).forEach((k) => { avg[k] = p.stats[k].sum / p.stats[k].n; });
    return { team: p.team, matches: p.matches, played: p.played, goalsFor: p.goalsFor, goalsAgainst: p.goalsAgainst, avg, cards: p.cards, reds: p.reds, cardsFor: p.cardsFor };
  }

  function leagueAverages(season, comp) {
    const key = seasonOf(season) + '|' + (comp || '*');
    if (leagueAvgCache.has(key)) return leagueAvgCache.get(key);
    const acc = {};
    let teams = 0;
    for (const rep of reportsBySeason[seasonOf(season)] || []) {
      if (comp && rep.comp !== comp) continue;
      if (!rep.stats) continue;
      teams += 1;
      Object.keys(rep.stats).forEach((k) => {
        if (k.endsWith('Pct')) return;
        const pair = rep.stats[k];
        [0, 1].forEach((i) => {
          if (pair[i] == null) return;
          if (!acc[k]) acc[k] = { sum: 0, n: 0 };
          acc[k].sum += pair[i];
          acc[k].n += 1;
        });
      });
    }
    const out = { matches: teams, avg: {} };
    Object.keys(acc).forEach((k) => { out.avg[k] = acc[k].sum / acc[k].n; });
    leagueAvgCache.set(key, out);
    return out;
  }

  function leagueRatings(season) {
    return (leaguesBySeason[seasonOf(season)] || []).map((lg) => {
      const table = leagueTable(lg.key, season);
      const rows = table ? table.rows : [];
      const matches = lg.matches.length;
      const goals = lg.matches.reduce((a, m) => a + m.hg + m.ag, 0);
      let hw = 0, dr = 0, aw = 0;
      lg.matches.forEach((m) => { if (m.hg > m.ag) hw += 1; else if (m.hg < m.ag) aw += 1; else dr += 1; });
      const withS = rows.filter((r) => r.strength);
      const strength = withS.length ? withS.reduce((a, r) => a + r.strength, 0) / withS.length : 0;
      const top = rows[0];
      return {
        key: lg.key, country: lg.country, league: lg.league, teams: rows.length, matches,
        goalsPerMatch: matches ? goals / matches : 0,
        homeWinPct: matches ? (hw / matches) * 100 : 0,
        drawPct: matches ? (dr / matches) * 100 : 0,
        awayWinPct: matches ? (aw / matches) * 100 : 0,
        strength,
        avgPoints: rows.length ? rows.reduce((a, r) => a + r.pts, 0) / rows.length : 0,
        topTeam: top ? top.team : '',
        topPoints: top ? top.pts : 0,
        topGd: top ? top.gd : 0,
      };
    }).sort((a, b) => b.strength - a.strength || b.goalsPerMatch - a.goalsPerMatch);
  }

  /* ---------- прогноз (пуассоновская модель на сыгранных матчах) ---------- */

  const poi = (k, lambda) => {
    let f = 1;
    for (let i = 2; i <= k; i++) f *= i;
    return Math.exp(-lambda) * Math.pow(lambda, k) / f;
  };

  function predict(home, away, season, comp) {
    const s = seasonOf(season);
    const lg = comp || teamLeague.get(s + '|' + norm(home)) || teamLeague.get(s + '|' + norm(away));
    if (!lg) return null;
    const table = leagueTable(lg, s);
    if (!table) return null;
    const H = table.rows.find((r) => norm(r.team) === norm(home));
    const A = table.rows.find((r) => norm(r.team) === norm(away));
    if (!H || !A) return null;
    const lgAvgHome = table.rows.reduce((a, r) => a + r.home.gf, 0) / Math.max(1, table.rows.reduce((a, r) => a + r.home.p, 0));
    const lgAvgAway = table.rows.reduce((a, r) => a + r.away.gf, 0) / Math.max(1, table.rows.reduce((a, r) => a + r.away.p, 0));
    const attH = H.home.gf / Math.max(1, H.home.p);
    const defH = H.home.ga / Math.max(1, H.home.p);
    const attA = A.away.gf / Math.max(1, A.away.p);
    const defA = A.away.ga / Math.max(1, A.away.p);
    const lamH = Math.max(0.15, (attH / (lgAvgHome || 1)) * (defA / (lgAvgHome || 1)) * (lgAvgHome || 1));
    const lamA = Math.max(0.15, (attA / (lgAvgAway || 1)) * (defH / (lgAvgAway || 1)) * (lgAvgAway || 1));
    const pH = Math.min(0.92, Math.max(0.2, H.home.ppg / Math.max(0.1, A.away.ppg) / 2));
    let p1 = 0, px = 0, p2 = 0;
    let best = { p: 0, score: '1:0' };
    for (let i = 0; i <= 8; i++) {
      for (let j = 0; j <= 8; j++) {
        const p = poi(i, lamH) * poi(j, lamA);
        if (i > j) p1 += p; else if (i === j) px += p; else p2 += p;
        if (p > best.p) best = { p, score: `${i}:${j}` };
      }
    }
    const total = p1 + px + p2 || 1;
    return {
      league: lg, home, away,
      p1: (p1 / total) * 100, px: (px / total) * 100, p2: (p2 / total) * 100,
      xgHome: lamH, xgAway: lamA,
      likely: best.score,
      formHome: H.form, formAway: A.form,
    };
  }

  function predictRound(season, tour, comp) {
    return round(season, tour, comp).map((m) => {
      const p = predict(m.home, m.away, season, m.comp);
      const fact = m.hg > m.ag ? '1' : m.hg < m.ag ? '2' : 'X';
      const pick = p ? (p.p1 >= p.px && p.p1 >= p.p2 ? '1' : p.p2 >= p.px ? '2' : 'X') : null;
      return { match: m, pred: p, fact, pick, hit: pick ? pick === fact : null };
    });
  }

  /* ---------- игроки ---------- */

  function player(name, season) {
    const p = playerIdx.get(seasonOf(season) + '|' + norm(name));
    if (!p) return null;
    const ratings = p.ratings.slice().sort((a, b) => (a.tour || 0) - (b.tour || 0));
    const avg = ratings.length ? ratings.reduce((a, r) => a + r.rating, 0) / ratings.length : null;
    const best = ratings.slice().sort((a, b) => b.rating - a.rating)[0] || null;
    const eight = ratings.filter((r) => r.rating >= 8).length;
    return {
      name: p.name, team: p.team, ratings, goals: p.goals.slice().sort((a, b) => a.minute - b.minute),
      avg, best, eight, matches: ratings.length, mvps: p.mvps,
    };
  }

  function topScorers(season, limit = 10) {
    const s = seasonOf(season);
    const list = [];
    for (const [key, p] of playerIdx) {
      if (!key.startsWith(s + '|')) continue;
      if (!p.goals.length) continue;
      list.push({ name: p.name, team: p.team, goals: p.goals.length, avg: p.ratings.length ? p.ratings.reduce((a, r) => a + r.rating, 0) / p.ratings.length : null });
    }
    return list.sort((a, b) => b.goals - a.goals || (b.avg || 0) - (a.avg || 0)).slice(0, limit);
  }

  /* ---------- сборная информация ---------- */

  function leagues(season) {
    return (leaguesBySeason[seasonOf(season)] || []).slice().sort((a, b) => a.country.localeCompare(b.country, 'ru') || a.league.localeCompare(b.league, 'ru'));
  }

  const hasData = (season) => (matchesBySeason[seasonOf(season)] || []).length > 0;

  function summary(season) {
    const s = seasonOf(season);
    const ms = matchesBySeason[s] || [];
    const goals = ms.reduce((a, m) => a + (m.hg || 0) + (m.ag || 0), 0);
    return {
      matches: ms.length, goals,
      goalsPerMatch: ms.length ? goals / ms.length : 0,
      leagues: (leaguesBySeason[s] || []).length,
      teams: new Set(ms.flatMap((m) => [m.home, m.away])).size,
      tours: toursList(s).length,
      reports: (reportsBySeason[s] || []).length,
    };
  }

  function reportTeams(season) {
    const s = seasonOf(season);
    const set = new Set();
    (reportsBySeason[s] || []).forEach((r) => { set.add(r.home); set.add(r.away); });
    return [...set];
  }

  window.SSFoot = {
    build, reportTeams, seasons: () => seasons.slice(), hasData, summary,
    leagues, leagueTable, leagueRatings, toursList, round,
    teamMatches, form, formString, splits, teamLeague: (team, season) => teamLeague.get(seasonOf(season) + '|' + norm(team)) || null,
    minutes, leagueMinutes, buckets: BUCKETS, bucketOf,
    profile, leagueAverages, statLabel: STAT_LABEL,
    predict, predictRound, player, topScorers,
    norm,
  };
})();
