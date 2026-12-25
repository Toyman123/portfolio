import { expect, test } from 'vitest'
import { EXERCISES } from '../src/lib/exercises'
import { parseWorkoutNote } from '../src/lib/parser'
const read = (note: string) => { const r = parseWorkoutNote(note, EXERCISES); return [r.exercises.map((e) => `${e.exercise.name}: ${e.sets.map((s) => `${s.weight}x${s.reps}`).join(' ')}`).join(' | '), r.issues.length] }
test.each([
  ['ohp 95x8\nbench 135x5\nsquat 225x5', 'Shoulder Press: 95x8 | Bench Press: 135x5 | Squat: 225x5', 0],
  ['bench 135x8 8 7', 'Bench Press: 135x8 135x8 135x7', 0],
  ['squats 225 for 5', 'Squat: 225x5', 0],
  ['bench 3x8@135 2x5@155', 'Bench Press: 135x8 135x8 135x8 155x5 155x5', 0],
  ['ohp 95 8,8,6', 'Shoulder Press: 95x8 95x8 95x6', 0],
  ['incline press 70x7 70x7', 'Incline Chest Press: 70x7 70x7', 0],
  ['lateral raises 3x12 @ 20\nfelt strong', 'Lateral Raise: 20x12 20x12 20x12', 0],
  ['pull-ups bw+25x6, x5', 'Pull Up: 25x6 25x5', 0],
  ['ohp 95x8\nthen 85x10', 'Shoulder Press: 95x8 85x10', 0],
  ['ohp 95x8\n105x5', 'Shoulder Press: 95x8 105x5', 0],
  ['ohp 95x8\nsled push 185x8\n205x6', 'Shoulder Press: 95x8', 2],
  ['ohp 95x8\npumped 100x5', 'Shoulder Press: 95x8', 1],
  ['pec deck 120x', '', 1],
  ['bench 900x5@135', '', 1],
  ['lat pull-down 120x10', 'Lat Pulldown: 120x10', 0],
  ['bench 135 × 5', 'Bench Press: 135x5', 0],
])('%s', (note, sets, issues) => { expect(read(note)).toEqual([sets, issues]) })

