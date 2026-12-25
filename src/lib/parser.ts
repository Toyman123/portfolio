// Based on OptimalLifts' src/parser.ts, rewritten here to be strict: a line is logged only when every part of it is an
// exercise on the list, a set, a unit or a word lifters use in notes. Anything else with numbers in it is flagged.
import type { Lift } from './exercises'
import type { ParsedExercise, ParseIssue, ParseResult, SetEntry } from './types'

type Unit = 'lb' | 'kg'
export type LoggedSet = SetEntry & { unit?: Unit }
export type LoggedExercise = Omit<ParsedExercise, 'sets'> & { sets: LoggedSet[] }
type Problem = { kind: ParseIssue['kind']; message: string }
type Load = { weight: number; unit?: Unit; bodyweight: boolean }
type Kind = 'exercise' | 'number' | 'x' | 'bw' | '@' | '+' | 'sign' | 'range' | ',' | ':' | 'for' | 'of' | 'joiner' | 'note' | 'mark' | 'word' | 'count' | 'undone' | 'bad'
type Token = {
  kind: Kind; at: number; end: number; value: number; unit?: Unit; exercise?: Lift
  role?: 'sets' | 'reps' // "3 sets", "8 reps"
  glued?: boolean // an x written against the reps, "x8"
  star?: boolean // "*3"
  soft?: boolean // a colon, slash or dash, which may stand between a weight and its reps
}

const uid = () => Math.random().toString(36).slice(2, 10)
const UNIT = '(?:lbs?|pounds?|kgs?|kilos?|kilograms?)(?![a-wyz])|#'
const UNFINISHED: Problem = { kind: 'incomplete', message: 'Finish the set by adding reps after ×.' }
const NEEDS_BOTH: Problem = { kind: 'incomplete', message: 'A completed set needs both weight and reps.' }
const TOO_HIGH: Problem = { kind: 'ambiguous', message: 'Check the numbers. That weight or rep count looks wrong.' }
const WHICH_UNIT: Problem = { kind: 'ambiguous', message: 'Write lb or kg after each weight on this line.' }
const NOT_DONE: Problem = { kind: 'ambiguous', message: 'This reads like a goal or a miss. Write only the sets you finished.' }
const NOT_LISTED: Problem = { kind: 'unrecognized', message: 'Not an exercise on the list. Try another name for it.' }
const NOT_FIRST: Problem = { kind: 'ambiguous', message: 'Start the line with the exercise, then its sets.' }

const words = (list: string) => new Set(list.split(' '))
const JOINERS = words('my then and plus also now superset ss supersetted with followed by')
const NOTES = words(`the a in on off to up was is it this that but so very really pretty super too still just all through
  warm warmup work working top back backoff drop dropset down last first final main heavy light easy hard set sets amrap pr pb burnout finisher day today again
  pause paused tempo slow controlled touch go strict close wide narrow neutral medium grip machine weighted belt beltless raw sleeves wraps straps
  felt feel feels good great strong weak tired sore solid clean smooth rough tough ok okay fine better best nice bad shaky fast fresh energy form rest spotter spotted failure`)
const COUNTS = words('one two three four five six seven eight nine ten twice thrice double triple couple few half plate plates bar')
const UNDONE = words("didn't didnt couldn't couldnt can't cant won't wont not goal goals target miss missed fail failed skip skipped plan planned tomorrow yesterday week month next hope hopefully need needs would could will gonna later max want wanted try trying tried attempt attempted should instead assisted almost")

const pattern = (name: string) => `${name.split(/[\s-]/).join('[\\s-]*')}(?:e?s)?(?![a-z])`
let known: { list: Lift[]; any: string; each: { exercise: Lift; exact: RegExp }[] } | undefined
function namesOf(list: Lift[]) {
  if (known?.list === list) return known
  const names = list.flatMap((exercise) => [exercise.name, ...exercise.aliases].map((name) => ({ exercise, name }))).sort((a, b) => b.name.length - a.name.length)
  return known = { list, any: names.map((n) => pattern(n.name)).join('|'), each: names.map((n) => ({ exercise: n.exercise, exact: new RegExp(`^${pattern(n.name)}$`, 'i') })) }
}

