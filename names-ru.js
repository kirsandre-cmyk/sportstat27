/* Русские названия на сайте: клубы, игроки, служебные подписи.
   Данные — в names-ru-data.js (генерируются tools/make_ru_names.py). */
(function () {
  var MAPS = window.SS_NAMES_RU || { clubs: {}, players: {}, values: {}, labels: {}, sections: {} };
  var REV = window.SS_NAMES_RU_REV || {};
  var names = {};
  var words = {};
  Object.keys(MAPS.clubs || {}).forEach(function (k) { names[k] = MAPS.clubs[k]; });
  Object.keys(MAPS.players || {}).forEach(function (k) { names[k] = MAPS.players[k]; });
  ['values', 'labels', 'sections'].forEach(function (kind) {
    Object.keys(MAPS[kind] || {}).forEach(function (k) { words[k] = MAPS[kind][k]; });
  });

  var PRE = /^[^\wА-Яа-яЁё]+/u;
  var escRe = function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  var nameKeys = Object.keys(names).sort(function (a, b) { return b.length - a.length; });
  var wordKeys = Object.keys(words).filter(function (k) { return k.length > 1; }).sort(function (a, b) { return b.length - a.length; });
  var GROUP = { A: 'А', B: 'Б', C: 'В', D: 'Г', E: 'Д', F: 'Е', G: 'Ж', H: 'З' };
  var RE_GROUP = /(Групп[аыеу]\s+|групп[аыеу]\s+)([A-H])(?![A-Za-zА-Яа-я])/g;
  var RE_NAMES = nameKeys.length ? new RegExp('(' + nameKeys.map(escRe).join('|') + ')', 'g') : null;
  var RE_WORDS = wordKeys.length ? new RegExp('(^|[^A-Za-zА-Яа-яЁё])(' + wordKeys.map(escRe).join('|') + ')(?![A-Za-zА-Яа-яЁё])', 'g') : null;

  function lookup(s) {
    if (!s) return null;
    var probe = String(s).replace(PRE, '').trim();
    return names[probe] || words[probe] || null;
  }

  function toRu(text) {
    var out = String(text == null ? '' : text);
    out = out.replace(RE_GROUP, function (all, pre, letter) { return pre + (GROUP[letter] || letter); });
    if (RE_NAMES) out = out.replace(RE_NAMES, function (m) { return names[m] || m; });
    if (RE_WORDS) out = out.replace(RE_WORDS, function (all, pre, m) { return pre + (words[m] || m); });
    return out;
  }

  function fromRu(text) {
    var out = String(text == null ? '' : text);
    Object.keys(REV).forEach(function (k) { if (out.indexOf(k) >= 0) out = out.split(k).join(REV[k]); });
    return out;
  }

  var EN_KEYS = ['nba2k27'];

  function deep(node) {
    if (typeof node === 'string') return toRu(node);
    if (Array.isArray(node)) { for (var i = 0; i < node.length; i++) node[i] = deep(node[i]); return node; }
    if (node && typeof node === 'object') {
      Object.keys(node).forEach(function (k) { node[k] = deep(node[k]); });
      return node;
    }
    return node;
  }

  // переводим данные целиком — все разделы сайта читают уже русские значения
  function localize(data) {
    if (!data || data.__ru) return data;
    (data.tables || []).forEach(function (t) {
      // NBA 2K27 показываем по-английски: подписи, значения, имена — как в данных
      if (t.g === 'nba2k27') { t.secRu = t.sec; t.nRu = t.n; return; }
      // названия и разделы не меняем: по ним строятся разделы сайта и церемония.
      // русские версии кладём рядом — их показываем в интерфейсе.
      t.secRu = MAPS.sections[t.sec] || toRu(t.sec);
      t.nRu = toRu(t.n);
      (t.c || []).forEach(function (c) { if (c[1]) c[1] = MAPS.labels[c[1]] || toRu(c[1]); });
      (t.r || []).forEach(function (row) {
        for (var i = 0; i < row.length; i++) {
          var v = row[i];
          if (typeof v !== 'string') continue;
          var pre = v.match(PRE);
          var hit = lookup(v);
          row[i] = hit ? (pre ? pre[0] : '') + hit : toRu(v);
        }
      });
    });
    ['analytics', 'countries', 'goals', 'awards', 'games'].forEach(function (k) {
      if (!data[k]) return;
      if (!EN_KEYS.length) { deep(data[k]); return; }
      Object.keys(data[k]).forEach(function (key) {
        if (EN_KEYS.some(function (n) { return key.indexOf(n) >= 0; })) return;  // баскетбол — по-английски
        data[k][key] = deep(data[k][key]);
      });
    });
    data.__ru = true;
    return data;
  }

  /* --- эмблема клуба: имя может быть русским, английским или с эмодзи-цветом --- */
  var LOGO_IDX = null, LOGO_MEMO = {};
  var normKey = function (x) {
    return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9а-яё]+/g, '');
  };
  function logoIndex() {
    if (LOGO_IDX) return LOGO_IDX;
    LOGO_IDX = {};
    var L = window.SS_LOGOS || {};
    Object.keys(L).forEach(function (k) {
      var n = normKey(k);
      if (n && !LOGO_IDX[n]) LOGO_IDX[n] = L[k];
    });
    return LOGO_IDX;
  }
  function logo(name) {
    var raw = String(name == null ? '' : name);
    if (!raw) return '';
    if (LOGO_MEMO[raw] !== undefined) return LOGO_MEMO[raw];
    var logos = window.SS_LOGOS || {};
    var plain = raw.replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF}\uFE0F\u200D\u20E3]/gu, '')
      .replace(/[«»"']/g, '').replace(/\s+/g, ' ').trim();
    var cands = [raw, plain];
    if (REV[plain]) cands.push(REV[plain]);
    var viaRu = lookup(plain);
    if (viaRu) cands.push(viaRu);
    var f = fromRu(plain);
    if (f !== plain) cands.push(f);
    var out = '';
    for (var i = 0; i < cands.length && !out; i++) out = logos[cands[i]] || '';
    var idx = logoIndex();
    for (var j = 0; j < cands.length && !out; j++) out = idx[normKey(cands[j])] || '';
    for (var k2 = 0; k2 < cands.length && !out; k2++) {
      var n2 = normKey(cands[k2]).replace(/^(fc|ac|cf|sc|fk|as|rc|club)/, '').replace(/(fc|cf|sc|fk|club)$/, '');
      if (n2) out = idx[n2] || '';
    }
    LOGO_MEMO[raw] = out || '';
    return LOGO_MEMO[raw];
  }

  window.SSRu = { localize: localize, toRu: toRu, fromRu: fromRu, lookup: lookup, rev: REV, logo: logo };
})();