/* Every set as shown: weight, unit if one was typed, reps. "BW" is body weight. */
const shown = (note: string) => { const r = parseWorkoutNote(note, EXERCISES); return [r.exercises.map((e) => `${e.exercise.name}: ${e.sets.map((s) => `${s.bodyweight ? 'BW+' : ''}${s.weight}${s.unit ?? ''}x${s.reps}`).join(' ')}${e.comment ? ` (${e.comment})` : ''}`).join(' | '), r.issues.map((i) => i.kind).join()] }
test.each([
  // Units are kept, never converted or dropped
  ['bench 135 lbs x 8', 'Bench Press: 135lbx8'],
  ['bench 135lbs x 8', 'Bench Press: 135lbx8'],
  ['bench 135lbsx8', 'Bench Press: 135lbx8'],
  ['squat 60kg x 5', 'Squat: 60kgx5'],
  ['squat 60kg x 5, 70 x 5', 'Squat: 60kgx5 70kgx5'],
  ['squat 100kg x 5\n110 x 3', 'Squat: 100kgx5 110kgx3'],
  ['squat 62,5kg x 5', 'Squat: 62.5kgx5'],
  ['bench 135 lb x 5, 60 kg x 5', 'Bench Press: 135lbx5 60kgx5'],
  ['pull ups bw+20kg x 5', 'Pull Up: BW+20kgx5'],
  // Sets by reps, in the orders people write them
  ['bench 135 3x8', 'Bench Press: 135x8 135x8 135x8'],
  ['bench press 3x8 135', 'Bench Press: 135x8 135x8 135x8'],
  ['squat 225 5x5', 'Squat: 225x5 225x5 225x5 225x5 225x5'],
  ['squat 315x5x3', 'Squat: 315x5 315x5 315x5'],
  ['bench 3x8x135', 'Bench Press: 135x8 135x8 135x8'],
  ['bench 3 sets of 8 at 135', 'Bench Press: 135x8 135x8 135x8'],
  ['bench 135x8 for 3 sets', 'Bench Press: 135x8 135x8 135x8'],
  ['bench 3x8 60kg', 'Bench Press: 60kgx8 60kgx8 60kgx8'],
  // Lists of reps, and several weights on a line
  ['bench 135x8, 225 5,5,5', 'Bench Press: 135x8 225x5 225x5 225x5'],
  ['bench 135 x8 x8 x7', 'Bench Press: 135x8 135x8 135x7'],
  ['bench 135x8\nx7', 'Bench Press: 135x8 135x7'],
  ['leg press 1,035x5', 'Leg Press: 1035x5'],
  // Body weight
  ['pull ups 10,8,7', 'Pull Up: BW+0x10 BW+0x8 BW+0x7'],
  ['pull ups bw 3x8', 'Pull Up: BW+0x8 BW+0x8 BW+0x8'],
  ['squat bw x 20', 'Squat: BW+0x20'],
  // Two exercises on a line
  ['bench 135x8, squat 225x5', 'Bench Press: 135x8 | Squat: 225x5'],
  // Other numbers stay in the comment
  ['bench 135x8 rpe 8', 'Bench Press: 135x8 (rpe 8)'],
  ['bench 135x8 2 min rest', 'Bench Press: 135x8 (2 min rest)'],
  ['bench 135x8\nbench felt good and strong', 'Bench Press: 135x8 (felt good and strong)'],
])('reads %s', (note, sets) => { expect(shown(note)).toEqual([sets, '']) })
test.each([
  ['ohp 99999 8,8,999', '', 'ambiguous'],
  ['ohp 95 8,8,999', 'Shoulder Press: 95x8 95x8', 'incomplete'],
  ['bench 3x8', '', 'ambiguous'],
  ['bench x8', '', 'incomplete'],
  ['bench 8,8,8', '', 'incomplete'],
  ['bench 135x3x8', '', 'ambiguous'],
  ['bench 135 3 8', '', 'ambiguous'],
  ['bench 3x8 135, 145, 155', '', 'ambiguous'],
  ['lateral raises 20 12, 25 10', '', 'ambiguous'],
  ['bench 10 x 60kg', '', 'ambiguous'],
  ['bench 135x8-10', '', 'ambiguous'],
  ['bench 135x0', '', 'ambiguous'],
  ['squat 60 x 5, 70kg x 3', '', 'ambiguous'],
  ['bench 135x8, 155', 'Bench Press: 135x8', 'incomplete'],
  ['bench 135x8, zercher carry 45x8', 'Bench Press: 135x8', 'unrecognized'],
  ['ohp 95x8\nsled push 185 lbs x 8', 'Shoulder Press: 95x8', 'unrecognized'],
  ['ohp 95x8\nnordics 10,8,7', 'Shoulder Press: 95x8', 'unrecognized'],
])('flags %s', (note, sets, kind) => { expect(shown(note)).toEqual([sets, kind]) })
test('the page\'s own lines', () => {
  expect(shown('incline press 70x7 70x7\nohp 95 8,8,6\nlateral raises 3x12 @ 20\nfelt strong\npull ups bw+25x6, x5\ncable row 3x10 @ 120\npec deck 120x')).toEqual([
    'Incline Chest Press: 70x7 70x7 | Shoulder Press: 95x8 95x8 95x6 | Lateral Raise: 20x12 20x12 20x12 (felt strong) | Pull Up: BW+25x6 BW+25x5 | Seated Row: 120x10 120x10 120x10', 'incomplete'])
})
/* Sets go to the lift they were written for, however the lines are joined. */
test.each([
  ...['/', '+', 'superset', 'ss', 'superset with', 'then', 'and', ';', ''].map((join) => [`squat 225x5 ${join} bench 135x8`, 'Squat: 225x5 | Bench Press: 135x8']),
  ...['- squat 225x5', '\u2022 squat 225x5', '\u{1f4aa} squat 225x5', '(squat) 225x5', '1. squat 225x5', 'then squat 225x5', 'A2 squat 225x5'].map((line) => [`bench 135x8\n${line}`, 'Bench Press: 135x8 | Squat: 225x5']),
  ...['hip thrusts: 185x8', 'hip thrusts, 185x8', 'hip thrusts - 185x8'].map((line) => [`bench 135x8\n${line}`, 'Bench Press: 135x8 | Hip Thrust: 185x8']),
  ['bench 135x8 dips 45x8', 'Bench Press: 135x8 | Dip: BW+45x8'],
  ['bench 135x8\ndips x10\nplus dips +45x8', 'Bench Press: 135x8 | Dip: BW+0x10 BW+45x8'],
  ['bench 135x8\nwarm up squat 135x5', 'Bench Press: 135x8 | Squat: 135x5 (warm up)'],
  ['squat 100kg x 5\nbench 135x8\nsquat 225x3', 'Squat: 100kgx5 225x3 | Bench Press: 135x8'],
])('joins %s', (note, sets) => { expect(shown(note)).toEqual([sets, '']) })
test.each([
  '90s rest', '60s rest', '1:30 rest', '1 in the tank', '3 left in the tank', '1 rep short', 'rest 90', '@ 8', '2 rir', 'felt 9/10',
])('135x8 %s is one set and a note', (text) => { expect(shown(`bench 135x8 ${text}`)).toEqual([`Bench Press: 135x8 (${text})`, '']) })
test.each([
  ...['bench 135 8 reps 3 sets', 'bench 135 3 sets 8 reps', 'bench 3 sets 8 reps 135', 'bench 135x8 *3', 'bench 135x8 (x3)', 'bench 3x8 w/ 135'].map((line) => [line, 'Bench Press: 135x8 135x8 135x8']),
  ...['pull ups 3x8', 'pull ups 3 sets of 8', 'pull ups 3 sets 8 reps', 'pull ups 8 reps 3 sets'].map((line) => [line, 'Pull Up: BW+0x8 BW+0x8 BW+0x8']),
  ...['squat 225: 5,5,5', 'squat 225 - 5,5,5'].map((line) => [line, 'Squat: 225x5 225x5 225x5']),
  ['bench 135x10,185x8,225x5', 'Bench Press: 135x10 185x8 225x5'],
  ['bench 135/8', 'Bench Press: 135x8'],
  ['ohp 95 5 5', 'Shoulder Press: 95x5 95x5'],
  ['crunches 3x20', 'Crunch: BW+0x20 BW+0x20 BW+0x20'],
  ['push ups 45', 'Push Up: BW+0x45'],
  ['lateral raises 7.5x15', 'Lateral Raise: 7.5x15'],
  ['lateral raises 10x12', 'Lateral Raise: 10x12'],
  ['bench 135x8, 8, 7. Felt good', 'Bench Press: 135x8 135x8 135x7 (Felt good)'],
])('also reads %s', (note, sets) => { expect(shown(note)).toEqual([sets, '']) })
test.each([
  ['press 95x5', '', 'unrecognized'],
  ['rdl 135x10 x3', '', 'ambiguous'],
  ['bench 10x12', '', 'ambiguous'],
  ['lateral raises 5x15', '', 'ambiguous'],
  ['bench 3x8 @ 8', '', 'ambiguous'],
  ['pull ups assisted 40x8', '', 'ambiguous'],
  ['pull ups -20x8', '', 'ambiguous'],
  ["bench didn't get 225x5", '', 'ambiguous'],
  ['bench goal 225x5', '', 'ambiguous'],
  ['bench 1999x100', '', 'ambiguous'],
  ['bench 2000x5', '', 'ambiguous'],
  ['squat 45 45 45', '', 'ambiguous'],
  ['box squat 225x5', '', 'unrecognized'],
  ['bench 135x8\n225x5 squat', 'Bench Press: 135x8', 'ambiguous'],
  ['bench 135x8\nJP 25x10', 'Bench Press: 135x8', 'unrecognized'],
  ['bench 135x8\nzerchers\n185x8', 'Bench Press: 135x8 (zerchers)', 'unrecognized'],
  ['bench 135x8\nplank 60s', 'Bench Press: 135x8', 'unrecognized'],
  ['bench 135x8 30s x2', 'Bench Press: 135x8', 'ambiguous'],
])('also flags %s', (note, sets, kind) => { expect(shown(note)).toEqual([sets, kind]) })
test('every way of writing a set, on every lift, is read correctly or flagged', () => {
  const wrong: string[] = []
  const notes = ['', ' 90s rest', ' 1 in the tank, PR!']
  for (const lift of EXERCISES) for (const name of [lift.name, ...lift.aliases]) for (const text of notes) {
    const w = lift.bodyweight ? 25 : lift.typical!, ways: [string, number[]][] = [
      [`${w}x8`, [8]], [`${w} lb x 8`, [8]], [`3x8 @ ${w}`, [8, 8, 8]], [`3x8 @ ${w}kg`, [8, 8, 8]], [`${w} 3x8`, [8, 8, 8]], [`${w} for 3 sets of 8`, [8, 8, 8]], [`${w} x 8, 7, 6`, [8, 7, 6]], [`${w}x8x3`, [8, 8, 8]]]
    for (const [way, reps] of ways) for (const [before, after] of [['', ''], ['bench 100x1\n', ''], ['bench 100x1, ', ' + squat 100x2']]) {
      const { exercises, issues } = parseWorkoutNote(`${before}${name} ${way}${text}${after}`, EXERCISES)
      if (issues.length) continue
      const got = exercises.find((e) => e.exercise.id === lift.id)?.sets.filter((s) => !(s.weight === 100 && s.reps < 3))
      const total = exercises.reduce((n, e) => n + e.sets.length, 0)
      if (JSON.stringify(got?.map((s) => [s.weight, s.reps])) !== JSON.stringify(reps.map((r) => [w, r])) || total !== reps.length + (before ? 1 : 0) + (after ? 1 : 0)) wrong.push(`${before}${name} ${way}${text}${after}`)
    }
  }
  expect(wrong).toEqual([])
}, 20000)
