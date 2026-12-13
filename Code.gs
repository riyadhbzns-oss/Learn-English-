const ADMIN_KEY = 'CHANGE-ME-123';
// إذا كان عندك جدول نتائج قديم: ضع معرّفه هنا (الجزء بين /d/ و /edit في رابط الجدول)
const SHEET_ID = '';

function setup() {
  Logger.log('جدول النتائج: ' + book_().getUrl());
}

function doPost(e) {
  const d0 = JSON.parse(e.postData.contents || '{}');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const d = d0;
    const t = String(d.type || '');
    if (t === 'sync') {
      const sh = tab_('التقدم', ['المعرّف', 'الاسم', 'البيانات', 'آخر تحديث']);
      const uid = c_(d.uid), data = String(d.data || '').slice(0, 49000);
      const ids = sh.getRange(1, 1, Math.max(sh.getLastRow(), 1), 1).getValues().map(r => String(r[0]));
      const i = ids.indexOf(uid);
      const row = [uid, c_(d.name), data, new Date()];
      if (i > 0) sh.getRange(i + 1, 1, 1, 4).setValues([row]); else sh.appendRow(row);
      return out_({ ok: true });
    }
    if (t === 'config') {
      if (String(d.key || '') !== ADMIN_KEY) return out_({ ok: false, error: 'key' });
      PropertiesService.getScriptProperties().setProperty('CFG', JSON.stringify(d.cfg || {}).slice(0, 8500));
      return out_({ ok: true });
    }
    if (t === 'deluser') {
      if (String(d.key || '') !== ADMIN_KEY) return out_({ ok: false, error: 'key' });
      const id = String(d.uid || '');
      if (!id) return out_({ ok: false });
      const sh = results_(), v = sh.getDataRange().getValues();
      for (let r = v.length - 1; r >= 1; r--) {
        if (String(v[r][2]) === id && (d.mode === 'delete' || v[r][1] === 'attempt')) sh.deleteRow(r + 1);
      }
      if (d.mode === 'delete') {
        const ps = tab_('التقدم', ['المعرّف', 'الاسم', 'البيانات', 'آخر تحديث']), pv = ps.getDataRange().getValues();
        for (let r = pv.length - 1; r >= 1; r--) if (String(pv[r][0]) === id) ps.deleteRow(r + 1);
      }
      return out_({ ok: true });
    }
    if (t === 'msg' || t === 'unmsg') {
      if (String(d.key || '') !== ADMIN_KEY) return out_({ ok: false, error: 'key' });
      const sh = tab_('الرسائل', ['المعرّف', 'الرسالة', 'التاريخ', 'ts']), v = sh.getDataRange().getValues();
      for (let r = v.length - 1; r >= 1; r--) if (String(v[r][0]) === String(d.uid)) sh.deleteRow(r + 1);
      if (t === 'msg') sh.appendRow([c_(d.uid), c_(String(d.text || '').slice(0, 300)), new Date(), Number(d.at) || Date.now()]);
      return out_({ ok: true });
    }
    if (t === 'assign' || t === 'unassign') {
      if (String(d.key || '') !== ADMIN_KEY) return out_({ ok: false, error: 'key' });
      const sh = tab_('الواجبات', ['المعرّف', 'العنوان', 'المحتوى', 'العدد', 'الصعوبة', 'آخر موعد', 'نشط', 'أُنشئ']);
      if (t === 'assign') {
        sh.appendRow([c_(d.id), c_(d.title), c_(d.src), Number(d.n) || 10, c_(d.lv), c_(d.due), true, new Date()]);
      } else {
        const v = sh.getDataRange().getValues();
        for (let r = 1; r < v.length; r++) if (String(v[r][0]) === String(d.id)) sh.getRange(r + 1, 7).setValue(false);
      }
      return out_({ ok: true });
    }
    results_().appendRow([
      new Date(), c_(t), c_(d.uid), c_(String(d.name || '').slice(0, 60)),
      d.pct != null ? Number(d.pct) : '', d.correct != null ? Number(d.correct) : '', d.total != null ? Number(d.total) : '',
      c_(Array.isArray(d.modes) ? d.modes.join(',') : (d.mode || '')), c_(d.level), c_(d.group),
      d.secs != null ? Number(d.secs) : '', c_(Array.isArray(d.wrong) ? d.wrong.join(' | ') : ''), Number(d.at) || Date.now(),
      d.topics ? c_(JSON.stringify(d.topics)) : '', c_(d.assign), d.pub ? 1 : ''
    ]);
    return out_({ ok: true });
  } finally { lock.releaseLock(); }
}

