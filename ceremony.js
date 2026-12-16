/* =========================================================
   «Церемония наград» СпортСтат 27 — телевизионный формат:
   видео с голосом ведущего, красная дорожка с интервью,
   пригласительный билет, настоящее голосование зрителей,
   «Гол сезона», архив церемоний.
   Все цифры — из данных сайта (window.SS_DATA / window.SS_GOALS).
   ========================================================= */
(() => {
  'use strict';

  const VIDEOS = {
    2027: { src: 'assets/video/ceremony-2027.mp4', poster: 'assets/video/ceremony-poster.jpg', len: '7:27', lenLong: '7 минут 27 секунд' },
    2026: { src: 'assets/video/ceremony-2026.mp4', poster: 'assets/video/ceremony-2026-poster.jpg', len: '5:00', lenLong: '5 минут ровно' },
  };
  const videoOf = (season) => VIDEOS[Number(season)] || null;
  // вопросы и ответы ведущего по сезонам — те же, что звучат в видео
  const CER_BLITZ = {
    2027: [
      ['дорожка', 'Килиан Мбаппе', 'С кем из звёзд вы бы поменялись местами на один матч — и что важнее: гол или передача?',
        'Поменялся бы с Канте — чтобы побегать за меня. Гол, конечно. Передачу запоминают по статистике, а гол — по крику трибун.'],
      ['дорожка', 'Джуд Беллингем', 'Какой гол сезона вы хотели бы забить сами? И что вы берёте в самолёт, когда летите на выезд?',
        'Гол в финале. Остальное уже не помню. А в самолёт беру подушку — все смеются, а я сплю.'],
      ['дорожка', 'Винисиус Жуниор', 'Какой самый нелепый штраф вам выписывал тренер?',
        'Двадцать минут стоять в воротах. Я не вратарь, и я боялся больше, чем в финале.'],
      ['дорожка', 'Кевин де Брюйне', 'Как выглядит идеальная передача — и можно ли этому научить?',
        'Когда партнёр даже не поднимает голову: он знает, что мяч придёт. Этому не учат, это про доверие.'],
    ],
    2026: [
      ['дорожка', 'Гарри Кейн', 'Если бы можно было забрать один навык у любого игрока мира — что бы вы взяли?',
        'Удар левой Ямаля. Даже не думал. Мне тридцать два, и я всё ещё завидую чужим ногам — но по-доброму.'],
      ['дорожка', 'Роберт Левандовский', 'Что сложнее — забить первый гол сезона или последний? И кто в раздевалке самый смешной?',
        'Первый. Последний — уже привычка. А смешной у нас один человек, и это не я.'],
      ['дорожка', 'Винисиус Жуниор', 'Как вы празднуете гол, если на тренировке нет трибун?',
        'Падаю на траву. По-настоящему. Тренер ругается, что трава холодная.'],
      ['дорожка', 'Мохамед Салах', 'Правда, что вы приезжаете на базу раньше всех — и зачем?',
        'Правда. Не из любви к работе — просто в это время никто не занимает тренажёр у окна.'],
    ],
  };
  const CER_QUESTIONS = {
    2027: [
      ['бутса', 'Ламин Ямаль', 'Если бы вам в детстве сказали, что вы получите «Золотую бутсу», что бы вы ответили?',
        'Ответил бы: «Пап, ты перепутал меня с братом». А если серьёзно — я до сих пор не очень верю. Девятнадцать голов — это девятнадцать моментов, когда кто-то другой решил отдать мне мяч в нужную секунду.'],
      ['плеймейкер', 'Рафинья', 'Восемь передач — это про зрение или про доверие к партнёрам? Кому из них вы обязаны больше всех?',
        'Тренеру вратарей. Пас — это не зрение, это привычка: я знаю, куда партнёр побежит, потому что мы спорили об этом сотню раз на тренировке. А кому больше всех — не скажу, обидятся.'],
      ['перчатка', 'Жоан Гарсия', 'Вратари говорят, что скучный матч — это лучший матч. Вы согласны?',
        'Самый приятный матч в моей жизни — тот, где я не сделал ни одного сэйва. Только в этом сезоне таких было четыре, и все четыре я помню лучше, чем иные подвиги. Парадокс вратарской работы.'],
      ['мяч', 'Ламин Ямаль', 'Чем бы вы занимались, если бы футбола в вашей жизни не было?',
        'Спал бы до обеда и играл в приставку. Всё. Серьёзно — вопрос поставил меня в тупик, потому что футбол это единственное, ради чего я встаю так рано. Поэтому пусть этот балл будет командным.'],
      ['команда', 'Реал Мадрид', 'Девятнадцать очков в группе — в раздевалке это обсуждают вслух или так и должно быть?',
        'В раздевалке никто не говорит «девятнадцать». Говорят: «могли брать больше». Вот и весь разговор.'],
      ['чемпион', 'Барселона', 'Что было тяжелее: финал против «Реала» или длинный сезон до него?',
        'Сезон, без вариантов. Финал — это праздник с музыкой, а сезон — это вторники, когда выходить на поле не хочется никому. Именно там и решается, чемпион ты или нет. Финал с «Реалом» получился красивым, а титул мы сделали в скучные недели.'],
      ['тренер', 'Ханс-Дитер Флик', 'Шестой тур Суперлиги получился громким: вы успеваете смотреть отчёты соперников? Тренер — это про тактику или про людей?',
        'Смотрю, но с перемоткой — на эпизодах, где соперник теряет мяч. А насчёт «тактика или люди»: тактика — это то, что я скажу в перерыве, люди — это то, что они сделают после. Побеждает второе. Да, я знаю, вы ждали ответа «оба».'],
      ['железная стена', 'Барселона', 'Шесть пропущенных голов в группе — меньше всех. Оборона, которая не пропускает, — это про страх или про скуку?',
        'Про скуку. Шесть пропущенных — это шесть раз, когда вратарь успевал скучать. Скучная оборона — это комплимент, просто говорят его редко.'],
      ['лучшая оценка', 'Усман Дембеле', 'Восемь и одна десятая в среднем за сезон. Оценки что-то значат или это для прессы?',
        'Для прессы. Но я читаю. И когда балл высокий — молчу, чтобы не сглазить.'],
      ['матч сезона', 'Барселона', 'Финал 3:1 до сих пор обсуждают. Есть матч, который вы вспоминаете с досадой?',
        'Есть. И это не тот финал, о котором вы подумали. Пусть он останется между мной и той раздевалкой. А сегодняшний вечер — хороший повод перестать о нём думать.'],
    ],
    2026: [
      ['бутса', 'Ламин Ямаль', 'Пятнадцать голов и второй сезон подряд «Золотая бутса». Что вы коллекционируете, если не считать награды?',
        'Коллекционирую моменты. Звучит скучно, но больше у меня ничего не остаётся: голы живут в протоколах, а моменты — только в памяти. И пятнадцать голов — это пятнадцать таких моментов.'],
      ['плеймейкер', 'Нико Пас', 'Шесть передач в девяти матчах за «Комо». Вас называют самым спокойным на поле — это правда или маска?',
        'Маска, конечно. На поле я очень громкий — просто вы этого не слышите. Пас — единственный способ крикнуть так, чтобы услышали.'],
      ['перчатка', 'Алиссон', 'Семь сухих матчей. Вратари теперь чаще начинают атаки, чем спасают. Вам это нравится или вы старомодный?',
        'Мне нравится, и это не мода. Вратарь, который только спасает, уже опоздал на полсекунды. Лучше начинать атаку первым пасом, чем ждать, когда придётся её спасать.'],
      ['мяч', 'Ламин Ямаль', 'Двести сорок девять баллов — снова лучший итог. Какой матч вы бы пересмотрели, если бы появилось время?',
        'Пересмотрел бы матч, где мы проиграли. Не помню такого? Шучу. Есть один, но пусть он останется внутри команды.'],
      ['команда', 'Барселона', 'Двадцать одно очко из двадцати одного в группе. Это было легко или так кажется со стороны?',
        'Со стороны всегда легко. Внутри каждый матч даётся одинаково тяжело — просто с трибуны видно только счёт.'],
      ['чемпион', 'Барселона', 'Финал с «Ливерпулем» — 2:1. Что решило его: гол, характер или нервы?',
        'Нервы. Голы забивают ногами, а финалы выигрывают головой — в самом прямом смысле.'],
      ['тренер', 'Ханс-Дитер Флик', 'Второй титул подряд. Что вы делаете в перерыве, когда команда проигрывает?',
        'Молчу. Первые две минуты в перерыве я вообще не говорю: пусть игроки сами скажут, что не работает. Обычно они точнее меня.'],
      ['железная стена', 'Ливерпуль', 'Четыре пропущенных гола в группе — меньше всех. Защита — это про страх или про скуку?',
        'Про скуку. Когда защита работает, о ней не говорят — и это лучший комплимент. Четыре пропущенных — это не подвиг, это привычка не терять позицию.'],
      ['лучшая оценка', 'Рафинья', 'Восемь и три десятых в среднем — лучший балл сезона. Оценки вообще что-то значат или это для прессы?',
        'Для прессы. Но приятно, что пресса заметила: обычно замечают только голы, а не то, что было до них.'],
    ],
  };
  const INVITE = 'assets/video/invite-2027.png';
  const VOTE_NS = (season) => 'sportstat27-cer' + (Number(season) || 2027);
  const VOTE_API = 'https://abacus.jasoncameron.dev';
  const API_TIMEOUT = 6000;

  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('ru-RU', { maximumFractionDigits: 2 }) : String(v == null ? '' : v));
  const EMOJI = /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF}\uFE0F\u200D\u20E3]/gu;
  const plain = (v) => String(v == null ? '' : v).replace(EMOJI, '').replace(/[«»"']/g, '').replace(/\s+/g, ' ').trim();
  const hash = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.codePointAt(0)) >>> 0; return h; };
  const initials = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => (w[0] || '').toUpperCase()).join('');
  const slug = (s) => String(s || '').toLowerCase().split('').map((c) => TR[c] || c).join('')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  const TR = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };

  function logoSrc(name) {
    const logos = window.SS_LOGOS || {};
    if (window.SSRu && window.SSRu.logo) {
      const viaRu = window.SSRu.logo(name);
      if (viaRu) return viaRu;
    }
    return logos[name] || logos[plain(name)] || '';
  }
  function faceSrc(name) {
    const P = window.SS_PLAYERS || {};
    return P[plain(name)] || P[name] || '';
  }
  function faceHTML(name, cls = 'cer-face', alt = '') {
    const src = faceSrc(name);
    if (!src) return '';
    return `<img class="${cls}" src="${esc(src)}" alt="${esc(alt || plain(name))}" loading="lazy" decoding="async">`;
  }
  function logoHTML(name, cls = '') {
    const src = logoSrc(name);
    if (src) return `<span class="crest crest--img ${cls}"><img src="${src}" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>`;
    return `<span class="crest ${cls}" style="--ch:${hash(plain(name)) % 360}">${esc(initials(plain(name)))}</span>`;
  }

  const CER_ICONS = {
    '⚽': '<circle cx="12" cy="12" r="8.5"/><path d="m12 7.2 3.4 2.5-1.3 4h-4.2l-1.3-4z"/>',
    '🅿️': '<path d="M8 19V5h4.6a4 4 0 0 1 0 8H8"/>',
    '🧤': '<path d="M8 21v-6l-2-2V8a2 2 0 0 1 4 0V6a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v5l-2 2v6z"/>',
    '🏆': '<path d="M8 4h8v4a4 4 0 0 1-8 0z"/><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3M10 16h4M12 12v4M9 20h6"/>',
    '🛡️': '<path d="M12 3.5 19 6v6c0 4.2-3 7.4-7 8.8-4-1.4-7-4.6-7-8.8V6z"/><path d="m9.5 12 1.8 1.8L15 10"/>',
    '👑': '<path d="M4 18h16l-1.6-9.4-4.2 3.6L12 5.8 9.8 12.2 5.6 8.6z"/><path d="M5 21h14"/>',
    '📋': '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5h6v2.8H9zM9 11.5h6M9 15.5h4"/>',
    '🎬': '<path d="M4 9h16v10.5H4z"/><path d="m4 9 2.2-4.5h4L8 9M12.2 9l2.2-4.5h4L16.2 9M4 13.5h16"/>',
    '🧱': '<path d="M4 6h16v12H4z"/><path d="M4 10h16M4 14h16M9.3 6v4M14.6 10v4M9.3 14v4"/>',
    '⭐': '<path d="m12 4 2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9L9.6 9z"/>',
    '⚔️': '<path d="M5 4.5 11 11l-2 2L4 8z"/><path d="M19 4.5 13 11l2 2 5-4z"/><path d="M9 15l-4 4.5M15 15l4 4.5M7.5 13.5 12 18l-1.5 1.5L6 15z"/><path d="m16.5 13.5 2 2M14 18l2.5 2.5"/>',
    '🌱': '<path d="M12 20v-7"/><path d="M12 13c0-4-3-6-7-6 0 4 3 7 7 6z"/><path d="M12 13c0-4 3-6 7-6 0 4-3 7-7 6z"/>',
    '❤️': '<path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9z"/>',
    play: '<circle cx="12" cy="12" r="8.5"/><path d="m10 8.5 5.5 3.5L10 15.5z"/>',
  };
  const iconSVG = (ic, cls = 'cer-ic') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${CER_ICONS[ic] || '<circle cx="12" cy="12" r="7"/>'}</svg>`;

  const AUTHORS = ['Яромир Гол', 'Ольга Резникова', 'Марк Соловьёв'];
  const RU_TEAM = {
    'FC Barcelona': 'Барселона', 'Real Madrid': 'Реал Мадрид', 'PSG': 'ПСЖ', 'Liverpool': 'Ливерпуль',
    'Manchester City': 'Манчестер Сити', 'RB Leipzig': 'РБ Лейпциг', 'Juventus FC': 'Ювентус',
    'FC Bayern München': 'Бавария', 'Newcastle Utd': 'Ньюкасл', 'Sporting CP': 'Спортинг',
    'Athletic Club': 'Атлетик', 'West Ham Utd': 'Вест Хэм', 'Fenerbahçe': 'Фенербахче',
    'Galatasaray': 'Галатасарай', 'Villarreal CF': 'Вильярреал', 'Arsenal': 'Арсенал',
    'Frankfurt': 'Франкфурт', 'Fulham': 'Фулхэм', 'AS Roma': 'Рома', 'Como 1907': 'Комо', 'Rayo Vallecano': 'Райо Вальекано',
  };
  const strip = (t) => String(t || '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
  const ru = (t) => RU_TEAM[strip(t)] || strip(t);

  /* ---------- данные ---------- */
  const tables = () => (window.SS_DATA && window.SS_DATA.tables) || [];
  function findTable(season, re) {
    const list = tables().filter((t) => t && t.g === 'fc27' && Number(t.s) === Number(season) && (t.r || []).length);
    return list.find((t) => re.test(t.n || '')) || null;
  }
  const cols = (t) => { const m = {}; (t.c || []).forEach((c, i) => { m[c[1]] = i; }); return m; };
  const get = (row, ci, name) => (ci[name] == null ? null : row[ci[name]]);

  function plural(n, one, few, many) {
    const a = Math.abs(Number(n) || 0) % 100, b = a % 10;
    if (a > 10 && a < 20) return many;
    if (b > 1 && b < 5) return few;
    if (b === 1) return one;
    return many;
  }

  function cat(id, icon, title, sub, nominees, award) {
    const winName = plain(award.winner || '');
    const winTeam = plain(award.team || '');
    let wi = nominees.findIndex((n) => plain(n.name) === winName);
    if (wi < 0 && winTeam) wi = nominees.findIndex((n) => plain(n.team) === winTeam || plain(n.name) === winTeam);
    nominees.forEach((n, i) => { n.winner = i === wi; });
    return {
      id, icon, title, sub, nominees,
      winner: nominees[wi] || { name: award.winner, team: award.team, stat: `${num(award.value)} ${award.unit || ''}`, note: award.desc || '', winner: true },
      value: award.value, unit: award.unit, desc: award.desc,
    };
  }

  const COACHES = {
    'FC Barcelona': 'Ханс-Дитер Флик', 'Real Madrid': 'Хаби Алонсо',
    'Manchester City': 'Пеп Гвардиола', 'RB Leipzig': 'Оле Вернер',
    'Juventus FC': 'Игор Тудор', 'FC Bayern München': 'Венсан Компани',
  };

  const EN_OF_RU = Object.fromEntries(Object.entries(RU_TEAM).map(([en, r]) => [r, en]));
  // тренеров ищем и по английскому, и по русскому названию клуба
  const coachOf = (t) => COACHES[strip(t)] || COACHES[EN_OF_RU[strip(t)]] || '';
  // эмблема ищется по английскому названию клуба — возвращаем его для любого вида названия
  const rawOf = (n) => {
    const t = strip(n);
    if (RU_TEAM[t]) return t;
    return EN_OF_RU[t] || t;
  };

  function buildCategories(season) {
    const awardsT = findTable(season, /^Награды сезона/);
    if (!awardsT) return { season, cats: [], awards: [], pending: true };
    const awards = (awardsT ? awardsT.r : []).map((r) => ({
      icon: r[0], title: String(r[1] || ''), winner: r[2], team: r[3], value: r[4], unit: r[5], desc: r[6],
    }));
    const award = (title) => awards.find((a) => a.title === title) || null;
    const cats = [];

    const sc = findTable(season, /^Бомбардиры \(топ-5\)$/);
    if (sc && award('Золотая бутса')) {
      const ci = cols(sc);
      cats.push(cat('boots', '⚽', 'Золотая бутса', 'Лучший бомбардир Суперлиги', sc.r.map((r) => ({
        name: get(r, ci, 'Игрок'), team: get(r, ci, 'Команда'),
        stat: `${num(get(r, ci, 'Голы'))} ${plural(get(r, ci, 'Голы'), 'гол', 'гола', 'голов')}`,
        note: `${num(get(r, ci, 'Игры'))} ${plural(get(r, ci, 'Игры'), 'матч', 'матча', 'матчей')}`,
      })), award('Золотая бутса')));
    }

    const as = findTable(season, /^Ассистенты \(топ-5\)$/);
    if (as && award('Золотой плеймейкер')) {
      const ci = cols(as);
      cats.push(cat('playmaker', '🅿️', 'Золотой плеймейкер', 'Лучший ассистент Суперлиги', as.r.map((r) => ({
        name: get(r, ci, 'Игрок'), team: get(r, ci, 'Команда'),
        stat: `${num(get(r, ci, 'Пасы'))} ${plural(get(r, ci, 'Пасы'), 'передача', 'передачи', 'передач')}`,
        note: `${num(get(r, ci, 'Игры'))} ${plural(get(r, ci, 'Игры'), 'матч', 'матча', 'матчей')}`,
      })), award('Золотой плеймейкер')));
    }

    const cs = findTable(season, /^Сухари \(топ-5\)$/);
    if (cs && award('Золотая перчатка')) {
      const ci = cols(cs);
      cats.push(cat('glove', '🧤', 'Золотая перчатка', 'Лучший вратарь Суперлиги', cs.r.map((r) => ({
        name: get(r, ci, 'Вратарь'), team: get(r, ci, 'Команда'),
        stat: `${num(get(r, ci, 'Сухари'))} ${plural(get(r, ci, 'Сухари'), 'сухой матч', 'сухих матча', 'сухих матчей')}`,
        note: `${num(get(r, ci, 'Игры'))} ${plural(get(r, ci, 'Игры'), 'матч', 'матча', 'матчей')}`,
      })), award('Золотая перчатка')));
    }

    const mvp = findTable(season, /^MVP-трекер/);
    if (mvp && award('Золотой мяч')) {
      const ci = cols(mvp);
      cats.push(cat('ballon', '🏆', 'Золотой мяч', 'Лучший игрок сезона — итоговый балл', mvp.r.slice(0, 5).map((r) => ({
        name: get(r, ci, 'Игрок'), team: get(r, ci, 'Команда'),
        stat: `${num(get(r, ci, 'Итоговый балл'))} ${plural(Math.round(get(r, ci, 'Итоговый балл') || 0), 'балл', 'балла', 'баллов')}`,
        note: ''
      })), award('Золотой мяч')));
    }

    const attack = findTable(season, /^Лучшая атака \(топ-5\)$/);
    if (attack && award('Лучшая команда')) {
      const ci = cols(attack);
      cats.push(cat('team', '🛡️', 'Лучшая команда', 'Больше всех очков в группе', attack.r.map((r) => ({
        name: ru(get(r, ci, 'Команда')), team: '',
        stat: `${num(get(r, ci, 'Забито'))} ${plural(get(r, ci, 'Забито'), 'гол', 'гола', 'голов')}`,
        note: `группа ${get(r, ci, 'Группа')} · ${num(get(r, ci, 'В'))} ${plural(get(r, ci,'В'),'победа','победы','побед')} · ${num(get(r, ci, 'Н'))} ${plural(get(r, ci,'Н'),'ничья','ничьи','ничьих')} · ${num(get(r, ci, 'П'))} ${plural(get(r, ci,'П'),'поражение','поражения','поражений')}`,
      })), award('Лучшая команда')));
    }

    // «Железная стена»: меньше всех пропущено — победитель по первой строке таблицы
    const def = findTable(season, /^Лучшая оборона \(топ-5\)$/);
    if (def) {
      const ci = cols(def);
      const noms = def.r.slice(0, 5).map((r) => ({
        name: ru(get(r, ci, 'Команда')), team: '',
        stat: `${num(get(r, ci, 'Пропущено'))} ${plural(get(r, ci, 'Пропущено'), 'пропущенный гол', 'пропущенных гола', 'пропущенных голов')}`,
        note: '',
      }));
      if (noms.length) cats.push(cat('defense', '🧱', 'Железная стена', 'Меньше всех пропущено в группе', noms, {
        icon: '🧱', title: 'Железная стена', winner: noms[0].name, team: '', value: '', unit: '', desc: '',
      }));
    }

    // «Лучшая оценка»: самый высокий средний балл
    const rt = findTable(season, /^Средняя оценка \(топ-5\)$/);
    if (rt) {
      const ci = cols(rt);
      const noms = rt.r.slice(0, 5).map((r) => ({
        name: get(r, ci, 'Игрок'), team: get(r, ci, 'Команда'),
        stat: `${num(get(r, ci, 'Сред. оценка'))} в среднем`, note: '',
      }));
      if (noms.length) cats.push(cat('rating', '⭐', 'Лучшая оценка', 'Самый высокий средний балл сезона', noms, {
        icon: '⭐', title: 'Лучшая оценка', winner: noms[0].name, team: noms[0].team, value: '', unit: '', desc: '',
      }));
    }

    const bracket = findTable(season, /^Сетка плей-офф/);
    const champ = award('Чемпион Суперлиги');
    if (bracket && champ) {
      const ci = cols(bracket);
      const finalRow = bracket.r.find((r) => plain(get(r, ci, 'Стадия')) === 'Финал');
      const finalists = finalRow ? [get(finalRow, ci, 'Команда 1'), get(finalRow, ci, 'Команда 2')].map((t) => ru(t)) : [];
      cats.push(cat('champion', '👑', 'Чемпион Суперлиги', 'Победитель плей-офф', finalists.map((t) => ({
        name: t, team: '', stat: 'участник финала', note: '',
      })), champ));
    }

    const coach = award('Лучший тренер');
    if (bracket && coach) {
      const ci = cols(bracket);
      const semi = bracket.r.filter((r) => /1\/2/.test(String(get(r, ci, 'Стадия'))));
      const clubs = [...new Set(semi.flatMap((r) => [get(r, ci, 'Команда 1'), get(r, ci, 'Команда 2')]))]
        .map((t) => strip(t)).filter((t) => t && coachOf(t)).slice(0, 4);
      cats.push(cat('coach', '📋', 'Лучший тренер', 'Тренер, лучше всех прошедший плей-офф', clubs.map((t) => ({
        name: coachOf(t), team: ru(t), teamRaw: t, stat: '', note: '',
      })), coach));
    }

    const best = findTable(season, /^Лучшие матчи сезона/);
    if (best) {
      const ci = cols(best);
      const rows = best.r.slice();
      const finalM = rows.find((r) => plain(get(r, ci, 'Этап')) === 'Финал');
      const rest = rows.filter((r) => r !== finalM).slice(0, 2);
      const noms = [finalM, ...rest].filter(Boolean).map((r) => ({
        name: `${ru(get(r, ci, 'Хозяева'))} ${get(r, ci, 'Счёт')} ${ru(get(r, ci, 'Гости'))}`,
        team: '', stat: '',
        teamRaw: strip(get(r, ci, 'Хозяева')),
        note: plain(get(r, ci, 'Пометка')).slice(0, 130).replace(/[\s—–-]+$/, ''),
      }));
      if (noms.length) {
        cats.push(cat('match', '🎬', 'Матч сезона', 'Выбор редакции СпортСтат', noms, {
          icon: '🎬', title: 'Матч сезона', winner: noms[0].name, team: noms[0].team, value: '', unit: '',
          desc: 'Главный матч сезона — финал Суперлиги',
        }));
      }
    }

    // Лучший защитник — считаем по оценкам обзоров (а не по голам/очкам)
    const dfn = findTable(season, /^Лучший защитник /);
    if (dfn && award('Лучший защитник')) {
      const ci = cols(dfn);
      cats.push(cat('defplayer', '⚔️', 'Лучший защитник', 'Оценки обзоров лучших матчей тура', dfn.r.map((r) => ({
        name: get(r, ci, 'Игрок'), team: get(r, ci, 'Клуб'),
        stat: `${num(get(r, ci, 'Лучшая оценка'))} ${plural(String(get(r, ci, 'Лучшая оценка')).replace(',', '.'), 'балл', 'балла', 'баллов')}`,
        note: get(r, ci, 'Примечание') || '',
      })), award('Лучший защитник')));
    }

    // Лучший молодой игрок — возраст берём из проверенного справочника, а не из голов
    const yng = findTable(season, /^Лучший молодой игрок /);
    if (yng && award('Лучший молодой игрок')) {
      const ci = cols(yng);
      cats.push(cat('young', '🌱', 'Лучший молодой игрок', 'Лучший балл среди игроков не старше 21', yng.r.map((r) => ({
        name: get(r, ci, 'Игрок'), team: get(r, ci, 'Клуб'),
        stat: `${num(get(r, ci, 'Возраст'))} ${plural(get(r, ci, 'Возраст'), 'год', 'года', 'лет')}`,
        note: get(r, ci, 'Примечание') || '',
      })), award('Лучший молодой игрок')));
    }

    // Приз зрительских симпатий — голосование на странице церемонии
    const aud = findTable(season, /^Приз зрительских симпатий /);
    if (aud) {
      const ci = cols(aud);
      const noms = aud.r.map((r) => ({
        name: get(r, ci, 'Игрок'), team: get(r, ci, 'Клуб'),
        stat: `средняя оценка ${num(get(r, ci, 'Средняя оценка'))}`,
        note: `${num(get(r, ci, 'Матчей в обзорах'))} ${plural(get(r, ci, 'Матчей в обзорах'), 'матч', 'матча', 'матчей')} в обзорах`,
      }));
      if (noms.length) cats.push(cat('audience', '❤️', 'Приз зрительских симпатий', 'Выбор болельщиков — голосуйте на этой странице',
        noms, award('Приз зрительских симпатий') || {
          icon: '❤️', title: 'Приз зрительских симпатий', winner: '', team: '', value: '', unit: '',
          desc: 'Голосование открыто',
        }));
    }

    cats.forEach((c, i) => {
      c.host = AUTHORS[i % AUTHORS.length];
      c.nominees.forEach((n) => { n.teamRaw = n.teamRaw || rawOf(n.team || n.name); n.team = ru(n.team); });
      if (c.winner) {
        c.winner.teamRaw = c.winner.teamRaw || rawOf(c.winner.team || c.winner.name);
        if (c.id === 'coach') { c.winner.name = coachOf(c.winner.name) || coachOf(c.winner.team) || ru(c.winner.name); c.winner.stat = ''; c.winner.note = ''; }
        if (c.id === 'team' || c.id === 'defense') { c.winner.name = ru(c.winner.name); c.winner.note = ''; }
        if (c.id === 'champion') { c.winner.name = ru(c.winner.name); c.winner.stat = 'победа в финале'; c.winner.note = ''; }
        c.winner.team = ru(c.winner.team);
      }
    });
    return { season, cats, awards };
  }

  /* ---------- голосование зрителей (внешний счётчик, без сервера у нас) ---------- */
  const voteKey = (catId, name) => `${catId}-${slug(name)}`;
  const votedKey = (season, catId) => `ss-cer-vote-${season}-${catId}`;

  async function api(url) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), API_TIMEOUT);
    try {
      const r = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
      if (r.status === 404) return { value: 0 }; // счётчика ещё нет — это ноль, а не ошибка
      if (!r.ok) throw new Error('http ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }

  async function castVote(catId, name) {
    const res = await api(`${VOTE_API}/hit/${VOTE_NS(state.season)}/${encodeURIComponent(voteKey(catId, name))}`);
    const snap = SNAP[state.season];
    if (snap && Array.isArray(snap[catId])) {
      const row = snap[catId].find((r) => plain(r.name) === plain(name));
      if (row) row.votes = (Number(row.votes) || 0) + 1;
    }
    return res;
  }
  /* снимок голосов с сервера — один файл, чтобы не дёргать счётчик 50 раз за просмотр */
  const SNAP = {};
  async function snapshot(season) {
    if (SNAP[season] !== undefined) return SNAP[season];
    try {
      const r = await fetch(`data/votes-${season}.json`, { cache: 'no-store' });
      SNAP[season] = r.ok ? await r.json() : null;
    } catch { SNAP[season] = null; }
    return SNAP[season];
  }

  async function readVotes(catId, names) {
    const out = {};
    const snap = await snapshot(state.season);
    const rows = snap && Array.isArray(snap[catId]) ? snap[catId] : null;
    if (rows) {
      names.forEach((n, i) => {
        const want = plain(n).toLowerCase();
        const hit = rows.find((r) => plain(r.name).toLowerCase() === want)
          || rows.find((r) => want.includes(plain(r.name).toLowerCase()) || plain(r.name).toLowerCase().includes(want))
          || rows[i];
        out[n] = hit ? Number(hit.votes) || 0 : 0;
      });
      return out;
    }
    await Promise.all(names.map(async (n) => {
      try {
        const j = await api(`${VOTE_API}/get/${VOTE_NS(state.season)}/${encodeURIComponent(voteKey(catId, n))}`);
        out[n] = Number(j.value) || 0;
      } catch { out[n] = null; }
    }));
    return out;
  }

  /* ---------- сборные и гол месяца (таблицы «Награды») ---------- */
  function squadTable(t, icon, title, sub) {
    if (!t) return '';
    const keys = (t.c || []).map((c) => c[1]);
    return `
      <article class="cer-squad">
        <div class="cer-squad__head">
          <span class="cer-squad__ic">${iconSVG(icon)}</span>
          <div><h3>${esc(title)}</h3><p>${esc(sub)}</p></div>
        </div>
        <div class="cer-squad__scroll">
          <table class="cer-squad__t">
            <thead><tr>${keys.map((k) => `<th>${esc(k)}</th>`).join('')}</tr></thead>
            <tbody>${(t.r || []).map((r) => `<tr>${keys.map((_, i) => `<td>${esc(r[i] == null ? '' : r[i])}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
      </article>`;
  }

  // сборные туров: все, по которым они собраны, от свежего тура к старому
  function roundSquads(season) {
    const list = tables().filter((t) => t && t.g === 'fc27' && Number(t.s) === Number(season)
      && (t.r || []).length && /^Сборная \d+-го тура/i.test(t.n || ''));
    const numOf = (t) => Number((String(t.n || '').match(/Сборная (\d+)-го тура/i) || [])[1] || 0);
    return list.sort((a, b) => numOf(b) - numOf(a));
  }

  function squadsHTML(season) {
    const xi = findTable(season, /^Сборная сезона .*4-3-3/i);
    const rds = roundSquads(season);
    const gl = findTable(season, /^Гол месяца/);
    if (!xi && !rds.length && !gl) return '';
    return `
      <section class="cer-block" id="cer-squads">
        <div class="cer-block__head">
          <h2>Сборная сезона, сборные туров и гол месяца</h2>
          <p>Сборные собираем по оценкам обзоров туров: лучший балл в каждой линии, при равенстве приоритет у того,
             кто чаще попадал в обзоры. Позиции игроков — по амплуа из открытых источников.</p>
        </div>
        <div class="cer-squads">
          ${squadTable(xi, '🛡️', xi ? xi.n : '', 'Одиннадцать лучших по линиям: 1 + 4 + 3 + 3')}
          ${squadTable(gl, '🎬', gl ? gl.n : '', 'Красивые и решающие мячи: поздно, победно, в ответ на пропущенный')}
          ${rds.map((t) => squadTable(t, '⭐', t.n, 'Одиннадцать лучших по оценкам одного тура')).join('')}
        </div>
      </section>`;
  }

  /* ---------- разметка ---------- */
  function html(opts = {}) {
    const season = Number(opts.season) || 2027;
    const DB = buildCategories(season);
    const totalNoms = new Set(DB.cats.flatMap((c) => c.nominees.map((n) => plain(n.name)))).size;
    const stars = starList(DB);
    if (DB.pending) {
      return `
      <div class="cer cer--soon" id="cer" data-season="${season}">
        <section class="cer-hero">
          <div class="cer-hero__glow" aria-hidden="true"></div>
          <div class="cer-hero__inner">
            <div class="cer-kicker">Церемония награждения · сезон ${season}</div>
            <h1 class="cer-title">Золотой мяч <span>СпортСтат</span> ${season}</h1>
            <p class="cer-lead">Сезон ещё идёт — награды, конверты и церемония будут после финала. Пока смотрите церемонию прошлого сезона.</p>
            <div class="cer-hero__actions">
              <a class="gbtn gbtn--primary" href="#/awards/2027">Церемония 2027</a>
              <a class="gbtn" href="#/awards/2026">Церемония 2026</a>
            </div>
          </div>
        </section>
      </div>`;
    }
    const VID = videoOf(season);
    const voting = season >= 2027;                       // приём голосов только в идущем сезоне
    const hasVideo = !!VID && !window.__SS_STANDALONE__; // в один файл видео не встроить
    return `
    <div class="cer" id="cer" data-season="${season}">
      <section class="cer-hero">
        <div class="cer-hero__glow" aria-hidden="true"></div>
        <div class="cer-hero__inner">
          <div class="cer-kicker">Церемония награждения · сезон ${season}</div>
          <h1 class="cer-title">Золотой мяч <span>СпортСтат</span> ${season}</h1>
          <p class="cer-lead">Полноценная церемония как в настоящем футболе: видео с ведущим, красная дорожка со звёздами, сцена, конверты, речь победителя и голосование зрителей. Цифры открываются только после вскрытия конверта.</p>
          <div class="cer-hero__stats">
            <span class="cer-pill">${DB.cats.length} ${plural(DB.cats.length, 'награда', 'награды', 'наград')}</span>
            <span class="cer-pill">${totalNoms} ${plural(totalNoms, 'номинант', 'номинанта', 'номинантов')}</span>
            <span class="cer-pill">Зал «СпортСтат»</span>
            <span class="cer-pill cer-pill--live"><i></i> в эфире</span>
          </div>
          <div class="cer-hero__row">
            ${hasVideo ? `<button class="gbtn gbtn--primary cer-cta" id="cer-watch" type="button">▶ Смотреть церемонию · ${VID.len}</button>` : ''}
            <button class="gbtn" id="cer-start" type="button">${hasVideo ? 'Интерактивно: по наградам' : 'Начать церемонию'}</button>
            <a class="gbtn" href="#cer-results" id="cer-skip">Итоги сезона</a>
          </div>
        </div>
        <div class="cer-hero__art" aria-hidden="true">
          <div class="cer-orb"></div>
          <svg class="cer-art-ic" viewBox="0 0 24 24">${CER_ICONS['🏆']}</svg>
        </div>
      </section>

      <nav class="cer-subnav" aria-label="Разделы церемонии">
        <a href="#cer-film">Видео</a>
        <a href="#cer-carpet">Дорожка</a>
        <a href="#cer-questions">Вопросы</a>
        <a href="#cer-stage">Голосование</a>
        <a href="#cer-results">Итоги</a>
      </nav>

      ${hasVideo ? `
      <section class="cer-block" id="cer-film">
        <div class="cer-block__head">
          <h2>Видеоверсия церемонии · сезон ${season}</h2>
          <p>Звёзды идут по красной дорожке с блиц-вопросами ведущего, номинанты без цифр, конверты, речь победителя, вопросы на сцене и голоса зрителей — ${VID.lenLong || 'полная версия'}.</p>
        </div>
        <div class="cer-player" id="cer-player">
          <video class="cer-player__video" id="cer-video" poster="${VID.poster}" preload="none" playsinline controls
                 src="${VID.src}"></video>
          <button class="cer-player__play" id="cer-play" type="button" aria-label="Включить церемонию">
            <span>▶</span><b>Смотреть церемонию</b><i>${VID.len} · дорожка, блиц, сцена, ответы</i>
          </button>
        </div>
      </section>` : ''}

      <section class="cer-block">
        <div class="cer-block__head">
          <h2>Красная дорожка</h2>
          <p>Все номинанты сезона ${season}. Стрелки и колесо мыши — листать.</p>
        </div>
        <div class="cer-carpet" id="cer-carpet">
          ${stars.map((s) => `
            <article class="cer-star" title="${esc(s.note)}">
              <div class="cer-star__photo">${faceHTML(s.name, 'cer-star__img')}${faceSrc(s.name) ? '' : `<div class="cer-star__ava" style="--ch:${hash(plain(s.name)) % 360}">${esc(initials(plain(s.name)))}</div>`}</div>
              <div class="cer-star__crest">${logoHTML(s.teamRaw || s.team)}</div>
              <div class="cer-star__name">${esc(s.name)}</div>
              <div class="cer-star__team">${esc(s.team)}</div>
              <div class="cer-star__stat">${esc(s.stat)}</div>
            </article>`).join('')}
        </div>
        <p class="cer-credit">Фото игроков — Wikimedia Commons (CC BY-SA). Цифры — из открытых данных сайта.</p>
      </section>

      ${(window.SS_GUESTS || []).length ? `<section class="cer-block" id="cer-guests">
        <div class="cer-block__head">
          <h2>Приглашённые звёзды</h2>
          <p>Гости со всего мира — они тоже проходят по красной дорожке в видео церемонии.</p>
        </div>
        <div class="cer-guests">
          ${window.SS_GUESTS.map((g) => `
            <article class="cer-guest">
              <div class="cer-guest__photo">${faceHTML(g, 'cer-guest__img')}</div>
              <div class="cer-guest__name">${esc(g)}</div>
              <div class="cer-guest__role">приглашённая звезда</div>
            </article>`).join('')}
        </div>
      </section>` : ''}

<section class="cer-block" id="cer-questions">
        <div class="cer-block__head">
          <h2>Вопросы ведущего</h2>
          <p>На дорожке — короткий блиц, на сцене — вопрос по теме и неожиданный. Вопросы и ответы звучат в видео, здесь — полные тексты.</p>
        </div>
        <ul class="cer-questions">
          ${[...(CER_BLITZ[season] || []), ...(CER_QUESTIONS[season] || [])].map(([where, who, q, a]) => `
            <li class="cer-q${a ? ' cer-q--answered' : ''}">
              <span class="cer-q__where">${esc(where)}</span>
              <span class="cer-q__who">${esc(who)}</span>
              <span class="cer-q__text">«${esc(q)}»</span>
              ${a ? `<span class="cer-q__answer"><b>ответ:</b> ${esc(a)}<i>постановочная речь — без выдуманных фактов</i></span>` : ''}
            </li>`).join('')}
        </ul>
      </section>

      <section class="cer-block" id="cer-stage">
        <div class="cer-block__head">
          <h2>Сцена и голосование</h2>
          <p>Нажмите на номинанта — это ваш голос и прогноз. Голоса зрителей настоящие: их считает внешний счётчик.</p>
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

      ${squadsHTML(season)}

      <section class="cer-block" id="cer-results">
        <div class="cer-block__head">
          <h2>Итоги сезона ${season}</h2>
          <p>Все победители — из таблицы «Награды сезона ${season}».</p>
        </div>
        <div class="cer-score" id="cer-score"></div>
        <div class="cer-results">
          ${DB.cats.map((c) => `
            <div class="cer-res" data-cat="${esc(c.id)}">
              <div class="cer-res__ic">${iconSVG(c.icon)}</div>
              <div class="cer-res__body">
                <div class="cer-res__cat">${esc(c.title)}</div>
                <div class="cer-res__win">${esc(ru(plain(c.winner.name)))}${c.winner.team && plain(c.winner.team) !== plain(c.winner.name) ? ` <span>${esc(ru(plain(c.winner.team)))}</span>` : ''}</div>
                <div class="cer-res__note">${esc(c.desc || '')}</div>
                <div class="cer-res__votes" data-votes="${esc(c.id)}">голоса зрителей: считаю…</div>
              </div>
              <div class="cer-res__val">${num(c.winner.value)}<span>${esc(c.winner.unit || '')}</span></div>
            </div>`).join('')}
        </div>
      </section>

      ${hasVideo ? `<section class="cer-block">
        <div class="cer-block__head"><h2>Пригласительный билет</h2><p>Сохраните картинку — и приходите на церемонию.</p></div>
        <div class="cer-invite">
          <img src="${INVITE}" alt="Приглашение на церемонию наград сезона ${season}" loading="lazy">
          <div class="cer-invite__side">
            <p>Вход свободный, без регистрации. Билет можно скачать и отправить другу — церемония открыта на любом устройстве.</p>
            <a class="gbtn gbtn--primary" href="${INVITE}" download="приглашение-церемония-${season}.png">Скачать билет</a>
            <button class="gbtn" id="cer-invite-copy" type="button">Скопировать ссылку</button>
          </div>
        </div>
      </section>` : ''}

      <section class="cer-block">
        <div class="cer-block__head"><h2>Архив церемоний</h2><p>Каждый сезон — своя церемония со своими победителями.</p></div>
        <div class="cer-history">
          ${historyItems(season).map((h) => h.href
            ? `<a class="cer-hist ${h.active ? 'is-active' : ''}" href="${h.href}"><b>${h.season}</b><span>${h.note}</span></a>`
            : `<div class="cer-hist is-soon"><b>${h.season}</b><span>${h.note}</span></div>`).join('')}
        </div>
      </section>

      <div class="cer-actions">
        <button class="gbtn" id="cer-again" type="button">↻ Пройти церемонию заново</button>
        <button class="gbtn" id="cer-share" type="button">Скопировать ссылку</button>
        <a class="gbtn" href="#/goals">Голы в видео →</a>
      </div>
    </div>`;
  }

  function historyItems(active) {
    const withAwards = [...new Set(tables().filter((t) => t && t.g === 'fc27' && /^Награды сезона/.test(t.n || '') && (t.r || []).length).map((t) => Number(t.s)))].sort();
    const items = withAwards.map((s) => ({ season: s, href: `#/awards/${s}`, note: 'церемония и итоги', active: s === active }));
    const future = (withAwards.length ? Math.max(...withAwards) : Number(active)) + 1;
    if (!withAwards.includes(future)) items.push({ season: future, href: null, note: 'сезон идёт — церемония впереди' });
    return items;
  }

  function starList(DB) {
    const seen = new Map();
    for (const c of DB.cats) for (const n of c.nominees) {
      const k = plain(n.name) + '|' + n.team;
      if (!seen.has(k)) seen.set(k, { name: n.name, team: n.team, teamRaw: n.teamRaw, stat: n.stat, note: `${c.title}: ${n.note}` });
    }
    return [...seen.values()].slice(0, 28);
  }

  /* ---------- показ ---------- */
  const state = { i: 0, opened: false, cats: [], season: 2027, sound: true, votes: {}, tally: {}, revealed: {}, voting: true };

  function init(root) {
    if (!root) return;
    const cer = root.querySelector('#cer');
    if (!cer) return;
    state.season = Number(cer.dataset.season) || 2027;
    state.voting = state.season >= 2027;
    state.cats = buildCategories(state.season).cats;
    state.i = 0; state.opened = false;
    state.votes = loadVotes();

    buildDots(cer);
    renderCard(cer);
    renderScore(cer);
    hydrateVotes(cer, state.cats).then(() => renderScore(cer));

    const on = (sel, ev, fn) => { const el = cer.querySelector(sel); if (el) el.addEventListener(ev, fn); };

    /* видео */
    on('#cer-watch', 'click', () => {
      const box = cer.querySelector('#cer-film');
      if (box) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      startVideo(cer);
    });
    on('#cer-play', 'click', () => startVideo(cer));

    on('#cer-start', 'click', () => {
      cer.querySelector('#cer-stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
      renderCard(cer);
    });
    on('#cer-next', 'click', () => { if (state.opened) step(cer, 1); else reveal(cer); });
    on('#cer-prev', 'click', () => step(cer, -1));
    on('#cer-again', 'click', () => { state.i = 0; state.opened = false; renderCard(cer); renderScore(cer); cer.querySelector('#cer-stage').scrollIntoView({ behavior: 'smooth' }); });
    on('#cer-share', 'click', () => copyLink(cer.querySelector('#cer-share')));
    on('#cer-invite-copy', 'click', () => copyLink(cer.querySelector('#cer-invite-copy')));
    on('#cer-sound', 'click', (e) => {
      state.sound = !state.sound;
      e.currentTarget.textContent = state.sound ? 'Звук: вкл' : 'Звук: выкл';
      if (state.sound) fanfare();
    });

    const carpet = cer.querySelector('#cer-carpet');
    if (carpet) carpet.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { carpet.scrollLeft += e.deltaY; e.preventDefault(); }
    }, { passive: false });

    /* голы сезона */
    cer.querySelectorAll('.cer-goal__media').forEach((b) => b.addEventListener('click', () => openClip(b)));
    cer.querySelectorAll('.cer-goal__vote').forEach((b) => b.addEventListener('click', () => voteGoal(cer, b)));
    renderGoalCounts(cer);
  }

  function startVideo(cer) {
    const v = cer.querySelector('#cer-video');
    const p = cer.querySelector('#cer-play');
    if (!v) return;
    if (p) p.classList.add('is-hidden');
    const box = cer.querySelector('#cer-player');
    if (box) box.classList.add('is-playing');
    v.controls = true;
    const pr = v.play();
    if (pr && pr.catch) pr.catch(() => { /* браузер попросит нажать ещё раз */ });
  }

  function openClip(btn) {
    const src = btn.dataset.video;
    const host = btn.closest('.cer-goal');
    if (!host) return;
    host.querySelector('.cer-goal__media').outerHTML = `<video class="cer-goal__video" src="${esc(src)}" controls autoplay playsinline></video>`;
  }

  async function voteGoal(cer, btn) {
    const id = btn.dataset.id;
    const key = `ss-cer-goalvote-${state.season}`;
    const done = (() => { try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch { return {}; } })();
    if (done[id]) { btn.textContent = 'Голос учтён'; btn.disabled = true; return; }
    btn.disabled = true; btn.textContent = 'Отправляю…';
    try {
      await api(`${VOTE_API}/hit/${VOTE_NS(state.season)}-goals/${encodeURIComponent(id)}`);
      done[id] = 1; try { localStorage.setItem(key, JSON.stringify(done)); } catch { /* ок */ }
      btn.textContent = 'Голос учтён ✓';
      renderGoalCounts(cer);
    } catch {
      btn.disabled = false; btn.textContent = 'Не получилось — попробуйте ещё';
    }
  }

  async function renderGoalCounts(cer) {
    const clips = (window.SS_GOALS || []).filter((c) => c.video);
    await Promise.all(clips.map(async (c) => {
      const el = cer.querySelector(`[data-count="${c.id}"]`);
      if (!el) return;
      try {
        const j = await api(`${VOTE_API}/get/${VOTE_NS(state.season)}-goals/${encodeURIComponent(c.id)}`);
        const v = Number(j.value) || 0;
        el.textContent = v ? `${v} ${plural(v, 'голос', 'голоса', 'голосов')} зрителей` : 'пока без голосов — будьте первым';
      } catch { el.textContent = ''; }
    }));
  }

  function buildDots(cer) {
    const box = cer.querySelector('#cer-dots');
    if (!box) return;
    box.innerHTML = state.cats.map((c, i) => `<button class="cer-dot" data-i="${i}" type="button" title="${esc(c.title)}"></button>`).join('');
    box.addEventListener('click', (e) => {
      const b = e.target.closest('.cer-dot');
      if (!b) return;
      state.i = Number(b.dataset.i); state.opened = false; renderCard(cer);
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

    const voted = state.votes[c.id] || '';
    screener.innerHTML = `
      <div class="cer-screen__kicker">Награда ${state.i + 1} из ${state.cats.length} · ведущий ${esc(c.host)}</div>
      <h3 class="cer-screen__title">${iconSVG(c.icon, 'cer-ic cer-ic--lg')} ${esc(c.title)}</h3>
      <p class="cer-screen__sub">${esc(c.sub)}</p>
      <ul class="cer-noms">
        ${c.nominees.map((n, i) => `
          <li class="cer-nom ${voted === plain(n.name) ? 'is-picked' : ''}" data-name="${esc(plain(n.name))}" data-i="${i}">
            <span class="cer-nom__i">${i + 1}</span>
            ${faceSrc(plain(n.name)) ? `<span class="cer-nom__ava">${faceHTML(n.name, 'cer-nom__img')}</span>` : logoHTML(n.teamRaw || n.team || n.name, 'crest--sm')}
            <span class="cer-nom__body">
              <span class="cer-nom__name">${esc(plain(n.name))}</span>
              <span class="cer-nom__meta">${esc([n.team, n.note].filter(Boolean).join(' · '))}</span>
            </span>
            <span class="cer-nom__stat">${state.revealed && state.revealed[c.id] ? esc(n.stat) : '—'}</span>
          </li>`).join('')}
      </ul>
      <div class="cer-screen__actions">
        <button class="gbtn gbtn--primary" id="cer-open" type="button">✉ Вскрыть конверт</button>
        <button class="gbtn" id="cer-jump" type="button" ${state.i === state.cats.length - 1 ? 'hidden' : ''}>Пропустить награду →</button>
      </div>
      <p class="cer-screen__hint">${!state.voting ? 'Голосование этого сезона закрыто — смотрите итоги' : voted ? `Ваш голос: ${esc(voted)}` : 'Нажмите на номинанта, чтобы отдать голос и сделать прогноз'}</p>`;

    screener.querySelectorAll('.cer-nom').forEach((li) => {
      li.addEventListener('click', async () => {
        if (state.opened) return;
        const nm = li.dataset.name;
        if (state.votes[c.id]) { flashHint(screener, `Голос уже учтён: ${state.votes[c.id]}`); return; }
        state.votes[c.id] = nm; saveVotes(state.votes);
        screener.querySelectorAll('.cer-nom').forEach((x) => x.classList.toggle('is-picked', x.dataset.name === nm));
        flashHint(screener, 'Отправляю голос…');
        try {
          const j = await castVote(c.id, nm);
          flashHint(screener, `Голос учтён · всего за ${nm}: ${Number(j.value) || 1}`);
        } catch {
          flashHint(screener, 'Голос сохранён у вас, но счётчик недоступен');
        }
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

  function flashHint(screener, text) {
    const hint = screener.querySelector('.cer-screen__hint');
    if (hint) hint.textContent = text;
  }

  function reveal(cer) {
    const c = state.cats[state.i];
    if (!c || state.opened) return;
    state.opened = true;
    const env = cer.querySelector('#cer-env');
    if (env) env.classList.add('is-open');
    const openBtn = cer.querySelector('#cer-open');
    if (openBtn) openBtn.disabled = true;
    state.revealed = state.revealed || {}; state.revealed[c.id] = true;
    // цифры номинантов открываем только сейчас — до вскрытия конверта их не видно
    cer.querySelectorAll('.cer-nom').forEach((el, i) => {
      const cell = el.querySelector('.cer-nom__stat');
      if (cell && c.nominees[i]) cell.textContent = c.nominees[i].stat || '—';
    });
    if (state.sound) fanfare();
    confetti(cer);
    setTimeout(() => {
      const w = cer.querySelector('#cer-winner');
      if (!w) return;
      const pred = state.votes[c.id];
      const hit = pred && plain(pred) === plain(c.winner.name);
      w.hidden = false;
      w.innerHTML = `
        <div class="cer-winner__label">победитель</div>
        ${faceSrc(plain(c.winner.name)) ? `<div class="cer-winner__photo">${faceHTML(c.winner.name, 'cer-winner__img')}</div>` : ''}
        ${logoHTML(c.winner.teamRaw || c.winner.team || c.winner.name, 'crest--big')}
        <div class="cer-winner__name">${esc(plain(c.winner.name))}</div>
        <div class="cer-winner__team">${esc(c.winner.team || '')}</div>
        <div class="cer-winner__stat">${esc(c.winner.stat)}</div>
        <div class="cer-winner__cat">${iconSVG(c.icon, 'cer-ic cer-ic--sm')} ${esc(c.title)}</div>
        ${pred ? `<div class="cer-winner__pred ${hit ? 'is-hit' : 'is-miss'}">${hit ? '✓ ваш голос совпал с выбором сезона' : `✗ ваш голос: ${esc(pred)}`}</div>` : ''}
        <button class="gbtn gbtn--primary" id="cer-go" type="button">${state.i === state.cats.length - 1 ? 'К итогам →' : 'Следующая награда →'}</button>`;
      const go = w.querySelector('#cer-go');
      if (go) go.addEventListener('click', () => {
        if (state.i === state.cats.length - 1) { renderScore(cer); cer.querySelector('#cer-results').scrollIntoView({ behavior: 'smooth' }); }
        else step(cer, 1);
      });
      w.classList.remove('is-in'); void w.offsetWidth; w.classList.add('is-in');
      const idx = c.nominees.findIndex((n) => n.winner);
      const nom = cer.querySelectorAll('.cer-nom')[idx];
      if (nom) nom.classList.add('is-win');

      /* голоса зрителей */
      const tallyBox = document.createElement('div');
      tallyBox.className = 'cer-tally';
      tallyBox.innerHTML = '<div class="cer-tally__head">Как голосовали зрители</div><div class="cer-tally__rows">считаю…</div>';
      cer.querySelector('#cer-screen').appendChild(tallyBox);
      readVotes(c.id, c.nominees.map((n) => plain(n.name))).then((vals) => {
        const total = Object.values(vals).reduce((a, b) => a + (b || 0), 0);
        const rows = tallyBox.querySelector('.cer-tally__rows');
        if (!total) { rows.innerHTML = '<span class="cer-tally__empty">пока никто не голосовал — станьте первым</span>'; return; }
        rows.innerHTML = c.nominees.map((n) => {
          const v = vals[plain(n.name)] || 0;
          const pct = Math.round((v / total) * 100);
          return `<div class="cer-tally__row ${n.winner ? 'is-win' : ''}">
            <span class="cer-tally__n">${esc(plain(n.name))}</span>
            <span class="cer-tally__bar"><i style="width:${pct}%"></i></span>
            <span class="cer-tally__v">${pct}% · ${v}</span></div>`;
        }).join('') + `<div class="cer-tally__total">всего голосов: ${total}</div>`;
      }).catch(() => { tallyBox.remove(); });
    }, 520);
    renderScore(cer);
  }

  function step(cer, dir) {
    const next = state.i + dir;
    if (next < 0) return;
    if (next >= state.cats.length) { renderScore(cer); cer.querySelector('#cer-results').scrollIntoView({ behavior: 'smooth' }); return; }
    state.i = next; state.opened = false; renderCard(cer);
  }

  /* реальные голоса зрителей под «Итогами сезона» — по всем категориям */
  async function hydrateVotes(cer, cats) {
    const box = cer.querySelector('.cer-results');
    if (!box) return;
    if (!state.voting) {                      // у закрытых сезонов голосование не показываем
      box.querySelectorAll('.cer-res__votes').forEach((el) => { el.textContent = 'голосование этого сезона закрыто — итоги в видео'; });
      return;
    }
    let grand = 0;
    await Promise.all(cats.map(async (c) => {
      const slot = box.querySelector(`.cer-res__votes[data-votes="${c.id}"]`);
      if (!slot) return;
      const vals = await readVotes(c.id, c.nominees.map((n) => plain(n.name)));
      const total = Object.values(vals).reduce((a, b) => a + (b || 0), 0);
      grand += total;
      if (!total) { slot.textContent = 'голоса зрителей: 0 — станьте первым'; return; }
      const top = c.nominees.map((n) => ({ n: plain(n.name), v: vals[plain(n.name)] || 0 }))
        .sort((a, b) => b.v - a.v)[0];
      slot.innerHTML = `голоса зрителей: <b>${total}</b> · чаще выбирали ${esc(top.n)} — ${Math.round((top.v / total) * 100)}%`;
    }));
    const sc = cer.querySelector('#cer-score');
    if (sc && grand) sc.dataset.audience = String(grand);
  }

  function renderScore(cer) {
    const box = cer.querySelector('#cer-score');
    if (!box) return;
    const answered = state.cats.filter((c) => state.votes[c.id]).length;
    const hits = state.cats.filter((c) => state.votes[c.id] && plain(state.votes[c.id]) === plain(c.winner.name)).length;
    box.innerHTML = answered
      ? `<span class="cer-score__v">${hits} / ${state.cats.length}</span><span class="cer-score__t">ваших голосов совпало с выбором сезона (проголосовано ${answered})</span>`
      : `<span class="cer-score__v">${box.dataset.audience ? num(Number(box.dataset.audience)) : '—'}</span><span class="cer-score__t">${box.dataset.audience ? 'голосов зрителей за весь сезон. Свой прогноз можно отдать на сцене: нажмите на номинанта перед вскрытием конверта' : 'голосов пока нет: вернитесь на сцену и выберите номинантов'}</span>`;
  }

  /* ---------- локальное хранилище ---------- */
  const VKEY = () => `ss-cer-votes-${state.season}`;
  function loadVotes() { try { return JSON.parse(localStorage.getItem(VKEY()) || '{}') || {}; } catch { return {}; } }
  function saveVotes(v) { try { localStorage.setItem(VKEY(), JSON.stringify(v)); } catch { /* приватный режим */ } }

  function copyLink(el) {
    const done = () => { if (!el) return; const old = el.textContent; el.textContent = 'Ссылка скопирована'; setTimeout(() => { el.textContent = old; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done).catch(done);
    else done();
  }

  /* ---------- звук и конфетти ---------- */
  let actx = null;
  function fanfare() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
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
      x: w * 0.5 + (Math.random() - 0.5) * w * 0.35, y: h * 0.34,
      vx: (Math.random() - 0.5) * 4.2, vy: -Math.random() * 6 - 2,
      s: 2 + Math.random() * 4, r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
      c: colors[(Math.random() * colors.length) | 0], life: 1,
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
      if (parts.some((p) => p.life > 0 && p.y < h + 20)) raf = requestAnimationFrame(tick); else cv.remove();
    };
    raf = requestAnimationFrame(tick);
    setTimeout(() => { cancelAnimationFrame(raf); cv.remove(); }, 2600);
  }

  window.SSCeremony = { html, init, buildCategories };
})();
