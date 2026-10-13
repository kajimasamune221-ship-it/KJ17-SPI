/**
 * ビルド後の検査（npm run build の最後に実行する）
 * 機内モードで使えることの土台として、dist の配信ファイルがすべて Service Worker のプリキャッシュに入っているかを確かめる。
 * Workbox は maximumFileSizeToCacheInBytes を超えたファイルを警告だけ出して黙って外すので、ここで止める。
 * （sw.js 自身と、sw.js が importScripts で読む workbox-*.js は対象外）
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { ROOT } from './lib.ts'

const dist = join(ROOT, process.argv[2] ?? 'dist')
if (!existsSync(join(dist, 'sw.js'))) {
  console.error(`check-precache: ${relative(ROOT, dist)}/sw.js が無い（先に vite build を実行する）`)
  process.exit(1)
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [relative(dist, p).split('\\').join('/')]
  })
}

const sw = readFileSync(join(dist, 'sw.js'), 'utf8')
const precached = new Set([...sw.matchAll(/url:"([^"]+)"/g)].map((m) => m[1]))
const files = walk(dist).filter((f) => f !== 'sw.js' && !/^workbox-[\w-]+\.js$/.test(f))
const missing = files.filter((f) => !precached.has(f))
const dataChunks = files.filter((f) => f.startsWith('assets/') && f.endsWith('.js')).length

if (missing.length) {
  for (const f of missing) console.error(`プリキャッシュに無い: ${f}`)
  console.error(`\ncheck-precache 失敗: ${missing.length}件のファイルは機内モードで読めない`)
  process.exit(1)
}
console.log(`check-precache OK（${files.length}ファイルすべてプリキャッシュ済み・うち JS ${dataChunks}件）`)
