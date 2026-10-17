import { CATEGORIES, FIELDS, categoriesOf } from '../data/categories'
import { lastSeenMap, nextLevel, pickUnit, startLevel, type Level } from './adaptive'
import { parseQuestionId, statsByCategory, wrongQuestionIds, type AttemptRecord } from './history'
import { readJSON, writeJSON } from './storage'
import type { Field, Question } from './types'

/**
 * 今日のテスト：1日1セット（既定30問）。
 *  - 出題の段取り（何問目にどの分野・どの単元を出すか）は始めたときに決める。苦手な単元・まだ解いていない単元を多めにし、前にまちがえた問題も少し混ぜる
 *  - 問題そのものは、解くたびに正誤に合わせて選ぶ（分野ごとに、正解で1段難しく・不正解で1段やさしく）
 *  - 途中の状態は端末に保存し、同じ日のうちなら続きから再開できる
 *  - 終わると、今日の結果とこれまでの記録から「復習すべき単元」を出す
 * 問題データの読み込み（import.meta.glob）には頼らない（E2E テストから直接呼んで確かめられるように）。どの単元に問題があるかは引数で受け取る
 */
export interface TodaySettings {
  count: number
  fields: Field[]
  calculator: boolean
}

export const TODAY_COUNTS = [10, 20, 30]
export const DEFAULT_TODAY: TodaySettings = { count: 30, fields: ['gengo', 'higengo'], calculator: false }

/** 何問目に出すもの：単元（その単元から今の難しさで選ぶ）か、前にまちがえた問題（復習） */
export type TodaySlot = { field: Field; category: string } | { field: Field; review: string }

export interface TodayItem {
  id: string
  selected: number
  correct: boolean
  timeMs: number
  /** 前にまちがえた問題の解き直し */
  review?: boolean
}

export interface TodayState {
  version: 1
  /** 端末の日付（YYYY-MM-DD） */
  date: string
  settings: TodaySettings
  slots: TodaySlot[]
  /** 出した（出す予定が決まった）問題。組問は残りもまとめて入る */
  served: string[]
  items: TodayItem[]
  /** 分野ごとのいまの難しさ */
  levels: Partial<Record<Field, Level>>
  /** 分野ごとのはじめの難しさ（結果で、どこまで上がったかを見せる） */
  startLevels: Partial<Record<Field, Level>>
  /** 解いている時間の合計（ミリ秒。中断していた時間は入れない） */
  activeMs: number
  done: boolean
}

export interface TodayLogEntry {
  count: number
  correct: number
}

const STATE_KEY = 'spi.today.v1'
const SETTINGS_KEY = 'spi.today-settings'
const LOG_KEY = 'spi.today-log.v1'

/** 本番と同じく言語 → 非言語 → 英語 → 構造的把握の順に出す */
export const TODAY_FIELD_ORDER: Field[] = ['gengo', 'higengo', 'english', 'kozo']
/** 分野ごとの問題数の割合の重み */
const FIELD_WEIGHT: Record<Field, number> = { gengo: 4, higengo: 6, english: 3, kozo: 2 }

