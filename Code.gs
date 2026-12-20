const ADMIN_KEY = 'CHANGE-ME-123';
// إذا كان عندك جدول نتائج قديم: ضع معرّفه هنا (الجزء بين /d/ و /edit في رابط الجدول)
const SHEET_ID = '';

// استرجاع البيانات القديمة: شغّل هذه الدالة مرة واحدة من المحرر (اختر linkOldData ثم Run)
// تبحث عن كل جداول «نتائج تعلّم الإنجليزية» في Drive، تختار أكبرها، وتدمج فيه بيانات الجداول الأخرى بدون تكرار
function linkOldData() {
  const files = DriveApp.getFilesByName('نتائج تعلّم الإنجليزية'), books = [];
  while (files.hasNext()) {
    const f = files.next();
    if (f.isTrashed && f.isTrashed()) continue;
    try {
      const ss = SpreadsheetApp.openById(f.getId()), r = ss.getSheetByName('النتائج'), p = ss.getSheetByName('التقدم');
      books.push({ ss: ss, id: f.getId(), n: (r ? r.getLastRow() - 1 : 0) + (p ? p.getLastRow() - 1 : 0) });
    } catch (err) {}
  }
  if (!books.length) { Logger.log('لم أجد أي جدول باسم نتائج تعلّم الإنجليزية'); return; }
  books.sort((a, b) => b.n - a.n);
  const main = books[0];
  PropertiesService.getScriptProperties().setProperty('SID', main.id); BOOK_ = null;
  let added = 0, prog = 0;
  const rm = results_();
  const seen = {};
  rm.getDataRange().getValues().forEach(r => seen[r[2] + '|' + r[1] + '|' + r[12]] = 1);
  const pm = tab_('التقدم', ['المعرّف', 'الاسم', 'البيانات', 'آخر تحديث']), pv = pm.getDataRange().getValues(), pidx = {};
  pv.forEach((r, i) => { if (i) pidx[String(r[0])] = i; });
  books.slice(1).forEach(b => {
    const r = b.ss.getSheetByName('النتائج');
    if (r) r.getDataRange().getValues().slice(1).forEach(row => {
      const k = row[2] + '|' + row[1] + '|' + row[12];
      if (!seen[k]) { seen[k] = 1; rm.appendRow(row); added++; }
    });
    const p = b.ss.getSheetByName('التقدم');
    if (p) p.getDataRange().getValues().slice(1).forEach(row => {
      const id = String(row[0]); if (!id) return;
      if (pidx[id] == null) { pm.appendRow(row); pidx[id] = pm.getLastRow() - 1; prog++; }
      else {
        const cur = pm.getRange(pidx[id] + 1, 1, 1, 4).getValues()[0];
        const tm = v => (v && v.getTime) ? v.getTime() : 0;
        if (tm(row[3]) > tm(cur[3])) { pm.getRange(pidx[id] + 1, 1, 1, 4).setValues([row]); prog++; }
      }
    });
  });
  CacheService.getScriptCache().removeAll(['board', 'cfg']);
  Logger.log('تم الربط بالجدول: ' + main.ss.getUrl());
  Logger.log('عدد الجداول التي وُجدت: ' + books.length + ' | نتائج مدموجة: ' + added + ' | تقدّم مدموج: ' + prog);
}

