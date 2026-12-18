import { groups, days, builtins, initialState, isState, uid, localDate, weekDates, toKg, fromKg, round, volume, newSet, newDraft } from './data.js';
import { icon } from './icons.js';
import { createScreens } from './screens.js';

const KEY = 'dummibell.workspace.v1';
const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
let storageIssue = false;
let unreadableData = null;
let recoveryData = null;
let state;
try {
  recoveryData = localStorage.getItem(KEY + '.recovery');
  const saved = localStorage.getItem(KEY);
  if (saved !== null) {
    unreadableData = saved;
    const parsed = JSON.parse(saved);
    if (isState(parsed)) { state = parsed; unreadableData = null; }
    else { state = initialState(); storageIssue = true; }
  } else state = initialState();
} catch { state = initialState(); storageIssue = true; }
let route = 'home', detailId = '', editor = null, confirmAction = null, activeIndex = 0;
let editorDirty = false, confirmCancel = null, modalTimer;
let libraryQuery = '', libraryGroup = '', progressExercise = '';
let toastTimer;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const allExercises = () => [...builtins, ...state.customExercises];
const exercise = id => allExercises().find(e => e.id === id);
const unit = () => state.user.preferences.unit === 'lbs' ? 'lbs' : 'kg';
const weightText = kg => round(fromKg(kg, unit())).toLocaleString(undefined, { maximumFractionDigits: 1 });
const fmtDate = (date, opts = { month: 'short', day: 'numeric' }) => new Date(date).toLocaleDateString(undefined, opts);
const durationText = seconds => Math.floor(seconds / 60) + ' min';
const countText = (n, singular) => n + ' ' + singular + (n === 1 ? '' : 's');
const sortedSessions = () => [...state.sessions].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
function toast(message) {
  const el = document.querySelector('#toast'); el.textContent = message; el.classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 3200);
}
function save() {
  try {
    if (unreadableData !== null) {
      localStorage.setItem(KEY + '.recovery', unreadableData);
      recoveryData = unreadableData;
      unreadableData = null;
    }
    localStorage.setItem(KEY, JSON.stringify(state)); storageIssue = false; return true;
  }
  catch { storageIssue = true; toast('Unable to save on this device. Export your data to keep a copy.'); return false; }
}
function changed(message) { const ok = save(); render(); if (message && ok) toast(message); }
function applyTheme() {
  const theme = state.user.preferences.theme;
  document.documentElement.dataset.theme = theme === 'dark' || theme === 'light' ? theme : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = document.documentElement.dataset.theme === 'dark' ? '#242321' : '#FAF9F6';
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
function readRoute() {
  const [page, id] = location.hash.slice(1).split('/');
  route = Object.hasOwn(labels, page) ? page : 'home';
  try { detailId = decodeURIComponent(id ?? ''); } catch { detailId = ''; }
  render();
}
function go(page, id = '') {
  const hash = '#' + page + (id ? '/' + encodeURIComponent(id) : '');
  if (location.hash === hash) readRoute(); else location.hash = hash;
  window.scrollTo({ top: 0, behavior: 'instant' });
}
const labels = { home: 'Home', workouts: 'Training', workout: 'Routine', library: 'Exercise library', progress: 'Progress',
  profile: 'Profile', settings: 'Settings', data: 'Data management', tracker: 'Active workout', session: 'Session details',
  frequency: 'Weekly frequency', 'exercise-progress': 'Weight progression', records: 'Personal records',
  history: 'Training history', finished: 'Workout complete' };
const parents = { workout: 'workouts', library: 'workouts', settings: 'profile', data: 'settings',
  frequency: 'progress', 'exercise-progress': 'progress', records: 'progress', history: 'progress',
  session: 'history', finished: 'home', tracker: 'workouts' };
const navItems = [['home', 'home'], ['workouts', 'workout'], ['progress', 'chart'], ['profile', 'user']];
function navButton(page, symbol) {
  const active = route === page || (page === 'workouts' && ['library', 'workout', 'tracker'].includes(route)) ||
    (page === 'progress' && ['frequency', 'exercise-progress', 'records', 'history', 'session'].includes(route)) ||
    (page === 'profile' && ['settings', 'data'].includes(route));
  return `<button class="nav-item ${active ? 'active' : ''}" data-go="${page}" ${active ? 'aria-current="page"' : ''}><span class="nav-symbol">${icon(symbol, 22)}</span><span>${labels[page]}</span></button>`;
}
function shell(content) {
  const parent = parents[route];
  return `<div class="shell">
    <div class="main-area">
      <header class="topbar">${parent ? `<button class="back-button" data-go="${parent}"><span class="back-chevron">${icon('chevron', 17)}</span> ${labels[parent]}</button>` :
        '<button class="brand" data-go="home" aria-label="FORMA home">FORMA</button>'}
      ${route === 'home' ? `<span class="top-date">${fmtDate(new Date(), { weekday: 'short', month: 'short', day: 'numeric' })}</span>` : ''}</header>
      <main class="content" id="main-content">${storageIssue ? '<div class="notice" role="alert">Saved data could not be loaded or stored. Export a copy from Profile before making changes.</div>' : ''}${content}</main>
    </div>
    ${route === 'tracker' || route === 'finished' ? '' : `<nav class="glass-nav" aria-label="Main navigation">${navItems.map(([p, i]) => navButton(p, i)).join('')}</nav>`}
  </div>`;
}
const button = (label, action, symbol, kind = 'primary', extra = '') => `<button type="button" class="btn ${kind}" data-action="${action}" ${extra}>${symbol ? icon(symbol, 18) : ''}<span>${label}</span></button>`;
const pageHead = (title, subtitle, action = '') => `<div class="page-head"><div><h1>${title}</h1><p>${subtitle}</p></div>${action}</div>`;
const sectionHead = (title, subtitle = '', right = '') => `<div class="section-head"><div><h2>${title}</h2>${subtitle ? '<p>' + subtitle + '</p>' : ''}</div>${right}</div>`;
function empty(symbol, title, description, action = '') {
  return `<div class="empty"><div class="empty-icon">${icon(symbol, 22)}</div><div><strong>${title}</strong><p>${description}</p></div>${action}</div>`;
}
function statCard(symbol, label, value, note) {
  return `<div class="stat-card"><div class="stat-top"><span>${label}</span><div class="stat-icon">${icon(symbol, 19)}</div></div><div class="stat-value">${value}</div><div class="stat-note">${note}</div></div>`;
}
function weekInfo() {
  const dates = weekDates(), keys = dates.map(localDate);
  const sessions = state.sessions.filter(s => keys.includes(localDate(s.date)));
  return { dates, keys, sessions };
}
function sessionRow(s) {
  return `<button class="session-row" data-action="session" data-id="${esc(s.id)}"><span class="row-icon">${icon('workout')}</span><span class="row-copy"><strong>${esc(s.name)}</strong><small>${fmtDate(s.date)} · ${durationText(s.duration)}</small></span><span class="row-end">${weightText(volume(s.exercises))} ${unit()} ${icon('chevron', 16)}</span></button>`;
}
function historyFor(id) {
  return sortedSessions().flatMap(s => s.exercises.filter(e => e.exerciseId === id).map(e => ({
    session: s, sets: e.sets.filter(x => x.completed)
  }))).filter(x => x.sets.length);
}
function chart(points) {
  const width = 620, height = 190, pad = 24;
  const max = Math.max(...points.map(p => p.weight), 1);
  const coords = points.map((p, i) => [points.length === 1 ? width / 2 : pad + i * (width - 2 * pad) / (points.length - 1), height - pad - p.weight / max * (height - 2 * pad)]);
  const line = coords.map(([x, y]) => x + ',' + y).join(' ');
  return `<div class="chart-wrap"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Maximum recorded weight by session">
    ${[0, .5, 1].map(n => `<line x1="${pad}" x2="${width - pad}" y1="${pad + n * (height - 2 * pad)}" y2="${pad + n * (height - 2 * pad)}" class="grid-line"/>`).join('')}
    <polyline points="${line}" fill="none" stroke="var(--chart-line)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${coords.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="var(--chart-line)"/>`).join('')}</svg>
    <div class="chart-labels"><span>${fmtDate(points[0].date)}</span><span>${fmtDate(points.at(-1).date)}</span></div></div>`;
}
function weeklyFrequency() {
  const current = weekDates()[0];
  const weeks = Array.from({ length: 6 }, (_, i) => {
    const start = new Date(current); start.setDate(start.getDate() - (5 - i) * 7);
    const end = new Date(start); end.setDate(end.getDate() + 7);
    const count = state.sessions.filter(s => {
      const date = new Date(s.date); return date >= new Date(start.getFullYear(), start.getMonth(), start.getDate()) &&
        date < new Date(end.getFullYear(), end.getMonth(), end.getDate());
    }).length;
    return { start, count };
  });
  const max = Math.max(1, ...weeks.map(w => w.count));
  return `<div class="frequency-grid">${weeks.map(w => `<div class="frequency-column">
    <strong>${w.count}</strong><div class="frequency-track"><i style="height:${w.count / max * 100}%"></i></div>
    <small>${fmtDate(w.start)}</small></div>`).join('')}</div>`;
}
function restText() {
  const seconds = state.draft?.restUntil ? Math.max(0, Math.ceil((state.draft.restUntil - Date.now()) / 1000)) : 0;
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
setInterval(() => { const el = document.querySelector('#rest-count'); if (el) el.textContent = restText(); }, 500);
function sessionDetails() {
  const s = state.sessions.find(x => x.id === detailId);
  if (!s) return pageHead('Session not found', 'This session is no longer available.') + button('View progress', 'go-progress', 'arrow');
  return pageHead(esc(s.name), fmtDate(s.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    button('Delete session', 'delete-session', 'trash', 'secondary danger', 'data-id="' + esc(s.id) + '"')) +
    `<div class="stats-grid">${statCard('clock', 'Duration', durationText(s.duration), 'Session time')}${statCard('layers', 'Exercises', s.exercises.length, 'Recorded movements')}${statCard('activity', 'Volume', weightText(volume(s.exercises)) + ' <small>' + unit() + '</small>', 'Weight × reps')}</div>
    <div class="tracker-list">${s.exercises.map(e => `<section class="panel tracker-card"><h2>${esc(exercise(e.exerciseId)?.name ?? 'Unknown exercise')}</h2>
      ${e.sets.filter(x => x.completed).map((x, i) => `<div class="history-row"><span>Set ${i + 1}</span><strong>${weightText(x.weight)} ${unit()} × ${x.repetitions}</strong></div>`).join('')}</section>`).join('')}</div>`;
}
function render() {
  applyTheme();
  app.innerHTML = shell(screens[route]());
  document.title = 'FORMA — ' + labels[route];
}
const screens = createScreens({ esc, button, pageHead, sectionHead, empty, exercise, allExercises, unit, weightText,
  fmtDate, durationText, countText, sortedSessions, weekInfo, historyFor, chart, weeklyFrequency, restText,
  sessionRow, sessionDetails, localDate, displayWeight: kg => round(fromKg(kg, unit())),
  getState: () => state, getId: () => detailId, getIndex: () => activeIndex, getProgress: () => progressExercise,
  getQuery: () => libraryQuery, getGroup: () => libraryGroup,
  hasRecovery: () => recoveryData !== null || unreadableData !== null });
function showModal(title, body, kind = 'sheet') {
  clearTimeout(modalTimer);
  modal.classList.remove('closing');
  modal.dataset.kind = kind;
  modal.innerHTML = `<div class="modal-head"><h2 id="modal-title">${title}</h2><button class="icon-btn" data-action="close-modal" aria-label="Close dialog">${icon('close', 19)}</button></div>${body}`;
  if (!modal.open) modal.showModal();
}
function closeModal(immediate = false) {
  if (!modal.open) return;
  if (!immediate && modal.dataset.kind === 'editor-picker') { renderEditor(); return; }
  if (!immediate && modal.dataset.kind === 'confirm' && confirmCancel) {
    const cancel = confirmCancel; confirmCancel = null; cancel(); return;
  }
  if (!immediate && modal.dataset.kind === 'full' && editorDirty) {
    confirmDialog('Discard changes?', 'Your unsaved routine changes will be lost.', 'Discard changes',
      () => { editorDirty = false; closeModal(true); }, () => renderEditor());
    return;
  }
  if (immediate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    clearTimeout(modalTimer); modal.close(); modal.classList.remove('closing'); return;
  }
  modal.classList.add('closing');
  modalTimer = setTimeout(() => { modal.close(); modal.classList.remove('closing'); }, 150);
}
function confirmDialog(title, message, label, action, cancel = null) {
  confirmAction = action;
  confirmCancel = cancel;
  showModal(title, `<p class="modal-description">${message}</p><div class="modal-actions">${button('Cancel', 'cancel-confirm', null, 'secondary')}${button(label, 'confirm', null, 'primary')}</div>`, 'confirm');
}
function optionsFor(exclude = []) {
  return groups.map(g => {
    const list = allExercises().filter(e => e.muscleGroup === g && !exclude.includes(e.id));
    return list.length ? `<optgroup label="${g}">${list.map(e => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</optgroup>` : '';
  }).join('');
}
function editWorkout(id) {
  const existing = state.workouts.find(w => w.id === id);
  editor = existing ? structuredClone(existing) : { id: uid(), name: '', description: '', exercises: [], days: [], createdAt: new Date().toISOString(), starter: false };
  editorDirty = false;
  renderEditor();
}
function syncEditor() {
  const form = modal.querySelector('#workout-form');
  if (!form) return;
  const fd = new FormData(form);
  editor.name = String(fd.get('name') ?? '');
  editor.description = String(fd.get('description') ?? '');
  editor.days = fd.getAll('days');
}
function renderEditor() {
  const existing = state.workouts.some(w => w.id === editor.id);
  showModal(existing ? 'Edit workout' : 'New workout', `<form id="workout-form">
    <label class="field">Workout name<input name="name" maxlength="80" required value="${esc(editor.name)}" placeholder="e.g. Morning strength"></label>
    <label class="field">Description<textarea name="description" maxlength="240" rows="2" placeholder="What is this routine for?">${esc(editor.description)}</textarea></label>
    <fieldset><legend>Training days</legend><div class="day-options">${days.map(d => `<label><input type="checkbox" name="days" value="${d}" ${editor.days.includes(d) ? 'checked' : ''}><span>${d.slice(0, 3)}</span></label>`).join('')}</div></fieldset>
    <fieldset><legend>Exercises</legend><div class="editor-list">${editor.exercises.map((id, i) => `<div class="editor-row"><span>${i + 1}. ${esc(exercise(id)?.name ?? 'Unknown exercise')}</span>
      <button type="button" class="icon-btn" data-action="editor-up" data-index="${i}" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>${icon('up', 16)}</button>
      <button type="button" class="icon-btn" data-action="editor-down" data-index="${i}" aria-label="Move down" ${i === editor.exercises.length - 1 ? 'disabled' : ''}>${icon('down', 16)}</button>
      <button type="button" class="icon-btn" data-action="editor-remove" data-index="${i}" aria-label="Remove exercise">${icon('close', 16)}</button></div>`).join('')}</div>
    ${button('Add exercise', 'editor-pick', 'plus', 'secondary')}</fieldset>
    <div class="modal-actions">${button('Cancel', 'close-modal', null, 'secondary')}<button class="btn primary" type="submit">${icon('check', 18)} Save workout</button></div></form>`, 'full');
}
function exerciseForm(id) {
  const e = state.customExercises.find(x => x.id === id);
  showModal(e ? 'Edit exercise' : 'Add exercise', `<form id="exercise-form" data-id="${esc(e?.id ?? '')}">
    <label class="field">Exercise name<input name="name" required maxlength="80" value="${esc(e?.name ?? '')}"></label>
    <div class="form-grid"><label class="field">Muscle group<select name="muscleGroup">${groups.map(g => `<option ${e?.muscleGroup === g ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
    <label class="field">Equipment<input name="equipment" required maxlength="60" value="${esc(e?.equipment ?? '')}" placeholder="e.g. Dumbbells"></label></div>
    <label class="field">Category<select name="category">${['Strength', 'Mobility', 'Endurance', 'Other'].map(c => `<option ${e?.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label class="field">Description or instructions<textarea name="description" maxlength="500" rows="3">${esc(e?.description ?? '')}</textarea></label>
    <div class="modal-actions">${button('Cancel', 'close-modal', null, 'secondary')}<button class="btn primary" type="submit">Save exercise</button></div></form>`);
}
function startPicker() {
  showModal('Start a workout', `<p class="modal-description">Choose a saved routine or begin with an empty session.</p>
    <div class="picker-list">${state.workouts.map(w => `<button class="picker-row" data-action="start" data-id="${esc(w.id)}"><span>${esc(w.name)}</span>${icon('chevron', 17)}</button>`).join('')}
    <button class="picker-row" data-action="start" data-id=""><span>Quick workout</span>${icon('plus', 17)}</button></div>`);
}
function startWorkout(id) {
  const w = state.workouts.find(x => x.id === id);
  if (id && !w) return;
  const begin = () => {
    activeIndex = 0; state.draft = newDraft(w, sortedSessions()); save(); closeModal(true); go('tracker');
  };
  if (state.draft) confirmDialog('Replace active workout?', 'Your current unfinished workout will be discarded.', 'Replace workout', begin);
  else begin();
}
function actionSheet(title, rows) {
  showModal(title, `<div class="picker-list">${rows.map(([label, action, id = '', extra = '']) =>
    `<button class="picker-row ${extra}" data-action="${action}" data-id="${esc(id)}"><span>${label}</span>${icon('chevron', 17)}</button>`).join('')}</div>`);
}
function settingForm(key) {
  const p = state.user.preferences;
  const config = {
    name: ['Display name', `<input name="value" maxlength="60" autocomplete="given-name" value="${esc(state.user.name)}" placeholder="Your name">`],
    unit: ['Weight units', `<select name="value">${[['kg','Kilograms (kg)'],['lbs','Pounds (lbs)']].map(([v,l]) => `<option value="${v}" ${p.unit === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`],
    rest: ['Rest timer', `<select name="value">${[30,60,90,120,180].map(v => `<option value="${v}" ${p.restSeconds === v ? 'selected' : ''}>${v} seconds</option>`).join('')}</select>`],
    goal: ['Weekly goal', `<input name="value" type="number" inputmode="numeric" min="1" max="14" required value="${p.weeklyGoal}">`],
    theme: ['Theme', `<select name="value">${[['light','Light'],['dark','Dark'],['system','Device setting']].map(([v,l]) => `<option value="${v}" ${p.theme === v ? 'selected' : ''}>${l}</option>`).join('')}</select>`]
  }[key];
  if (!config) return;
  showModal(config[0], `<form id="setting-form" data-key="${key}"><label class="field">${config[0]}${config[1]}</label>
    <div class="modal-actions">${button('Cancel', 'close-modal', null, 'secondary')}<button class="btn primary" type="submit">Save</button></div></form>`);
}
modal.addEventListener('cancel', event => { event.preventDefault(); closeModal(); });
document.addEventListener('click', event => {
  const goButton = event.target.closest('[data-go]');
  if (goButton) { closeModal(true); go(goButton.dataset.go, goButton.dataset.id ?? ''); return; }
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const a = el.dataset.action, id = el.dataset.id;
  const i = Number(el.dataset.index), ei = Number(el.dataset.e), si = Number(el.dataset.s);
  const d = state.draft;
  if (a === 'close-modal') {
    if (modal.dataset.kind === 'confirm' && confirmCancel) { const cancel = confirmCancel; confirmCancel = null; cancel(); }
    else closeModal();
    return;
  }
  if (a === 'cancel-confirm') { const cancel = confirmCancel; confirmCancel = null; if (cancel) cancel(); else closeModal(); return; }
  if (a === 'confirm') { const action = confirmAction; confirmAction = null; confirmCancel = null; closeModal(true); action?.(); return; }
  if (a.startsWith('setting-')) { settingForm(a.slice(8)); return; }
  if (a === 'start-quick') { startWorkout(''); return; }
  if (a === 'finish-home') { go('home'); return; }
  if (a === 'workout-options') {
    actionSheet('Routine options', [['Edit routine', 'edit-workout', id], ['Duplicate', 'copy-workout', id], ['Delete routine', 'trash-workout', id, 'danger']]); return;
  }
  if (a === 'exercise-detail') {
    const e = exercise(id); if (!e) return;
    const custom = state.customExercises.some(x => x.id === id);
    showModal(esc(e.name), `<p class="modal-description">${esc(e.muscleGroup)} · ${esc(e.equipment)} · ${esc(e.category || 'Strength')}</p>
      <p>${esc(e.description || 'No instructions added.')}</p>
      ${custom ? `<div class="modal-actions">${button('Edit', 'edit-exercise', 'edit', 'secondary', 'data-id="' + esc(id) + '"')}
      ${button('Delete', 'delete-exercise', 'trash', 'secondary danger', 'data-id="' + esc(id) + '"')}</div>` : ''}`); return;
  }
  if (a === 'choose-active' && d) {
    showModal('Exercises', `<div class="picker-list">${d.exercises.map((e, n) =>
      `<button class="picker-row" data-action="select-active" data-index="${n}"><span>${esc(exercise(e.exerciseId)?.name ?? '')}</span>${n === activeIndex ? icon('check', 17) : ''}</button>`).join('')}</div>
      <div class="modal-actions">${button('Add exercise', 'add-active-exercise', 'plus', 'secondary')}</div>`); return;
  }
  if (a === 'select-active' || a === 'previous-exercise' || a === 'next-exercise') {
    activeIndex = a === 'select-active' ? i : Math.max(0, Math.min((d?.exercises.length ?? 1) - 1, activeIndex + (a === 'next-exercise' ? 1 : -1)));
    closeModal(true); render(); window.scrollTo(0, 0); return;
  }
  if (a === 'tracker-options') {
    actionSheet('Workout options', [['Add exercise', 'add-active-exercise'], ['Remove current exercise', 'remove-current'], ['Discard workout', 'discard', '', 'danger']]); return;
  }
  if (a === 'remove-current') {
    if (!d?.exercises[activeIndex]) { closeModal(); return; }
    confirmDialog('Remove exercise?', 'Its sets will be removed from this workout.', 'Remove', () => {
      d.exercises.splice(activeIndex, 1); activeIndex = Math.max(0, activeIndex - 1); changed('Exercise removed');
    }); return;
  }
  if (a === 'editor-pick' && editor) {
    syncEditor(); editorDirty = true;
    showModal('Add exercise', `<div class="picker-list">${allExercises().filter(e => !editor.exercises.includes(e.id)).map(e =>
      `<button class="picker-row" data-action="editor-select" data-id="${esc(e.id)}"><span>${esc(e.name)}</span>${icon('plus', 17)}</button>`).join('')}</div>
      <div class="modal-actions">${button('Back to routine', 'editor-return', null, 'secondary')}</div>`, 'editor-picker'); return;
  }
  if (a === 'editor-select' && editor) { editor.exercises.push(id); renderEditor(); return; }
  if (a === 'editor-return' && editor) { renderEditor(); return; }
  if (a === 'go-progress') { go('progress'); return; }
  if (a === 'resume') { go('tracker'); return; }
  if (a === 'start-picker') { startPicker(); return; }
  if (a === 'start') { startWorkout(id); return; }
  if (a === 'new-workout' || a === 'edit-workout') { editWorkout(id); return; }
  if (a === 'copy-workout') {
    const w = state.workouts.find(x => x.id === id); if (!w) return;
    state.workouts.push({ ...structuredClone(w), id: uid(), name: w.name + ' (copy)', days: [], starter: false, createdAt: new Date().toISOString() });
    closeModal(true); changed('Workout duplicated'); go('workouts'); return;
  }
  if (a === 'trash-workout') {
    const w = state.workouts.find(x => x.id === id); if (!w) return;
    confirmDialog('Delete workout?', 'Delete “' + esc(w.name) + '”? Completed sessions will remain in your history.', 'Delete workout', () => {
      state.workouts = state.workouts.filter(x => x.id !== id); changed('Workout deleted'); go('workouts');
    }); return;
  }
  if (a.startsWith('editor-') && editor) {
    syncEditor();
    editorDirty = true;
    if (a === 'editor-add') {
      const selected = modal.querySelector('#editor-exercise').value;
      if (!selected) { toast('Choose an exercise first'); return; }
      editor.exercises.push(selected);
    }
    if (a === 'editor-remove') editor.exercises.splice(i, 1);
    if (a === 'editor-up' && i > 0) [editor.exercises[i - 1], editor.exercises[i]] = [editor.exercises[i], editor.exercises[i - 1]];
    if (a === 'editor-down' && i < editor.exercises.length - 1) [editor.exercises[i + 1], editor.exercises[i]] = [editor.exercises[i], editor.exercises[i + 1]];
    renderEditor(); return;
  }
  if (a === 'new-exercise' || a === 'edit-exercise') { exerciseForm(id); return; }
  if (a === 'delete-exercise') {
    const used = state.workouts.some(w => w.exercises.includes(id)) ||
      [...state.sessions, ...(d ? [d] : [])].some(s => s.exercises.some(e => e.exerciseId === id));
    if (used) { toast('This exercise is used in a routine or session.'); return; }
    confirmDialog('Delete exercise?', 'This removes the custom exercise from your library.', 'Delete exercise', () => {
      state.customExercises = state.customExercises.filter(x => x.id !== id); changed('Exercise deleted');
    }); return;
  }
  if (a === 'add-active-exercise' && d) {
    showModal('Add exercise', `<form id="active-exercise-form"><label class="field">Exercise<select name="exercise" required><option value="">Choose exercise</option>${optionsFor(d.exercises.map(e => e.exerciseId))}</select></label>
      <div class="modal-actions">${button('Cancel', 'close-modal', null, 'secondary')}<button class="btn primary" type="submit">Add exercise</button></div></form>`); return;
  }
  if (a === 'remove-active-exercise' && d) {
    confirmDialog('Remove exercise?', 'All sets for this exercise will be removed from the active workout.', 'Remove', () => {
      d.exercises.splice(i, 1); changed('Exercise removed');
    }); return;
  }
  if (a === 'add-set' && d?.exercises[ei]) {
    const sets = d.exercises[ei].sets; sets.push(newSet(sets.at(-1))); changed(); return;
  }
  if (a === 'remove-set' && d?.exercises[ei]) {
    d.exercises[ei].sets.splice(si, 1); changed(); return;
  }
  if (a === 'toggle-set' && d?.exercises[ei]?.sets[si]) {
    const s = d.exercises[ei].sets[si]; s.completed = !s.completed;
    if (s.completed) d.restUntil = Date.now() + Number(state.user.preferences.restSeconds || 60) * 1000;
    changed(); return;
  }
  if (a === 'rest' && d) { d.restUntil = Date.now() + Number(state.user.preferences.restSeconds || 60) * 1000; changed(); return; }
  if (a === 'stop-rest' && d) { d.restUntil = null; changed(); return; }
  if (a === 'discard' && d) {
    confirmDialog('Discard workout?', 'Your unfinished sets will be removed.', 'Discard workout', () => {
      state.draft = null; save(); go('workouts'); toast('Workout discarded');
    }); return;
  }
  if (a === 'finish' && d) {
    const exercises = d.exercises.map(e => ({ ...e, sets: e.sets.filter(s => s.completed) })).filter(e => e.sets.length);
    if (!exercises.length) { toast('Complete at least one set before finishing.'); return; }
    confirmDialog('Finish workout?', 'Only completed sets will be saved to your history.', 'Save session', () => {
      const session = { id: d.id, workoutId: d.workoutId, name: d.name, date: new Date().toISOString(),
        duration: Math.max(0, Math.floor((Date.now() - Date.parse(d.startedAt)) / 1000)), exercises, totalVolume: volume(exercises) };
      state.sessions.push(session); state.draft = null; save(); go('finished', session.id); toast('Workout saved');
    }); return;
  }
  if (a === 'session') { go('session', id); return; }
  if (a === 'delete-session') {
    confirmDialog('Delete session?', 'This session will be permanently removed from your history.', 'Delete session', () => {
      state.sessions = state.sessions.filter(s => s.id !== id); save(); go('progress'); toast('Session deleted');
    }); return;
  }
  if (a === 'export' || a === 'export-recovery') {
    const recovery = a === 'export-recovery';
    const content = recovery ? unreadableData ?? recoveryData : JSON.stringify(state, null, 2);
    if (content === null) return;
    const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'forma-' + (recovery ? 'recovery-' : '') + localDate() + '.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); toast('Export prepared'); return;
  }
  if (a === 'import') { document.querySelector('#import-file').click(); return; }
  if (a === 'reset') {
    confirmDialog('Reset FORMA data?', 'This removes your profile, routines and training history from this browser. Export a copy first if needed.', 'Reset data', () => {
      state = initialState(); changed('Workspace reset'); go('home');
    }); return;
  }
});
document.addEventListener('input', event => {
  const el = event.target;
  if (el.closest('#workout-form')) editorDirty = true;
  if (el.id === 'library-search') {
    libraryQuery = el.value; document.querySelector('#library-cards').innerHTML = screens.libraryCards();
  }
  if (el.dataset.setField && state.draft) {
    const s = state.draft.exercises[Number(el.dataset.e)]?.sets[Number(el.dataset.s)];
    if (!s || !el.value || !el.validity.valid) return;
    const n = Number(el.value);
    if (el.dataset.setField === 'weight') s.weight = toKg(n, unit());
    else if (Number.isInteger(n) && n >= 1) s.repetitions = n;
    save();
  }
});
document.addEventListener('change', async event => {
  const el = event.target;
  if (el.closest('#workout-form')) editorDirty = true;
  if (el.id === 'library-group') { libraryGroup = el.value; document.querySelector('#library-cards').innerHTML = screens.libraryCards(); }
  if (el.id === 'progress-exercise') { progressExercise = el.value; render(); }
  if (el.dataset.setField && !el.validity.valid && state.draft) { render(); toast('Enter a valid set value.'); }
  if (el.id === 'import-file' && el.files[0]) {
    try {
      const file = el.files[0];
      if (file.size > 10 * 1024 * 1024) throw new Error('size');
      const imported = JSON.parse(await file.text());
      if (!isState(imported)) throw new Error('format');
      confirmDialog('Import workspace?', 'This replaces the current workspace with the imported data.', 'Import data', () => {
        state = imported; save(); go('home'); toast('Workspace imported');
      });
    } catch { toast('This file is not a valid FORMA export.'); }
    el.value = '';
  }
});
document.addEventListener('submit', event => {
  const form = event.target;
  if (!['workout-form', 'exercise-form', 'active-exercise-form', 'setting-form'].includes(form.id)) return;
  event.preventDefault();
  if (!form.reportValidity()) return;
  const fd = new FormData(form);
  if (form.id === 'workout-form') {
    syncEditor();
    if (!editor.name.trim() || !editor.exercises.length) { toast('Add a name and at least one exercise.'); return; }
    editor.name = editor.name.trim(); editor.description = editor.description.trim();
    const index = state.workouts.findIndex(w => w.id === editor.id);
    if (index >= 0) state.workouts[index] = editor; else state.workouts.push(editor);
    editorDirty = false; closeModal(true); changed('Workout saved'); return;
  }
  if (form.id === 'exercise-form') {
    const name = String(fd.get('name')).trim(), equipment = String(fd.get('equipment')).trim();
    if (!name || !equipment) { toast('Enter an exercise name and equipment.'); return; }
    const item = { id: form.dataset.id || uid(), name, equipment, muscleGroup: fd.get('muscleGroup'),
      category: fd.get('category'), description: String(fd.get('description')).trim() };
    const index = state.customExercises.findIndex(e => e.id === item.id);
    if (index >= 0) state.customExercises[index] = item; else state.customExercises.push(item);
    closeModal(); changed('Exercise saved'); return;
  }
  if (form.id === 'active-exercise-form' && state.draft) {
    const id = fd.get('exercise');
    if (!exercise(id)) return;
    state.draft.exercises.push({ exerciseId: id, sets: [newSet(), newSet(), newSet()] });
    activeIndex = state.draft.exercises.length - 1;
    closeModal(true); changed('Exercise added'); return;
  }
  if (form.id === 'setting-form') {
    const key = form.dataset.key, value = String(fd.get('value') ?? '').trim();
    if (key === 'name') state.user.name = value;
    else if (key === 'unit' && ['kg', 'lbs'].includes(value)) state.user.preferences.unit = value;
    else if (key === 'theme' && ['light', 'dark', 'system'].includes(value)) state.user.preferences.theme = value;
    else if (key === 'rest' && [30, 60, 90, 120, 180].includes(Number(value))) state.user.preferences.restSeconds = Number(value);
    else if (key === 'goal' && Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 14) state.user.preferences.weeklyGoal = Number(value);
    else return;
    closeModal(true); changed('Setting saved');
  }
});
window.addEventListener('hashchange', readRoute);
readRoute();
if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    // The app remains usable online if offline installation is unavailable.
  });
}

