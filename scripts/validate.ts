/**
 * 問題データの検査: npm run validate
 *  - JSON Schema（schema/question.schema.json）による型の検査
 *  - ファイル配置と field / category / id の整合
 *  - 正答 index の範囲、選択肢の重複、組問の本文の一致
 *  - カテゴリ別の問題数と難易度の内訳（20問未満・難易度の偏りは警告）
 *  - 中国語の字形（日本語では使わない簡体字）が混じっていないこと（問題データ・入門編のすべての文字列）
 *  - 二語の関係：選択肢に、示された二語の語（それを含む語・その一部の語・同じ並びを持つ語）を使わない。同じ語を2つの選択肢に出さない。同じ組をほかの問題で使わない
 *  - 入門編（src/data/tutorials）：schema/tutorial.schema.json・ファイル配置・例題の id と数・正答 index・図・問題データとの重複（入門編の無いカテゴリは警告）。
 *    ★1〜★3 の問題（levels）は全章に1問ずつ、やさしい順（無い章は警告）
 * --strict を付けると警告もエラーとして扱う。
 */
import Ajv from 'ajv'
import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { CATEGORIES, FIELD_PREFIX } from '../src/data/categories.ts'
import type { FlowFigure, Figure, LeagueFigure, LineFigure, Question, TableFigure, TreeFigure, TreeNode, Tutorial, VennRegion } from '../src/lib/types.ts'
import { ROOT, lessonExamples, loadAll, loadTutorials, tutorialExamples } from './lib.ts'

const MIN_PER_CATEGORY = 20
const strict = process.argv.includes('--strict')

const schema = JSON.parse(readFileSync(join(ROOT, 'schema/question.schema.json'), 'utf8'))
const ajv = new Ajv({ allErrors: true })
const validateSchema = ajv.compile<Question[]>(schema)
// 入門編の schema は図の定義を question.schema.json から参照する（同じ ajv に登録済み）
const validateTutorial = ajv.compile<Tutorial>(JSON.parse(readFileSync(join(ROOT, 'schema/tutorial.schema.json'), 'utf8')))

const errors: string[] = []
const warnings: string[] = []

/**
 * 日本語では使わない簡体字（日本の字形と別の字になるもの）。中国語の字形が混じったら止める。
 * 日本語と同じ字形の字（会・学・数など）は入れない
 */
const SIMPLIFIED = new Set([...'们这说对时间问题应该还过发现实际觉认为经济习书读听语话请让给东车门马鸟鱼长开关头买卖钱银铁错误选择确计处复杂单总结图样观边连运进远办动务师统层岁节约级线练组织细终绍续编缘罗聪职联肃脑药虽见规视览订讨训议讯记讲许论设访证评识诉试诗详诸谁调谈谢谱贝负贡财责贤败货质贩贪贫购贯贵贷费贺资赏赔赖赛赞赠趋跃轨轮软转轻较辅辆辈辉输达迁迈违迟适递逻遗邮郑释针钟钢铃铜链锁锅锻镇镜闪闭闲闷闹闻阀阅队阳阴阵阶陆陈险隐难雾韦页项顺须顾顿预领频额风飞饭饮饰饱饿馆驱驾验骑骗鲜鸡鸣鸭齐齿龙'])

function simplifiedIn(text: string): string[] {
  return [...new Set([...text].filter((ch) => SIMPLIFIED.has(ch)))]
}