function content_() {
  const v = tab_('المحتوى', ['المعرّف', 'النوع', 'البيانات', 'مخفي', 'التاريخ']).getDataRange().getValues(), out = [];
  for (let r = 1; r < v.length; r++) { let d = {}; try { d = JSON.parse(String(v[r][2]).replace(/^'/, '')); } catch (err) {} out.push({ id: Number(v[r][0]), t: String(v[r][1]), d: d, h: v[r][3] ? 1 : 0 }); }
  return out.sort((a, b) => a.id - b.id);
}

// نسخة احتياطية في Drive (تحتفظ بآخر 8 نسخ)
function backup_() {
  const name = 'نسخ احتياطية - تعلّم الإنجليزية';
  const it = DriveApp.getFoldersByName(name), folder = it.hasNext() ? it.next() : DriveApp.createFolder(name);
  const src = DriveApp.getFileById(book_().getId());
  const copy = src.makeCopy('نسخة ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm'), folder);
  const files = [], fi = folder.getFiles(); while (fi.hasNext()) files.push(fi.next());
  files.sort((a, b) => b.getDateCreated() - a.getDateCreated()).slice(8).forEach(f => f.setTrashed(true));
  return copy.getUrl();
}

// أرشفة النتائج الأقدم من سنة إلى جدول منفصل (يُبقي الجدول الأساسي سريعاً)
function archiveOld_() {
  const sh = results_(), v = sh.getDataRange().getValues(), cut = Date.now() - 365 * 864e5, old = [], keep = [v[0]];
  for (let r = 1; r < v.length; r++) (v[r][1] !== 'pub' && (Number(v[r][12]) || new Date(v[r][0]).getTime()) < cut ? old : keep).push(v[r]);
  if (!old.length) return 0;
  const name = 'أرشيف نتائج تعلّم الإنجليزية', it = DriveApp.getFilesByName(name);
  const ar = it.hasNext() ? SpreadsheetApp.open(it.next()) : SpreadsheetApp.create(name), as = ar.getSheets()[0];
  if (as.getLastRow() === 0) as.appendRow(v[0]);
  const w = Math.max.apply(null, old.map(r => r.length));
  as.getRange(as.getLastRow() + 1, 1, old.length, w).setValues(old.map(r => r.concat(Array(w - r.length).fill(''))));
  const kw = Math.max.apply(null, keep.map(r => r.length));
  sh.clearContents(); sh.getRange(1, 1, keep.length, kw).setValues(keep.map(r => r.concat(Array(kw - r.length).fill(''))));
  addBalances_(old);
  CacheService.getScriptCache().remove('board');
  return old.length;
}

// تعمل تلقائياً كل أسبوع بعد تشغيل setupBackup مرة واحدة
function weeklyBackup() {
  backup_();
  if (new Date().getMonth() === 0 && new Date().getDate() <= 7) archiveOld_();
}

// شغّلها مرة واحدة من المحرر لتفعيل النسخ الاحتياطي الأسبوعي
function setupBackup() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'weeklyBackup').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('weeklyBackup').timeBased().everyWeeks(1).onWeekDay(ScriptApp.WeekDay.FRIDAY).atHour(3).create();
  Logger.log('تم تفعيل النسخ الاحتياطي الأسبوعي (كل جمعة 3 فجراً). أول نسخة: ' + backup_());
}

function setup() {
  Logger.log('جدول النتائج: ' + book_().getUrl());
}

// حماية كلمة المرور: بعد 10 محاولات خاطئة خلال 10 دقائق تُقفل أوامر المسؤول 10 دقائق
function keyOk_(k) {
  const cache = CacheService.getScriptCache(), bad = Number(cache.get('badkey') || 0);
  if (bad >= 10) return false;
  if (String(k || '') === ADMIN_KEY) return true;
  cache.put('badkey', String(bad + 1), 600);
  Utilities.sleep(1200);
  return false;
}

function doPost(e) {
  let d0 = {};
  try { d0 = JSON.parse((e.postData && e.postData.contents) || '{}'); } catch (err) { return out_({ ok: false }); }
  const t0 = String(d0.type || '');
  // تسجيل النتائج لا يحتاج قفلاً (appendRow آمن مع التزامن) فيبقى سريعاً مع كثرة المستخدمين
  const needLock = ['sync', 'config', 'deluser', 'msg', 'unmsg', 'assign', 'unassign'].indexOf(t0) >= 0;
  const lock = LockService.getScriptLock();
  if (needLock && !lock.tryLock(20000)) return out_({ ok: false, error: 'busy' });
  try {
    const d = d0;
    const t = t0;
    if (t === 'sync') {
      const sh = tab_('التقدم', ['المعرّف', 'الاسم', 'البيانات', 'آخر تحديث']);
      const uid = c_(d.uid), data = String(d.data || '').slice(0, 49000);
      const i = findRow_(sh, uid);
      const row = [uid, c_(d.name), data, new Date()];
      if (i > 1) sh.getRange(i, 1, 1, 4).setValues([row]); else sh.appendRow(row);
      return out_({ ok: true });
    }
    if (t === 'config') {
      if (!keyOk_(d.key)) return out_({ ok: false, error: 'key' });
      const cj = JSON.stringify(d.cfg || {});
      if (cj.length > 8500) return out_({ ok: false, error: 'big' });
      PropertiesService.getScriptProperties().setProperty('CFG', cj);
      CacheService.getScriptCache().remove('cfg');
      return out_({ ok: true });
    }
    if (t === 'deluser') {
      if (!keyOk_(d.key)) return out_({ ok: false, error: 'key' });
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
      const bs = balances_(), bv = bs.getDataRange().getValues();
      for (let r = bv.length - 1; r >= 1; r--) if (String(bv[r][0]) === id) { if (d.mode === 'delete') bs.deleteRow(r + 1); else bs.getRange(r + 1, 3).setValue(0); }
      CacheService.getScriptCache().remove('board');
      return out_({ ok: true });
    }
    if (t === 'msg' || t === 'unmsg') {
      if (!keyOk_(d.key)) return out_({ ok: false, error: 'key' });
      const sh = tab_('الرسائل', ['المعرّف', 'الرسالة', 'التاريخ', 'ts']), v = sh.getDataRange().getValues();
      for (let r = v.length - 1; r >= 1; r--) if (String(v[r][0]) === String(d.uid)) sh.deleteRow(r + 1);
      if (t === 'msg') sh.appendRow([c_(d.uid), c_(String(d.text || '').slice(0, 300)), new Date(), Number(d.at) || Date.now()]);
      return out_({ ok: true });
    }
    if (t === 'content') {
      if (!keyOk_(d.key)) return out_({ ok: false, error: 'key' });
      const sh = tab_('المحتوى', ['المعرّف', 'النوع', 'البيانات', 'مخفي', 'التاريخ']), v = sh.getDataRange().getValues();
      const data = JSON.stringify(d.d || {}).slice(0, 20000);
      if (d.op === 'add') {
        if (['word', 'sent', 'story'].indexOf(d.t) < 0) return out_({ ok: false });
        let mx = 0; for (let r = 1; r < v.length; r++) mx = Math.max(mx, Number(v[r][0]) || 0);
        sh.appendRow([mx + 1, d.t, data, 0, new Date()]);
      } else {
        for (let r = 1; r < v.length; r++) if (Number(v[r][0]) === Number(d.id)) {
          if (d.op === 'edit') sh.getRange(r + 1, 3).setValue(data);
          if (d.op === 'hide') sh.getRange(r + 1, 4).setValue(d.h ? 1 : 0);
        }
      }
      CacheService.getScriptCache().remove('content');
      return out_({ ok: true, items: content_() });
    }
    if (t === 'backup') {
      if (!keyOk_(d.key)) return out_({ ok: false, error: 'key' });
      return out_({ ok: true, url: backup_() });
    }
    if (t === 'assign' || t === 'unassign') {
      if (!keyOk_(d.key)) return out_({ ok: false, error: 'key' });
      const sh = tab_('الواجبات', ['المعرّف', 'العنوان', 'المحتوى', 'العدد', 'الصعوبة', 'آخر موعد', 'نشط', 'أُنشئ']);
      if (t === 'assign') {
        sh.appendRow([c_(d.id), c_(d.title), c_(d.src), Number(d.n) || 10, c_(d.lv), c_(d.due), true, new Date()]);
      } else {
        const v = sh.getDataRange().getValues();
        for (let r = 1; r < v.length; r++) if (String(v[r][0]) === String(d.id)) sh.getRange(r + 1, 7).setValue(false);
      }
      return out_({ ok: true });
    }
    if (t === 'inv') {
      // دعوة تحدٍّ داخل التطبيق: تظهر للمستلم عند فتح التطبيق
      const to = String(d.to || '').slice(0, 60), from = String(d.from || '').slice(0, 60), o = JSON.stringify(d.o || {});
      if (norm_(to).length < 2 || !from || o.length > 3000) return out_({ ok: false });
      const ck = CacheService.getScriptCache(), dk = 'i:' + String(d.uid || '').slice(0, 40) + ':' + Number(d.at);
      if (ck.get(dk)) return out_({ ok: true, dup: 1 });
      ck.put(dk, '1', 21600);
      tab_('الدعوات', ['المعرّف', 'من', 'إلى', 'التحدي', 'التاريخ', 'ts']).appendRow([Utilities.getUuid().slice(0, 12), c_(from), c_(to), c_(o), new Date(), Number(d.at) || Date.now()]);
      ck.remove('inv');
      return out_({ ok: true });
    }
    if (['attempt', 'join', 'pub', 'game'].indexOf(t) < 0 || !d.uid) return out_({ ok: false });
    if (t === 'game') {
      const gc = Number(d.c), gp = Number(d.pts);
      if (!(gc >= 0 && gc <= 5000) || !(gp >= 0 && gp <= 60)) return out_({ ok: false });
      const ck = CacheService.getScriptCache(), dk = 'g:' + String(d.uid).slice(0, 40) + ':' + Number(d.at);
      if (ck.get(dk)) return out_({ ok: true, dup: 1 });
      ck.put(dk, '1', 21600);
      append_(dk, [new Date(), 'game', c_(d.uid), c_(String(d.name || '').slice(0, 60)), '', gp, '', c_(d.g), c_(d.lv), Number(d.wk) || '',
        Number(d.secs) || '', '', Number(d.at) || Date.now(), JSON.stringify({ c: gc, tour: d.tour ? 1 : 0 }), '', 1, c_(String(d.nick || '').slice(0, 20))]);
      return out_({ ok: true });
    }
    if (d.pct != null && !(Number(d.pct) >= 0 && Number(d.pct) <= 100)) return out_({ ok: false });
    if (d.total != null && !(Number(d.total) >= 0 && Number(d.total) <= 200)) return out_({ ok: false });
    if (d.correct != null && !(Number(d.correct) >= 0 && Number(d.correct) <= Number(d.total || 200))) return out_({ ok: false });
    let ak = '';
    if (t === 'attempt' && d.at) {
      const ck = CacheService.getScriptCache(), dk = ak = 'a:' + String(d.uid).slice(0, 40) + ':' + Number(d.at);
      if (ck.get(dk)) return out_({ ok: true, dup: 1 });
      ck.put(dk, '1', 21600);
    }
    append_(ak, [
      new Date(), c_(t), c_(d.uid), c_(String(d.name || '').slice(0, 60)),
      d.pct != null ? Number(d.pct) : '', d.correct != null ? Number(d.correct) : '', d.total != null ? Number(d.total) : '',
      c_(Array.isArray(d.modes) ? d.modes.join(',') : (d.mode || '')), c_(d.level), c_(d.group),
      d.secs != null ? Number(d.secs) : '', c_(Array.isArray(d.wrong) ? d.wrong.join(' | ') : ''), Number(d.at) || Date.now(),
      d.topics ? c_(JSON.stringify(d.topics)) : '', c_(d.assign), d.pub ? 1 : '', c_(String(d.nick || '').slice(0, 20))
    ]);
    if (t === 'pub') CacheService.getScriptCache().remove('board');
    return out_({ ok: true });
  } finally { if (needLock) lock.releaseLock(); }
}

function doGet(e) {
  const p = e.parameter || {};
  const a = p.action || 'list';
  if (a === 'config') {
    const cc = CacheService.getScriptCache().get('cfg');
    if (cc) return ContentService.createTextOutput(cc).setMimeType(ContentService.MimeType.JSON);
    let cfg = {};
    try { cfg = JSON.parse(PropertiesService.getScriptProperties().getProperty('CFG') || '{}'); } catch (err) {}
    const body = JSON.stringify({ ok: true, cfg: cfg });
    try { CacheService.getScriptCache().put('cfg', body, 300); } catch (err) {}
    return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
  }
  if (a === 'msg') {
    const m = msgs_()[String(p.uid || '')];
    return out_({ ok: true, msg: m || null });
  }
  if (a === 'ver') return out_({ ok: true, ver: 5, sheet: book_().getName() });
  if (a === 'inv') return out_({ ok: true, inv: invites_(String(p.name || '')) });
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
  if (a === 'content') {
    const cc = CacheService.getScriptCache().get('content');
    if (cc) return ContentService.createTextOutput(cc).setMimeType(ContentService.MimeType.JSON);
    const body = JSON.stringify({ ok: true, items: content_() });
    try { CacheService.getScriptCache().put('content', body, 300); } catch (err) {}
    return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
  }
  if (a === 'board') return out_(board_(String(p.uid || ''), Number(p.wk) || 0));
  if (a === 'assign') return out_({ ok: true, items: assigns_().filter(x => x.active) });
  if (a === 'restore') {
    const sh = tab_('التقدم', ['المعرّف', 'الاسم', 'البيانات', 'آخر تحديث']);
    const i = findRow_(sh, String(p.uid || ''));
    if (i > 1) { const v = sh.getRange(i, 1, 1, 3).getValues()[0]; return out_({ ok: true, name: v[1], data: v[2] }); }
    return out_({ ok: false });
  }
  if (!keyOk_(p.key)) return out_({ ok: false, error: 'key' });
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
      topics: topics, assign: r[14] || '', pub: r[15] ? 1 : 0, nick: r.length > 16 ? String(r[16] || '').replace(/^'/, '') : ''
    };
  });
}

