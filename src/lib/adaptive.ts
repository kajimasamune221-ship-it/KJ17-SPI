import type { AttemptRecord } from './history'
import type { Field, Question } from './types'

/**
 * 正誤に合わせて難易度を上下させる出題（適応型）。
 * 本番のテストセンター・WEBテスティングも、回答に応じて次の問題を選ぶ方式なので、それに近い練習にする。
 * 決まり：正解すると次は1段難しく、不正解だと1段やさしく（難易度は1〜3。選んだ難易度の中で動く）。
 */
export type Level = 1 | 2 | 3

export const LEVEL_NAME: Record<Level, string> = { 1: 'やさしい', 2: 'ふつう', 3: '難しい' }

/** 星で表した難しさ（例：★★☆） */
export function levelStars(level: Level): string {
  return '★'.repeat(level) + '☆'.repeat(3 - level)
}

function sortedLevels(allowed: readonly Level[]): Level[] {
  const a = [...new Set(allowed)].sort()
  return a.length ? a : [1, 2, 3]
}

/** 次の難しさ。正解なら1段上、不正解なら1段下（選んだ難易度の範囲の端で止まる） */
export function nextLevel(level: Level, correct: boolean, allowed: readonly Level[] = [1, 2, 3]): Level {
  const levels = sortedLevels(allowed)
  const i = Math.max(0, levels.indexOf(level))
  return levels[Math.min(levels.length - 1, Math.max(0, i + (correct ? 1 : -1)))]
}

/**
 * はじめの難しさ。その分野の最近の正答率から決める（記録が少ないうちは真ん中から）。
 * 最近20問で 8割以上 → いちばん上、5割未満 → いちばん下
 */
export function startLevel(attempts: AttemptRecord[], field: Field | null, allowed: readonly Level[] = [1, 2, 3]): Level {
  const levels = sortedLevels(allowed)
  const mid = levels[Math.floor((levels.length - 1) / 2)]
  const prefix = field ? FIELD_ID_PREFIX[field] : null
  const recent = attempts.filter((a) => !prefix || a.id.startsWith(prefix)).slice(-20)
  if (recent.length < 5) return mid
  const rate = recent.filter((a) => a.correct).length / recent.length
  if (rate >= 0.8) return levels[levels.length - 1]
  if (rate < 0.5) return levels[0]
  return mid
}

const FIELD_ID_PREFIX: Record<Field, string> = { gengo: 'gg-', higengo: 'hg-', english: 'en-', kozo: 'kz-' }

/** 問題ごとに最後に解いた日時（解いたことのない問題は入らない） */
export function lastSeenMap(attempts: AttemptRecord[]): Map<string, string> {
  const m = new Map<string, string>()
  for (const a of attempts) m.set(a.id, a.at)
  return m
}

/** 組問（同じ groupId）はまとめて1つの出題単位にする。単位の中は id の順 */
export function unitsOf(pool: Question[]): Question[][] {
  const units = new Map<string, Question[]>()
  for (const q of pool) {
    const key = q.groupId ?? q.id
    units.set(key, [...(units.get(key) ?? []), q])
  }
  return [...units.values()].map((u) => [...u].sort((a, b) => a.id.localeCompare(b.id)))
}

/**
 * 次に出す単位（1問、または組問のまとまり）を選ぶ。
 * 優先順：① 難しさが今のレベルに近い ② 解いたことがない ③ 最後に解いたのが古い ④ くじ。
 * used（今回すでに出した問題）を含む単位は選ばない。候補が無ければ null
 */
export function pickUnit(pool: Question[], level: Level, used: ReadonlySet<string>, seen: ReadonlyMap<string, string>, random: () => number = Math.random): Question[] | null {
  let best: { unit: Question[]; key: [number, number, string, number] } | null = null
  for (const unit of unitsOf(pool)) {
    if (unit.some((q) => used.has(q.id))) continue
    const distance = Math.abs(unit[0].difficulty - level)
    const lastSeen = unit.map((q) => seen.get(q.id) ?? '').sort().pop() ?? ''
    const key: [number, number, string, number] = [distance, lastSeen ? 1 : 0, lastSeen, random()]
    if (!best || compareKey(key, best.key) < 0) best = { unit, key }
  }
  return best ? best.unit : null
}

function compareKey(a: [number, number, string, number], b: [number, number, string, number]): number {
  return a[0] - b[0] || a[1] - b[1] || a[2].localeCompare(b[2]) || a[3] - b[3]
}

/**
 * 解いたことのない問題を先にした抽選（「まだ解いていない問題を優先」）。
 * 解いたことのない問題が足りなければ、最後に解いたのが古い問題で埋める。組問はまとめて出す
 */
export function pickFresh(pool: Question[], count: number, seen: ReadonlyMap<string, string>, random: () => number = Math.random): Question[] {
  const units = unitsOf(pool)
    .map((unit) => ({ unit, lastSeen: unit.map((q) => seen.get(q.id) ?? '').sort().pop() ?? '', r: random() }))
    .sort((a, b) => (a.lastSeen ? 1 : 0) - (b.lastSeen ? 1 : 0) || a.lastSeen.localeCompare(b.lastSeen) || a.r - b.r)
  // 解いたことのない単位どうし（と、同じ日時の単位どうし）はくじで混ぜたまま、その順で詰める
  const picked: Question[] = []
  for (const { unit } of units) {
    if (picked.length >= count) break
    picked.push(...unit.slice(0, count - picked.length))
  }
  return picked
}
