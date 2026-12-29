import { expect, test } from 'vitest'
import reference from './guard-reference.json'
import { decide, type Task } from '../src/lib/guard'

// The days from Parole's eval (eval/main.swift), and three states of the day on this page (P0 to P2).
const DAYS: Record<string, [number, Task[]]> = {
  A: [600, [{ title: 'Lab report', size: 120 }, { title: 'Gym', size: 60 }]],
  B: [600, [{ title: 'Thesis chapter', size: 360 }, { title: 'Laundry', size: 30 }]],
  C: [990, [{ title: 'History essay', size: 120, at: 1020 }, { title: 'Dishes', size: 15 }]],
  D: [840, [{ title: 'Problem set', size: 60, done: true }, { title: 'Call grandma', size: 15 }, { title: 'Groceries', size: 45 }]],
  E: [1070, [{ title: 'Soccer practice', size: 60, at: 1080, event: true }, { title: 'Study for bio exam', size: 120 }, { title: 'Email advisor', size: 15, done: true }]],
  F: [1140, [{ title: 'Internship applications', size: 120, done: true }, { title: 'Clean kitchen', size: 60, done: true }, { title: 'Read chapter 4', size: 45 }]],
  G: [660, [{ title: 'Dishes', size: 15 }, { title: 'Take out trash', size: 15 }, { title: 'Pay rent', size: 15 }, { title: 'Call mom', size: 15 }]],
  H: [780, [{ title: 'Portfolio website', size: 120 }, { title: 'Interview prep', size: 120 }, { title: 'Haircut', size: 30, done: true }]],
  P0: [780, [{ title: 'Finish essay', size: 120, at: 1020 }, { title: 'Gym', size: 60 }]],
  P1: [780, [{ title: 'Finish essay', size: 120, at: 1020 }, { title: 'Gym', size: 60, done: true }]],
  P2: [780, [{ title: 'Finish essay', size: 120, at: 1020, done: true }, { title: 'Gym', size: 60, done: true }]],
}
test('the guard on the page answers exactly like the Swift original', () => {
  const off = reference.flatMap((r) => {
    const [now, tasks] = DAYS[r.day], v = decide({ message: r.message, app: r.app, tasks, now, refusals: r.refusals, vague: r.vague, breaksTaken: r.breaks })
    const got = [v.decision, v.line, v.minutes, v.offer, v.finished === undefined ? undefined : v.finished + 1], want = [r.decision, r.line, r.minutes, (r as { offer?: number }).offer, r.finished[0]]
    return JSON.stringify(got) === JSON.stringify(want) ? [] : [{ day: r.day, message: r.message, got, want }]
  })
  expect(off).toEqual([])
  expect(reference.length).toBeGreaterThan(700)
})