function invites_(name) {
  const nm = norm_(name);
  if (nm.length < 2) return [];
  const cache = CacheService.getScriptCache();
  let L = null;
  try { L = JSON.parse(cache.get('inv') || 'null'); } catch (err) {}
  if (!L) {
    const v = tab_('الدعوات', ['المعرّف', 'من', 'إلى', 'التحدي', 'التاريخ', 'ts']).getDataRange().getValues(), old = Date.now() - 7 * 864e5;
    L = [];
    for (let r = v.length - 1; r >= 1 && L.length < 300; r--) {
      const at = Number(v[r][5]) || 0;
      if (at < old) continue;
      let o = null; try { o = JSON.parse(String(v[r][3]).replace(/^'/, '')); } catch (err) {}
      if (o) L.push({ id: String(v[r][0]), from: String(v[r][1]).replace(/^'/, ''), to: norm_(v[r][2]), o: o, at: at });
    }
    try { cache.put('inv', JSON.stringify(L), 60); } catch (err) {}
  }
  return L.filter(x => x.to === nm).slice(0, 10).map(x => ({ id: x.id, from: x.from, o: x.o, at: x.at }));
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

function board_(uid, wk) {
  const cache = CacheService.getScriptCache();
  let B = null;
  try { B = JSON.parse(cache.get('board') || 'null'); } catch (err) {}
  if (!B) { B = boardAll_(); try { cache.put('board', JSON.stringify(B), 90); } catch (err) {} }
  const all = B.all, top = all.slice(0, 50).map(x => ({ name: x.n, pts: x.p, t: x.t, g: x.g, me: x.u === uid }));
  let rank = -1; for (let i = 0; i < all.length; i++) if (all[i].u === uid) { rank = i; break; }
  const T = (B.tour[String(wk)] || []);
  const tour = T.slice(0, 20).map(x => ({ name: x.n, c: x.c, me: x.u === uid }));
  let trank = -1; for (let i = 0; i < T.length; i++) if (T[i].u === uid) { trank = i; break; }
  return { ok: true, total: 1, top: top, me: rank >= 0 ? { rank: rank + 1, pts: all[rank].p, t: all[rank].t, g: all[rank].g } : null,
    tour: tour, tme: trank >= 0 ? { rank: trank + 1, c: T[trank].c } : null };
}

function boardAll_() {
  // الترتيب العام منذ البداية (بدون حدّ 7 أيام): نقاط النتائج الحالية + الأرصدة المؤرشفة
  const tp = {}, gp = {}, names = {}, tour = {}, nk = {}, bal = balances_().getDataRange().getValues();
  for (let i = 1; i < bal.length; i++) {
    const u = bal[i][0]; if (!u) continue;
    tp[u] = (tp[u] || 0) + (Number(bal[i][2]) || 0); gp[u] = (gp[u] || 0) + (Number(bal[i][3]) || 0); names[u] = String(bal[i][1]);
  }
  rows_().forEach(r => {
    if (!r.uid) return;
    if (r.type === 'pub') { if (r.nick) nk[r.uid] = r.nick === '-' ? '' : r.nick; return; }
    if (r.type === 'attempt') { tp[r.uid] = (tp[r.uid] || 0) + (Number(r.correct) || 0); names[r.uid] = r.name; }
    if (r.type === 'game') {
      gp[r.uid] = (gp[r.uid] || 0) + (Number(r.correct) || 0); names[r.uid] = r.name;
      const tt = r.topics || {};
      if (tt.tour && r.group) { const w = String(r.group), T = tour[w] || (tour[w] = {}); if (!T[r.uid] || tt.c > T[r.uid].c) T[r.uid] = { u: r.uid, n: r.name, c: Number(tt.c) || 0 }; }
    }
  });
  Object.keys(nk).forEach(u => { if (names[u] && nk[u]) names[u] = nk[u]; });
  Object.keys(tour).forEach(w => Object.keys(tour[w]).forEach(u => { if (nk[u]) tour[w][u].n = nk[u]; }));
  const ids = Object.keys(names);
  const all = ids.map(u => ({ u: u, n: names[u], t: tp[u] || 0, g: gp[u] || 0, p: (tp[u] || 0) + (gp[u] || 0) })).sort((a, b) => b.p - a.p).slice(0, 2000);
  const tourOut = {};
  Object.keys(tour).forEach(w => { tourOut[w] = Object.keys(tour[w]).map(k => tour[w][k]).sort((a, b) => b.c - a.c).slice(0, 200); });
  return { all: all, tour: tourOut };
}

// نقاط النتائج التي نُقلت إلى الأرشيف، حتى لا تنقص من لوحة المتصدرين
function balances_() { return tab_('أرصدة المتصدرين', ['المعرّف', 'الاسم', 'نقاط الاختبارات', 'نقاط الألعاب']); }

function addBalances_(rows) {
  const sh = balances_(), v = sh.getDataRange().getValues(), idx = {};
  for (let i = 1; i < v.length; i++) idx[String(v[i][0])] = i;
  rows.forEach(r => {
    const u = String(r[2] || ''), g = r[1] === 'game';
    if (!u || (!g && r[1] !== 'attempt')) return;
    if (idx[u] == null) { idx[u] = v.length; v.push([r[2], r[3], 0, 0]); }
    const b = v[idx[u]]; b[1] = r[3]; b[g ? 3 : 2] = (Number(b[g ? 3 : 2]) || 0) + (Number(r[5]) || 0);
  });
  if (v.length > 1) sh.getRange(1, 1, v.length, 4).setValues(v.map(x => x.slice(0, 4)));
}

// إذا فشل الحفظ في الجدول يُلغى قفل منع التكرار حتى تُقبل إعادة الإرسال
function append_(dk, row) {
  try { results_().appendRow(row); } catch (err) { if (dk) CacheService.getScriptCache().remove(dk); throw err; }
}

function norm_(v) { return String(v == null ? '' : v).replace(/^'/, '').trim().replace(/\s+/g, ' ').replace(/[أإآ]/g, 'ا').replace(/ة$/g, 'ه').replace(/ى/g, 'ي').toLowerCase(); }

function c_(v) { v = String(v == null ? '' : v).slice(0, 2000); return /^[=+\-@]/.test(v) ? "'" + v : v; }

// يُفتح الجدول مرة واحدة في كل طلب (فتحه وكتابة الإعداد في كل مرة كان يبطّئ الخادم)
let BOOK_ = null;
function book_() {
  if (BOOK_) return BOOK_;
  BOOK_ = book0_();
  return BOOK_;
}
// يبحث عن صف المستخدم مباشرة بدل قراءة الجدول كله
function findRow_(sh, id) {
  id = String(id || '');
  if (!id) return -1;
  const n = Math.max(sh.getLastRow(), 1);
  try {
    const c = sh.getRange(1, 1, n, 1).createTextFinder(id).matchCase(true).matchEntireCell(true).findNext();
    return c ? c.getRow() : -1;
  } catch (err) {}
  const ids = sh.getRange(1, 1, n, 1).getValues();
  for (let i = 1; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 1;
  return -1;
}
function book0_() {
  const p = PropertiesService.getScriptProperties();
  if (SHEET_ID) { try { const s0 = SpreadsheetApp.openById(SHEET_ID); if (p.getProperty('SID') !== SHEET_ID) p.setProperty('SID', SHEET_ID); return s0; } catch (err) {} }
  const id = p.getProperty('SID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (err) {} }
  // مشروع جديد؟ ابحث تلقائياً عن جدول النتائج القديم في Drive بدل إنشاء جدول فارغ
  try {
    const it = DriveApp.getFilesByName('نتائج تعلّم الإنجليزية'); let best = null, bn = -1;
    while (it.hasNext()) {
      const f = it.next(); if (f.isTrashed && f.isTrashed()) continue;
      try { const s1 = SpreadsheetApp.openById(f.getId()), r1 = s1.getSheetByName('النتائج'), n = r1 ? r1.getLastRow() : 0; if (n > bn) { bn = n; best = s1; } } catch (err) {}
    }
    if (best) { p.setProperty('SID', best.getId()); return best; }
  } catch (err) {}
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