function doGet(e) {
  const p = e.parameter || {};
  const a = p.action || 'list';
  if (a === 'config') {
    let cfg = {};
    try { cfg = JSON.parse(PropertiesService.getScriptProperties().getProperty('CFG') || '{}'); } catch (err) {}
    return out_({ ok: true, cfg: cfg });
  }
  if (a === 'msg') {
    const m = msgs_()[String(p.uid || '')];
    return out_({ ok: true, msg: m || null });
  }
  if (a === 'ver') return out_({ ok: true, ver: 3, sheet: book_().getName() });
  if (a === 'find') {
    const nm = norm_(p.name);
    if (nm.length < 2) return out_({ ok: true, items: [] });
    const v = tab_('التقدم', ['المعرّف', 'الاسم', 'البيانات', 'آخر تحديث']).getDataRange().getValues(), items = [];
    for (let r = 1; r < v.length; r++) {
      if (norm_(v[r][1]) !== nm || !v[r][0]) continue;
      let d = {}; try { d = JSON.parse(String(v[r][2]).replace(/^'/, '')); } catch (err) {}
      const n = Object.keys(d.k || {}).length, t = (d.h || []).length;
      if (!n && !t) continue;
      items.push({ code: String(v[r][0]), name: String(v[r][1]), n: n, t: t, g: d.gender || '', at: v[r][3] instanceof Date ? v[r][3].getTime() : 0 });
    }
    items.sort((x, y) => y.at - x.at);
    return out_({ ok: true, items: items.slice(0, 5) });
  }
  if (a === 'board') return out_(board_(String(p.uid || '')));
  if (a === 'assign') return out_({ ok: true, items: assigns_().filter(x => x.active) });
  if (a === 'restore') {
    const sh = tab_('التقدم', ['المعرّف', 'الاسم', 'البيانات', 'آخر تحديث']);
    const v = sh.getDataRange().getValues();
    for (let r = 1; r < v.length; r++) if (String(v[r][0]) === String(p.uid || '') && p.uid) return out_({ ok: true, name: v[r][1], data: v[r][2] });
    return out_({ ok: false });
  }
  if ((p.key || '') !== ADMIN_KEY) return out_({ ok: false, error: 'key' });
  return out_({ ok: true, rows: rows_(), assigns: assigns_(), msgs: msgs_(), url: book_().getUrl() });
}

function rows_() {
  const v = results_().getDataRange().getValues(); v.shift();
  return v.map(r => {
    let topics = null; try { topics = r[13] ? JSON.parse(String(r[13]).replace(/^'/, '')) : null; } catch (err) {}
    return {
      type: r[1], uid: r[2], name: r[3], pct: r[4], correct: r[5], total: r[6],
      modes: String(r[7]).split(',').filter(String), level: r[8], group: r[9], secs: r[10],
      wrong: String(r[11]).split(' | ').filter(String), at: Number(r[12]) || new Date(r[0]).getTime(),
      topics: topics, assign: r[14] || '', pub: r[15] ? 1 : 0
    };
  });
}

function msgs_() {
  const v = tab_('الرسائل', ['المعرّف', 'الرسالة', 'التاريخ', 'ts']).getDataRange().getValues(), o = {};
  for (let r = 1; r < v.length; r++) o[String(v[r][0])] = { text: String(v[r][1]).replace(/^'/, ''), at: Number(v[r][3]) || 0 };
  return o;
}

function assigns_() {
  const sh = tab_('الواجبات', ['المعرّف', 'العنوان', 'المحتوى', 'العدد', 'الصعوبة', 'آخر موعد', 'نشط', 'أُنشئ']);
  const v = sh.getDataRange().getValues(); v.shift();
  return v.map(r => ({ id: String(r[0]), title: r[1], src: r[2], n: r[3], lv: r[4], due: r[5] instanceof Date ? Utilities.formatDate(r[5], Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(r[5] || ''), active: r[6] === true || r[6] === 'TRUE' }))
    .filter(x => x.id).reverse();
}

function board_(uid) {
  const since = Date.now() - 7 * 864e5, pts = {}, names = {}, pub = {};
  rows_().forEach(r => {
    if (r.type === 'attempt' && r.at >= since) { pts[r.uid] = (pts[r.uid] || 0) + (Number(r.correct) || 0); names[r.uid] = r.name; if (r.pub) pub[r.uid] = 1; }
    if (r.type === 'pub') pub[r.uid] = r.pub ? 1 : 0;
  });
  const all = Object.keys(pts).sort((a, b) => pts[b] - pts[a]);
  const top = all.filter(u => pub[u]).slice(0, 20).map(u => ({ name: names[u], pts: pts[u], me: u === uid }));
  const rank = all.indexOf(uid);
  return { ok: true, top: top, me: rank >= 0 ? { rank: rank + 1, pts: pts[uid] } : null };
}

function norm_(v) { return String(v == null ? '' : v).replace(/^'/, '').trim().replace(/\s+/g, ' ').replace(/[أإآ]/g, 'ا').replace(/ة$/g, 'ه').replace(/ى/g, 'ي').toLowerCase(); }

function c_(v) { v = String(v == null ? '' : v).slice(0, 2000); return /^[=+\-@]/.test(v) ? "'" + v : v; }

function book_() {
  const p = PropertiesService.getScriptProperties();
  if (SHEET_ID) { try { const s0 = SpreadsheetApp.openById(SHEET_ID); p.setProperty('SID', SHEET_ID); return s0; } catch (err) {} }
  const id = p.getProperty('SID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (err) {} }
  const ss = SpreadsheetApp.create('نتائج تعلّم الإنجليزية');
  p.setProperty('SID', ss.getId());
  return ss;
}

function tab_(name, head) {
  const ss = book_();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(head); sh.setFrozenRows(1); }
  return sh;
}

function results_() {
  return tab_('النتائج', ['الوقت', 'النوع', 'المعرّف', 'الاسم', 'النسبة %', 'الصحيح', 'عدد الكلمات', 'أنواع الاختبار', 'المستوى', 'الكلمات', 'الثواني', 'الأخطاء', 'ts', 'تفاصيل', 'الواجب', 'يظهر في المتصدرين']);
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
