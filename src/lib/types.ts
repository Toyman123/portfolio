// The parts of OptimalLifts' types.ts that parser.ts needs.
export type SetEntry = { id: string; weight: number; reps: number; bodyweight: boolean; effort?: '1 RIR' | 'Failure' }
export type Exercise = { id: string; name: string; aliases: string[]; bodyweight: boolean; archived?: boolean }
export type ParsedExercise = { exercise: Exercise; sets: SetEntry[]; comment?: string; sourceLines: number[] }
export type ParseIssue = { line: number; text: string; message: string; kind: 'incomplete' | 'ambiguous' | 'unrecognized' }
export type ParseResult = { exercises: ParsedExercise[]; issues: ParseIssue[]; sessionComment?: string }
