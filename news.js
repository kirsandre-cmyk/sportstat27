/* =========================================================
   Новости «СпортСтат 27» — журнальная вёрстка статей
   Разбирает таблицы новостей на статьи: матчевые отчёты (лига FC)
   и лонгриды (блоки «Заголовок / Лид / Подзаголовок / Текст / Цитата»).
   Подключается к app.js через window.SSNews.
   ========================================================= */
(() => {
  'use strict';

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
  const fmt = (v) => (isNum(v) ? v.toLocaleString('ru-RU', { maximumFractionDigits: 2 }) : String(v ?? ''));

  const NEWS_SEC = /^(Новости|Новости \(все сезоны\)|NBA — Новости|NBA — Новости \(все сезоны\)|NBA — News|NBA — News \(all seasons\))$/i;
  const isNewsTable = (t) => !!t && NEWS_SEC.test(t.sec);

  const COVERS = {
    fc27: [
      { src: 'assets/news/topic-table.jpg', caption: 'Стадион под прожекторами: цифры тура' },
      { src: 'assets/news/topic-comeback.jpg', caption: 'Гол на последних минутах: команда в объятиях' },
      { src: 'assets/news/topic-striker.jpg', caption: 'Удар в касание: мяч летит в сетку' },
      { src: 'assets/news/topic-trophy.jpg', caption: 'Трибуны в день финала: флаги и дым' },
    ],
    nba2k27: [
      { src: 'assets/news/hero-basketball-arena.jpg', caption: 'Баскетбольная арена: паркет и трибуны' },
      { src: 'assets/news/hero-basketball-dunk.jpg', caption: 'Трибуны и свет: вечер большого матча' },
    ],
    nhl27: [
      { src: 'assets/news/hero-hockey-arena.jpg', caption: 'Хоккейная арена: лёд и борта' },
      { src: 'assets/news/hero-hockey-rink.jpg', caption: 'Вбрасывание: игра на льду' },
    ],
  };

  // подсветка карточек и ключевых пометок в тексте
  const highlight = (text) => esc(text)
    .replace(/(прямую\s+)?красн(ая|ую|ой)\s+карточк(а|у|и)/gi, (m) => `<span class="mk mk--red">${m}</span>`)
    .replace(/жёлт(ая|ую|ой)\s+карточк(а|у|и)|желт(ая|ую|ой)\s+карточк(а|у|и)/gi, (m) => `<span class="mk mk--yellow">${m}</span>`)
    .replace(/(вдесятером|вдевятером|в меньшинстве)/gi, (m) => `<span class="mk mk--accent">${m}</span>`);

  const hashOf = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.codePointAt(0)) >>> 0; return h; };
  const initials = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => (w[0] || '').toUpperCase()).join('');
  // реальная клубная эмблема (если загружена), иначе — монограмма в цвете клуба
  function logoSrc(name) {
    const logos = window.SS_LOGOS || {};
    const raw = String(name || '');
    const plain = raw.replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF}\uFE0F\u200D\u20E3]/gu, '')
      .replace(/[«»"']/g, '').replace(/\s+/g, ' ').trim();
    if (window.SSRu && window.SSRu.logo) {
      const viaRu = window.SSRu.logo(raw);
      if (viaRu) return viaRu;
    }
    return logos[raw] || logos[plain] || '';
  }
  const crest = (name, cls = '') => {
    const src = logoSrc(name);
    if (src) return `<span class="crest crest--img ${cls}"><img src="${src}" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>`;
    return `<span class="crest ${cls}" style="--ch:${hashOf(name) % 360}">${esc(initials(name))}</span>`;
  };

  /* @covers-start */
  const COVER_CREDITS = { "assets/news/topic-keeper.jpg": { "author": "WomEOS", "license": "CC BY-SA 2.0", "page": "https://commons.wikimedia.org/wiki/File:Block_(5867623259).jpg", "title": "File:Block (5867623259).jpg", "caption": "Вратарь в прыжке: сейв на закате" }, "assets/news/topic-cards.jpg": { "author": "beIN SPORTS Türkiye", "license": "CC BY 3.0", "page": "https://commons.wikimedia.org/wiki/File:Atiba_Hutchinson_receives_the_red_card_(Fenerbah%C3%A7e-Be%C5%9Fikta%C5%9F_Derby,_2017-18_S%C3%BCper_Lig).png", "title": "File:Atiba Hutchinson receives the red card (Fenerbahçe-Beşiktaş Derby, 2017-18 Süper Lig).png", "caption": "Арбитр показывает красную: споры в матче" }, "assets/news/topic-injury.jpg": { "author": "Supporterhéninois", "license": "CC0", "page": "https://commons.wikimedia.org/wiki/File:Lens_-_Saint-Etienne_(03-10-2020)_58.jpg", "title": "File:Lens - Saint-Etienne (03-10-2020) 58.jpg", "caption": "Медики на поле: помощь игроку и пауза" }, "assets/news/topic-striker.jpg": { "author": "Rick Dikeman", "license": "CC BY-SA 3.0", "page": "https://commons.wikimedia.org/wiki/File:Football_in_Bloomington,_Indiana,_1995.jpg", "title": "File:Football in Bloomington, Indiana, 1995.jpg", "caption": "Удар в касание: мяч летит в сетку" }, "assets/news/topic-comeback.jpg": { "author": "James Boyes", "license": "CC BY 2.0", "page": "https://commons.wikimedia.org/wiki/File:Chatham_players_celebrate_the_second_goal.jpg", "title": "File:Chatham players celebrate the second goal.jpg", "caption": "Гол на последних минутах: команда в объятиях" }, "assets/news/topic-trophy.jpg": { "author": "Michael Cairns", "license": "CC BY 2.0", "page": "https://commons.wikimedia.org/wiki/File:1999_FA_Cup_Final_trophy_presentation.jpg", "title": "File:1999 FA Cup Final trophy presentation.jpg", "caption": "Трибуны в день финала: флаги и дым" }, "assets/news/topic-history.jpg": { "author": "Alexandre M. B. Berwanger", "license": "CC BY-SA 4.0", "page": "https://commons.wikimedia.org/wiki/File:Sala_de_Trof%C3%A9us_do_Fluminense_Football_Club_(2).jpg", "title": "File:Sala de Troféus do Fluminense Football Club (2).jpg", "caption": "Клубный музей: витрины с трофеями" }, "assets/news/topic-table.jpg": { "author": "Krzysztof Popławski", "license": "CC BY 4.0", "page": "https://commons.wikimedia.org/wiki/File:Mecz_pi%C5%82karski_Wis%C5%82a_Krak%C3%B3w_-_Zag%C5%82%C4%99bie_Sosnwoiec,_28_pa%C5%BAdziernika_2022,_Po%C5%BCegnanie_Stadionu_Ludowego,_KP.jpg", "title": "File:Mecz piłkarski Wisła Kraków - Zagłębie Sosnwoiec, 28 października 2022, Pożegnanie Stadionu Ludowego, KP.jpg", "caption": "Стадион под прожекторами: цифры тура" }, "assets/news/topic-tactics.jpg": { "author": "Chayanin", "license": "CC BY 3.0", "page": "https://commons.wikimedia.org/wiki/File:Schaefer_and_Thailand_players_during_THA-OMA.jpg", "title": "File:Schaefer and Thailand players during THA-OMA.jpg", "caption": "Установка на игру: тренер и игроки" }, "assets/news/topic-data.jpg": { "author": "beIN SPORTS Türkiye", "license": "CC BY 3.0", "page": "https://commons.wikimedia.org/wiki/File:Kald%C4%B1r%C4%B1m_scored_the_goal_for_a_3-3_draw_(Be%C5%9Fikta%C5%9F-Fenerbah%C3%A7e_Derby_-_February_2019).png", "title": "File:Kaldırım scored the goal for a 3-3 draw (Beşiktaş-Fenerbahçe Derby - February 2019).png", "caption": "Вид сверху: вся игра как на ладони" }, "assets/news/hero-basketball-arena.jpg": { "author": "DaHuzyBru", "license": "CC BY-SA 4.0", "page": "https://commons.wikimedia.org/wiki/File:AIS_Arena_interior,_January_2026_01.jpg", "title": "File:AIS Arena interior, January 2026 01.jpg", "caption": "Баскетбольная арена: паркет и трибуны" }, "assets/news/hero-basketball-dunk.jpg": { "author": "Bsuorangecrush at English Wikipedia", "license": "CC BY-SA 3.0", "page": "https://commons.wikimedia.org/wiki/File:Boise_State_vs_New_Mexico_Lobos_men%27s_basketball,_Taco_Bell_Arena_Interior_2013.jpg", "title": "File:Boise State vs New Mexico Lobos men's basketball, Taco Bell Arena Interior 2013.jpg", "caption": "Трибуны и свет: вечер большого матча" }, "assets/news/hero-hockey-arena.jpg": { "author": "This video, screenshot, or audio excerpt was released on YouTube under the Creat", "license": "CC BY 4.0", "page": "https://commons.wikimedia.org/wiki/File:2024-10-14_Harbin_Ice_Hockey_Arena_Shanghai_Cooperation_Organization_Ice_Hockey_Match_2.png", "title": "File:2024-10-14 Harbin Ice Hockey Arena Shanghai Cooperation Organization Ice Hockey Match 2.png", "caption": "Хоккейная арена: лёд и борта" }, "assets/news/hero-hockey-rink.jpg": { "author": "This video, screenshot, or audio excerpt was released on YouTube under the Creat", "license": "CC BY 4.0", "page": "https://commons.wikimedia.org/wiki/File:2024-10-14_Harbin_Ice_Hockey_Arena_Shanghai_Cooperation_Organization_Ice_Hockey_Match_3.png", "title": "File:2024-10-14 Harbin Ice Hockey Arena Shanghai Cooperation Organization Ice Hockey Match 3.png", "caption": "Вбрасывание: игра на льду" } };
  /* @covers-end */

  const creditOf = (src) => {
    const c = COVER_CREDITS[src];
    if (!c) return '';
    const who = String(c.author || '').replace(/\s+/g, ' ').trim();
    return 'Фото: ' + (who || 'Wikimedia Commons') + (c.license ? ' · ' + c.license : '') + ' (Wikimedia Commons)';
  };

  const cover = (game, seed, rotate = 0) => {
    const list = COVERS[game] || COVERS.fc27;
    return list[(hashOf(seed) + rotate) % list.length];
  };

  /* ---------- обложки: домашний стадион для обзоров, тема — для остальных ---------- */
  const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF}\uFE0F\u200D\u20E3]/gu;
  const normTeam = (name) => String(name || '').replace(EMOJI_RE, '')
    .replace(/[«»"']/g, '').replace(/ё/g, 'е').replace(/\s+/g, ' ').trim().toLowerCase();

  function stadiumCover(home) {
    const lib = window.SS_STADIUMS || {};
    const byName = lib.byName || {};
    const key = normTeam(home);
    let tid = byName[key];
    if (!tid) {
      // «Олимпик Лион» → «Лион»: перебираем ключи по вхождению, самый длинный выигрывает
      let best = '';
      for (const k of Object.keys(byName)) {
        if (k.length < 5) continue;
        if (key.indexOf(k) >= 0 && k.length > best.length) best = k;
      }
      tid = best ? byName[best] : null;
    }
    const rec = tid && (lib.byId || {})[tid];
    if (!rec || !rec.src) return null;
    const team = (window.SSRu && window.SSRu.toRu) ? window.SSRu.toRu(home) : String(home || '');
    const cap = rec.stadium
      ? 'Домашний стадион «' + team + '» — ' + rec.stadium
      : 'Домашняя арена «' + team + '»';
    return { src: rec.src, caption: cap, stadium: rec.stadium || '', team };
  }

  // темы для лонгридов: что за материал — такая и картинка
  const TOPICS = [
    { re: /вратар|сух(их|ие|ими)?\s*матч|по сухим|сухар/i, src: 'assets/news/topic-keeper.jpg', caption: 'Вратарь в прыжке: сейв на закате' },
    { re: /карточк|удален|арбитр|судь/i, src: 'assets/news/topic-cards.jpg', caption: 'Арбитр показывает красную: споры в матче' },
    { re: /травм|выпал/i, src: 'assets/news/topic-injury.jpg', caption: 'Медики на поле: помощь игроку и пауза' },
    { re: /бомбардир|карта голов|забива|на какой минуте/i, src: 'assets/news/topic-striker.jpg', caption: 'Удар в касание: мяч летит в сетку' },
    { re: /камбэк|перелом|концовк|на флажке|после 85/i, src: 'assets/news/topic-comeback.jpg', caption: 'Гол на последних минутах: команда в объятиях' },
    { re: /награ|лауреат|трофей|чемпион|финал|титул|золотой мяч|зал славы|плей-офф/i, srcs: [
      { src: 'assets/news/topic-trophy.jpg', caption: 'Трибуны в день финала: флаги и дым' },
      { src: 'assets/news/topic-history.jpg', caption: 'Клубный музей: витрины с трофеями' }] },
    { re: /групп|зачёт|таблиц|рейтинг|очк|участник|квот|календар|рекорд/i, srcs: [
      { src: 'assets/news/topic-table.jpg', caption: 'Стадион под прожекторами: цифры тура' },
      { src: 'assets/news/topic-data.jpg', caption: 'Вид сверху: вся игра как на ладони' },
      { src: 'assets/news/topic-history.jpg', caption: 'Клубный музей: витрины с трофеями' }] },
    { re: /тактик|тренер|состав|команда мечты|ростер|схем/i, src: 'assets/news/topic-tactics.jpg', caption: 'Установка на игру: тренер и игроки' },
    { re: /истори|за всю историю|легенд|архив/i, src: 'assets/news/topic-history.jpg', caption: 'Клубный музей: витрины с трофеями' },
    { re: /данн|статистик|владени|xg|цифр|аналитик|азбука|карта/i, srcs: [
      { src: 'assets/news/topic-data.jpg', caption: 'Вид сверху: вся игра как на ладони' },
      { src: 'assets/news/topic-table.jpg', caption: 'Стадион под прожекторами: цифры тура' }] },
    { re: /болельщик|трибун|атмосфер|фанат/i, src: 'assets/news/topic-trophy.jpg', caption: 'Трибуны в день финала: флаги и дым' },
  ];
  const STORY_FALLBACK = [
    { src: 'assets/news/topic-table.jpg', caption: 'Стадион под прожекторами: цифры тура' },
    { src: 'assets/news/topic-comeback.jpg', caption: 'Гол на последних минутах: команда в объятиях' },
    { src: 'assets/news/topic-data.jpg', caption: 'Вид сверху: вся игра как на ладони' },
    { src: 'assets/news/topic-trophy.jpg', caption: 'Трибуны в день финала: флаги и дым' },
  ];

  function storyCover(game, a, i) {
    if (game === 'fc27') {
      const text = [a.title, a.lead, a.excerpt].filter(Boolean).join(' ');
      for (const rule of TOPICS) {
        if (!rule.re.test(text)) continue;
        const variants = rule.srcs || [{ src: rule.src, caption: rule.caption }];
        return variants[hashOf(a.title || '') % variants.length];
      }
      return STORY_FALLBACK[i % STORY_FALLBACK.length];
    }
    const list = COVERS[game] || COVERS.fc27;
    return list[i % list.length];
  }

  /* ---------- разбор строки отчёта о матче ---------- */
  function splitTopLevel(text, sep) {
    const out = [];
    let depth = 0, cur = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '(' || ch === '[') depth++;
      if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
      if (depth === 0 && text.startsWith(sep, i)) { out.push(cur); cur = ''; i += sep.length - 1; continue; }
      cur += ch;
    }
    out.push(cur);
    return out.map((s) => s.trim()).filter(Boolean);
  }

  function parseGoals(raw) {
    const lines = String(raw || '').split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return null;
    // «— Иванов 88'» — голы только у гостей
    let home = '', away = '';
    if (/^[—–-]\s*/.test(lines[0])) away = lines[0].replace(/^[—–-]\s*/, '');
    else [home, away] = splitTopLevel(lines[0], ' — ');
    const split = (x) => (x ? splitTopLevel(x, ', ') : []);
    return { home: split(home), away: split(away), notes: lines.slice(1) };
  }

  const num = (v) => {
    const m = String(v).replace(',', '.').match(/-?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : null;
  };

  function parseStats(raw) {
    const lines = String(raw || '').split('\n').map((l) => l.trim()).filter(Boolean);
    return lines.map((line) => {
      const m = line.match(/^([^:]+):\s*(.+)$/);
      if (!m) return { label: '', text: line };
      const parts = splitTopLevel(m[2], ' — ');
      if (parts.length === 2) {
        const a = num(parts[0]), b = num(parts[1]);
        return { label: m[1].trim(), home: parts[0], away: parts[1], ha: a, hb: b };
      }
      return { label: m[1].trim(), text: m[2].trim() };
    });
  }

  /* ---------- хронология и оценки игроков ---------- */
  const TL_TYPES = [
    [/гол.*гост/i, 'goal-away'], [/гол.*хозя|^гол!?$|^гол$/i, 'goal-home'], [/гол/i, 'goal-home'],
    [/жёлт|желт/i, 'yellow'], [/красн/i, 'red'], [/замен/i, 'sub'], [/перерыв/i, 'break'],
  ];
  const tlType = (t) => { for (const [re, cls] of TL_TYPES) if (re.test(t)) return cls; return 'other'; };

  // клипы голов, относящиеся к этому матчу
  function clipsFor(home, away, score) {
    const all = window.SS_GOALS || [];
    const norm = (x) => String(x || '').trim().toLowerCase();
    return all.filter((c) => norm(c.homeTeam) === norm(home) && norm(c.awayTeam) === norm(away)
      && (!c.score || norm(c.score) === norm(score)));
  }

  function parseTimeline(raw) {
    return String(raw || '').split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
      const p = line.split('|').map((x) => x.trim());
      if (p.length < 2) return { minute: '', type: 'other', text: line, score: '' };
      return { minute: p[0], type: tlType(p[1]), typeLabel: p[1], text: p[2] || '', score: p[3] || '' };
    });
  }

  function parseRatings(raw) {
    const rows = String(raw || '').split('\n').map((l) => l.trim()).filter(Boolean).map((line) => {
      const p = line.split('|').map((x) => x.trim());
      return { team: p[0] || '', name: p[1] || '', rating: p[2] || '', note: p[3] || '' };
    });
    const teams = [];
    for (const r of rows) {
      let t = teams.find((x) => x.team === r.team);
      if (!t) { t = { team: r.team, players: [] }; teams.push(t); }
      t.players.push(r);
    }
    return teams;
  }

  /* ---------- разбор текста в блоки ---------- */
  function proseBlocks(text) {
    const out = [];
    const lines = String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);
    let bullets = [];
    const flush = () => { if (bullets.length) { out.push({ type: 'ul', items: bullets }); bullets = []; } };
    for (const line of lines) {
      const bullet = line.match(/^[•·▪\-–]\s*(.+)$/);
      if (bullet) { bullets.push(bullet[1]); continue; }
      flush();
      if (/^[^.!?]{3,80}:$/.test(line) && !/[.!?]$/.test(line)) out.push({ type: 'h3', text: line });
      else if (/^[«"„].{20,}[»"“]$/.test(line)) out.push({ type: 'quote', text: line });
      else out.push({ type: 'p', text: line });
    }
    flush();
    return out;
  }

  /* ---------- матчи тура (помечены ★ в «Лучших матчах») ---------- */
  const ROUND_STARS = new Set();

  function starKey(home, away) {
    // обзоры пишут клубы по-русски, «Лучшие матчи» — как в данных: сводим к латинице
    const canon = (x) => {
      let v = String(x || '');
      if (window.SSRu && window.SSRu.fromRu) v = window.SSRu.fromRu(v) || v;
      return v.toLowerCase().replace(/[^a-zа-я0-9]+/g, ' ').trim();
    };
    return canon(home) + '|' + canon(away);
  }

  function setRoundStars(list) {
    ROUND_STARS.clear();
    (list || []).forEach(([h, a]) => ROUND_STARS.add(starKey(h, a)));
  }

  function isRoundStar(a) {
    return !!(a && a.kind === 'match' && ROUND_STARS.has(starKey(a.home, a.away)));
  }

  /* ---------- статьи из таблицы ---------- */
  function articlesOf(t) {
    if (!t || !t.r.length) return [];
    const col = (k) => t.c.findIndex((c) => c[0] === k);
    const iHead = col('headline'), iBlock = col('block'), iContent = col('content');

    // 1) лонгрид из блоков: строки «Дата / Заголовок / Лид / Подзаголовок / Текст / Цитата»
    if (iBlock >= 0 && iContent >= 0) {
      const groups = [];
      let cur = null;
      for (const r of t.r) {
        const block = String(r[iBlock] || '').trim();
        const content = String(r[iContent] ?? '').trim();
        if (!content) continue;
        if (/^заголовок$/i.test(block)) {
          if (cur && cur.blocks.length) groups.push(cur);
          cur = { title: content, lead: '', date: (cur && cur.date) || '', blocks: [], raw: r };
          continue;
        }
        if (!cur) cur = { title: '', lead: '', date: '', blocks: [], raw: r };
        if (/^дата$/i.test(block)) { cur.date = content; }
        else if (/^лид$/i.test(block)) { cur.lead = content; }
        else if (/^подзаголовок$/i.test(block)) cur.blocks.push({ type: 'h2', text: content });
        else if (/^цитата$/i.test(block)) cur.blocks.push({ type: 'quote', text: content });
        else if (/^видео$/i.test(block)) {
          // видео с голом: в блоке — id клипа из раздела «Голы в видео»
          const ids = content.split(/[,;]/).map((x) => x.trim()).filter(Boolean);
          const pool = [...(window.SS_GOALS || []), ...(window.SS_SAVES || [])];
          const clips = pool.filter((c) => ids.includes(c.id));
          if (clips.length) cur.blocks.push({ type: 'videos', clips });
        }
        else cur.blocks.push(...proseBlocks(content));
      }
      if (cur && cur.blocks.length) groups.push(cur);
      return groups.map((g, i) => finalize({
        kind: 'story', row: g.raw, rowIndex: i, table: t,
        title: g.title || g.lead.slice(0, 90), lead: g.lead, date: g.date, blocks: g.blocks,
      }, t, i));
    }

    // 2) матчевые отчёты: по статье на строку
    if (iHead < 0) return [];
    const iHome = col('homeTeam'), iAway = col('awayTeam'), iScore = col('score');
    const iLoc = col('location'), iGoals = col('goals'), iStats = col('stats');
    const iRep = col('report'), iAgg = col('aggregate'), iPen = col('penalties'), iStage = col('stage');
    const iMvp = Math.max(col('mvp'), col('bestPlayer'));
    const iTimeline = col('timeline'), iRatings = col('ratings');
    const iBest = col('best');
    const iSeason = col('season');

    const built = t.r.map((r, i) => {
      const home = iHome >= 0 ? r[iHome] : '', away = iAway >= 0 ? r[iAway] : '';
      const rep = String(iRep >= 0 ? r[iRep] ?? '' : '');
      const paras = rep.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
      const blocks = [];
      if (paras.length) blocks.push(...proseBlocks(paras[0]).map((b) => (b.type === 'p' ? { ...b, big: true } : b)));
      blocks.push({ type: 'goals', goals: parseGoals(iGoals >= 0 ? r[iGoals] : '') });
      const stats = parseStats(iStats >= 0 ? r[iStats] : '');
      if (stats.length) blocks.push({ type: 'stats', rows: stats });
      const timeline = iTimeline >= 0 ? parseTimeline(r[iTimeline]) : [];
      if (timeline.length) blocks.push({ type: 'timeline', events: timeline });
      const clips = clipsFor(home, away, iScore >= 0 ? String(r[iScore] ?? '') : '');
      if (clips.length) blocks.push({ type: 'videos', clips });
      for (const p of paras.slice(1)) blocks.push(...proseBlocks(p));
      if (iAgg >= 0 && r[iAgg]) blocks.push({ type: 'note', label: 'Общий счёт', text: String(r[iAgg]) });
      if (iPen >= 0 && r[iPen]) blocks.push({ type: 'note', label: 'Пенальти', text: String(r[iPen]) });
      const ratings = iRatings >= 0 ? parseRatings(r[iRatings]) : [];
      if (ratings.length) blocks.push({ type: 'ratings', teams: ratings });

      return finalize({
        kind: 'match', row: r, rowIndex: i, table: t,
        title: String(r[iHead] ?? ''), home: home || '', away: away || '',
        score: iScore >= 0 ? String(r[iScore] ?? '') : '',
        location: iLoc >= 0 ? String(r[iLoc] ?? '') : '',
        stage: iStage >= 0 ? String(r[iStage] ?? '') : '',
        season: iSeason >= 0 ? r[iSeason] : t.s,
        mvp: iMvp >= 0 ? String(r[iMvp] ?? '') : '',
        best: iBest >= 0 ? String(r[iBest] ?? '') : '',
        lead: paras[0] || '', blocks,
      }, t, i);
    }).filter((a) => a.title);
    // ссылка = позиция в массиве, который затем рендерится (иначе пустые заголовки сдвигают индексы)
    built.forEach((a, i) => { a.url = '#/news/' + encodeURIComponent(t.i) + '/' + i; });
    return built;
  }

  function finalize(a, t, i) {
    // у матчевых отчётов обложка привязана к паре команд, у аналитики — чередуется по номеру,
    // иначе соседние лонгриды получают одну и ту же фотографию
    // обзор матча получает фон домашнего стадиона, лонгрид — картинку по теме
    let cv = null;
    if (t.g === 'fc27') {
      if (a.kind === 'match' || a.home) cv = stadiumCover(a.home) || stadiumCover(a.away);
      if (!cv) cv = storyCover(t.g, a, i);
      if (!cv) cv = cover(t.g, (a.title || '') + '|' + (a.home || '') + (a.away || ''), i);
    } else {
      cv = (a.home || a.away)
        ? cover(t.g, (a.title || '') + '|' + (a.home || '') + (a.away || ''), i)
        : (COVERS[t.g] || COVERS.fc27)[i % (COVERS[t.g] || COVERS.fc27).length];
    }
    a.cover = cv;
    // «Интер» (Интер) → «Интер» — источник иногда дублирует имя клуба в скобках
    a.title = String(a.title || '').replace(/«([^»]{2,40})»\s*\(\1\)/g, '«$1»');
    a.game = t.g;
    a.season = a.season || t.s;
    a.id = t.i + '-' + i;
    a.url = '#/news/' + encodeURIComponent(t.i) + '/' + i;
    const textOf = (b) => {
      if (b.type === 'videos') return '';
      if (b.text) return b.text;
      if (b.items) return b.items.join(' ');
      if (b.type === 'goals' && b.goals) return [...b.goals.home, ...b.goals.away, ...b.goals.notes].join(' ');
      if (b.type === 'timeline') return b.events.map((e) => e.text).join(' ');
      if (b.type === 'ratings') return b.teams.flatMap((t) => t.players.map((p) => p.note)).join(' ');
      if (b.type === 'stats') return b.rows.map((r) => r.label).join(' ');
      return '';
    };
    const words = [a.lead, ...a.blocks.map(textOf)].join(' ').split(/\s+/).filter(Boolean).length;
    a.minutes = Math.max(2, Math.round(words / 170));
    a.excerpt = String(a.lead || firstText(a.blocks) || '').replace(/\s+/g, ' ').slice(0, 210);
    return a;
  }

  const firstText = (blocks) => {
    for (const b of blocks || []) {
      if (b.type === 'p' || b.type === 'quote') return b.text;
      if (b.type === 'goals' && b.goals) return [b.goals.home.join(', '), b.goals.away.join(', ')].filter(Boolean).join(' — ');
      if (b.type === 'note') return b.text;
    }
    return '';
  };

  /* ---------- HTML ---------- */
  function scoreline(a) {
    if (!a.home && !a.away) return '';
    return `<div class="scoreline">
      <div class="scoreline__team">${crest(a.home)}<span>${esc(a.home)}</span></div>
      <div class="scoreline__score">
        <span class="scoreline__num">${esc(a.score || '')}</span>
        ${a.location ? `<span class="scoreline__loc">${esc(a.location)}</span>` : ''}
      </div>
      <div class="scoreline__team scoreline__team--right"><span>${esc(a.away)}</span>${crest(a.away)}</div>
    </div>`;
  }

  function mvpHTML(a) {
    if (!a.mvp) return '';
    const parts = splitTopLevel(a.mvp, ' — ');
    const name = parts[0] || a.mvp;
    const extra = parts.slice(1).join(' — ');
    return `<div class="art__mvp">
      <span class="art__mvp-ic" aria-hidden="true">★</span>
      <span class="art__mvp-body">
        <span class="art__mvp-label">Лучший игрок матча</span>
        <span class="art__mvp-name">${esc(name)}</span>
      </span>
      ${extra ? `<span class="art__mvp-val">${esc(extra)}</span>` : ''}
    </div>`;
  }

  function goalsBlock(g) {
    if (!g || (!g.home.length && !g.away.length)) return '';
    const side = (arr, cls) => (arr.length
      ? `<ul class="goals ${cls}">${arr.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
      : '<p class="goals goals--none">—</p>');
    return `<div class="artblock artblock--goals">
      <div class="artblock__title">Голы</div>
      <div class="goals-grid">
        ${side(g.home, 'goals--home')}
        ${side(g.away, 'goals--away')}
      </div>
      ${g.notes.length ? `<ul class="goals__notes">${g.notes.map((n) => `<li>${highlight(n)}</li>`).join('')}</ul>` : ''}
    </div>`;
  }

  function timelineBlock(events) {
    return `<div class="artblock artblock--timeline">
      <div class="artblock__title">Хронология матча</div>
      <div class="tl-line">
        ${events.map((e) => `<div class="tle tle--${e.type}">
          <span class="tle__min">${esc(e.minute)}</span>
          <span class="tle__dot" aria-hidden="true"></span>
          <span class="tle__body">
            <span class="tle__text">${highlight(e.text)}</span>
            ${e.score ? `<span class="tle__score">${esc(e.score)}</span>` : ''}
          </span>
        </div>`).join('')}
      </div>
    </div>`;
  }

  const ratingClass = (v) => {
    const n = parseFloat(String(v).replace(',', '.'));
    if (!isFinite(n)) return '';
    if (n >= 9.5) return 'rating--perfect';
    if (n >= 8) return 'rating--top';
    if (n >= 7) return 'rating--good';
    return 'rating--ok';
  };

  function ratingsBlock(teams) {
    return `<div class="artblock artblock--ratings">
      <div class="artblock__title">Лучшие игроки встречи</div>
      <div class="rating-grid">
        ${teams.map((t) => `<div class="rating-team">
          <div class="rating-team__name">${crest(t.team, 'crest--sm')}<span>${esc(t.team)}</span></div>
          ${t.players.map((p) => `<div class="rating-row">
            <span class="rating-row__name">${esc(p.name)}</span>
            <span class="rating-row__note">${esc(p.note)}</span>
            <span class="rating ${ratingClass(p.rating)}">${esc(p.rating)}</span>
          </div>`).join('')}
        </div>`).join('')}
      </div>
    </div>`;
  }

  function videosBlock(clips) {
    return `<div class="artblock artblock--videos">
      <div class="artblock__title">${clips.every((c) => c.type === 'save') ? 'Видео сейвов' : 'Видео голов'} <span class="artblock__count">${clips.length}</span></div>
      <div class="videos">
        ${clips.map((c) => `<figure class="videocard">
          <video class="videocard__video" controls preload="none" playsinline poster="${c.poster}">
            <source src="${c.video}" type="video/mp4">
          </video>
          <figcaption class="videocard__cap">
            ${c.minute ? `<span class="videocard__min">${esc(c.minute)}</span>` : ''}
            <span class="videocard__txt">${esc(c.caption || (c.author ? c.author + ' забивает' : 'Гол'))}</span>
            ${c.author ? `<span class="videocard__author">${esc(c.author)}</span>` : ''}
          </figcaption>
        </figure>`).join('')}
      </div>
    </div>`;
  }

  function statsBlock(rows) {
    const body = rows.map((r) => {
      if (r.text) return `<div class="cmp cmp--single"><span class="cmp__label">${esc(r.label)}</span><span class="cmp__single">${esc(r.text)}</span></div>`;
      const total = (r.ha || 0) + (r.hb || 0);
      const hp = total ? Math.round(((r.ha || 0) / total) * 100) : 50;
      return `<div class="cmp">
        <div class="cmp__top">
          <span class="cmp__val cmp__val--home">${esc(r.home)}</span>
          <span class="cmp__label">${esc(r.label)}</span>
          <span class="cmp__val cmp__val--away">${esc(r.away)}</span>
        </div>
        <div class="cmp__bar"><span class="cmp__fill cmp__fill--home" style="width:${hp}%"></span><span class="cmp__fill cmp__fill--away" style="width:${100 - hp}%"></span></div>
      </div>`;
    }).join('');
    return `<div class="artblock artblock--stats">
      <div class="artblock__title">Матч в цифрах</div>
      <div class="cmp-list">${body}</div>
    </div>`;
  }

  function blocksHTML(a) {
    let n = 0;
    return (a.blocks || []).map((b) => {
      if (b.type === 'h2') return `<h2 class="art__h2" id="h${++n}">${esc(b.text)}</h2>`;
      if (b.type === 'h3') return `<h3 class="art__h3" id="h${++n}">${esc(b.text)}</h3>`;
      if (b.type === 'quote') return `<blockquote class="art__quote">${esc(b.text)}</blockquote>`;
      if (b.type === 'ul') return `<ul class="art__list">${b.items.map((x) => `<li>${highlight(x)}</li>`).join('')}</ul>`;
      if (b.type === 'goals') return goalsBlock(b.goals);
      if (b.type === 'timeline') return timelineBlock(b.events);
      if (b.type === 'ratings') return ratingsBlock(b.teams);
      if (b.type === 'videos') return videosBlock(b.clips);
      if (b.type === 'stats') return statsBlock(b.rows);
      if (b.type === 'note') return `<div class="art__note"><span>${esc(b.label)}</span>${esc(b.text)}</div>`;
      if (b.type === 'date') return '';
      return `<p class="art__p ${b.big ? 'art__p--lead' : ''}">${highlight(b.text)}</p>`;
    }).join('');
  }

  /* ---------- список материалов ---------- */
  function cardHTML(a, opts = {}) {
    return `<a class="newscard ${opts.featured ? 'newscard--featured' : ''}" href="${a.url}">
      <span class="newscard__media">
        <img src="${a.cover.src}" alt="${esc(a.cover.caption)}" loading="lazy">
        ${creditOf(a.cover.src) ? `<span class="newscard__credit">${esc(creditOf(a.cover.src))}</span>` : ''}
        ${a.kind === 'match' && a.score ? `<span class="newscard__score">${esc(a.home)} <b>${esc(a.score)}</b> ${esc(a.away)}</span>` : ''}
      </span>
      <span class="newscard__body">
        <span class="newscard__kicker">${esc([a.stage, a.date, a.location].filter(Boolean).join(' · ') || (a.game === 'nba2k27' ? 'NBA' : 'Лига'))}</span>
        ${isRoundStar(a) ? '<span class="newscard__star">★ Матч тура</span>' : ''}
        <span class="newscard__title">${esc(a.title)}</span>
        <span class="newscard__excerpt">${esc(a.excerpt)}${a.excerpt.length >= 200 ? '…' : ''}</span>
        <span class="newscard__meta">${a.minutes} мин чтения · сезон ${esc(a.season)} <span class="newscard__go">Читать →</span></span>
      </span>
    </a>`;
  }

  function listHTML(articles, opts = {}) {
    if (!articles.length) return '';
    const [first, ...rest] = articles;
    return `${cardHTML(first, { featured: true })}
      ${rest.length ? `<div class="newsgrid">${rest.map((a) => cardHTML(a)).join('')}</div>` : ''}
      ${opts.note ? `<p class="hint" style="margin-top:14px">${opts.note}</p>` : ''}`;
  }

  /* ---------- страница статьи ---------- */
  function articleHTML(a, ctx) {
    const others = (ctx.siblings || []).filter((x) => x.id !== a.id).slice(0, 3);
    const headings = (a.blocks || []).filter((b) => b.type === 'h2' || b.type === 'h3')
      .map((b, i) => ({ text: b.text, id: 'h' + (i + 1) }));
    return `<article class="article">
      <header class="art__head">
        <div class="art__kicker">${esc([a.kind === 'match' ? a.stage : 'Лонгрид', a.location].filter(Boolean).join(' · '))}
          ${a.best ? `<a class="art__best" href="#/g/${a.game}/${a.season}/${encodeURIComponent(a.game === 'nba2k27' ? 'Best Games' : 'Лучшие матчи')}">${esc(a.best)}</a>` : ''}</div>
        ${isRoundStar(a) ? '<div class="art__star">★ Матч тура</div>' : ''}
        <h1 class="art__title">${esc(a.title)}</h1>
        <div class="art__meta">
          <span>${esc(a.date || 'сезон ' + a.season)}</span>
          <span>·</span><span>${a.minutes} мин чтения</span>
          <span>·</span><span>${esc(ctx.gameName)}</span>
          <button class="btn btn--mini" type="button" id="artShare" style="margin-left:auto">Скопировать ссылку</button>
        </div>
      </header>

      ${scoreline(a)}
      ${mvpHTML(a)}

      <figure class="art__figure">
        <img src="${a.cover.src}" alt="${esc(a.cover.caption)}">
        <figcaption>${esc(a.cover.caption)}${creditOf(a.cover.src) ? ` <span class="art__credit">${esc(creditOf(a.cover.src))}</span>` : ''}</figcaption>
      </figure>

      <div class="art__layout">
        <div class="art__body">
          ${a.lead ? `<p class="art__lead">${esc(a.lead)}</p>` : ''}
          ${blocksHTML({ blocks: (a.blocks || []).filter((b) => !(b.type === 'p' && b.big)) })}
          <div class="art__end">
            ${ctx.prev ? `<a class="btn" href="${ctx.prev.url}" title="${esc(ctx.prev.title || '')}">← Предыдущий материал</a>` : `<a class="btn" href="${ctx.listUrl}">${ctx.listLabel}</a>`}
            <a class="btn btn--primary" href="${ctx.next ? ctx.next.url : ctx.listUrl}">${ctx.next ? 'Следующий материал →' : 'К списку материалов'}</a>
          </div>
        </div>

        <aside class="art__side">
          ${headings.length >= 2 ? `<div class="sidecard">
            <div class="sidecard__title">В материале</div>
            <div class="sidecard__toc">
              ${headings.map((h) => `<button type="button" class="toclink" data-toc="${h.id}">${esc(h.text)}</button>`).join('')}
            </div>
          </div>` : ''}
          ${a.kind === 'match' && (a.home || a.away) ? `<div class="sidecard">
            <div class="sidecard__title">Матч</div>
            <div class="sidecard__match">
              ${crest(a.home)}<div><b>${esc(a.home)}</b><span class="muted"> — </span><b>${esc(a.away)}</b>${crest(a.away, 'crest--xs')}
              <div class="muted" style="font-size:12px">${esc(a.stage || '')}${a.location ? ' · ' + esc(a.location) : ''}</div></div>
            </div>
            <a class="sidecard__link" href="${ctx.tableUrl}">Открыть таблицу новостей →</a>
          </div>` : ''}
          ${others.length ? `<div class="sidecard">
            <div class="sidecard__title">Ещё материалы</div>
            ${others.map((o) => `<a class="sidemini" href="${o.url}">
              <img src="${o.cover.src}" alt="" loading="lazy">
              <span><span class="sidemini__t">${esc(o.title.slice(0, 80))}</span>
              <span class="sidemini__m">${o.minutes} мин · сезон ${esc(o.season)}</span></span>
            </a>`).join('')}
          </div>` : ''}
        </aside>
      </div>
    </article>`;
  }

  window.SSNews = { creditOf, isNewsTable, NEWS_SEC, articlesOf, listHTML, articleHTML, cardHTML, crest, scoreline, videosBlock, clipsFor, setRoundStars, isRoundStar, stadiumCover };
})();