/** JSON の中のすべての文字列を（キーの道すじつきで）たどる */
function eachString(v: unknown, path: string, fn: (s: string, path: string) => void) {
  if (typeof v === 'string') fn(v, path)
  else if (Array.isArray(v)) v.forEach((x, i) => eachString(x, `${path}[${i}]`, fn))
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) eachString(x, path ? `${path}.${k}` : k, fn)
}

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
  if (f.type === 'tree') return checkTree(f, bad)
  if (f.type === 'line') return checkLine(f, bad)
  if (f.type === 'flow') return checkFlow(f, bad)
  if (f.type === 'league') return checkLeague(f, bad)
  if (f.type === 'table') return checkTable(f, bad)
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
/** 樹形図：ラベルが空でない・深さ4段まで・葉30個まで・note は葉だけ・段の見出しの数が列の数を超えない */
function checkTree(f: TreeFigure, bad: (msg: string) => void) {
  let leaves = 0
  let depth = 0
  let notes = false
  const walk = (nodes: TreeNode[], d: number, path: string) => {
    depth = Math.max(depth, d)
    for (const n of nodes) {
      if (!n.label.trim()) bad(`${path ? `「${path.slice(0, -1)}」の次の段` : '1段目'}に空のラベルがある`)
      if (n.children?.length) {
        if (n.note) bad(`「${n.label}」は枝の途中なので note は書けない（note は葉だけ）`)
        walk(n.children, d + 1, `${path}${n.label}→`)
      } else {
        leaves++
        if (n.note) notes = true
      }
    }
  }
  walk(f.nodes, 1, '')
  if (depth > 4) bad(`深さが ${depth} 段（4段まで）`)
  if (leaves > 30) bad(`葉が ${leaves} 個（30個まで。多いときは more で「以下同様」と書く）`)
  // 葉に note があれば、note の列の見出しも1つ足せる
  if (f.levels && f.levels.length > depth + (notes ? 1 : 0)) bad(`段の見出しが ${f.levels.length} 個あるが、枝は ${depth} 段${notes ? '（note の列を入れて ' + (depth + 1) + ' 列）' : ''}`)
}

/** 数直線：min＜max、範囲の端・点・目盛りがすべて [min, max] の中、from ≦ to */
function checkLine(f: LineFigure, bad: (msg: string) => void) {
  if (!(f.min < f.max)) return bad(`min（${f.min}）が max（${f.max}）より小さくない`)
  const inside = (v: number, what: string) => {
    if (v < f.min || v > f.max) bad(`${what} ${v} が目盛りの範囲 ${f.min}〜${f.max} の外にある`)
  }
  for (const t of f.ticks ?? []) inside(t, '目盛り')
  for (const r of f.ranges ?? []) {
    if (r.from !== null) inside(r.from, `「${r.label}」の左端`)
    if (r.to !== null) inside(r.to, `「${r.label}」の右端`)
    if (r.from === null && r.fromOpen) bad(`「${r.label}」は左へ続く範囲なので fromOpen は書けない`)
    if (r.to === null && r.toOpen) bad(`「${r.label}」は右へ続く範囲なので toOpen は書けない`)
    if (r.from !== null && r.to !== null) {
      if (r.from > r.to) bad(`「${r.label}」の左端 ${r.from} が右端 ${r.to} より大きい`)
      if (r.from === r.to && (r.fromOpen || r.toOpen)) bad(`「${r.label}」は1点なので端を含まない指定（fromOpen・toOpen）は書けない`)
    }
  }
  for (const p of f.points ?? []) inside(p.at, `点「${p.label}」の位置`)
  if (!f.ranges?.length && !f.points?.length) bad('範囲（ranges）も点（points）もない')
}

