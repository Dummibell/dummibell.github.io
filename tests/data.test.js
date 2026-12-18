import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, isState, builtins, weekDates, localDate, toKg, fromKg, volume, newSet, newDraft } from '../src/data.js';

test('a fresh workspace has valid starter routines and no invented history', () => {
  const state = initialState();
  assert.equal(isState(state), true);
  assert.equal(state.sessions.length, 0);
  assert.equal(state.draft, null);
  assert.ok(state.workouts.length > 0);
  assert.ok(state.workouts.every(w => w.exercises.every(id => builtins.some(e => e.id === id))));
});
test('weeks start Monday and include seven local dates', () => {
  const dates = weekDates(new Date(2026, 11, 18, 12));
  assert.equal(localDate(dates[0]), '2026-12-14');
  assert.equal(localDate(dates[6]), '2026-12-20');
  assert.equal(dates.length, 7);
});
test('weight conversion round trips', () => {
  for (const unit of ['kg', 'lbs']) {
    assert.ok(Math.abs(fromKg(toKg(42.5, unit), unit) - 42.5) < 1e-8);
  }
});
test('volume includes completed sets only', () => {
  const sets = [{ weight: 5, repetitions: 8, completed: true }, { weight: 10, repetitions: 5, completed: false }];
  assert.equal(volume([{ exerciseId: 'ex-1', sets }]), 40);
});
test('drafts use previous performance without marking sets complete', () => {
  const previous = [{ exercises: [{ exerciseId: 'ex-1', sets: [{ weight: 5, repetitions: 10, completed: true }] }] }];
  const draft = newDraft({ id: 'w', name: 'Routine', exercises: ['ex-1'] }, previous);
  assert.equal(draft.exercises[0].sets[0].weight, 5);
  assert.equal(draft.exercises[0].sets[0].repetitions, 10);
  assert.equal(draft.exercises[0].sets[0].completed, false);
  assert.equal(newSet().weight, 0);
});
test('invalid exports and missing exercise references are rejected', () => {
  assert.equal(isState(null), false);
  const state = initialState();
  state.workouts[0].exercises.push('missing');
  assert.equal(isState(state), false);
  const invalid = initialState();
  invalid.user.preferences.unit = 'invalid';
  assert.equal(isState(invalid), false);
});
test('a workspace with a valid draft survives JSON serialization', () => {
  const state = initialState();
  state.draft = newDraft(state.workouts[0]);
  assert.equal(isState(JSON.parse(JSON.stringify(state))), true);
});
