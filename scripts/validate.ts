/**
 * 問題データの検査: npm run validate
 *  - JSON Schema（schema/question.schema.json）による型の検査
 *  - ファイル配置と field / category / id の整合
 *  - 正答 index の範囲、選択肢の重複、組問の本文の一致
 *  - カテゴリ別の問題数と難易度の内訳（20問未満・難易度の偏りは警告）
 * --strict を付けると警告もエラーとして扱う。
 */
import Ajv from 'ajv'
import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { CATEGORIES, FIELD_PREFIX } from '../src/data/categories.ts'
import type { Figure, Question, VennRegion } from '../src/lib/types.ts'
import { ROOT, loadAll } from './lib.ts'

const MIN_PER_CATEGORY = 20
const strict = process.argv.includes('--strict')

const schema = JSON.parse(readFileSync(join(ROOT, 'schema/question.schema.json'), 'utf8'))
const ajv = new Ajv({ allErrors: true })
const validateSchema = ajv.compile<Question[]>(schema)

const errors: string[] = []
const warnings: string[] = []

/** 文字列の最初の数（「野球 48」→48、「1,200円」→1200、「x人」→null） */
function firstNumber(text: string | undefined): number | null {
  const m = text?.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/)
  return m ? Number(m[0]) : null
}

/**
 * 解説の図の検査。ベン図は、集合の名前・全体の名前に数があり、その集合の部分がすべて数なら、部分の合計がその数に一致すること
 * （図の数は解説に出てこない途中の値も多いので、文章との一致ではなく図の中のつじつまを確かめる）
 */
function checkFigure(f: Figure, bad: (msg: string) => void) {
  if (f.type !== 'venn') return
  const keys = (['a', 'b', 'c'] as const).slice(0, f.sets.length)
  const allowed = new Set<VennRegion>(f.sets.length === 2 ? ['a', 'b', 'ab', 'none'] : ['a', 'b', 'c', 'ab', 'ac', 'bc', 'abc', 'none'])
  for (const r of [...Object.keys(f.regions), ...(f.highlight ?? [])] as VennRegion[]) if (!allowed.has(r)) bad(`集合${f.sets.length}つの図に部分 "${r}" はない`)
  const val = (r: VennRegion) => firstNumber(f.regions[r])
  const sumOf = (regions: VennRegion[]) => (regions.every((r) => f.regions[r] !== undefined && val(r) !== null) ? regions.reduce((s, r) => s + val(r)!, 0) : null)
  keys.forEach((k, i) => {
    const expected = firstNumber(f.sets[i])
    const sum = sumOf([...allowed].filter((r) => r !== 'none' && r.includes(k)))
    if (expected !== null && sum !== null && Math.abs(sum - expected) > 1e-9) bad(`「${f.sets[i]}」の部分の合計が ${sum}（${expected} と一致しない）`)
  })
  const total = firstNumber(f.universe)
  const all = sumOf([...allowed])
  if (total !== null && all !== null && Math.abs(all - total) > 1e-9) bad(`全体「${f.universe}」に対して部分の合計が ${all}`)
}
const seenIds = new Map<string, string>()
// 組問は分野内のカテゴリをまたいで出題されうるので、groupId はファイルをまたいで一意にする
const seenGroups = new Map<string, string>()
const files = loadAll()

for (const file of files) {
  const rel = relative(ROOT, file.path)
  const err = (msg: string) => errors.push(`${rel}: ${msg}`)

  if (!CATEGORIES.some((c) => c.field === file.field && c.id === file.category)) {
    err(`カテゴリ ${file.field}/${file.category} が src/data/categories.ts に登録されていない`)
  }
  if (!validateSchema(file.questions)) {
    for (const e of validateSchema.errors ?? []) err(`schema ${e.instancePath} ${e.message}`)
    continue
  }

  const groups = new Map<string, Question[]>()
  for (const q of file.questions) {
    const at = (msg: string) => err(`${q.id}: ${msg}`)
    if (q.field !== file.field) at(`field "${q.field}" がフォルダ "${file.field}" と一致しない`)
    if (q.category !== file.category) at(`category "${q.category}" がファイル名 "${file.category}" と一致しない`)
    const prefix = `${FIELD_PREFIX[file.field]}-${file.category}-`
    if (!q.id.startsWith(prefix) || !/^\d{3}$/.test(q.id.slice(prefix.length))) at(`id は "${prefix}NNN" の形式にする`)
    if (seenIds.has(q.id)) at(`id が重複（${seenIds.get(q.id)} にもある）`)
    seenIds.set(q.id, rel)
    if (q.answer >= q.choices.length) at(`answer=${q.answer} が選択肢数 ${q.choices.length} を超える`)
    const norm = q.choices.map((c) => c.trim())
    if (new Set(norm).size !== norm.length) at('選択肢が重複している')
    if (q.groupId) {
      if (!q.passage) at('groupId があるのに passage がない')
      groups.set(q.groupId, [...(groups.get(q.groupId) ?? []), q])
    }
    for (const [i, f] of (q.figures ?? []).entries()) checkFigure(f, (msg) => at(`図${i + 1}（${f.type}）：${msg}`))
  }
  for (const [gid, qs] of groups) {
    if (new Set(qs.map((q) => q.passage)).size > 1) err(`組問 ${gid} の passage が問題ごとに異なる`)
    const prev = seenGroups.get(gid)
    if (prev) err(`groupId "${gid}" が ${prev} でも使われている（ファイルをまたいで一意にする）`)
    else seenGroups.set(gid, rel)
  }
}

// カテゴリ別の集計
const rows: string[] = []
let total = 0
for (const c of CATEGORIES) {
  const file = files.find((f) => f.field === c.field && f.category === c.id)
  const qs = file?.questions ?? []
  total += qs.length
  const byDiff = [1, 2, 3].map((d) => qs.filter((q) => q.difficulty === d).length)
  rows.push(`${c.field.padEnd(8)} ${c.id.padEnd(13)} ${String(qs.length).padStart(4)}  (難1:${byDiff[0]} 難2:${byDiff[1]} 難3:${byDiff[2]})  ${c.name}`)
  if (!file) warnings.push(`${c.field}/${c.id}: 問題ファイルがまだない`)
  else {
    if (qs.length < MIN_PER_CATEGORY) warnings.push(`${c.field}/${c.id}: ${qs.length}問（目標 ${MIN_PER_CATEGORY}問以上）`)
    if (byDiff.some((n) => n === 0)) warnings.push(`${c.field}/${c.id}: 難易度1〜3がそろっていない`)
  }
}

console.log(rows.join('\n'))
console.log(`合計 ${total}問 / ${files.length}ファイル`)
for (const w of warnings) console.warn(`警告: ${w}`)
for (const e of errors) console.error(`エラー: ${e}`)

if (errors.length || (strict && warnings.length)) {
  console.error(`\nvalidate 失敗（エラー ${errors.length}件・警告 ${warnings.length}件）`)
  process.exit(1)
}
console.log(`\nvalidate OK（警告 ${warnings.length}件）`)