/** お金の流れ：払う人・受け取る人・メモの人が people にいる、自分から自分へ払わない、同じ2人の同じ向きの矢印を重ねない */
function checkFlow(f: FlowFigure, bad: (msg: string) => void) {
  const people = new Set(f.people)
  const seen = new Set<string>()
  for (const t of f.transfers) {
    for (const who of [t.from, t.to]) if (!people.has(who)) bad(`「${who}」が people にいない（${t.from}→${t.to}）`)
    if (t.from === t.to) bad(`「${t.from}」が自分に払っている`)
    const key = `${t.from}→${t.to}`
    if (seen.has(key)) bad(`${key} の矢印が2本ある（1本にまとめる）`)
    seen.add(key)
  }
  const noted = new Set<string>()
  for (const n of f.notes ?? []) {
    if (!people.has(n.person)) bad(`メモの「${n.person}」が people にいない`)
    if (noted.has(n.person)) bad(`「${n.person}」のメモが2つある（1つにまとめる）`)
    noted.add(n.person)
  }
}
/** 勝敗表：n×n・自分どうしは「－」・i から見て ○ なら j から見て ×（△ どうし・空欄どうし）・目立たせるチームと試合が teams にいる */
function checkLeague(f: LeagueFigure, bad: (msg: string) => void) {
  const n = f.teams.length
  if (f.results.length !== n || f.results.some((r) => r.length !== n)) return bad(`results が ${n}×${n} になっていない`)
  const opposite: Record<string, string> = { '○': '×', '×': '○', '△': '△', '': '' }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const v = f.results[i][j]
      if (i === j) {
        if (v !== '－') bad(`${f.teams[i]}どうしのますは「－」`)
        continue
      }
      if (v === '－') bad(`${f.teams[i]}対${f.teams[j]}に「－」は書けない`)
      else if (j > i && f.results[j][i] !== opposite[v]) bad(`${f.teams[i]}から見て「${v || '空欄'}」なのに、${f.teams[j]}から見て「${f.results[j][i] || '空欄'}」`)
    }
  }
  const teams = new Set(f.teams)
  for (const t of f.highlight ?? []) if (!teams.has(t)) bad(`目立たせるチーム「${t}」が teams にいない`)
  for (const [a, b] of f.accent ?? []) {
    if (!teams.has(a) || !teams.has(b)) bad(`目立たせる試合 ${a}対${b} のチームが teams にいない`)
    else if (a === b) bad(`目立たせる試合が ${a}どうしになっている`)
  }
}

/** 表：どの行も列と同じ数のますを持つ・ますの文字が短い（スマホの幅に収まるように） */
function checkTable(f: TableFigure, bad: (msg: string) => void) {
  for (const [i, r] of f.rows.entries()) {
    if (r.cells.length !== f.columns.length) bad(`${i + 1}行目のますが ${r.cells.length} 個（列は ${f.columns.length}）`)
  }
  // 390px の画面で表の幅（文字 13px・ますの左右の余白 12px）が図の幅（約300px）に収まること
  const width = (t: string) => [...t].reduce((s, ch) => s + (/[ -~]/.test(ch) ? 0.55 : 1), 0)
  const widest = (col: number) => Math.max(width(f.columns[col] ?? ''), ...f.rows.map((r) => width(r.cells[col] ?? '')))
  const px = f.columns.reduce((s, _, c) => s + Math.max(1, widest(c)) * 13 + 12, 0)
  if (px > 300) bad(`表が横に広すぎる（スマホで幅 約${Math.round(px)}px。300px まで。ますの文字を短くするか列を減らす）`)
}

/** 2つの語に共通する並び（漢字を含む2文字以上、かなだけなら3文字以上）。無ければ null */
function sharedRun(a: string, b: string): string | null {
  for (let n = Math.min(a.length, b.length); n >= 2; n--) {
    for (let i = 0; i + n <= a.length; i++) {
      const run = a.slice(i, i + n)
      if ((/[\u4e00-\u9fff々]/.test(run) || n >= 3) && !/^[ー・]+$/.test(run) && b.includes(run)) return run
    }
  }
  return null
}

/**
 * 二語の関係の選択肢の検査。本番の選択肢は、示された二語とは別の語の組で作られる。
 *  - 選択肢の対（ア〜ウの対・（　）の語も）に、示された二語の語・それを含む語・その一部の語を使わない（「杜氏：酒造り」に「杜氏：酒蔵」「酒造り：杜氏」は不可）。
 *    同じ並びを持つ語も使わない（「信号機」に「赤信号」、「浸水防止」に「騒音防止」は不可）
 *  - 同じ語・同じ並びを持つ語を2つ以上の選択肢に出さない（2回出る語を手がかりに答えの見当がついてしまう）
 *  - 同じ語の組（向きが逆も）を、ほかの問題・入門編の例題で使わない（焼き直しにしない）
 *  - 見た目の形で正解がわからない（5択の対の選択肢）：組の中で2語が同じ字を持つ形（「除湿機：除湿」）や、
 *    示された二語と同じ書き方の型（漢字だけ・ひらがなだけ…）を、正解だけが持つ／正解だけが持たない、にしない
 */
