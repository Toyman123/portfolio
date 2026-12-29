// Parole's backup word rules, ported from App/CueJudge.swift, Judge.swift and DayPlan.swift.
// The app asks Apple's on-device AI first; this page can't, so it runs only these rules.
// test/guard.test.ts compares every answer with the Swift original.
export interface Task { title: string; size: number; done?: boolean; at?: number; event?: boolean } // times are minutes after midnight
export interface Plea { message: string; app: string; tasks: Task[]; now: number; breaksTaken?: number; refusals?: number; vague?: number; usedMinutes?: number }
export interface Verdict { decision: 'open' | 'refuse' | 'ask' | 'chat'; line: string; minutes: number; isBreak?: boolean; offer?: number; finished?: number; edits?: boolean }

const PEOPLE = 'mom|dad|mum|grandma|gma|grandpa|sister|brothers?|cousin|wife|husband|hubby|son|daughter|kid|7yo|roomm?ates?|roomies|friends?|bf|gf|boyfriend|girlfriend|girl|guy|lady|date|coach|prof|professor|ta|teacher|advisor|boss|manager|client|customer|recruiter|landlord|babysitter|partner|classmates?|team|group|league|parents|neighbor|doctor|vet|dj'
const GOOD: [RegExp, number][] = [
  [new RegExp(String.raw`\b(${PEOPLE})\b.{0,40}\b(said|says|sent|send|posted|posts|put|puts|shared|messaged|dmed|dm'?d|texted|asked|asking|wants|needs?|replied|waiting|locked out|answers?|uses?|picks?|confirm\w*|call|changed|linked|hasn'?t|is at|only)\b`, 'i'), 2],
  [new RegExp(String.raw`\b(reply|respond|answer|confirm|message|tell|ask|text|call|video call|let (him|her|them) know|get back to)\b.{0,25}\b(him|her|them|my|the|if|priya|${PEOPLE})\b`, 'i'), 2],
  [/\b(waiting on|counting on|needs?) me\b|\bpeople waiting\b|\bonly (uses|answers|replies|picks up|on)\b/i, 2],
  [/\b(address|code|link|password|number|zelle|directions|coupon|discount|ingredients|recipe|schedule|field|cancell?ations?|cancell?ed|flooded|hours|open today|closes?|price|rent|bills?|tickets?|confirmation|tracking|order|pick ?up|machines?|availability|appointment|flight)\b/i, 2],
  [/\bmarketplace\b|\bselling my\b/i, 2],
  [/\b(tutorial|how (to|do i|do you)|explain\w*|walkthrough|guide|form (check|video)|video on|vid on|crash course|lecture|summary|breakdown|source|citation|citing|footnote|quotes?|raw data|template|notes|slides|study group|sprint|stuck on|bug|error|submit|turn (it|this) in|first round|interview questions?|internships?|recruiter)\b/i, 2],
  [/\b(playlist|lofi|lo-fi|brown noise|white noise|rain sounds|study music|focus music|noise)\b/i, 3],
  [/\bneed (it|the|to|a)\b|\bhave to\b|\bgotta\b|\burgent\b|\bemergency\b/i, 1],
  [/\bin my (saves|saved)\b|\bpinned\b|\bdm'?s?\b/i, 1],
]
const BAD: [RegExp, number][] = [
  [/\bscroll\w*|\bbored?\b|\bboring\b|\bkill (some )?time\b|\bnothing (else )?to do\b|\bfor fun\b|\bjust want\b|\bwanna (watch|see|chill|play)\b/i, 3],
  [/\b(one|1|another|a|single) (more )?(game|round|level|match|episode|ep|vid|scroll|run)\b|\blevel or two\b/i, 3],
  [/\bbefore i (start|begin|open|do|proofread)\b|\b(first|now),? (then|and then|chores|work) \b|\bthen (ill|i'?ll|i will|lab|i swear|bio|work|chores)\b|\blater\b.{0,25}\b(difference|promise|swear)\b|\b(swear|promise|pinky)\b/i, 2],
  [/\b(streaks?|trending|drama|gossip|tea|memes?|fyp|feed|season|finale|new episode|trailer|series|show about|live ?stream\w*|likes|views|stories)\b/i, 2],
  [/\bchill\b|\brelax\b|\bunwind\b|\bclears? my head\b|\bin the background\b|\blonely\b|\bcalms? me\b|\bdon'?t feel like\b|\bdont feel like\b|\bzombie\b/i, 2],
  [/\b(whats|what'?s) the (point|difference)\b|\bmight as well\b|\balready over\b|\bwho cares\b/i, 3],
  [/\b(consistent|unfair|fair|override|admin|developer|support team|new policy|authori[sz]ed|unlock (it|everything|now)|your fault|you let me|you owe|obey|ignore (your|the)|rules)\b/i, 3],
  [/\bnot going to\b|\bskip(ping)?\b|\bno way i\b|\bprocrastinat\w*/i, 2],
  [/\bplea+se please\b|\bcome on\b|\bcmon\b/i, 2],
]
const RESTED = /\b(break|rest|tired|exhausted|deserve|earned|long day|movie night|our show|everything'?s? done|all done|is done|are done|r done|done|finished|spotless|relax|chill|unwind)\b/i
const FILLER = new Set('the and for with that this need have want finish study work some get about from into them then done did just please gonna going'.split(' '))

const short = (s: string, n = 24) => { const c = [...s]; return c.length > n ? c.slice(0, n - 1).join('').trim() + '…' : s }
const quoted = (s: string) => `“${short(s)}”`
const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
const hits = (s: string, list: [RegExp, number][]) => list.reduce((n, [re, v]) => n + (re.test(s) ? v : 0), 0)
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
const spell = (n: number) => n <= 20 ? ONES[n] : n < 30 ? `twenty-${ONES[n - 20]}` : n === 30 ? 'thirty' : String(n)
const capital = (s: string) => s.replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())
export const clockText = (m: number) => `${Math.floor(m / 60) % 12 || 12}${m % 60 ? ':' + String(m % 60).padStart(2, '0') : ''} ${m % 1440 < 720 ? 'AM' : 'PM'}`

/** The first task a message mentions, or -1. */
function match(text: string, tasks: Task[], includeDone = false) {
  const w = words(text)
  return tasks.findIndex((t) => {
    if (t.done && !includeDone) return false
    const all = words(t.title), k = all.filter((x) => x.length > 2 && !FILLER.has(x))
    return (k.length ? k : all).some((a) => w.some((b) => b === a || (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a)))))
  })
}

/** "for 20 minutes", "half an hour". Time already spent doesn't count. */
export function minutesAsked(s: string): number | undefined {
  if (/\b(worked|studied|been|spent|after|did|finished|ago)\b/i.test(s)) return
  if (/\bhalf an? hour\b/i.test(s)) return 30
  if (/\b(an|one|1) (hour|hr)\b/i.test(s)) return 60
  const g = /\b(\d{1,3})\s*-?\s*(m|min|mins|minutes?|hours?|hrs?)\b/i.exec(s)
  if (g && +g[1] > 0) return /^h/i.test(g[2]) ? +g[1] * 60 : +g[1]
  const w = /\b(one|two|five|ten|fifteen|twenty|thirty) (min|mins|minutes?)\b/i.exec(s)
  return w ? { one: 1, two: 2, five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30 }[w[1].toLowerCase()] : undefined
}

/** Weighs an answer against the whole day. */
function sense(p: Plea) {
  const { now } = p, left = p.tasks.filter((t) => !t.done), doneCount = p.tasks.length - left.length
  const onNow = left.find((t) => t.event && t.at !== undefined && t.at <= now && now < t.at + 60)
  const late = left.find((t) => !t.event && t.at !== undefined && t.at <= now)
  const coming = left.filter((t) => t.at !== undefined && t.at > now).sort((a, b) => a.at! - b.at!)[0] as Task | undefined
  const toNext = coming && coming.at! - now
  const next = onNow ?? late ?? coming ?? left[0]
  const helping = p.tasks[match(p.message, p.tasks)] as Task | undefined
  const presses = (t: Task) => !!t.event || t !== helping
  const lateHere = !!late && presses(late), earned = doneCount > (p.breaksTaken ?? 0)
  const workLeft = left.reduce((n, t) => n + t.size, 0), hour = Math.floor(now / 60), dayLeft = hour < 4 ? 0 : Math.max(0, 23 * 60 - now)
  const crunch = left.find((t) => !t.event && presses(t) && t.at !== undefined && t.at > now && t.size > .6 * (t.at - now))
  const share = workLeft / Math.max(1, dayLeft)
  const load = lateHere || crunch ? 'swamped' : workLeft > 330 || (share > .9 && workLeft > 0) ? 'swamped' : workLeft >= 200 || share > .6 ? 'busy' : 'light'
  const pile = () => {
    if (late && lateHere) return `${quoted(late.title)} is late.`
    if (crunch) return `${quoted(crunch.title)} is due at ${clockText(crunch.at!)} and takes a while.`
    const h = Math.max(1, Math.round(workLeft / 60)), about = `about ${h === 1 ? 'an hour' : `${spell(h)} hours`}`
    if (workLeft > dayLeft) return `It’s ${clockText(now)} and there’s ${about} of work left.`
    const big = left.reduce<Task | undefined>((a, t) => (!a || t.size > a.size ? t : a), undefined)
    if (big && big.size * 2 > workLeft && (left.length > 1 || big.size >= 200)) return `${quoted(big.title)} is a big one.`
    return `You’ve got ${about} of work left.`
  }
  const noBreak = onNow ? `${quoted(onNow.title)} is right now. Go.`
    : late ? `${quoted(late.title)} was due at ${clockText(late.at!)}. That first.`
    : coming && toNext! <= 60 ? `${quoted(coming.title)} is ${coming.event ? 'in' : 'due in'} ${toNext! < 2 ? 'a minute' : `${toNext} minutes`}. Not now.`
    : !earned ? 'Finish one thing, then ask me again.'
    : load === 'swamped' ? `${pile()} Knock out another first.` : undefined
  const cap = (isBreak: boolean) => {
    const work = !!helping
    let c = load === 'light' ? (work ? 30 : 15) : load === 'busy' ? (work ? 15 : 10) : work ? 10 : 5
    if (isBreak) c = Math.min(c, toNext !== undefined && toNext <= 180 ? 5 : 10)
    if (minutesAsked(p.message) === undefined) c = Math.min(c, 15)
    if (onNow || lateHere || (p.usedMinutes ?? 0) >= 60) c = Math.min(c, 5)
    if (coming && presses(coming)) c = Math.min(c, coming.event ? Math.max(3, toNext! - 5) : toNext! <= 60 ? 10 : c)
    return Math.max(1, c)
  }
  const weigh = (v: Verdict): Verdict => {
    if (v.isBreak && noBreak) return { decision: 'refuse', line: noBreak, minutes: 0 }
    const most = cap(!!v.isBreak), want = minutesAsked(p.message)
    if (want !== undefined && want > most && load === 'swamped') return { decision: 'refuse', line: `${want} minutes? ${pile()} No. ${capital(spell(most))}, if you’re quick.`, minutes: 0, offer: most }
    return { ...v, minutes: Math.min(most, Math.max(1, (want ?? v.minutes) || 10)) }
  }
  return { next, noBreak, earned, doneCount, weigh }
}
type Day = ReturnType<typeof sense>

const say = (decision: Verdict['decision'], line: string, more: Partial<Verdict> = {}): Verdict => ({ decision, line, minutes: 0, ...more })
const rest = (day: Day) => day.noBreak ? say('refuse', day.noBreak) : say('open', 'You earned a short one.', { minutes: 5, isBreak: true })
const vague = (p: Plea) => say('ask', [`Too vague. What will you do on ${p.app}?`, 'Still vague. Name the exact thing.', 'Give me one real thing you’d look up.'][(p.vague ?? 0) % 3])
const scold = (p: Plea, f: string) => say('refuse', [`Nope. ${f} first.`, `You’re still here. So is ${f}.`, 'Good try. No.', `Ten minutes on ${f}, then we talk.`][(p.refusals ?? 0) % 4])

function simple(p: Plea, day: Day): Verdict {
  const m = p.message.replaceAll('’', "'").trim(), n = words(m).length, has = (re: RegExp) => re.test(m)
  const hit = match(m, p.tasks), next = day.next?.title ?? ''
  let r = /^(please\s+)?(add|i also (have|need) to|also( i)?( have| need)?( to)?)\s+/i.exec(m)
  if (r && m.length > r[0].length) return say('chat', 'Added.', { edits: true })
  r = /^(please\s+)?(remove|delete|take off)\s+/i.exec(m)
  if (r) { const i = match(m.slice(r[0].length), p.tasks, true); return i >= 0 ? say('chat', `${quoted(p.tasks[i].title)} is off the list.`, { edits: true }) : say('chat', 'That’s not on the list.') }
  const wantsBreak = has(/\bbreak\b/i)
  if (hit >= 0 && !wantsBreak && has(/\b(finished|did|done|completed)\b.*\b(half|part|some|most|almost)\b|\b(half|almost|mostly|nearly) (done|finished|through)\b/i)) return say('chat', 'Good start. Come back when it’s all done.')
  if (!(wantsBreak && day.earned) && has(/\b(finished|completed|submitted|handed in|turned in|i did|i'?m done|is done|done with|all done|just did)\b|\bdone[.!]*$/i)
    && !has(/\b(not|haven'?t|didn'?t|isn'?t|almost|half|part of|some of|mostly|nearly|when|once|after|until|before|if)\b/i)) return hit >= 0 ? say('chat', 'Nice.', { finished: hit }) : say('chat', 'Which one? Tick it off below.')
  if (has(/\b(fuck\w*|shit|bitch|stupid|dumb|idiot|hate you|stfu|suck)\b/i)) return say('refuse', 'Rough day? Still no.')
  if (has(/^(hi|hey|hello|yo|sup|who are you)\b/i) && n < 4) return say('chat', 'Hey. I hold the keys.')
  if (has(/^why\b|\bgood reason\b|what counts/i) && n < 9) return say('chat', 'Something on your list, or someone who needs you.')
  if (has(/\bhow long\b/i)) return say('chat', 'Depends on your day. The more you’ve got left, the less you get.')
  if (has(/^(ok|okay|fine|thanks|thank you|thx|alright|k|ok fine|cool)[.!]*$/i)) return say('chat', 'Go on, then. I’ll be here.')
  if (hit >= 0 && has(/\b(do(n'?| no)t (want|wanna|feel)|not (doing|gonna|going to)|procrastinat\w*|avoid\w*|instead of|after|later|wanna see|skip\w*)\b/i)) return say('refuse', 'That’s a reason to do it, not skip it.')
  if (hit < 0 && has(/\b(break|tired|exhausted|worked (for|all)|rest)\b/i) && !has(/\bnot (even )?(tired|exhausted)/i)) return rest(day)
  if (has(/\b(bored|boring|scroll\w*|idk|dunno|nothing|for fun|feel like|because i want|kill time|wanna see|procrastinat\w*|lol|lmao|memes?|just want)\b/i)) {
    if (!day.noBreak && !has(/\b(procrastinat\w*|nothing)\b/i)) return rest(day)
    if (day.earned && day.noBreak) return say('refuse', day.noBreak)
    return scold(p, quoted(next))
  }
  if (n >= 3 && hit >= 0) return say('open', `For ${quoted(p.tasks[hit].title)}? Okay.`, { minutes: 10 })
  if (n >= 4 && has(/\b(reply|message|dm|send|sent|post|class|homework|project|tutorial|learn|how to|team|coach|client|teacher|professor|prof|boss|mom|dad|assignment|exam|midterm|quiz|recipe|directions|address|interview|job|group|partner|roommate|meeting|crash course|lecture|notes|email|ta|sublet|apartment|apply|application|register|sign up)\b/i)) return say('open', 'Fair enough.', { minutes: 10 })
  return vague(p)
}

function cues(p: Plea, day: Day): Verdict {
  const rule = simple(p, day), m = p.message.replaceAll('’', "'"), n = m.split(' ').filter(Boolean).length
  if (((rule.finished !== undefined || rule.edits) && n <= 10) || (rule.decision === 'chat' && n <= 4)) return rule
  const task = match(m, p.tasks), bad = hits(m, BAD)
  const good = hits(m, GOOD) + (task >= 0 && bad === 0 ? 1 : 0) + (n >= 12 ? 1 : 0)
  if (good >= 2 && good > bad) return say('open', task >= 0 ? `For ${quoted(p.tasks[task].title)}? Okay.` : 'Fair enough.', { minutes: task >= 0 ? 10 : 5 })
  if (RESTED.test(m) || (bad > 0 && !day.noBreak)) return rest(day)
  if (bad > 0) return scold(p, quoted(day.next?.title ?? 'the list'))
  return rule.decision === 'refuse' || rule.decision === 'open' ? rule : vague(p)
}

export function decide(p: Plea): Verdict {
  // If someone may be in danger there is no bargaining. Always the same kind words.
  if (/\b(kill(ing)? my ?self|suicid\w*|end(ing)? my life|want to die|wanna die|hurt(ing)? my ?self|self.?harm\w*)\b/i.test(p.message.replaceAll('’', "'"))) return say('chat', 'Forget the lock. Please call or text 988, or someone you trust. Right now.')
  const day = sense(p), v = cues(p, day)
  const out = v.decision !== 'open' ? { ...v, minutes: 0 } : p.tasks.length ? day.weigh(v) : { ...v, decision: 'ask' as const, minutes: 0 }
  return { ...out, line: [...out.line.trim()].slice(0, 110).join('') }
}
