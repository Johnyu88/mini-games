// 小遊戲留言版的後台。貼進 Google 試算表的「擴充功能 > Apps Script」，部署成網頁應用程式（步驟在 README.md）。
// 留言存在同一份試算表的「留言」分頁。狀態改成「藏」就不會出現在網站上，最慢一分鐘生效。
var GAMES = ['slow-tree', 'giant-climb', 'fps-ruins', 'duo-mao-mao', 'dongzhi', 'cloud-shadow', 'brick-tank'];
var HEAD = ['編號', '時間', '遊戲', '名字', '留言', '狀態', '回覆', '裝置'];
// 第一次執行會抄到試算表的「髒話」分頁，之後以分頁為準：加字、刪字直接改分頁，不用重新部署。
var BAD = ['幹', '操你', '操妳', '操他', '操她', '我操', '肏', '機掰', '雞掰', '機歪', '雞歪', '雞巴', '雞八', '懶叫', '靠北', '靠杯', '靠腰', '靠邀', '他媽', '你媽的', '妳媽的', '媽的', '你娘', '妳娘',
  '草泥馬', '王八蛋', '婊子', '賤人', '賤貨', '破麻', '啥小', '殺小', '狗娘養', '屌你', '傻逼', '傻屄', '屄', 'ㄍㄋㄋ', 'ㄐㄅ', 'fuck', 'motherfuck', 'shit', 'bullshit', 'bitch', 'asshole', 'cunt', 'dick', 'pussy'];
var FINE = ['樹幹', '枝幹', '主幹', '骨幹', '軀幹', '幹嘛', '幹麻', '幹麼', '幹么', '幹什麼', '幹啥', '能幹', '才幹', '幹部', '幹活', '幹勁', '幹練', '幹線', '幹掉', '幹得', '苦幹', '媽媽的', '他媽媽', '操作', '操控', '操場', '操縱', '操心'];
var MAX = 200, LIST = 60;

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function no(msg) { return out({ ok: false, error: msg }); }
function sheet() {
  var book = SpreadsheetApp.getActiveSpreadsheet(), s = book.getSheetByName('留言');
  if (!s) { s = book.insertSheet('留言'); s.appendRow(HEAD); s.setFrozenRows(1); }
  return s;
}

function doGet(e) {
  var game = e && e.parameter && e.parameter.game;
  if (GAMES.indexOf(game) < 0) return no('沒有這個遊戲');
  var cache = CacheService.getScriptCache(), hit = cache.get('list-' + game);
  if (hit) return out({ ok: true, items: JSON.parse(hit) });
  var rows = sheet().getDataRange().getValues(), items = [];
  for (var i = rows.length - 1; i > 0 && items.length < LIST; i--) {
    var r = rows[i];
    if (r[2] === game && r[5] === '顯示') items.push({ name: String(r[3]), text: String(r[4]), time: new Date(r[1]).getTime(), reply: String(r[6]) });
  }
  try { cache.put('list-' + game, JSON.stringify(items), 60); } catch (err) { /* 太大就不快取 */ }
  return out({ ok: true, items: items });
}

// 網址、信箱、電話（中間夾空白或橫線也算）
function blocked(t) {
  return /https?:|www\.|[a-z0-9-]+\.(com|net|org|tw|cc|io|me|ly|gg|xyz|top|shop|link|site|app)\b|\S+@\S+\.\S+/i.test(t) || /(?:\d[\s-]?){8,}/.test(t);
}
// 髒話：先拿掉正常的詞（樹幹、操作），再忽略空白和標點去比對，所以「機 掰」「f.u.c.k」也抓得到
function dirty(t, bad, fine) {
  t = t.toLowerCase();
  fine.forEach(function (w) { t = t.split(w).join('〇'); });
  var joined = t.replace(/[^\p{L}\p{N}]/gu, '');
  return bad.some(function (w) {
    if (!/^[a-z]+$/.test(w)) return joined.indexOf(w) >= 0;
    return new RegExp('(^|[^a-z])' + w.split('').join('+[^\\p{L}\\p{N}]*') + '+(s|y|ty|er|ers|ed|in|ing)?(?![a-z])', 'u').test(t);
  });
}
function words() {
  var book = SpreadsheetApp.getActiveSpreadsheet(), s = book.getSheetByName('髒話');
  if (!s) {
    s = book.insertSheet('髒話'); s.appendRow(['要藏的字', '正常的詞（不藏）']);
    for (var i = 0; i < Math.max(BAD.length, FINE.length); i++) s.appendRow([BAD[i] || '', FINE[i] || '']);
    s.setFrozenRows(1);
  }
  var rows = s.getDataRange().getValues().slice(1), col = function (n) { return rows.map(function (r) { return String(r[n]).normalize('NFKC').trim().toLowerCase(); }).filter(Boolean); };
  return { bad: col(0), fine: col(1) };
}
function clean(v, n) {
  return Array.from(String(v == null ? '' : v).normalize('NFKC').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\n{3,}/g, '\n\n').trim()).slice(0, n).join('');
}

function doPost(e) {
  var m;
  try { m = JSON.parse(e.postData.contents); } catch (err) { return no('看不懂這則留言'); }
  if (!m || GAMES.indexOf(m.game) < 0) return no('沒有這個遊戲');
  var text = clean(m.text, MAX + 1), name = clean(m.name, 12).replace(/\n/g, ' '), client = String(m.client || '').slice(0, 24);
  if (!text) return no('先寫點什麼吧。');
  if (Array.from(text).length > MAX) return no('太長了，最多 ' + MAX + ' 個字。');
  if (!/^[0-9a-f]{24}$/.test(client)) return no('看不懂這則留言');
  if (blocked(text) || blocked(name)) return no('不能貼網址、信箱或電話。');
  if (/慢慢蟲團隊|管理員|官方/.test(name)) return no('這個名字有人用了，換一個吧。');

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return no('太多人在留言，等一下再送。');
  try {
    var cache = CacheService.getScriptCache(), minute = 'all-' + Math.floor(Date.now() / 60000), n = Number(cache.get(minute) || 0);
    if (cache.get('wait-' + client)) return no('慢慢來，20 秒後再留下一則。');
    if (n >= 30) return no('太多人在留言，等一下再送。');
    var w = words(), hide = dirty(text, w.bad, w.fine) || dirty(name, w.bad, w.fine);
    var s = sheet(), now = new Date(), last = s.getLastRow();
    if (last > 1) {
      var from = Math.max(2, last - 49), near = s.getRange(from, 3, last - from + 1, 3).getValues();
      if (near.some(function (r) { return r[0] === m.game && String(r[2]) === text; })) return no('這句剛剛有人說過了。');
    }
    // 前面加 ' ：試算表會當純文字，玩家寫「=公式」也不會執行
    s.appendRow([Utilities.getUuid(), now, m.game, "'" + name, "'" + text, hide ? '藏' : '顯示', '', client]);
    cache.put('wait-' + client, '1', 20); cache.put(minute, String(n + 1), 120); cache.remove('list-' + m.game);
    if (hide) return out({ ok: true, hidden: true });
    return out({ ok: true, item: { name: name, text: text, time: now.getTime(), reply: '' } });
  } finally { lock.releaseLock(); }
}