/** 二語の関係で使った語の組（向きは問わない）→ 使った問題・例題の id。同じ組を2つの問題で使わない */
const nigoPairs = new Map<string, string>()

function checkNigo(q: { id: string; stem: string; choices: string[]; answer: number }, bad: (msg: string) => void) {
  const m = q.stem.match(/示された関係[\s　]*([^\s：:]+)[：:](\S+)/)
  if (!m) return bad('設問に「示された関係　A：B」が無い')
  const shown = [m[1], m[2]]
  const lines = q.stem.split('\n').map((l) => l.trim())
  const overlap = (word: string, given: string[]) => {
    for (const w of given) {
      if (word === w || word.includes(w) || w.includes(word)) return `問題の語「${w}」と同じか、その一部・それを含む語`
      const run = sharedRun(word, w)
      if (run) return `問題の語「${w}」と同じ並び「${run}」を持つ`
    }
    return null
  }
  // 空欄補充：「C：（　）」の行（設問の文にも（　）があるので、「：」のある行を見る）
  const blank = lines.find((l) => l.includes('（　）') && /[：:]/.test(l))
  // 空欄補充は、（　）に正答を入れた組も「使った組」に数える
  const filled = blank ? [blank.replace(/（　）/, q.choices[q.answer] ?? '')] : []
  if (blank) {
    const given = [...shown, ...blank.split(/[：:]/).map((w) => w.trim()).filter((w) => w && !w.includes('（'))]
    for (const c of q.choices) {
      const why = overlap(c.trim(), given)
      if (why) bad(`（　）の選択肢「${c}」が${why}`)
    }
    q.choices.forEach((c, i) => q.choices.slice(i + 1).forEach((d) => {
      const run = sharedRun(c, d)
      if (run || c.includes(d) || d.includes(c)) bad(`（　）の選択肢「${c}」と「${d}」が同じ並び「${run ?? (c.length < d.length ? c : d)}」を持つ（答えの見当がついてしまう）`)
    }))
  }
  const pairs = [...q.choices.filter((c) => /[：:]/.test(c)), ...lines.flatMap((l) => l.match(/^[アイウエ][\s　]+(.+[：:].+)$/)?.[1] ?? [])]
  const sides = pairs.flatMap((p) => p.split(/[：:]/).map((side) => ({ p, side: side.trim() })))
  const count = new Map<string, number>()
  for (const { p, side } of sides) {
    const why = overlap(side, shown)
    if (why) bad(`選択肢「${p}」の「${side}」が${why}`)
  }
  for (const p of pairs) for (const side of new Set(p.split(/[：:]/).map((s) => s.trim()))) count.set(side, (count.get(side) ?? 0) + 1)
  for (const p of [`${shown[0]}：${shown[1]}`, ...filled, ...pairs]) {
    const key = p.split(/[：:]/).map((s) => s.trim().normalize('NFKC')).sort().join('：')
    const other = nigoPairs.get(key)
    if (other && other !== q.id) bad(`組「${p}」が ${other} でも使われている（向きが逆も同じ組。別の語の組にする）`)
    else nigoPairs.set(key, q.id)
  }
  for (const [w, n] of count) if (n > 1) bad(`「${w}」が${n}つの選択肢に出ている（答えの見当がついてしまう）`)
  if (q.choices.every((c) => /[：:]/.test(c))) checkNigoShape(q, shown, bad)
  sides.forEach((x, i) => sides.slice(i + 1).forEach((y) => {
    if (x.p === y.p || x.side === y.side) return
    const run = x.side.includes(y.side) || y.side.includes(x.side) ? (x.side.length < y.side.length ? x.side : y.side) : sharedRun(x.side, y.side)
    if (run) bad(`選択肢「${x.p}」と「${y.p}」が同じ並び「${run}」を持つ（答えの見当がついてしまう）`)
  }))
}