const clean = (line: string) => line.normalize('NFKC')
  .replace(/[\u200b-\u200d\u2060\ufeff\ufe0f\u20e3]|\p{Emoji_Modifier}/gu, '')
  .replace(/\p{Extended_Pictographic}+/gu, ', ')
  .replace(/[’‘]/g, "'").replace(/[–—−]/g, '-').replace(/(?:->|→|⇒)/g, ',')
  .replace(/^[\s,]*(?:[-•·▪‣*>✓☐]+|\[[ x]?\])\s*/i, '').replace(/^(?:\(?\d{1,2}[.)](?!\d)|[a-d]\d[.):]?(?=\s))\s*/i, '')
  .replace(/×/g, 'x')
  .replace(/(\d),(5|25|50|75)(?=\s*(?:kg|kilo))/gi, '$1.$2')
  .replace(/(?<![\d,.x@/]\s*)([12]),(\d{3})(?![\d,.])/gi, '$1$2')
  .replace(/\bset\s*#?\d+(?:\s*:|(?=\s+\d+(?:\.\d+)?\s*x))/gi, '')
  .replace(/([x*]\s*\d+(?:\s*reps?)?|\d\s*sets?|sets?\s+of\s+\d+)\s+(?:w\/|with|using)\s*(?=\d+(?:\.\d+)?(?![\d:]|\s*(?:s|secs?|seconds?|m|mins?|minutes?)\b))/gi, '$1 @ ')
  .replace(/(\d(?:\s*reps?)?)\s+at\s+(?=\d+(?:\.\d+)?(?![\d:]|\s*[ap]m\b))/gi, '$1 @ ')
  .trim()

/* Numbers that belong to a note: effort, rest, clock times. */
const TIME = '(?:s|secs?|seconds?|m|mins?|minutes?|hrs?|hours?)(?![a-z])'
const ASIDE = [
  '(?:@\\s*)?(?:rpe|rir)\\s*\\d+(?:\\.\\d+)?(?![\\d.x])', '(?<!x\\s*)\\d+(?:\\.\\d+)?\\s*(?:rpe|rir)(?![a-z])(?!\\s*\\d(?:\\.\\d)?(?![\\d.]|\\s*(?:x|\\*|sets?)))',
  '\\d+\\s*(?:more\\s+)?(?:reps?\\s+)?(?:left\\s+)?in\\s+(?:the\\s+)?(?:tank|reserve)(?![a-z])',
  '\\d+\\s*reps?\\s+(?:short|shy|left)(?![a-z])', '\\d+\\s+(?:spotted|forced|partials?|negatives?)(?![a-z])',
  '(?:at\\s+)?\\d{1,2}(?::\\d\\d)?\\s*[ap]m(?![a-z])', '\\d{1,2}:\\d\\d(?!\\d)(?!\\s*x)(?:\\s*rest(?![a-z]))?', `(?<!x\\s*)\\d+(?:\\.\\d+)?\\s*${TIME}(?!\\s*x\\s*\\d)(?:\\s*rest(?![a-z]))?`,
  `rest(?:ed)?\\s*:?\\s*\\d+(?::\\d\\d)?(?!\\d|\\.\\d|\\s*x)(?:\\s*${TIME})?`, 'felt\\s+(?:like\\s+)?(?:an?\\s+)?\\d+(?:/10|%)(?!\\d)', 'not\\s+(?:(?:too|so|that|very)\\s+)?(?:bad|hard|heavy|easy|tired|good|great)(?![a-z])', 'no\\s+(?:belt|wraps|sleeves|straps|spotter|rest|pause)(?![a-z])',
].join('|')

function tokenize(source: string, list: Lift[]): Token[] {
  const names = namesOf(list), tokens: Token[] = []
  const reader = new RegExp([
    `(?<aside>${ASIDE})`, `(?<exercise>${names.any})`,
    `(?<number>\\d+(?:\\.\\d+)?)(?!\\d|\\.\\d)(?:\\s*(?<unit>${UNIT})\\.?)?(?:\\s*(?<role>reps?|sets?)(?![a-wyz]))?(?![a-wyz])`,
    '(?<bw>(?:body\\s?weight|bw)(?![a-wyz]))', '(?<x>(?<=\\d\\s*)[x*]|x(?![a-z])|\\*(?=\\s*\\d))',
    "(?<word>[a-z][a-z']*(?!\\d)|\\d*[a-z][a-z0-9']*)", '(?<mark>\\S)',
  ].join('|'), 'gi')
  for (const match of source.matchAll(reader)) {
    const at = match.index, text = match[0], end = at + text.length, g = match.groups!, before = source[at - 1] ?? ' ', next = source[end] ?? ' '
    const add = (kind: Kind, more: Partial<Token> = {}) => tokens.push({ kind, at, end, value: 0, ...more })
    const low = text.toLowerCase(), digits = /\d/.test(before) && /\d/.test(next)
    if (g.aside) add('note')
    else if (g.exercise) add('exercise', { exercise: names.each.find((n) => n.exact.test(text))!.exercise })
    else if (g.number) add('number', { value: +g.number, unit: g.unit ? (/^k/i.test(g.unit) ? 'kg' : 'lb') : undefined, role: g.role ? (/^s/i.test(g.role) ? 'sets' : 'reps') : undefined })
    else if (g.bw) add('bw')
    else if (g.x) add('x', { glued: /[\s,(]/.test(before) && /\d/.test(next), star: text === '*' })
    else if (g.word) add(low === 'for' || low === 'of' ? low : JOINERS.has(low) ? 'joiner' : NOTES.has(low) ? 'note' : COUNTS.has(low) ? 'count' : UNDONE.has(low) ? 'undone' : /\d/.test(low) ? 'bad' : 'word')
    else if (text === '-') add(digits ? 'range' : /\d/.test(next) ? 'sign' : ',', { soft: true })
    else if (text === '+') add(/\d/.test(before) && !/^\s*\d/.test(source.slice(end)) ? 'mark' : '+')
    else if (text === '/') add(',', { soft: digits })
    else if (text === ':') add(':', { soft: true })
    else if (/[,;&|]/.test(text) || (text === '.' && !digits)) add(',')
    else if (text === '@') add('@')
    else add(/[()[\]!"'~]/.test(text) ? 'mark' : 'bad')
  }
  // "bench 135x8, 2. squat 225x5": a list number, or a set of 2?
  tokens.forEach((n, at) => {
    const target = tokens[at + 2]?.kind === 'mark' ? at + 3 : at + 2
    if (n.kind === 'number' && n.value < 5 && !['x', '@'].includes(tokens[at - 1]?.kind) && /[.)]/.test(source[tokens[at + 1]?.at] ?? '') && tokens[target]?.kind === 'exercise') n.kind = 'bad'
  })
  return joinSets(tokens)
}

/* "3 sets of 8", "3 sets 8 reps" and "8 reps 3 sets" all become 3 x 8, with the 3 marked as sets. */
function joinSets(t: Token[]) {
  const out: Token[] = []
  for (let i = 0; i < t.length; i++) {
    const a = t[i], link = ['of', 'x', ',', 'for'].includes(t[i + 1]?.kind) ? 1 : 0, b = t[i + 1 + link], after = t[i + 2 + link]
    const pair = a.kind === 'number' && b?.kind === 'number' && !a.unit && !b.unit
    const forward = pair && a.role === 'sets' && b.role !== 'sets' && after?.kind !== 'x' && t[i + 1].kind !== 'for'
    const backward = pair && a.role === 'reps' && b.role === 'sets' && out.at(-1)?.kind !== 'x'
    if (!forward && !backward) { out.push(a); continue }
    const [sets, reps] = forward ? [a, b] : [b, a], span = { at: a.at, end: b.end }
    out.push({ ...sets, ...span, role: 'sets' }, { kind: 'x', value: 0, ...span }, { ...reps, ...span })
    i += 1 + link
  }
  return out
}

function readSets(t: Token[], exercise: Lift, source: string, before?: Load) {
  const { bodyweight, typical = 50 } = exercise, sets: LoggedSet[] = [], used = new Set<Token>()
  let i = 0, problem: Problem | undefined, stop = false, last = before
  const is = (at: number, ...kinds: Kind[]) => kinds.includes(t[at]?.kind)
  const number = (at: number) => is(at, 'number')
  const times = (at: number) => is(at, 'x') && number(at + 1)
  const fail = (why: Problem, end = true) => { problem ??= why; stop ||= end }
  const example = typical || 25
  const UNCLEAR: Problem = { kind: 'ambiguous', message: `Could not confidently read these sets. Try “${bodyweight ? 'bw x 8' : `${example}x8`}” or “3x8 @ ${example}”.` }
  const load = (n: Token): Load => ({ weight: n.value, unit: n.unit, bodyweight })
  /* Could this number be a weight, not a count of sets? Nobody squats 12 lb, and nobody does 10 or 7.5 sets of lateral raises. */
  const heavy = (n: Token, reps = 0) => !n.role && (!!n.unit || !Number.isInteger(n.value) || n.value > (!bodyweight && typical >= 95 ? 19 : 10) || (!bodyweight && typical <= 50 && n.value === 10 && reps > 10))

  function save(from: Load, reps: number[], next: number) {
    const unit = from.unit ?? (from.weight ? last?.unit : undefined)
    const most = (bodyweight ? 300 : ['leg-press', 'calf-raise', 'hack-squat'].includes(exercise.id) ? 1500 : 1000) * (unit === 'kg' ? .4536 : 1)
    const mostReps = from.weight > 300 ? 30 : 100
    if (from.weight > most || (!from.weight && !from.bodyweight) || !reps.length || reps.length > 20 || reps.some((r) => !Number.isInteger(r) || r < 1 || r > mostReps)) return fail(TOO_HIGH)
    if (from.weight && !unit && t.slice(i).some((n) => n.unit === 'kg')) return fail(WHICH_UNIT)
    last = { ...from, unit: unit ?? last?.unit }
    for (const r of reps) sets.push({ id: uid(), weight: from.weight, reps: r, bodyweight: from.bodyweight, ...(unit && from.weight ? { unit } : {}) })
    for (; i < next; i++) used.add(t[i])
  }
  const saveEqual = (from: Load, count: number, reps: number, next: number) => Number.isInteger(count) && count >= 1 && count <= 20 ? save(from, Array(count).fill(reps), next) : fail(UNCLEAR)

  /* Reps that share one weight: "8", "8,8,7" or "8 8 7". Stops where another weight starts. */
  function saveList(from: Load, first: number, withX = false, spacedX = false) {
    const reps = [t[first].value]
    let next = first + 1, commas = 0, spaces = 0
    for (;;) {
      const n = is(next, ',') ? next + 1 : next
      if (!number(n) || t[n].unit || t[n].role === 'sets' || is(n + 1, 'x', '@', 'for', 'range', ':') || (number(n + 1) && times(n + 2)) || t[n].value > Math.max(30, reps[0])) break
      if (n > next) commas++; else spaces++
      reps.push(t[n].value); next = n + 1
    }
    const n = is(next, ',') ? next + 1 : next
    if (number(n) && number(n + 1) && times(n + 2) && !t[n].unit && t[n].value <= 30) return fail(UNCLEAR) // "9,8,3 5x4": is 3 a rep or a weight?
    const rises = reps.some((r) => r > reps[0])
    if (t[first].unit || t[first].role === 'sets' || is(next, 'range') || reps.some((r) => r > reps[0] + 10) || (!withX && from.weight && reps.some((r) => r > 30))) return fail(UNCLEAR)
    // "20 12, 25 10" is two weights, not four sets of reps.
    if (reps.length > 2 && spaces && (rises || (commas && from.weight <= 30))) return fail(UNCLEAR)

    // How many sets: "135x8, 3 sets", "135x8 (x3)", "135x8 *3". A bare "135x8 x3" could be sets or a set of 3.
    const link = is(next, ',', 'for', 'x') && t[next + 1]?.role === 'sets' ? next + 1 : next
    if (t[link]?.role === 'sets' && !is(link + 1, 'x')) return reps.length === 1 && !sets.length ? saveEqual(from, t[link].value, reps[0], link + 1) : fail(UNCLEAR)
    const paren = is(next, 'mark') && source[t[next].at] === '(' && times(next + 1) && is(next + 3, 'mark')
    if (paren || (times(next) && t[next].star)) return reps.length === 1 && !sets.length ? saveEqual(from, t[paren ? next + 2 : next + 1].value, reps[0], next + (paren ? 4 : 2)) : fail(UNCLEAR)
    if (times(next) && t[next].glued && !spacedX && !times(next + 2)) {
      const n = t[next + 1].value
      return fail({ kind: 'ambiguous', message: `Is x${n} the sets, or a set of ${n}? Write “${n}x${reps[0]} @ ${from.weight}” or “${from.weight}x${reps[0]}, x${n}”.` })
    }
    save(from, reps, next)
  }
  /* "bw", "bw+25" or "+25" */
  function bodyLoad(at: number): { from: Load; next: number } | undefined {
    const plus = is(at, '+') ? at : at + 1
    if (!is(plus, '+')) return { from: { weight: 0, bodyweight: true }, next: at + 1 }
    if (number(plus + 1) && !t[plus + 1].role) return { from: { weight: t[plus + 1].value, unit: t[plus + 1].unit, bodyweight: true }, next: plus + 2 }
  }

  /* 135x8, 3x8 @ 135, 3x8 135, 315x5x3 */
  function readTimes() {
    const a = t[i], b = t[i + 2], after = i + 3, c = is(after, '@') ? after + 1 : after, sure = a.role === 'sets'
    if (bodyweight && is(after, '+') && number(after + 1) && !times(after + 2)) return fail(UNCLEAR) // 3x8 +25
    if (b.unit || b.role === 'sets' || a.role === 'reps' || is(after, 'range')) return fail(UNCLEAR)
    if (is(c, 'bw') && !a.unit && (a.value <= 10 || sure)) {
      const body = bodyLoad(c)
      return body ? saveEqual(body.from, a.value, b.value, body.next) : fail(UNFINISHED)
    }
    /* A weight at the end must stand alone: "135, 145, 155" is one weight per set. */
    const alone = (at: number) => !t[at].role && !is(at + 1, 'x', 'range', 'for', ':') && !(is(at + 1, ',') && number(at + 2) && !number(at + 3) && !is(at + 3, 'x', 'for', ':'))
    if (is(after, '@')) {
      if (!number(c)) return fail(UNCLEAR)
      if (!sure && a.value > 14 && t[c].value <= 10 && !t[c].unit) { save(load(a), [b.value], after); i = stop ? i : c + 1; return } // 135x8 @ 8 is effort
      if (!t[c].unit && t[c].value <= 10 && (bodyweight || typical > 50)) return fail(UNCLEAR) // bench 3x8 @ 8 is effort, with no weight
      return !a.unit && alone(c) ? saveEqual(load(t[c]), a.value, b.value, c + 1) : fail(UNCLEAR)
    }
    if (is(after, 'x') && !t[after].star && t[after + 1]?.role !== 'sets' && (!t[after].glued || times(after + 2))) {
      const third = t[after + 1], next = after + 2
      if (!number(after + 1)) return fail(UNFINISHED)
      if (!t[after].glued) {
        if (is(next, 'x', '@', 'range')) return fail(UNCLEAR)
        if ((sure || !heavy(a)) && heavy(third, 0)) return saveEqual(load(third), a.value, b.value, next)
        // Weight x reps x sets. "135x3x8" could be read either way.
        if (heavy(a) && !third.unit && (third.value === b.value || (third.value <= 6 && third.value < b.value))) return saveEqual(load(a), third.value, b.value, next)
        return fail({ kind: 'ambiguous', message: `Which number is the sets? Write it like “3x8 @ ${example}”.` })
      }
    }
    const hint = (weight: number): Problem => ({ kind: 'ambiguous', message: b.value > 30 ? `Write the weight first, like “${example}x8”.` : `Is ${a.value} the sets or the weight? Write “${a.value}x${b.value} @ ${weight}” or “${a.value} lb x ${b.value}”.` })
    if (!sure && heavy(a, b.value)) {
      if (bodyweight && !a.unit && a.value < 15 && Number.isInteger(a.value)) return fail(UNCLEAR) // 12x10 pull ups
      return !a.unit && a.value <= 30 && b.value > 30 ? fail(UNCLEAR) : saveList(load(a), i + 2, true, t[i + 1].glued)
    }
    const w = is(after, ',') ? after + 1 : after
    if (number(w) && (t[w].unit || t[w].value > 30 || (sure && w === after)) && !is(w + 1, 'x', '@') && !(w > after && number(w + 1))) {
      return alone(w) && !(number(w + 1) && !times(w + 2)) ? saveEqual(load(t[w]), a.value, b.value, w + 1) : fail(UNCLEAR)
    }
    if (bodyweight && a.value <= 20 && !(number(after) && !times(after + 1))) return saveEqual({ weight: 0, bodyweight }, a.value, b.value, after)
    fail(sure ? { kind: 'incomplete', message: `Add the weight, like “${a.value}x${b.value} @ ${example}”.` } : hint(number(w) ? t[w].value : example))
  }

  /* What follows a known weight: x8, 8,8,7 or 3x8 */
  function readReps(from: Load, at: number) {
    const glued = is(at, 'x'), first = glued || is(at, 'for') ? at + 1 : at
    if (!number(first)) return fail(UNFINISHED)
    if (!times(first + 1) || t[first + 1].star || (glued && t[first + 1].glued)) return saveList(from, first, glued, glued && t[at].glued)
    const end = first + 3
    if (glued || t[first].unit || t[first].value > 10 || t[first + 2].unit || is(end, 'x', '@', 'range') || t[end]?.role === 'sets') return fail(UNCLEAR)
    saveEqual(from, t[first].value, t[first + 2].value, end)
  }

  function readNumber() {
    const a = t[i]
    if (a.role === 'sets' && !times(i + 1)) { // 3 sets of 135x8
      const w = is(i + 1, 'of') ? i + 2 : i + 1
      return number(w) && times(w + 1) && heavy(t[w]) && !is(w + 3, 'x', '@', 'range') ? saveEqual(load(t[w]), a.value, t[w + 2].value, w + 3) : fail(UNCLEAR)
    }
    if (is(i + 1, 'range', '+', '@', 'sign') || (is(i + 1, 'x') && is(i + 2, 'range', 'sign'))) return fail(UNCLEAR)
    if (times(i + 1)) return readTimes()
    if (is(i + 1, 'x')) { fail(UNFINISHED, false); i += 2; return }
    if (bodyweight && t[i + 1]?.soft && !is(i + 1, ',') && number(i + 2) && !a.unit) return fail(UNCLEAR) // dips 25: 8,8
    const plain = !a.unit && a.value <= 30
    const small = !bodyweight && typical <= 50 && !a.role && a.value >= 2.5 // light lifts really do use 5 and 10 lb
    // "225: 5,5,5", "225 - 5,5,5" and "135/8"
    const at = t[i + 1]?.soft && number(i + 2) && !a.role && (a.unit || a.value > 30 || (is(i + 1, ':') && heavy(a))) ? i + 2 : i + 1
    if (is(at, 'for') && number(at + 1)) return heavy(a) && !is(at + 2, 'note', 'word') ? readReps(load(a), at) : fail(UNCLEAR)
    if (number(at) && times(at + 1)) return heavy(a) || small ? readReps(load(a), at) : fail(UNCLEAR)
    if (at > i + 1) return t[at].value <= 30 ? saveList(load(a), at) : fail(UNCLEAR)
    if (number(at)) {
      const second = t[at].value, third = is(at + 1, ',') ? number(at + 2) : false
      if (bodyweight && (!a.unit || a.role === 'reps')) {
        if (a.role === 'reps' || typical === 0 || (a.value <= 20 && !third)) return sets.length ? fail(UNCLEAR) : t[at].value < a.value / 2 ? fail(UNCLEAR) : saveList({ weight: 0, bodyweight }, i, true)
        return a.value > 30 || (third && a.value > 20) ? saveList(load(a), at) : fail(UNCLEAR)
      }
      if (!(heavy(a) || (small && third && a.value >= 5)) || (sets.length && plain)) return fail(UNCLEAR)
      // "135 3 8": three sets of 8, or 3 and then 8?
      if (number(at + 1) && !is(at + 2, 'number', ',', 'x', ':') && second <= 6 && t[at + 1].value !== second) return fail(UNCLEAR)
      return saveList(load(a), at)
    }
    if (bodyweight && !a.unit && !sets.length && (a.role === 'reps' || typical === 0 || a.value <= 30 || (is(i + 1, ',') && number(i + 2)))) return saveList({ weight: 0, bodyweight }, i, true)
    fail(NEEDS_BOTH)
  }

  const loose = t.find((n) => n.kind === 'undone' || n.kind === 'count')
  if (loose) fail(source.slice(loose.at, loose.end).toLowerCase() === 'assisted' ? { kind: 'ambiguous', message: 'Assisted sets can’t be shown here yet. Log only the unassisted ones.' } : loose.kind === 'undone' ? NOT_DONE : { kind: 'ambiguous', message: `Write weights and reps as numbers, like “${example}x8”.` })
  let stranger = false
  while (i < t.length && !stop) {
    if (stranger && (is(i, 'number', 'x', 'bw', '+', '@', 'bad') || (is(i, 'note') && /\d/.test(source.slice(t[i].at, t[i].end))))) fail(NOT_LISTED)
    else if (number(i)) readNumber()
    else if (is(i, 'word')) { stranger = true; i++ }
    else if (is(i, 'bw') || (is(i, '+') && bodyweight && number(i + 1) && !used.has(t[i - 1]))) {
      const body = bodyLoad(i)
      if (!body) fail(UNFINISHED)
      else if (body.from.weight || number(body.next) || is(body.next, 'x', 'for')) readReps(body.from, body.next)
      else if (!sets.length) fail(UNFINISHED)
      else i++
    } else if (is(i, 'x')) {
      if (!number(i + 1)) fail(UNFINISHED)
      else if (i && !used.has(t[i - 1]) && !is(i - 1, ',', ':')) fail(UNCLEAR)
      else if (last || bodyweight) readReps(last ?? { weight: 0, bodyweight }, i)
      else fail(NEEDS_BOTH)
    } else if (is(i, 'bad', 'range', '@') || (is(i, '+', 'for') && number(i + 1)) || (is(i, 'sign') && bodyweight)) fail(UNCLEAR)
    else i++
  }
  if (!sets.length && !problem) fail(NEEDS_BOTH)
  return { sets: loose ? [] : sets, problem, last, comment: problem ? '' : comments(t, used, source) }
}

/* The words left over, without the punctuation and joining words around them. */
function comments(t: Token[], used: Set<Token>, source: string) {
  const runs: Token[][] = [[]]
  for (const token of t) if (used.has(token)) runs.push([]); else runs.at(-1)!.push(token)
  const filler = (token?: Token) => !!token && ['joiner', ',', ':', 'mark', 'sign', '+', 'of', 'for', 'exercise'].includes(token.kind)
  return runs.map((run) => {
    while (filler(run[0])) run.shift()
    while (filler(run.at(-1))) run.pop()
    return run.length ? source.slice(run[0].at, run.at(-1)!.end).replace(/\s{2,}/g, ' ') : ''
  }).filter(Boolean).join(', ')
}

export function parseWorkoutNote(note: string, exercises: Lift[]): Omit<ParseResult, 'exercises'> & { exercises: LoggedExercise[] } {
  const parsed = new Map<string, LoggedExercise>()
  const issues: ParseIssue[] = []
  const sessionComments: string[] = []
  // `current` takes lines that have only sets. `noted` takes comments. An unknown heading clears the first, not the second.
  let current: Lift | undefined, noted: Lift | undefined, last: Load | undefined
  const entryFor = (exercise: Lift) => {
    if (!parsed.has(exercise.id)) parsed.set(exercise.id, { exercise, sets: [], sourceLines: [] })
    return parsed.get(exercise.id)!
  }
  const comment = (exercise: Lift, text: string) => { if (text) { const entry = entryFor(exercise); entry.comment = [entry.comment, text].filter(Boolean).join(' · ') } }

  note.split(/\r?\n/).forEach((raw, index) => {
    const source = clean(raw), tokens = tokenize(source, exercises)
    if (!tokens.length) return
    const flag = (problem: Problem, text = raw.trim()) => { issues.push({ line: index + 1, text, ...problem }) }
    const figures = (list: Token[]) => list.some((n) => ['number', 'x', 'bad'].includes(n.kind)) || (list[0]?.kind === 'exercise' && list.some((n) => n.kind === 'count' || n.kind === 'bw'))
    const starts = tokens.flatMap((n, at) => (n.kind === 'exercise' ? [at] : []))
    const lead = tokens.slice(0, starts[0] ?? 0)

    if (!starts.length || !lead.every((n) => ['joiner', 'note', ',', ':', 'mark'].includes(n.kind)) || lead.some((n) => /\d/.test(source.slice(n.at, n.end)))) {
      if (!figures(tokens) && !(/\d/.test(source) && tokens.some((n) => n.kind === 'word'))) { // a comment, or the name of a lift that is not on the list
        if (noted) comment(noted, raw.trim()); else sessionComments.push(raw.trim())
        if (starts.length || (!/^(felt|feel)/i.test(source) && tokens.some((n) => n.kind === 'word' || n.kind === 'undone'))) current = undefined
        return
      }
      if (starts.length) { current = undefined; return flag(tokens.some((n) => n.kind === 'word') ? NOT_LISTED : NOT_FIRST) }
      const strange = tokens.some((n) => n.kind === 'word')
      if (!current || (tokens.some((n) => n.kind === 'bw') && !current.bodyweight && !tokens.some((n) => n.kind === 'x'))) {
        current = undefined
        return flag(strange ? NOT_LISTED : { kind: 'unrecognized', message: 'Name the exercise for these numbers.' })
      }
      return log(current, tokens, raw.trim())
    }

    // One part for each exercise: "squat 225x5 / bench 135x8".
    const parts = starts.map((start, at) => tokens.slice(at ? start : 0, starts[at + 1]))
    for (let at = parts.length - 1; at > 0; at--) if (!figures(parts[at])) parts[at - 1].push(...parts.splice(at, 1)[0].map((n) => ({ ...n, kind: 'note' as Kind }))) // "harder than bench"
    parts.forEach((part, at) => {
      const exercise = part.find((n) => n.kind === 'exercise')!.exercise!
      const text = parts.length === 1 ? raw.trim() : source.slice(part[0].at, part.at(-1)!.end).replace(/(?:[\s,;:/+&|(-]|\b(?:then|and|plus|also|superset|ss|with)\b)+$/i, '')
      const before = parts[at - 1]?.at(-1)
      if (before?.kind === 'word') { current = undefined; return flag(NOT_LISTED, `${source.slice(before.at, before.end)} ${text}`) } // "bench 135x8 sissy squat 45x8"
      current = noted = exercise; last = undefined
      if (figures(part)) return log(exercise, part, text)
      if (parts.length > 1) { current = undefined; return flag(NOT_LISTED, text) } // "bench squat 225x5"
      comment(exercise, comments(part, new Set(part.filter((n) => n.kind === 'exercise')), source))
      if (part.some((n) => n.kind === 'word' || n.kind === 'undone')) current = undefined
    })

    function log(exercise: Lift, part: Token[], text: string) {
      const result = readSets(part.filter((n) => n.kind !== 'exercise'), exercise, source, last)
      last = result.last
      if (result.problem) flag(result.problem, text)
      if (result.problem?.kind === 'unrecognized') current = undefined
      if (!result.sets.length) return
      const entry = entryFor(exercise)
      entry.sets.push(...result.sets); entry.sourceLines.push(index + 1)
      comment(exercise, result.comment)
    }
  })
  return { exercises: [...parsed.values()].filter((item) => item.sets.length > 0), issues, sessionComment: sessionComments.join(' · ') || undefined }
}

export const estimatedOneRepMax = (weight: number, reps: number) => Math.round(weight * (1 + reps / 30) * 10) / 10
