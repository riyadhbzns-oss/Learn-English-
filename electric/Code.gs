const ADMIN_KEY = 'CHANGE-ME-123';
// اختياري: لربط جدول موجود ضع معرّفه هنا (الجزء بين /d/ و /edit في رابط الجدول)
const SHEET_ID = '';

/* ورشة الكهربائي — خادم Google Apps Script */
const P_HEAD = ['المعرّف', 'الاسم', 'XP', 'المستوى', 'الاختبارات', 'مجموع النسب', 'أفضل نسبة', 'الأعطال', 'البناء', 'انضم', 'آخر نشاط', 'البيانات'];
const A_HEAD = ['التاريخ', 'المعرّف', 'الاسم', 'النوع', 'العنوان', 'الصحيح', 'العدد', 'النسبة', 'نجح', 'القياسات', 'الثواني', 'الأخطاء', 'ts', 'JSON'];

function setup() { Logger.log('جدول ورشة الكهربائي: ' + book_().getUrl()); }

function doGet(e) {
  const p = (e && e.parameter) || {}, a = String(p.action || '');
  if (a === 'config') return out_({ ok: true, cfg: getCfg_(0) });
  if (a === 'ver') return out_({ ok: true, ver: 1, sheet: book_().getName() });
  if (a === 'check') return out_({ ok: String(p.key || '') === ADMIN_KEY });
  if (a === 'restore') {
    const r = players_(true).find(x => x.id === String(p.uid || ''));
    return out_(r ? { ok: true, name: r.name, data: r.data } : { ok: false });
  }
  if (a === 'list') {
    if (String(p.key || '') !== ADMIN_KEY) return out_({ ok: false, error: 'key' });
    return out_({ ok: true, players: players_(false), sheet: book_().getUrl() });
  }
  if (a === 'attempts') {
    if (String(p.key || '') !== ADMIN_KEY) return out_({ ok: false, error: 'key' });
    const id = String(p.uid || ''), v = tab_('النتائج', A_HEAD).getDataRange().getValues(), items = [];
    for (let r = 1; r < v.length; r++) if (String(v[r][1]) === id) { try { items.push(JSON.parse(v[r][13])); } catch (x) {} }
    return out_({ ok: true, items: items.slice(-200) });
  }
  return out_({ ok: false, error: 'action' });
}

function doPost(e) {
  const d = JSON.parse((e.postData && e.postData.contents) || '{}');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const t = String(d.type || '');
    if (t === 'sync') {
      const sh = tab_('المتعلمون', P_HEAD), uid = c_(d.uid);
      if (!uid) return out_({ ok: false });
      const ids = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues().map(r => String(r[0]));
      const i = ids.indexOf(uid);
      const row = [uid, c_(d.name), +d.xp || 0, c_(d.level), +d.count || 0, +d.sum || 0, +d.best || 0, +d.faults || 0, +d.builds || 0,
        d.joined ? new Date(+d.joined) : new Date(), new Date(), String(d.data || '').slice(0, 49000)];
      if (i > 0) { row[9] = sh.getRange(i + 1, 10).getValue() || row[9]; sh.getRange(i + 1, 1, 1, 12).setValues([row]); } else sh.appendRow(row);
      return out_({ ok: true });
    }
    if (t === 'attempt') {
      const a = d.a || {};
      tab_('النتائج', A_HEAD).appendRow([new Date(), c_(d.uid), c_(d.name), c_(a.type), c_(a.title), a.correct == null ? '' : +a.correct, a.total == null ? '' : +a.total,
        a.pct == null ? '' : +a.pct, a.ok == null ? '' : !!a.ok, a.meas == null ? '' : +a.meas, a.sec == null ? '' : +a.sec,
        c_((a.wrong || []).join(' | ')), +a.at || Date.now(), JSON.stringify(a).slice(0, 40000)]);
      return out_({ ok: true });
    }
    if (t === 'config') {
      if (String(d.key || '') !== ADMIN_KEY) return out_({ ok: false, error: 'key' });
      setCfg_(1, getCfgRaw_(0));
      setCfg_(0, JSON.stringify(d.cfg || {}));
      return out_({ ok: true });
    }
    if (t === 'undo') {
      if (String(d.key || '') !== ADMIN_KEY) return out_({ ok: false, error: 'key' });
      const prev = getCfgRaw_(1);
      if (!prev) return out_({ ok: false, error: 'none' });
      setCfg_(1, getCfgRaw_(0));
      setCfg_(0, prev);
      return out_({ ok: true });
    }
    if (t === 'deluser') {
      if (String(d.key || '') !== ADMIN_KEY) return out_({ ok: false, error: 'key' });
      const id = String(d.uid || '');
      [['المتعلمون', P_HEAD, 0], ['النتائج', A_HEAD, 1]].forEach(([n, h, col]) => {
        const sh = tab_(n, h), v = sh.getDataRange().getValues();
        for (let r = v.length - 1; r >= 1; r--) if (String(v[r][col]) === id) sh.deleteRow(r + 1);
      });
      return out_({ ok: true });
    }
    return out_({ ok: false, error: 'type' });
  } finally { lock.releaseLock(); }
}

function players_(withData) {
  const v = tab_('المتعلمون', P_HEAD).getDataRange().getValues(), out = [];
  for (let r = 1; r < v.length; r++) {
    const x = v[r];
    if (!x[0]) continue;
    const o = { id: String(x[0]), name: String(x[1]).replace(/^'/, ''), xp: +x[2] || 0, level: String(x[3]), count: +x[4] || 0, sum: +x[5] || 0, best: +x[6] || 0,
      faults: +x[7] || 0, builds: +x[8] || 0, joined: x[9] ? new Date(x[9]).getTime() : 0, last: x[10] ? new Date(x[10]).getTime() : 0 };
    if (withData) o.data = String(x[11] || '');
    out.push(o);
  }
  return out;
}

/* الإعدادات تُحفظ في تبويب «الإعدادات»: الصف 1 الحالية، الصف 2 السابقة (للتراجع)، مقسّمة على خلايا */
function getCfgRaw_(row) {
  const sh = tab_('الإعدادات', ['']);
  if (sh.getLastRow() < row + 1 || sh.getLastColumn() < 1) return '';
  return sh.getRange(row + 1, 1, 1, sh.getLastColumn()).getValues()[0].join('');
}
function getCfg_(row) { try { return JSON.parse(getCfgRaw_(row) || '{}'); } catch (x) { return {}; } }
function setCfg_(row, str) {
  const sh = tab_('الإعدادات', ['']), parts = [];
  str = String(str || '');
  for (let i = 0; i < str.length; i += 40000) parts.push(str.slice(i, i + 40000));
  const w = Math.max(sh.getLastColumn(), parts.length, 1);
  const vals = []; for (let i = 0; i < w; i++) vals.push(parts[i] || '');
  sh.getRange(row + 1, 1, 1, w).setNumberFormat('@').setValues([vals]);
}

function c_(v) { v = String(v == null ? '' : v).slice(0, 2000); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function book_() {
  const props = PropertiesService.getScriptProperties();
  if (SHEET_ID) return SpreadsheetApp.openById(SHEET_ID);
  let id = props.getProperty('SID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (x) {} }
  const ss = SpreadsheetApp.create('ورشة الكهربائي — النتائج');
  props.setProperty('SID', ss.getId());
  return ss;
}
function tab_(name, head) {
  const ss = book_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    if (head.length > 1) { sh.appendRow(head); sh.setFrozenRows(1); sh.getRange(1, 1, 1, head.length).setFontWeight('bold'); }
  }
  return sh;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