/** 組の中で2語が共有する並び（漢字1字以上、かなは2字以上）。無ければ null */
function innerShare(pair: string): string | null {
  const [a, b] = pair.split(/[：:]/).map((s) => s.trim())
  if (!a || !b) return null
  for (let n = Math.min(a.length, b.length); n >= 1; n--) {
    for (let i = 0; i + n <= a.length; i++) {
      const run = a.slice(i, i + n)
      if ((/[\u4e00-\u9fff々]/.test(run) || n >= 2) && !/^[ー・]+$/.test(run) && b.includes(run)) return run
    }
  }
  return null
}

/** 語の書き方の型（漢字・ひらがな・カタカナのどれを使っているか）。「漢ひ」のように並べる */
function scriptOf(word: string): string {
  const t = new Set<string>()
  for (const ch of word) {
    if (/[\u4e00-\u9fff々]/.test(ch)) t.add('漢')
    else if (/[\u3041-\u309f]/.test(ch)) t.add('ひ')
    else if (/[\u30a0-\u30ff]/.test(ch)) t.add('カ')
  }
  return [...t].sort().join('')
}

/** 二語の関係（5択の対）：正解だけが持つ／正解だけが持たない見た目の形があると、関係を考えずに選べてしまう */
function checkNigoShape(q: { choices: string[]; answer: number }, shown: string[], bad: (msg: string) => void) {
  const others = q.choices.filter((_, i) => i !== q.answer)
  const answer = q.choices[q.answer]
  const odd = (has: (pair: string) => boolean) => (has(answer) ? !others.some(has) : others.every(has))
  if (odd((p) => innerShare(p) !== null)) {
    bad(innerShare(answer)
      ? `正解「${answer}」だけが、組の中で2語が同じ字「${innerShare(answer)}」を持つ形（形で見当がつく。同じ形の誤答を入れるか、正解を別の組にする）`
      : `正解「${answer}」だけが、組の中で2語が同じ字を持たない（ほかの選択肢はすべて同じ字を持つので、形で見当がつく）`)
  }
  const shape = (p: string) => p.split(/[：:]/).slice(0, 2).map((w) => scriptOf(w.trim())).join('：')
  const target = shape(shown.join('：'))
  if (odd((p) => shape(p) === target)) {
    bad(shape(answer) === target
      ? `正解「${answer}」だけが、示された二語と同じ書き方の型（${target}）（形で見当がつく。同じ型の誤答を入れる）`
      : `正解「${answer}」だけが、示された二語と同じ書き方の型（${target}）でない（ほかの選択肢はすべて同じ型）`)
  }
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

  eachString(file.questions, '', (text, path) => {
    const bad = simplifiedIn(text)
    if (bad.length) err(`${path}：中国語の字形（簡体字）「${bad.join('')}」が混じっている`)
  })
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
    if (file.field === 'gengo' && file.category === 'nigo') checkNigo(q, at)
  }
  for (const [gid, qs] of groups) {
    if (new Set(qs.map((q) => q.passage)).size > 1) err(`組問 ${gid} の passage が問題ごとに異なる`)
    const prev = seenGroups.get(gid)
    if (prev) err(`groupId "${gid}" が ${prev} でも使われている（ファイルをまたいで一意にする）`)
    else seenGroups.set(gid, rel)
  }
}

