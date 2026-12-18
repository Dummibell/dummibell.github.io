export const groups = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core'];
export const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const uid = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
const catalog = [
  ['Dumbbell bench press', 'Chest', 'Dumbbells', 'Press the weights up from chest level with a controlled motion.'],
  ['Push-up', 'Chest', 'Bodyweight', 'Keep your body in a straight line as you lower and press up.'],
  ['Incline dumbbell press', 'Chest', 'Dumbbells', 'Press from an inclined bench through a comfortable range.'],
  ['Chest fly', 'Chest', 'Dumbbells', 'Bring your hands together with a slight bend in your elbows.'],
  ['Dumbbell row', 'Back', 'Dumbbells', 'Pull the weight toward your hip while keeping your back steady.'],
  ['Seated cable row', 'Back', 'Cable', 'Pull the handle toward your torso with a controlled motion.'],
  ['Lat pulldown', 'Back', 'Machine', 'Pull the bar toward your upper chest without swinging.'],
  ['Band row', 'Back', 'Resistance band', 'Pull the band toward your ribs while keeping your shoulders relaxed.'],
  ['Dumbbell shoulder press', 'Shoulders', 'Dumbbells', 'Press upward through a comfortable range with a steady torso.'],
  ['Lateral raise', 'Shoulders', 'Dumbbells', 'Raise your arms out to the sides with a slight elbow bend.'],
  ['Face pull', 'Shoulders', 'Cable', 'Pull the rope toward your face with controlled movement.'],
  ['Band pull-apart', 'Shoulders', 'Resistance band', 'Pull the band apart while keeping your shoulders relaxed.'],
  ['Dumbbell curl', 'Arms', 'Dumbbells', 'Bend your elbows to lift the weights without swinging.'],
  ['Hammer curl', 'Arms', 'Dumbbells', 'Curl with your palms facing inward.'],
  ['Triceps pushdown', 'Arms', 'Cable', 'Extend your elbows while keeping your upper arms steady.'],
  ['Band curl', 'Arms', 'Resistance band', 'Curl the band upward while keeping your elbows close.'],
  ['Goblet squat', 'Legs', 'Dumbbells', 'Hold a weight near your chest and squat through a comfortable range.'],
  ['Bodyweight squat', 'Legs', 'Bodyweight', 'Sit back and down, then stand with a steady motion.'],
  ['Reverse lunge', 'Legs', 'Bodyweight', 'Step back and lower with balance, then return to standing.'],
  ['Dumbbell Romanian deadlift', 'Legs', 'Dumbbells', 'Hinge at your hips with soft knees and a neutral back.'],
  ['Glute bridge', 'Legs', 'Bodyweight', 'Lift your hips from the floor and lower with control.'],
  ['Step-up', 'Legs', 'Bodyweight', 'Step onto a stable low platform and return with control.'],
  ['Dead bug', 'Core', 'Bodyweight', 'Extend opposite arm and leg while keeping your torso steady.'],
  ['Bird dog', 'Core', 'Bodyweight', 'Reach opposite arm and leg from hands and knees.'],
  ['Crunch', 'Core', 'Bodyweight', 'Lift your shoulders gently from the floor and lower slowly.'],
  ['Pallof press', 'Core', 'Cable', 'Press the handle forward while resisting rotation.']
];
export const builtins = catalog.map(([name, muscleGroup, equipment, description], i) => ({
  id: 'ex-' + (i + 1), name, muscleGroup, equipment, description, category: 'Strength'
}));
export function initialState() {
  const createdAt = new Date().toISOString();
  const routine = (id, name, description, ids) => ({
    id, name, description, exercises: ids.map(n => 'ex-' + n), days: [], createdAt, starter: true
  });
  return {
    version: 1,
    user: { id: uid(), name: '', preferences: { theme: 'light', unit: 'kg', restSeconds: 60, weeklyGoal: 3 } },
    workouts: [
      routine('starter-full', 'Full body foundation', 'A balanced introduction to full-body training.', [17, 5, 2, 23]),
      routine('starter-upper', 'Upper body essentials', 'A simple upper-body strength routine.', [1, 5, 9, 13]),
      routine('starter-lower', 'Lower body basics', 'A lower-body session with a focus on control.', [18, 19, 21, 24])
    ],
    customExercises: [], sessions: [], draft: null
  };
}
export const localDate = (date = new Date()) => {
  const d = new Date(date);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
};
export function weekDates(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start); d.setDate(start.getDate() + i); return d;
  });
}
export const toKg = (weight, unit) => unit === 'lbs' ? weight / 2.2046226218 : weight;
export const fromKg = (weight, unit) => unit === 'lbs' ? weight * 2.2046226218 : weight;
export const round = n => Math.round(n * 10) / 10;
export function volume(exercises) {
  return exercises.reduce((sum, ex) => sum + ex.sets.filter(s => s.completed).reduce((a, s) => a + s.weight * s.repetitions, 0), 0);
}
export function newSet(previous) {
  return { id: uid(), repetitions: previous?.repetitions ?? 8, weight: previous?.weight ?? 0, completed: false };
}
export function newDraft(workout, previousSessions = []) {
  return {
    id: uid(), workoutId: workout?.id ?? null, name: workout?.name ?? 'Quick workout',
    startedAt: new Date().toISOString(), restUntil: null,
    exercises: (workout?.exercises ?? []).map(exerciseId => {
      const previous = previousSessions.flatMap(s => s.exercises).find(e => e.exerciseId === exerciseId);
      return { exerciseId, sets: Array.from({ length: Math.max(previous?.sets.length ?? 3, 1) }, (_, i) => newSet(previous?.sets[i])) };
    })
  };
}
export function isState(value) {
  if (!value || value.version !== 1 || !value.user || !value.user.preferences ||
      typeof value.user.name !== 'string' || !Array.isArray(value.workouts) ||
      !Array.isArray(value.customExercises) || !Array.isArray(value.sessions)) return false;
  const p = value.user.preferences;
  if (!['light', 'dark', 'system'].includes(p.theme) || !['kg', 'lbs'].includes(p.unit) ||
      ![30, 60, 90, 120, 180].includes(p.restSeconds) || !Number.isInteger(p.weeklyGoal) ||
      p.weeklyGoal < 1 || p.weeklyGoal > 14) return false;
  const validSet = s => s && typeof s.id === 'string' && Number.isFinite(s.weight) && s.weight >= 0 &&
    Number.isInteger(s.repetitions) && s.repetitions >= 1 && typeof s.completed === 'boolean';
  const validExercises = list => Array.isArray(list) && list.every(e => e && typeof e.exerciseId === 'string' &&
    Array.isArray(e.sets) && e.sets.every(validSet));
  const validExercise = e => e && typeof e.id === 'string' && typeof e.name === 'string' &&
    groups.includes(e.muscleGroup) && typeof e.equipment === 'string';
  if (!value.customExercises.every(validExercise)) return false;
  const ids = new Set([...builtins, ...value.customExercises].map(e => e.id));
  if (ids.size !== builtins.length + value.customExercises.length) return false;
  const referencesExist = list => list.every(e => ids.has(e.exerciseId));
  return value.customExercises.every(validExercise) &&
    value.workouts.every(w => w && typeof w.id === 'string' && typeof w.name === 'string' &&
      Array.isArray(w.exercises) && w.exercises.every(id => ids.has(id)) &&
      Array.isArray(w.days) && w.days.every(d => days.includes(d))) &&
    value.sessions.every(s => s && typeof s.id === 'string' && typeof s.name === 'string' &&
      Number.isFinite(Date.parse(s.date)) && Number.isFinite(s.duration) && s.duration >= 0 &&
      validExercises(s.exercises) && referencesExist(s.exercises)) &&
    (value.draft == null || (typeof value.draft.id === 'string' && typeof value.draft.name === 'string' &&
      Number.isFinite(Date.parse(value.draft.startedAt)) && validExercises(value.draft.exercises) &&
      referencesExist(value.draft.exercises)));
}