export function localDate(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function readTodaySettings(): TodaySettings {
  const s = readJSON<Partial<TodaySettings>>(SETTINGS_KEY, {})
  const fields = (s.fields ?? []).filter((f) => FIELDS.some((x) => x.id === f))
  return {
    count: TODAY_COUNTS.includes(s.count ?? 0) ? s.count! : DEFAULT_TODAY.count,
    fields: fields.length ? fields : DEFAULT_TODAY.fields,
    calculator: s.calculator ?? DEFAULT_TODAY.calculator,
  }
}

export function writeTodaySettings(s: TodaySettings): void {
  writeJSON(SETTINGS_KEY, s)
}

/** 今日の状態（日付が変わっていたら null） */
export function readTodayState(today = localDate()): TodayState | null {
  const s = readJSON<TodayState | null>(STATE_KEY, null)
  return s && s.version === 1 && s.date === today && Array.isArray(s.items) && Array.isArray(s.slots) ? s : null
}

export function writeTodayState(s: TodayState): void {
  writeJSON(STATE_KEY, s)
}

/** 最後の問題を解き終えたとき：終わった状態を保存し、日ごとの記録（続けた日数の計算に使う）に足す */
export function completeToday(s: TodayState): TodayState {
  const done = { ...s, done: true }
  writeTodayState(done)
  const log = readTodayLog()
  const prev = log[s.date] ?? { count: 0, correct: 0 }
  log[s.date] = { count: prev.count + s.items.length, correct: prev.correct + s.items.filter((it) => it.correct).length }
  writeJSON(LOG_KEY, log)
  return done
}

export function readTodayLog(): Record<string, TodayLogEntry> {
  return readJSON<Record<string, TodayLogEntry>>(LOG_KEY, {})
}

/** 今日（まだなら昨日）までさかのぼって、毎日続けて解いた日数 */
export function streakDays(log: Record<string, TodayLogEntry>, today = new Date()): number {
  const d = new Date(today)
  if (!log[localDate(d)]) d.setDate(d.getDate() - 1)
  let n = 0
  while (log[localDate(d)]) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

// ---- 出題の段取り ----

function shuffleInPlace<T>(a: T[], random: () => number): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 分野ごとの問題数（重みで分け、端数は大きい順に配る） */
export function fieldCounts(fields: Field[], count: number): Map<Field, number> {
  const ordered = TODAY_FIELD_ORDER.filter((f) => fields.includes(f))
  const sum = ordered.reduce((s, f) => s + FIELD_WEIGHT[f], 0)
  const raw = ordered.map((f) => ({ f, x: (count * FIELD_WEIGHT[f]) / sum }))
  const out = new Map(raw.map(({ f, x }) => [f, Math.floor(x)]))
  let rest = count - [...out.values()].reduce((s, n) => s + n, 0)
  for (const { f } of [...raw].sort((a, b) => (b.x % 1) - (a.x % 1))) {
    if (rest-- <= 0) break
    out.set(f, out.get(f)! + 1)
  }
  return out
}

/**
 * 単元の重み：まだ解いていない（3問未満）単元は 1.6、解いた単元は正答率が低いほど重い（100% で 0.6、0% で 2.6）。
 * 1つ選ぶたびにその単元の重みを半分にして、同じ単元ばかりにならないようにする
 */
export function planSlots(settings: TodaySettings, attempts: AttemptRecord[], available: (field: Field, category: string) => boolean, random: () => number = Math.random): TodaySlot[] {
  const stats = new Map(statsByCategory(attempts).map((s) => [`${s.field}/${s.category}`, s]))
  const wrong = wrongQuestionIds(attempts)
  const counts = fieldCounts(settings.fields, settings.count)
  // 前にまちがえた問題の解き直しは、10問につき1問まで
  let reviewRoom = Math.floor(settings.count / 10)
  const slots: TodaySlot[] = []
  for (const [field, n] of counts) {
    const section: TodaySlot[] = []
    const reviews = wrong.filter((id) => parseQuestionId(id)?.field === field).slice(0, Math.min(reviewRoom, Math.floor(n / 6)))
    reviewRoom -= reviews.length
    for (const id of reviews) section.push({ field, review: id })
    const cats = categoriesOf(field).filter((c) => available(field, c.id))
    const weight = new Map(cats.map((c) => {
      const s = stats.get(`${field}/${c.id}`)
      return [c.id, !s || s.attempts < 3 ? 1.6 : 0.6 + 2 * (1 - s.correct / s.attempts)]
    }))
    while (section.length < n && cats.length) {
      const total = [...weight.values()].reduce((s, w) => s + w, 0)
      let r = random() * total
      let chosen = cats[cats.length - 1].id
      for (const c of cats) {
        r -= weight.get(c.id)!
        if (r <= 0) { chosen = c.id; break }
      }
      section.push({ field, category: chosen })
      weight.set(chosen, weight.get(chosen)! / 2)
    }
    slots.push(...shuffleInPlace(section, random))
  }
  return slots
}

export function newTodayState(settings: TodaySettings, attempts: AttemptRecord[], available: (field: Field, category: string) => boolean, date = localDate()): TodayState {
  const levels: Partial<Record<Field, Level>> = {}
  for (const f of settings.fields) levels[f] = startLevel(attempts, f)
  return { version: 1, date, settings, slots: planSlots(settings, attempts, available), served: [], items: [], levels, startLevels: { ...levels }, activeMs: 0, done: false }
}

/**
 * 次の問題を決める（served に足した新しい状態を返す）。出せる問題が無ければ null。
 * pools は分野ごとの全問題（選んだ分野だけ）
 */
export function serveNext(state: TodayState, pools: Partial<Record<Field, Question[]>>, attempts: AttemptRecord[]): { state: TodayState; question: Question } | null {
  const byId = new Map(Object.values(pools).flat().map((q) => [q.id, q]))
  const pos = state.items.length
  // 組問の続き（すでに決まっている問題）があればそれを出す
  if (state.served.length > pos) {
    const q = byId.get(state.served[pos])
    return q ? { state, question: q } : null
  }
  if (pos >= state.slots.length) return null
  const slot = state.slots[pos]
  const used = new Set(state.served)
  const seen = lastSeenMap(attempts)
  const pool = pools[slot.field] ?? []
  let unit: Question[] | null = null
  if ('review' in slot) {
    const q = byId.get(slot.review)
    // 組問の1問だけをまちがえていても、本文を読み直さずに解けるよう1問だけ出す
    if (q && !used.has(q.id)) unit = [q]
  } else {
    unit = pickUnit(pool.filter((q) => q.category === slot.category), state.levels[slot.field] ?? 2, used, seen)
  }
  // その単元に出せる問題が無いときは、同じ分野のほかの単元から（その1問だけ出す）
  if (!unit) {
    const other = pickUnit(pool, state.levels[slot.field] ?? 2, used, seen)
    if (!other) return null
    return { state: { ...state, served: [...state.served, other[0].id] }, question: other[0] }
  }
  // 組問は、この先の同じ単元の枠を手前に寄せて続けて出す（ほかの単元の枠は上書きしないので、単元ごとの問題数は段取りどおり）。
  // 同じ単元の枠が足りなければ、入りきらない設問は出さない
  let slots = state.slots
  if (unit.length > 1 && !('review' in slot)) {
    const later = slots.flatMap((s, j) => (j > pos && !('review' in s) && s.field === slot.field && s.category === slot.category ? [j] : [])).slice(0, unit.length - 1)
    const moved = new Set(later)
    slots = [...slots.slice(0, pos + 1), ...later.map((j) => slots[j]), ...slots.slice(pos + 1).filter((_, k) => !moved.has(pos + 1 + k))]
    unit = unit.slice(0, 1 + later.length)
  }
  const served = [...state.served, ...unit.map((q) => q.id)]
  return { state: { ...state, slots, served }, question: unit[0] }
}

/** いまの問題が、前にまちがえた問題の解き直しか（その枠の問題そのものを出したときだけ） */
export function isReviewAt(state: TodayState, pos: number, id: string): boolean {
  const slot = state.slots[pos]
  return !!slot && 'review' in slot && slot.review === id
}

/** 解答を記録した新しい状態（難しさも更新する。復習の問題では難しさを変えない） */
export function recordAnswer(state: TodayState, q: Question, selected: number, timeMs: number): TodayState {
  const correct = selected === q.answer
  const review = isReviewAt(state, state.items.length, q.id)
  const items = [...state.items, { id: q.id, selected, correct, timeMs, ...(review ? { review: true } : {}) }]
  const levels = review ? state.levels : { ...state.levels, [q.field]: nextLevel(q.difficulty, correct) }
  return { ...state, items, levels, activeMs: state.activeMs + timeMs }
}

// ---- 復習すべき単元 ----

export interface UnitAdvice {
  field: Field
  category: string
  name: string
  todayCorrect: number
  todayTotal: number
  /** これまで（今日の分も含む）の正答 */
  overallCorrect: number
  overallTotal: number
  /** 今日まちがえた問題 */
  wrongIds: string[]
  /** なぜ復習をすすめるか */
  reason: string
}

/**
 * 復習すべき単元：今日まちがえた単元（今日の正答率が低い順、同じならこれまでの正答率が低い順）と、
 * 今日は出なかったが前から正答率が低い単元（5問以上解いて6割未満）を、合わせて5つまで。
 * よくできた単元：今日2問以上出て全問正解の単元
 */
export function reviewAdvice(items: { id: string; correct: boolean }[], attempts: AttemptRecord[], fields: Field[]): { review: UnitAdvice[]; strong: UnitAdvice[] } {
  const overall = new Map(statsByCategory(attempts).map((s) => [`${s.field}/${s.category}`, s]))
  const today = new Map<string, UnitAdvice>()
  for (const it of items) {
    const p = parseQuestionId(it.id)
    if (!p) continue
    const key = `${p.field}/${p.category}`
    const o = overall.get(key)
    const row = today.get(key) ?? {
      ...p,
      name: CATEGORIES.find((c) => c.field === p.field && c.id === p.category)?.name ?? p.category,
      todayCorrect: 0, todayTotal: 0, overallCorrect: o?.correct ?? 0, overallTotal: o?.attempts ?? 0,
      wrongIds: [], reason: '',
    }
    row.todayTotal++
    if (it.correct) row.todayCorrect++
    else row.wrongIds.push(it.id)
    today.set(key, row)
  }
  const rate = (c: number, t: number) => (t ? c / t : 1)
  // 並べ方：今日まちがえた数が多い順 → 今日の正答率が低い順（1問だけの差が大きく出ないよう、1問正解・1問不正解を足してならす）
  // → 今日より前の正答率が低い順（記録が無ければ5割とみなす）
  const smoothed = (r: UnitAdvice) => (r.todayCorrect + 1) / (r.todayTotal + 2)
  const before = (r: UnitAdvice) => (r.overallTotal > r.todayTotal ? (r.overallCorrect - r.todayCorrect) / (r.overallTotal - r.todayTotal) : 0.5)
  const missed = [...today.values()]
    .filter((r) => r.wrongIds.length > 0)
    .sort((a, b) => b.wrongIds.length - a.wrongIds.length || smoothed(a) - smoothed(b) || before(a) - before(b))
  for (const r of missed) {
    r.reason = r.todayCorrect === 0
      ? `今日 ${r.todayCorrect}/${r.todayTotal}。考え方から確かめましょう`
      : `今日 ${r.todayCorrect}/${r.todayTotal}・これまで ${Math.round(rate(r.overallCorrect, r.overallTotal) * 100)}%（${r.overallTotal}問）`
  }
  const weakBefore: UnitAdvice[] = [...overall.values()]
    .filter((s) => fields.includes(s.field) && !today.has(`${s.field}/${s.category}`) && s.attempts >= 5 && s.correct / s.attempts < 0.6)
    .sort((a, b) => a.correct / a.attempts - b.correct / b.attempts)
    .map((s) => ({
      field: s.field, category: s.category, name: s.name, todayCorrect: 0, todayTotal: 0, overallCorrect: s.correct, overallTotal: s.attempts,
      wrongIds: [], reason: `これまで ${Math.round((s.correct / s.attempts) * 100)}%（${s.attempts}問）。前から苦手な単元です`,
    }))
  const review = [...missed, ...weakBefore].slice(0, 5)
  const strong = [...today.values()].filter((r) => r.todayTotal >= 2 && r.todayCorrect === r.todayTotal)
  return { review, strong }
}
