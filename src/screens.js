import { icon } from './icons.js';
import { days, groups, volume } from './data.js';

// Screen composition stays separate from persistence and action handling.
export function createScreens(ctx) {
  const { esc, button, pageHead, sectionHead, empty, exercise, allExercises, unit, weightText,
    fmtDate, durationText, countText, sortedSessions, weekInfo, historyFor, chart, weeklyFrequency,
    restText, sessionRow, sessionDetails } = ctx;
  const state = () => ctx.getState();
  const link = (label, page, id = '', extra = '') => `<button class="list-row ${extra}" data-go="${page}" data-id="${esc(id)}"><span>${label}</span>${icon('chevron', 17)}</button>`;
  const actionRow = (label, action, value = '') => `<button class="list-row" data-action="${action}"><span>${label}</span><span class="row-value">${esc(value)} ${icon('chevron', 17)}</span></button>`;
  const group = rows => `<div class="row-group">${rows}</div>`;
  const heading = title => `<div class="block-heading">${title}</div>`;
  function home() {
    const s = state(), { dates, keys, sessions } = weekInfo();
    const today = days[(new Date().getDay() + 6) % 7];
    const plan = s.workouts.find(w => w.days.includes(today)) ?? s.workouts[0];
    const name = s.user.name.trim().split(/\s+/)[0];
    const next = s.draft ? `<div class="next-workout"><div class="eyebrow">In progress</div><h2>${esc(s.draft.name)}</h2>
      ${button('Resume workout', 'resume', 'play')}</div>` : plan ?
      `<div class="next-workout"><div class="eyebrow">${plan.days.includes(today) ? 'Today’s workout' : 'Suggested workout'}</div>
      <h2>${esc(plan.name)}</h2><p>${countText(plan.exercises.length, 'exercise')}</p>
      ${button('Start workout', 'start', 'play', 'primary', 'data-id="' + esc(plan.id) + '"')}</div>` :
      `<div class="next-workout"><div class="eyebrow">Training</div><h2>Start a workout</h2>
      ${button('Choose workout', 'start-picker', 'play')}</div>`;
    return pageHead(name ? 'Welcome back, ' + esc(name) : 'Your training', '') + next +
      `<section class="week-section">${sectionHead('This week', countText(sessions.length, 'session'))}
      <div class="week-strip">${dates.map((d, i) => {
        const trained = sessions.some(x => ctx.localDate(x.date) === keys[i]);
        return `<div class="week-day ${trained ? 'done' : ''} ${keys[i] === ctx.localDate() ? 'current' : ''}" aria-label="${days[i]}${trained ? ', trained' : ''}">
          <span>${days[i].slice(0, 1)}</span><i>${trained ? icon('check', 15) : ''}</i></div>`;
      }).join('')}</div></section>
      <section class="home-history">${group(link('Training history', 'history'))}</section>`;
  }
  function workouts() {
    const s = state();
    return pageHead('Training', '') +
      `<div class="screen-actions">${button('Quick workout', 'start-quick', 'play')}${button('New routine', 'new-workout', 'plus', 'secondary')}</div>
      ${heading('Routines')}${s.workouts.length ? group(s.workouts.map(w => link(
        `<strong>${esc(w.name)}</strong><small>${countText(w.exercises.length, 'exercise')}${w.days.length ? ' · ' + w.days.map(d => d.slice(0, 3)).join(', ') : ''}</small>`,
        'workout', w.id)).join('')) : empty('workout', 'No routines yet', 'Create a routine to plan your training.')}
      <div class="separate-link">${group(link('Exercise library', 'library'))}</div>`;
  }
  function workout() {
    const w = state().workouts.find(x => x.id === ctx.getId());
    if (!w) return pageHead('Routine unavailable', 'This routine may have been removed.');
    return pageHead(esc(w.name), esc(w.description || '')) +
      `<div class="screen-actions">${button('Start workout', 'start', 'play', 'primary', 'data-id="' + esc(w.id) + '"')}
      ${button('Options', 'workout-options', 'settings', 'secondary', 'data-id="' + esc(w.id) + '"')}</div>
      ${heading('Exercises')}${group(w.exercises.map((id, i) => `<button class="list-row" data-action="exercise-detail" data-id="${esc(id)}">
      <span><strong>${i + 1}. ${esc(exercise(id)?.name ?? 'Unknown exercise')}</strong><small>${esc(exercise(id)?.muscleGroup ?? '')}</small></span>${icon('chevron', 17)}</button>`).join(''))}
      ${w.days.length ? '<p class="detail-note">Training days · ' + w.days.map(d => d.slice(0, 3)).join(', ') + '</p>' : ''}`;
  }
  function libraryCards() {
    const q = ctx.getQuery().trim().toLowerCase(), g = ctx.getGroup();
    const list = allExercises().filter(e => (!g || e.muscleGroup === g) &&
      (!q || [e.name, e.muscleGroup, e.equipment].some(v => v.toLowerCase().includes(q))));
    return list.length ? group(list.map(e => `<button class="list-row" data-action="exercise-detail" data-id="${esc(e.id)}">
      <span><strong>${esc(e.name)}</strong><small>${esc(e.muscleGroup)} · ${esc(e.equipment)}</small></span>${icon('chevron', 17)}</button>`).join('')) :
      empty('search', 'No matching exercises', 'Try another search or filter.');
  }
  function library() {
    return pageHead('Exercise library', '', button('Add', 'new-exercise', 'plus', 'secondary')) +
      `<div class="filters"><label class="search-field">${icon('search', 19)}<input id="library-search" type="search" placeholder="Search exercises" value="${esc(ctx.getQuery())}" aria-label="Search exercises"></label>
      <select id="library-group" aria-label="Muscle group"><option value="">All groups</option>${groups.map(g => `<option ${g === ctx.getGroup() ? 'selected' : ''}>${g}</option>`).join('')}</select></div>
      <div id="library-cards">${libraryCards()}</div>`;
  }
  function tracker() {
    const d = state().draft;
    if (!d) return pageHead('Active workout', '') + button('Choose workout', 'start-picker', 'play');
    const index = Math.max(0, Math.min(ctx.getIndex(), d.exercises.length - 1));
    const e = d.exercises[index], prev = e && historyFor(e.exerciseId)[0];
    return pageHead(esc(d.name), '') +
      `<div class="tracker-tools">${button('Exercises', 'choose-active', 'layers', 'secondary')}
      ${button('Options', 'tracker-options', 'settings', 'secondary')}</div>
      ${e ? `<section class="active-exercise"><div class="eyebrow">Exercise ${index + 1} of ${d.exercises.length}</div>
      <h2>${esc(exercise(e.exerciseId)?.name ?? 'Unknown exercise')}</h2>
      ${prev ? '<p>Previous · ' + prev.sets.map(s => weightText(s.weight) + ' ' + unit() + ' × ' + s.repetitions).join(' · ') + '</p>' : ''}
      <div class="set-table"><div class="set-header"><span>Set</span><span>${unit()}</span><span>Reps</span><span>Done</span><span></span></div>
      ${e.sets.map((s, si) => `<div class="set-row ${s.completed ? 'completed' : ''}"><strong>${si + 1}</strong>
        <input aria-label="Set ${si + 1} weight" type="number" inputmode="decimal" min="0" max="10000" step="any" required value="${ctx.displayWeight(s.weight)}" data-set-field="weight" data-e="${index}" data-s="${si}">
        <input aria-label="Set ${si + 1} repetitions" type="number" inputmode="numeric" min="1" max="10000" step="1" required value="${s.repetitions}" data-set-field="repetitions" data-e="${index}" data-s="${si}">
        <button class="check-btn ${s.completed ? 'checked' : ''}" data-action="toggle-set" data-e="${index}" data-s="${si}" aria-label="Mark set ${si + 1} ${s.completed ? 'incomplete' : 'complete'}" aria-pressed="${s.completed}">${icon('check', 18)}</button>
        <button class="icon-btn" data-action="remove-set" data-e="${index}" data-s="${si}" aria-label="Remove set ${si + 1}">${icon('close', 16)}</button></div>`).join('')}</div>
      ${button('Add set', 'add-set', 'plus', 'text-btn', 'data-e="' + index + '"')}</section>
      <div class="exercise-pagination">${button('Previous', 'previous-exercise', null, 'secondary', index === 0 ? 'disabled' : '')}
      ${button('Next', 'next-exercise', 'arrow', 'secondary', index >= d.exercises.length - 1 ? 'disabled' : '')}</div>` :
      empty('workout', 'Add your first exercise', 'Choose a movement to begin logging sets.')}
      <div class="timer-bar">${icon('clock', 19)}<span>Rest</span><strong id="rest-count">${restText()}</strong>
      ${button('Start', 'rest', null, 'text-btn')}${button('Stop', 'stop-rest', null, 'text-btn')}</div>
      <div class="screen-actions">${button('Add exercise', 'add-active-exercise', 'plus', 'secondary')}
      ${button('Finish workout', 'finish', 'check')}</div>`;
  }
  function progress() {
    const s = state(), { sessions } = weekInfo();
    return pageHead('Progress', '') +
      `<div class="metric-summary"><strong>${s.sessions.length}</strong><span>workouts completed</span></div>
      ${heading('Explore')}${group(link('Weekly frequency', 'frequency') + link('Weight progression', 'exercise-progress') +
        link('Personal records', 'records') + link('Training history', 'history'))}
      <p class="detail-note">${countText(sessions.length, 'session')} this week</p>`;
  }
  function frequency() {
    return pageHead('Weekly frequency', 'Sessions over the last six weeks') +
      (state().sessions.length ? weeklyFrequency() : empty('calendar', 'No sessions yet', 'Your activity will appear here.'));
  }
  function ids() { return [...new Set(sortedSessions().flatMap(s => s.exercises.map(e => e.exerciseId)))]; }
  function exerciseProgress() {
    const list = ids(), selected = list.includes(ctx.getProgress()) ? ctx.getProgress() : list[0] ?? '';
    const hist = historyFor(selected);
    const points = [...hist].reverse().map(h => ({ date: h.session.date, weight: Math.max(...h.sets.map(s => s.weight)) }));
    return pageHead('Weight progression', '') + (list.length ?
      `<label class="field">Exercise<select id="progress-exercise">${list.map(id => `<option value="${esc(id)}" ${id === selected ? 'selected' : ''}>${esc(exercise(id)?.name ?? '')}</option>`).join('')}</select></label>
      ${points.some(p => p.weight > 0) ? chart(points) : empty('chart', 'No weight recorded', 'External weights will appear here.')}
      ${heading('Sessions')}${group(hist.map(h => link(`<strong>${esc(h.session.name)}</strong><small>${fmtDate(h.session.date)} · ${countText(h.sets.length, 'set')}</small>`, 'session', h.session.id)).join(''))}` :
      empty('chart', 'No exercise history', 'Complete a workout to see progression.'));
  }
  function records() {
    const list = ids().map(id => ({ id, weight: Math.max(0, ...historyFor(id).flatMap(h => h.sets.map(s => s.weight))) })).filter(x => x.weight > 0);
    return pageHead('Personal records', 'Highest recorded external weight') +
      (list.length ? group(list.map(r => `<div class="list-row static-row"><span>${esc(exercise(r.id)?.name ?? '')}</span><strong>${weightText(r.weight)} ${unit()}</strong></div>`).join('')) :
        empty('trophy', 'No records yet', 'Your recorded weights will appear here.'));
  }
  function history() {
    return pageHead('Training history', '') + (state().sessions.length ?
      group(sortedSessions().map(s => link(`<strong>${esc(s.name)}</strong><small>${fmtDate(s.date)} · ${durationText(s.duration)}</small>`, 'session', s.id)).join('')) :
      empty('clock', 'No sessions yet', 'Completed workouts will appear here.'));
  }
  function profile() {
    return pageHead('Profile', '') + group(actionRow('Display name', 'setting-name', state().user.name || 'Not set')) +
      `<div class="separate-link">${group(link('Settings', 'settings'))}</div>`;
  }
  function settings() {
    const p = state().user.preferences;
    const theme = { light: 'Light', dark: 'Dark', system: 'Device setting' }[p.theme];
    return pageHead('Settings', '') + heading('Training') +
      group(actionRow('Weight units', 'setting-unit', p.unit) + actionRow('Rest timer', 'setting-rest', p.restSeconds + ' sec') +
        actionRow('Weekly goal', 'setting-goal', p.weeklyGoal + ' sessions')) +
      heading('Appearance') + group(actionRow('Theme', 'setting-theme', theme)) +
      heading('Workspace') + group(link('Data management', 'data')) +
      '<p class="detail-note">FORMA · Version 1.0</p>';
  }
  function data() {
    return pageHead('Data management', 'Your workspace is stored in this browser.') +
      group(actionRow('Export data', 'export') + actionRow('Import data', 'import') +
        (ctx.hasRecovery() ? actionRow('Export recovery copy', 'export-recovery') : '') + actionRow('Reset data', 'reset')) +
      '<input type="file" id="import-file" accept="application/json,.json" hidden>';
  }
  function finished() {
    const s = state().sessions.find(x => x.id === ctx.getId());
    if (!s) return pageHead('Session unavailable', '') + link('Training history', 'history');
    return pageHead('Workout complete', esc(s.name)) +
      `<div class="completion-summary"><div><strong>${durationText(s.duration)}</strong><span>Duration</span></div>
      <div><strong>${countText(s.exercises.length, 'exercise')}</strong><span>Recorded</span></div></div>
      <div class="screen-actions">${button('Done', 'finish-home', 'check')}${button('View session', 'session', 'chevron', 'secondary', 'data-id="' + esc(s.id) + '"')}</div>`;
  }
  return { home, workouts, workout, library, libraryCards, tracker, progress, frequency, records,
    'exercise-progress': exerciseProgress, history, profile, settings, data, finished, session: sessionDetails };
}
