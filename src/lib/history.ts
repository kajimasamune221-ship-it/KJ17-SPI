import { CATEGORIES, FIELD_PREFIX } from '../data/categories'
import type { Field } from './types'
import { readJSON, removeKey, writeJSON } from './storage'

/**
 * 学習記録（解答履歴）。localStorage に保存し、JSON でエクスポート／インポートできる。
 * 1回解答するごとに1件追記する。
 */
export interface AttemptRecord {
  /** 問題 ID */
  id: string
  correct: boolean
  /** 解答時間（ミリ秒） */
  timeMs: number
  /** 解答日時（ISO 8601） */
  at: string
  mode: 'practice' | 'mock' | 'review' | 'today'
  /** 選んだ選択肢（時間切れは null） */
  selected: number | null
}

interface Store {
  version: 1
  attempts: AttemptRecord[]
}

const KEY = 'spi.history.v1'
const MAX_ATTEMPTS = 20000
const EXPORT_APP = 'kj17-spi'

const listeners = new Set<() => void>()

function load(): Store {
  const s = readJSON<Store | null>(KEY, null)
  return s && s.version === 1 && Array.isArray(s.attempts) ? s : { version: 1, attempts: [] }
}

function save(attempts: AttemptRecord[]): boolean {
  const ok = writeJSON(KEY, { version: 1, attempts: attempts.slice(-MAX_ATTEMPTS) } satisfies Store)
  for (const fn of listeners) fn()
  return ok
}

export function subscribeHistory(fn: () => void): () => void {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

export function getAttempts(): AttemptRecord[] {
  return load().attempts
}

export function addAttempt(record: Omit<AttemptRecord, 'at'> & { at?: string }): void {
  const attempts = getAttempts()
  attempts.push({ ...record, timeMs: Math.max(0, Math.round(record.timeMs)), at: record.at ?? new Date().toISOString() })
  save(attempts)
}

export function clearHistory(): void {
  removeKey(KEY)
  for (const fn of listeners) fn()
}

const PREFIX_FIELD = Object.fromEntries(Object.entries(FIELD_PREFIX).map(([f, p]) => [p, f])) as Record<string, Field>

/** 問題 ID（例: gg-goku-imi-003）から分野とカテゴリを取り出す */
export function parseQuestionId(id: string): { field: Field; category: string } | null {
  const m = id.match(/^([a-z]+)-(.+)-\d{3}$/)
  if (!m || !PREFIX_FIELD[m[1]]) return null
  return { field: PREFIX_FIELD[m[1]], category: m[2] }
}

export interface CategoryStat {
  field: Field
  category: string
  name: string
  attempts: number
  correct: number
  /** 解いたことのある問題数 */
  solved: number
  avgMs: number
}

export function statsByCategory(attempts: AttemptRecord[]): CategoryStat[] {
  const map = new Map<string, CategoryStat & { ids: Set<string>; ms: number }>()
  for (const a of attempts) {
    const parsed = parseQuestionId(a.id)
    if (!parsed) continue
    const key = `${parsed.field}/${parsed.category}`
    let row = map.get(key)
    if (!row) {
      const name = CATEGORIES.find((c) => c.field === parsed.field && c.id === parsed.category)?.name ?? parsed.category
      row = { ...parsed, name, attempts: 0, correct: 0, solved: 0, avgMs: 0, ids: new Set(), ms: 0 }
      map.set(key, row)
    }
    row.attempts += 1
    row.correct += a.correct ? 1 : 0
    row.ms += a.timeMs
    row.ids.add(a.id)
  }
  return [...map.values()].map(({ ids, ms, ...row }) => ({ ...row, solved: ids.size, avgMs: row.attempts ? ms / row.attempts : 0 }))
}

/**
 * 最後に解いたときに間違えた問題の ID（新しく間違えた順）。正解し直すと外れる。
 * knownIds を渡すと、いまの問題データに無い ID（データ更新で消えた問題など）を除く。
 */
export function wrongQuestionIds(attempts: AttemptRecord[], knownIds?: Set<string> | null): string[] {
  const last = new Map<string, AttemptRecord>()
  for (const a of attempts) last.set(a.id, a)
  return [...last.values()]
    .filter((a) => !a.correct && (!knownIds || knownIds.has(a.id)))
    .sort((a, b) => b.at.localeCompare(a.at))
    .map((a) => a.id)
}

// ---- エクスポート／インポート ----

export interface ExportFile {
  app: typeof EXPORT_APP
  version: 1
  exportedAt: string
  attempts: AttemptRecord[]
}

export function exportHistory(): ExportFile {
  return { app: EXPORT_APP, version: 1, exportedAt: new Date().toISOString(), attempts: getAttempts() }
}

function isAttempt(x: unknown): x is AttemptRecord {
  if (!x || typeof x !== 'object') return false
  const a = x as Record<string, unknown>
  return (
    typeof a.id === 'string' &&
    typeof a.correct === 'boolean' &&
    typeof a.timeMs === 'number' && Number.isFinite(a.timeMs) && a.timeMs >= 0 &&
    typeof a.at === 'string' && !Number.isNaN(Date.parse(a.at)) &&
    (a.mode === 'practice' || a.mode === 'mock' || a.mode === 'review' || a.mode === 'today') &&
    (a.selected === null || (typeof a.selected === 'number' && Number.isInteger(a.selected)))
  )
}

/**
 * エクスポートした JSON を読み込む。
 * merge: いまの記録に足す（同じ問題・同じ日時の記録は重複させない） / replace: 置き換える
 */
export function importHistory(text: string, mode: 'merge' | 'replace'): { added: number; total: number } {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('JSON として読み込めませんでした。')
  }
  const file = data as Partial<ExportFile>
  if (!file || file.app !== EXPORT_APP || file.version !== 1 || !Array.isArray(file.attempts)) {
    throw new Error('このアプリの学習記録ファイルではありません。')
  }
  const incoming = file.attempts.filter(isAttempt)
  if (incoming.length !== file.attempts.length) {
    throw new Error(`形式の正しくない記録が ${file.attempts.length - incoming.length}件 含まれています。`)
  }
  const base = mode === 'replace' ? [] : getAttempts()
  const seen = new Set(base.map((a) => `${a.id}@${a.at}`))
  const added = incoming.filter((a) => !seen.has(`${a.id}@${a.at}`))
  const merged = [...base, ...added].sort((a, b) => a.at.localeCompare(b.at))
  if (!save(merged)) throw new Error('保存できませんでした（端末の保存容量が不足している可能性があります）。')
  return { added: added.length, total: merged.length }
}
