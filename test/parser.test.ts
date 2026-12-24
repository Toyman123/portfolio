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
  ['ohp 95x8\nhip thrust 185x8\n205x6', 'Shoulder Press: 95x8', 2],
  ['ohp 95x8\npumped 100x5', 'Shoulder Press: 95x8', 1],
  ['pec deck 120x', '', 1],
  ['bench 900x5@135', '', 1],
  ['lat pull-down 120x10', 'Lat Pulldown: 120x10', 0],
  ['bench 135 × 5', 'Bench Press: 135x5', 0],
])('%s', (note, sets, issues) => { expect(read(note)).toEqual([sets, issues]) })
