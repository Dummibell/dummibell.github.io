import { groups, days, builtins, initialState, isState, uid, localDate, weekDates, toKg, fromKg, round, volume, newSet, newDraft } from './data.js';
import { icon, mark } from './icons.js';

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
let route = 'home', detailId = '', editor = null, confirmAction = null;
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
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
function readRoute() {
  const [page, id] = location.hash.slice(1).split('/');
  route = ['home', 'workouts', 'library', 'progress', 'profile', 'tracker', 'session'].includes(page) ? page : 'home';
  detailId = id ?? '';
  render();
}
function go(page, id = '') {
  const hash = '#' + page + (id ? '/' + encodeURIComponent(id) : '');
  if (location.hash === hash) readRoute(); else location.hash = hash;
  window.scrollTo({ top: 0, behavior: 'instant' });
}
const labels = { home: 'Home', workouts: 'Workouts', library: 'Exercise library', progress: 'Progress', profile: 'Profile', tracker: 'Active workout', session: 'Session details' };
const navItems = [['home', 'home'], ['workouts', 'workout'], ['progress', 'chart'], ['profile', 'user']];
function navButton(page, symbol) {
  const active = route === page || (page === 'workouts' && ['library', 'tracker', 'session'].includes(route));
  return `<button class="nav-item ${active ? 'active' : ''}" data-go="${page}" ${active ? 'aria-current="page"' : ''}>${icon(symbol)}<span>${labels[page]}</span></button>`;
}
function shell(content) {
  const initials = state.user.name.trim().split(/\s+/).filter(Boolean).map(s => s[0]).slice(0, 2).join('').toUpperCase();
  return `<div class="shell">
    <aside class="sidebar">
      <button class="brand" data-go="home" aria-label="Dummibell home">${mark()}<span>Dummibell<span class="brand-period">.</span></span></button>
      <div class="side-section"><div class="side-label">Workspace</div><nav aria-label="Main navigation">${navItems.map(([p, i]) => navButton(p, i)).join('')}</nav></div>
      <div class="side-section resources"><div class="side-label">Resources</div><nav aria-label="Resources">${navButton('library', 'library')}</nav></div>
      <div class="side-bottom"><div class="local-icon">${icon('device', 19)}</div><div><strong>Local workspace</strong><small>Saved on this device</small></div></div>
    </aside>
    <div class="main-area">
      <header class="topbar"><div class="breadcrumbs"><span>Workspace</span>${icon('chevron', 14)}<strong>${labels[route]}</strong></div>
      <div class="top-actions"><span class="top-date">${icon('calendar', 16)}${fmtDate(new Date(), { weekday: 'short', month: 'short', day: 'numeric' })}</span>
      <button class="avatar" data-go="profile" aria-label="Open profile">${initials ? esc(initials) : icon('user', 19)}</button></div></header>
      <main class="content" id="main-content">${storageIssue ? '<div class="notice" role="alert">Saved data could not be loaded or stored. Export a copy from Profile before making changes.</div>' : ''}${content}</main>
    </div>
    <nav class="mobile-nav" aria-label="Mobile navigation">${navItems.map(([p, i]) => navButton(p, i)).join('')}</nav>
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
function home() {
  const { dates, keys, sessions } = weekInfo();
  const today = days[(new Date().getDay() + 6) % 7];
  const planned = state.workouts.find(w => w.days.includes(today)) ?? state.workouts[0];
  const scheduled = planned?.days.includes(today);
  const name = state.user.name.trim().split(/\s+/)[0];
  const goal = Number(state.user.preferences.weeklyGoal) || 3;
  const totalSets = state.sessions.reduce((n, s) => n + s.exercises.reduce((a, e) => a + e.sets.filter(x => x.completed).length, 0), 0);
  const totalVolume = state.sessions.reduce((n, s) => n + volume(s.exercises), 0);
  const hero = state.draft ? `<div class="hero-copy"><div class="hero-eyebrow"><i></i> In progress</div><h2>${esc(state.draft.name)}</h2><p>Your workout is saved and ready to resume.</p>${button('Resume workout', 'resume', 'play', 'lime')}</div>` :
    planned ? `<div class="hero-copy"><div class="hero-eyebrow"><i></i> ${scheduled ? "Today's workout" : 'Suggested workout'}</div><h2>${esc(planned.name)}</h2><p>${esc(planned.description || 'Your next training session is ready.')}</p>
    <div class="hero-meta">${icon('layers', 16)} ${countText(planned.exercises.length, 'exercise')} <span>·</span> ${planned.starter ? 'Starter routine' : 'Your routine'}</div>
    ${button('Start workout', 'start', 'play', 'lime', 'data-id="' + esc(planned.id) + '"')}</div>` :
    `<div class="hero-copy"><div class="hero-eyebrow"><i></i> Training</div><h2>Start a workout</h2><p>Log a quick session or build a routine of your own.</p>${button('Start workout', 'start-picker', 'play', 'lime')}</div>`;
  return pageHead('Training overview', name ? 'Welcome back, ' + esc(name) + '. Here’s your training at a glance.' : 'Your training, organized in one place.') +
    `<section class="hero" aria-label="Next workout">${hero}<div class="hero-art" aria-hidden="true"></div></section>
    <section class="panel weekly">${sectionHead('Weekly activity', fmtDate(dates[0]) + ' – ' + fmtDate(dates[6]), `<div class="goal-label"><strong>${sessions.length}</strong> / ${goal} sessions</div>`)}
    <div class="week-grid">${dates.map((d, i) => {
      const count = sessions.filter(s => localDate(s.date) === keys[i]).length;
      return `<div class="day ${keys[i] === localDate() ? 'today' : ''} ${count ? 'trained' : ''}"><span>${days[i].slice(0, 3)}</span><strong>${d.getDate()}</strong><div class="day-track"><i></i></div><small>${count ? count + (count === 1 ? ' session' : ' sessions') : keys[i] === localDate() ? 'Today' : '—'}</small></div>`;
    }).join('')}</div></section>
    <section class="stats-section">${sectionHead('Training stats', 'Your all-time totals', button('View progress', 'go-progress', 'arrow', 'text-btn'))}
    <div class="stats-grid">${statCard('workout', 'Workouts', state.sessions.length, 'Sessions completed')}${statCard('layers', 'Sets', totalSets, 'Sets completed')}${statCard('activity', 'Volume', weightText(totalVolume) + ' <small>' + unit() + '</small>', 'Weight × reps')}</div></section>
    <section class="recent">${sectionHead('Recent sessions', 'Your latest training history')}${state.sessions.length ? '<div class="panel session-list">' + sortedSessions().slice(0, 4).map(sessionRow).join('') + '</div>' :
      '<div class="panel">' + empty('clock', 'No sessions yet', 'Your completed workouts will appear here.') + '</div>'}</section>`;
}
function sessionRow(s) {
  return `<button class="session-row" data-action="session" data-id="${esc(s.id)}"><span class="row-icon">${icon('workout')}</span><span class="row-copy"><strong>${esc(s.name)}</strong><small>${fmtDate(s.date)} · ${durationText(s.duration)}</small></span><span class="row-end">${weightText(volume(s.exercises))} ${unit()} ${icon('chevron', 16)}</span></button>`;
}
function workouts() {
  return pageHead('Workouts', 'Build and manage your training routines.', button('New workout', 'new-workout', 'plus')) +
    `<div class="toolbar"><div class="segmented"><button class="selected" data-go="workouts">Routines</button><button data-go="library">Exercise library</button></div>
    ${button('Quick workout', 'start-picker', 'play', 'secondary')}</div>
    <div class="routine-grid">${state.workouts.map(w => `<article class="routine-card">
      <div class="routine-top"><div class="stat-icon">${icon('workout')}</div><span class="tag">${w.starter ? 'Starter' : 'Routine'}</span></div>
      <h2>${esc(w.name)}</h2><p>${esc(w.description || 'No description added.')}</p>
      <div class="routine-meta">${icon('layers', 16)} ${countText(w.exercises.length, 'exercise')}</div>
      <div class="routine-meta">${icon('calendar', 16)} ${w.days.length ? w.days.map(d => d.slice(0, 3)).join(', ') : 'No days assigned'}</div>
      <div class="card-actions">${button('Start', 'start', 'play', 'primary', 'data-id="' + esc(w.id) + '"')}
      ${['edit', 'copy', 'trash'].map(a => `<button class="icon-btn" data-action="${a}-workout" data-id="${esc(w.id)}" aria-label="${a === 'edit' ? 'Edit' : a === 'copy' ? 'Duplicate' : 'Delete'} ${esc(w.name)}" title="${a === 'edit' ? 'Edit' : a === 'copy' ? 'Duplicate' : 'Delete'}">${icon(a, 18)}</button>`).join('')}</div>
    </article>`).join('')}</div>
    ${state.workouts.length ? '' : '<div class="panel">' + empty('workout', 'No routines yet', 'Create a workout to plan your training.', button('New workout', 'new-workout', 'plus')) + '</div>'}`;
}
function libraryCards() {
  const q = libraryQuery.trim().toLowerCase();
  const list = allExercises().filter(e => (!libraryGroup || e.muscleGroup === libraryGroup) &&
    (!q || [e.name, e.muscleGroup, e.equipment].some(v => v.toLowerCase().includes(q))));
  return list.length ? list.map(e => `<article class="exercise-card"><div class="exercise-title"><div class="stat-icon">${icon('workout', 18)}</div>
    <span class="tag">${esc(e.muscleGroup)}</span></div><h2>${esc(e.name)}</h2><div class="equipment">${esc(e.equipment)} · ${esc(e.category || 'Strength')}</div>
    <p>${esc(e.description || 'No instructions added.')}</p>
    ${state.customExercises.some(x => x.id === e.id) ? `<div class="card-actions"><button class="icon-btn" data-action="edit-exercise" data-id="${esc(e.id)}" aria-label="Edit exercise">${icon('edit', 18)}</button>
    <button class="icon-btn" data-action="delete-exercise" data-id="${esc(e.id)}" aria-label="Delete exercise">${icon('trash', 18)}</button></div>` : ''}</article>`).join('') :
    '<div class="panel">' + empty('search', 'No matching exercises', 'Try another search or muscle group.') + '</div>';
}
function library() {
  return pageHead('Exercise library', 'Explore movements by muscle group and equipment.', button('Add exercise', 'new-exercise', 'plus')) +
    `<div class="filters"><label class="search-field">${icon('search', 19)}<input id="library-search" type="search" placeholder="Search exercises" value="${esc(libraryQuery)}" aria-label="Search exercises"></label>
    <select id="library-group" aria-label="Filter by muscle group"><option value="">All muscle groups</option>${groups.map(g => `<option ${g === libraryGroup ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
    <div class="exercise-grid" id="library-cards">${libraryCards()}</div>`;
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
function progress() {
  const { sessions: weekly } = weekInfo();
  const total = state.sessions.reduce((n, s) => n + volume(s.exercises), 0);
  const ids = [...new Set(sortedSessions().flatMap(s => s.exercises.map(e => e.exerciseId)))];
  if (!ids.includes(progressExercise)) progressExercise = ids[0] ?? '';
  const history = historyFor(progressExercise);
  const points = [...history].reverse().map(h => ({ date: h.session.date, weight: Math.max(...h.sets.map(s => s.weight)) }));
  const record = points.length ? Math.max(...points.map(p => p.weight)) : null;
  const records = ids.map(id => ({ id, weight: Math.max(...historyFor(id).flatMap(h => h.sets.map(s => s.weight)), 0) }))
    .filter(r => r.weight > 0).sort((a, b) => (exercise(a.id)?.name ?? '').localeCompare(exercise(b.id)?.name ?? ''));
  return pageHead('Progress', 'Understand your training over time.') +
    `<div class="stats-grid">${statCard('workout', 'Workouts', state.sessions.length, 'All time')}${statCard('calendar', 'This week', weekly.length, 'Sessions completed')}${statCard('activity', 'Volume', weightText(total) + ' <small>' + unit() + '</small>', 'Weight × reps')}</div>
    <section class="panel progress-panel">${sectionHead('Weekly frequency', 'Sessions completed over the last six weeks')}
    ${state.sessions.length ? weeklyFrequency() : empty('calendar', 'No weekly history yet', 'Your training frequency will appear here.')}</section>
    <section class="panel progress-panel">${sectionHead('Weight progression', 'Highest recorded weight per session', ids.length ? `<select id="progress-exercise" aria-label="Select exercise">${ids.map(id => `<option value="${esc(id)}" ${id === progressExercise ? 'selected' : ''}>${esc(exercise(id)?.name ?? 'Unknown exercise')}</option>`).join('')}</select>` : '')}
    ${record > 0 ? chart(points) + '<div class="record-line">' + icon('trophy', 18) + ' Personal record · ' + weightText(record) + ' ' + unit() + '</div>' : empty('chart', 'No weight progression yet', 'Record an external weight to see progression.')}</section>
    <section class="panel progress-panel">${sectionHead('Personal records', 'Highest recorded weight for each exercise')}
    ${records.length ? records.map(r => `<div class="history-row"><strong>${esc(exercise(r.id)?.name ?? 'Unknown exercise')}</strong><span>${weightText(r.weight)} ${unit()}</span></div>`).join('') :
      empty('trophy', 'No weight records yet', 'Your highest recorded weights will appear here.')}</section>
    <section class="recent">${sectionHead('Exercise history', 'Recorded sets for the selected exercise')}
    <div class="panel">${history.length ? history.map(h => `<div class="history-row"><div><strong>${esc(h.session.name)}</strong><small>${fmtDate(h.session.date)} · ${countText(h.sets.length, 'set')}</small></div><strong>${weightText(Math.max(...h.sets.map(s => s.weight)))} ${unit()}</strong></div>`).join('') : empty('clock', 'No exercise history', 'Your recorded sets will appear here.')}</div></section>`;
}
function profile() {
  const p = state.user.preferences;
  return pageHead('Profile & settings', 'Manage your workspace and training preferences.') +
    `<form id="profile-form" class="settings-form">
    <section class="panel settings-panel">${sectionHead('Profile', 'Personalize your workspace')}
    <label class="field">Display name<input name="name" maxlength="60" value="${esc(state.user.name)}" placeholder="Your name"></label></section>
    <section class="panel settings-panel">${sectionHead('Training preferences')}
    <div class="form-grid"><label class="field">Weight units<select name="unit"><option value="kg" ${unit() === 'kg' ? 'selected' : ''}>Kilograms (kg)</option><option value="lbs" ${unit() === 'lbs' ? 'selected' : ''}>Pounds (lbs)</option></select></label>
    <label class="field">Rest timer<select name="restSeconds">${[30, 60, 90, 120, 180].map(n => `<option value="${n}" ${Number(p.restSeconds) === n ? 'selected' : ''}>${n} seconds</option>`).join('')}</select></label>
    <label class="field">Weekly session goal<input type="number" name="weeklyGoal" min="1" max="14" required value="${esc(p.weeklyGoal || 3)}"></label></div></section>
    <section class="panel settings-panel">${sectionHead('Appearance')}
    <label class="field">Theme<select name="theme">${[['system', 'Use device setting'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => `<option value="${v}" ${p.theme === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></section>
    <button class="btn primary" type="submit">${icon('check', 18)} Save preferences</button></form>
    <section class="panel settings-panel data-panel">${sectionHead('Data management', 'Your data stays in this browser on this device.')}
    <div class="data-actions">${button('Export data', 'export', 'download', 'secondary')}${button('Import data', 'import', 'upload', 'secondary')}${button('Reset data', 'reset', 'trash', 'secondary danger')}
    ${recoveryData !== null || unreadableData !== null ? button('Export recovery copy', 'export-recovery', 'download', 'secondary') : ''}</div>
    <input type="file" id="import-file" accept="application/json,.json" hidden></section>
    <div class="app-info">Dummibell · Local workspace · Version 1.0</div>`;
}
function tracker() {
  const d = state.draft;
  if (!d) return pageHead('Active workout', 'Start a session to record your sets.') +
    '<div class="panel">' + empty('workout', 'No active workout', 'Choose a routine or start a quick workout.', button('Start workout', 'start-picker', 'play')) + '</div>';
  const done = d.exercises.reduce((n, e) => n + e.sets.filter(s => s.completed).length, 0);
  return pageHead(esc(d.name), done + ' completed ' + (done === 1 ? 'set' : 'sets'),
    '<div class="head-actions">' + button('Discard', 'discard', 'trash', 'secondary') + button('Finish workout', 'finish', 'check') + '</div>') +
    `<div class="timer-bar">${icon('clock', 19)}<span>Rest timer</span><strong id="rest-count">${restText()}</strong>
    ${button('Start rest', 'rest', null, 'secondary')}${button('Stop', 'stop-rest', null, 'text-btn')}</div>
    <div class="tracker-list">${d.exercises.map((e, ei) => {
      const prev = historyFor(e.exerciseId)[0];
      return `<section class="panel tracker-card"><div class="section-head"><div><div class="mini-label">Exercise ${ei + 1}</div><h2>${esc(exercise(e.exerciseId)?.name ?? 'Unknown exercise')}</h2>
      <p>${prev ? 'Previous: ' + prev.sets.map(s => weightText(s.weight) + ' ' + unit() + ' × ' + s.repetitions).join(' · ') : 'No previous performance'}</p></div>
      <button class="icon-btn" data-action="remove-active-exercise" data-index="${ei}" aria-label="Remove exercise">${icon('trash', 18)}</button></div>
      <div class="set-table"><div class="set-header"><span>Set</span><span>${unit()}</span><span>Reps</span><span>Done</span><span></span></div>
      ${e.sets.map((s, si) => `<div class="set-row ${s.completed ? 'completed' : ''}"><strong>${si + 1}</strong>
        <input aria-label="Set ${si + 1} weight" type="number" min="0" max="10000" step="any" required value="${round(fromKg(s.weight, unit()))}" data-set-field="weight" data-e="${ei}" data-s="${si}">
        <input aria-label="Set ${si + 1} repetitions" type="number" min="1" max="10000" step="1" required value="${s.repetitions}" data-set-field="repetitions" data-e="${ei}" data-s="${si}">
        <button class="check-btn ${s.completed ? 'checked' : ''}" data-action="toggle-set" data-e="${ei}" data-s="${si}" aria-label="Mark set ${si + 1} ${s.completed ? 'incomplete' : 'complete'}" aria-pressed="${s.completed}">${icon('check', 19)}</button>
        <button class="icon-btn" data-action="remove-set" data-e="${ei}" data-s="${si}" aria-label="Remove set ${si + 1}">${icon('close', 16)}</button></div>`).join('')}</div>
      ${button('Add set', 'add-set', 'plus', 'text-btn', 'data-e="' + ei + '"')}</section>`;
    }).join('')}</div>
    <div class="bottom-actions">${button('Add exercise', 'add-active-exercise', 'plus', 'secondary')}</div>`;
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
  const views = { home, workouts, library, progress, profile, tracker, session: sessionDetails };
  app.innerHTML = shell(views[route]());
  document.title = 'Dummibell — ' + labels[route];
}
function showModal(title, body) {
  modal.innerHTML = `<div class="modal-head"><h2 id="modal-title">${title}</h2><button class="icon-btn" data-action="close-modal" aria-label="Close dialog">${icon('close', 19)}</button></div>${body}`;
  if (!modal.open) modal.showModal();
}
function closeModal() { if (modal.open) modal.close(); }
function confirmDialog(title, message, label, action) {
  confirmAction = action;
  showModal(title, `<p class="modal-description">${message}</p><div class="modal-actions">${button('Cancel', 'close-modal', null, 'secondary')}${button(label, 'confirm', null, 'primary')}</div>`);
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
    <div class="inline-field"><select id="editor-exercise" aria-label="Exercise to add"><option value="">Choose exercise</option>${optionsFor(editor.exercises)}</select>${button('Add', 'editor-add', 'plus', 'secondary')}</div></fieldset>
    <div class="modal-actions">${button('Cancel', 'close-modal', null, 'secondary')}<button class="btn primary" type="submit">${icon('check', 18)} Save workout</button></div></form>`);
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
    state.draft = newDraft(w, sortedSessions()); save(); closeModal(); go('tracker');
  };
  if (state.draft) confirmDialog('Replace active workout?', 'Your current unfinished workout will be discarded.', 'Replace workout', begin);
  else begin();
}
document.addEventListener('click', event => {
  const goButton = event.target.closest('[data-go]');
  if (goButton) { closeModal(); go(goButton.dataset.go); return; }
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const a = el.dataset.action, id = el.dataset.id;
  const i = Number(el.dataset.index), ei = Number(el.dataset.e), si = Number(el.dataset.s);
  const d = state.draft;
  if (a === 'close-modal') { closeModal(); return; }
  if (a === 'confirm') { const action = confirmAction; confirmAction = null; closeModal(); action?.(); return; }
  if (a === 'go-progress') { go('progress'); return; }
  if (a === 'resume') { go('tracker'); return; }
  if (a === 'start-picker') { startPicker(); return; }
  if (a === 'start') { startWorkout(id); return; }
  if (a === 'new-workout' || a === 'edit-workout') { editWorkout(id); return; }
  if (a === 'copy-workout') {
    const w = state.workouts.find(x => x.id === id); if (!w) return;
    state.workouts.push({ ...structuredClone(w), id: uid(), name: w.name + ' (copy)', days: [], starter: false, createdAt: new Date().toISOString() });
    changed('Workout duplicated'); return;
  }
  if (a === 'trash-workout') {
    const w = state.workouts.find(x => x.id === id); if (!w) return;
    confirmDialog('Delete workout?', 'Delete “' + esc(w.name) + '”? Completed sessions will remain in your history.', 'Delete workout', () => {
      state.workouts = state.workouts.filter(x => x.id !== id); changed('Workout deleted');
    }); return;
  }
  if (a.startsWith('editor-') && editor) {
    syncEditor();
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
      state.sessions.push(session); state.draft = null; save(); go('session', session.id); toast('Workout saved');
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
    const link = document.createElement('a'); link.href = url; link.download = 'dummibell-' + (recovery ? 'recovery-' : '') + localDate() + '.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); toast('Export prepared'); return;
  }
  if (a === 'import') { document.querySelector('#import-file').click(); return; }
  if (a === 'reset') {
    confirmDialog('Reset Dummibell data?', 'This removes your profile, routines and training history from this browser. Export a copy first if needed.', 'Reset data', () => {
      state = initialState(); changed('Workspace reset'); go('home');
    }); return;
  }
});
document.addEventListener('input', event => {
  const el = event.target;
  if (el.id === 'library-search') {
    libraryQuery = el.value; document.querySelector('#library-cards').innerHTML = libraryCards();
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
  if (el.id === 'library-group') { libraryGroup = el.value; document.querySelector('#library-cards').innerHTML = libraryCards(); }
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
    } catch { toast('This file is not a valid Dummibell export.'); }
    el.value = '';
  }
});
document.addEventListener('submit', event => {
  const form = event.target;
  if (!['workout-form', 'exercise-form', 'active-exercise-form', 'profile-form'].includes(form.id)) return;
  event.preventDefault();
  if (!form.reportValidity()) return;
  const fd = new FormData(form);
  if (form.id === 'workout-form') {
    syncEditor();
    if (!editor.name.trim() || !editor.exercises.length) { toast('Add a name and at least one exercise.'); return; }
    editor.name = editor.name.trim(); editor.description = editor.description.trim();
    const index = state.workouts.findIndex(w => w.id === editor.id);
    if (index >= 0) state.workouts[index] = editor; else state.workouts.push(editor);
    closeModal(); changed('Workout saved'); return;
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
    closeModal(); changed('Exercise added'); return;
  }
  if (form.id === 'profile-form') {
    state.user.name = String(fd.get('name')).trim();
    state.user.preferences = { theme: fd.get('theme'), unit: fd.get('unit'),
      restSeconds: Number(fd.get('restSeconds')), weeklyGoal: Number(fd.get('weeklyGoal')) };
    changed('Preferences saved');
  }
});
window.addEventListener('hashchange', readRoute);
readRoute();
