import type { Field, Question } from './types'

/**
 * 問題データの読み込み。
 * JSON はカテゴリごとに別チャンクになるが、Service Worker が全チャンクをプリキャッシュするのでオフラインでも読める。
 */
const loaders = import.meta.glob<Question[]>('../data/questions/*/*.json', { import: 'default' })

function keyOf(path: string): string {
  const m = path.match(/questions\/([^/]+)\/([^/]+)\.json$/)
  return m ? `${m[1]}/${m[2]}` : path
}

const byKey = new Map(Object.entries(loaders).map(([path, load]) => [keyOf(path), load]))
const cache = new Map<string, Promise<Question[]>>()

export function hasCategory(field: Field, category: string): boolean {
  return byKey.has(`${field}/${category}`)
}

export function loadCategory(field: Field, category: string): Promise<Question[]> {
  const key = `${field}/${category}`
  const load = byKey.get(key)
  if (!load) return Promise.resolve([])
  let p = cache.get(key)
  if (!p) {
    // 失敗した読み込みは覚えておかない（通信が戻ったら次の呼び出しで読み直せるように）
    p = load().catch((e: unknown) => {
      cache.delete(key)
      throw e
    })
    cache.set(key, p)
  }
  return p
}

export async function loadCategories(field: Field, categories: string[]): Promise<Question[]> {
  const lists = await Promise.all(categories.map((c) => loadCategory(field, c)))
  return lists.flat()
}

/** すべての問題（学習記録の集計・復習で使う） */
export async function loadAllQuestions(): Promise<Question[]> {
  const lists = await Promise.all([...byKey.keys()].map((key) => {
    const [field, category] = key.split('/') as [Field, string]
    return loadCategory(field, category)
  }))
  return lists.flat()
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * 出題する問題を抽選する。
 * 組問（同じ groupId）はまとめて出し、本文を読み直さずに続けて解けるようにする。
 */
export function pickQuestions(pool: Question[], count: number): Question[] {
  const units = new Map<string, Question[]>()
  for (const q of pool) {
    const key = q.groupId ?? q.id
    units.set(key, [...(units.get(key) ?? []), q])
  }
  const picked: Question[] = []
  for (const unit of shuffle([...units.values()])) {
    if (picked.length >= count) break
    const room = count - picked.length
    const sorted = [...unit].sort((a, b) => a.id.localeCompare(b.id))
    picked.push(...sorted.slice(0, room))
  }
  return picked
}