// 入門編（カテゴリごとの考え方と例題）
const tutorials = loadTutorials()
const normText = (t: string) => t.replace(/\s+/g, '')
const questionStems = new Map<string, string>()
const questionPassages = new Map<string, string>()
for (const f of files) for (const q of f.questions) {
  questionStems.set(normText(q.stem), q.id)
  if (q.passage) questionPassages.set(normText(q.passage), q.id)
}
let exampleCount = 0
for (const file of tutorials) {
  const rel = relative(ROOT, file.path)
  const err = (msg: string) => errors.push(`${rel}: ${msg}`)
  if (!CATEGORIES.some((c) => c.field === file.field && c.id === file.category)) {
    err(`カテゴリ ${file.field}/${file.category} が src/data/categories.ts に登録されていない`)
  }
  if (!validateTutorial(file.tutorial)) {
    for (const e of validateTutorial.errors ?? []) err(`schema ${e.instancePath} ${e.message}`)
    continue
  }
  const t = file.tutorial
  eachString(t, '', (text, path) => {
    const bad = simplifiedIn(text)
    if (bad.length) err(`${path}：中国語の字形（簡体字）「${bad.join('')}」が混じっている`)
  })
  if (t.field !== file.field) err(`field "${t.field}" がフォルダ "${file.field}" と一致しない`)
  if (t.category !== file.category) err(`category "${t.category}" がファイル名 "${file.category}" と一致しない`)
  const examples = tutorialExamples(t)
  const lessonCount = lessonExamples(t).length
  exampleCount += examples.length
  if (lessonCount < 2 || lessonCount > 4) err(`考え方の例題は章全体で 2〜4 問にする（いま ${lessonCount}問）`)
  if (!t.levels) warnings.push(`${rel}: ★1〜★3 の問題（levels）がまだない`)
  else if (t.levels.map((l) => l.level).join(',') !== '1,2,3') err('★1〜★3 の問題（levels）は ★1・★2・★3 を1問ずつ、やさしい順に並べる')
  for (const [li, lesson] of t.lessons.entries()) {
    for (const [i, f] of (lesson.figures ?? []).entries()) checkFigure(f, (msg) => err(`説明${li + 1}の図${i + 1}（${f.type}）：${msg}`))
  }
  const stems = new Map<string, string>()
  for (const [i, ex] of examples.entries()) {
    const at = (msg: string) => err(`${ex.id}: ${msg}`)
    const want = i < lessonCount
      ? `tut-${FIELD_PREFIX[file.field]}-${file.category}-${i + 1}`
      : `tut-${FIELD_PREFIX[file.field]}-${file.category}-l${t.levels![i - lessonCount].level}`
    if (ex.id !== want) at(`id は "${want}" にする（考え方の例題は説明の順に 1 から、★の問題は l1〜l3）`)
    if (seenIds.has(ex.id)) at(`id が重複（${seenIds.get(ex.id)} にもある）`)
    seenIds.set(ex.id, rel)
    if (ex.answer >= ex.choices.length) at(`answer=${ex.answer} が選択肢数 ${ex.choices.length} を超える`)
    const norm = ex.choices.map((c) => c.trim())
    if (new Set(norm).size !== norm.length) at('選択肢が重複している')
    const same = questionStems.get(normText(ex.stem))
    // 組問・長文は設問の文が定型（「本文の内容と合うものはどれか」など）なので、本文のある例題は設問の一致を見ない
    if (same && !ex.passage) at(`設問が問題データ ${same} と同じ（例題はオリジナルの類題にする）`)
    const samePassage = ex.passage && questionPassages.get(normText(ex.passage))
    if (samePassage) at(`本文が問題データ ${samePassage} と同じ（例題はオリジナルの類題にする）`)
    if (!ex.passage) {
      const twin = stems.get(normText(ex.stem))
      if (twin) at(`設問が同じ章の ${twin} と同じ`)
      stems.set(normText(ex.stem), ex.id)
    }
    for (const [j, f] of (ex.figures ?? []).entries()) checkFigure(f, (msg) => at(`図${j + 1}（${f.type}）：${msg}`))
    if (file.field === 'gengo' && file.category === 'nigo') checkNigo(ex, at)
  }
}
for (const c of CATEGORIES) {
  if (!tutorials.some((t) => t.field === c.field && t.category === c.id)) warnings.push(`${c.field}/${c.id}: 入門編がまだない`)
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
console.log(`入門編 ${tutorials.length}カテゴリ・例題 ${exampleCount}問`)
for (const w of warnings) console.warn(`警告: ${w}`)
for (const e of errors) console.error(`エラー: ${e}`)

if (errors.length || (strict && warnings.length)) {
  console.error(`\nvalidate 失敗（エラー ${errors.length}件・警告 ${warnings.length}件）`)
  process.exit(1)
}
console.log(`\nvalidate OK（警告 ${warnings.length}件）`)
