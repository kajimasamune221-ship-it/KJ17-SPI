import type { Field, Tutorial } from './types'

/**
 * 入門編（src/data/tutorials/<field>/<category>.json）の読み込み。
 * 問題データと同じくカテゴリごとに別チャンクになり、Service Worker が全チャンクをプリキャッシュするのでオフラインでも読める。
 */
const loaders = import.meta.glob<Tutorial>('../data/tutorials/*/*.json', { import: 'default' })

function keyOf(path: string): string {
  const m = path.match(/tutorials\/([^/]+)\/([^/]+)\.json$/)
  return m ? `${m[1]}/${m[2]}` : path
}

const byKey = new Map(Object.entries(loaders).map(([path, load]) => [keyOf(path), load]))
const cache = new Map<string, Promise<Tutorial>>()

export function hasTutorial(field: Field, category: string): boolean {
  return byKey.has(`${field}/${category}`)
}

export function loadTutorial(field: Field, category: string): Promise<Tutorial | null> {
  const key = `${field}/${category}`
  const load = byKey.get(key)
  if (!load) return Promise.resolve(null)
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

/** 入門編のある章へのリンク（無ければ null） */
export function tutorialPathOf(field: Field, category: string): string | null {
  return hasTutorial(field, category) ? `/learn/${field}/${category}` : null
}
