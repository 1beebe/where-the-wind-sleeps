/* ===== quiet play notes and a place to leave a word ===== */
const NOTE_MILESTONES = [1, 5, 15, 40, 80, 142];
const windDevice = () => isTouch ? 'mobile' : 'desktop';
const windNoTrack = () => { try { return localStorage.getItem('wind_notrack') === '1'; } catch { return false; } };
{
  const q = QS.get('notrack');
  try {
    if (q === '1') localStorage.setItem('wind_notrack', '1');
    if (q === '0') localStorage.removeItem('wind_notrack');
  } catch { }
}
const windSid = (() => {
  try {
    const had = sessionStorage.getItem('wind_sid');
    if (had) return had;
    const id = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()) + Math.random().toString(16).slice(2);
    sessionStorage.setItem('wind_sid', id); return id;
  } catch { return (crypto.randomUUID && crypto.randomUUID()) || 'anon'; }
})();
const windRef = () => { try { return document.referrer ? new URL(document.referrer).hostname : ''; } catch { return ''; } };
function windSend(path, payload, beacon) {
  const body = JSON.stringify(payload);
  try {
    if (beacon && navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon(path, blob)) return Promise.resolve(true);
    }
  } catch { }
  try { return fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).then(r => r.ok).catch(() => false); }
  catch { return Promise.resolve(false); }
}
function track(event, meta) {
  if (windNoTrack()) return;
  const payload = {
    session_id: windSid, event, device: windDevice(),
    ref: event === 'page_load' ? windRef() : '',
    utm_source: event === 'page_load' ? (QS.get('utm_source') || '') : '',
    utm_campaign: event === 'page_load' ? (QS.get('utm_campaign') || '') : '',
    meta: meta || {}
  };
  windSend('/api/event', payload, true);
}
const litSeen = new Set();
function noteLights() {
  const n = S.seeds.size;
  for (const m of NOTE_MILESTONES) if (n >= m && !litSeen.has(m)) { litSeen.add(m); track('light_milestone', { lights: m }); }
}
function markLightsSeen() { const n = S.seeds.size; for (const m of NOTE_MILESTONES) if (n >= m) litSeen.add(m); }
function showEndNote(v) { const b = $('endNote'); if (b) b.hidden = !v; }
function openNote() {
  if (/title|loading/.test(document.body.className)) return;
  pause(true); showTab(false);
  const form = $('noteForm'); if (form) { form.hidden = false; $('noteMsg')?.focus({ preventScroll: true }); form.scrollIntoView({ block: 'nearest' }); }
}
{
  const form = $('noteForm'), openB = $('noteOpen'), endB = $('endNote'), sendB = $('noteSend'), thanks = $('noteThanks'), msg = $('noteMsg'), who = $('noteWho');
  let mood = '';
  if (openB) openB.onclick = () => { form.hidden = !form.hidden; if (!form.hidden) msg.focus({ preventScroll: true }); };
  if (endB) endB.onclick = () => openNote();
  form?.querySelectorAll('[data-mood]').forEach(btn => {
    btn.onclick = () => {
      mood = mood === btn.dataset.mood ? '' : btn.dataset.mood;
      form.querySelectorAll('[data-mood]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mood === mood));
    };
  });
  if (sendB) sendB.onclick = async () => {
    const message = (msg.value || '').trim();
    if (!message) { msg.focus(); return; }
    sendB.disabled = true;
    const ok = await windSend('/api/feedback', {
      session_id: windSid, device: windDevice(), stage: S.stage, lights: S.seeds.size,
      mood, message, contact: (who.value || '').trim()
    }, false);
    sendB.disabled = false;
    if (!ok) { thanks.hidden = false; thanks.textContent = 'The note did not save. Try once more in a moment.'; return; }
    track('feedback_submit', { stage: S.stage, lights: S.seeds.size, mood });
    msg.value = ''; who.value = ''; mood = '';
    form.querySelectorAll('[data-mood]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    thanks.hidden = false; thanks.textContent = 'Thank you — your note was saved.';
  };
}
track('page_load', { device: windDevice() });
