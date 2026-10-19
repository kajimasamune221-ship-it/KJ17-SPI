/**
 * 入門編「集合」（src/data/tutorials/higengo/shugo.json）の例題の検算。
 * 例題の条件の数値から計算し直し、選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 * あわせて、誤答（典型的なミスの計算結果）が選択肢にあることと、説明の3つの集合の例の数が合うことも確かめる。
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Tutorial, VennFigure, VennRegion } from '../../src/lib/types.ts'
import { TUTORIALS_DIR } from '../lib.ts'
import { parseNumber, verifyTutorial } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'shugo')

/** 2つの集合の4つの部分（Aだけ・Bだけ・両方・どちらでもない）が、すべて0以上で全体に一致するかを確かめる */
function checkParts(id: string, total: number, a: number, b: number, both: number) {
  const parts = { onlyA: a - both, onlyB: b - both, both, none: total - (a + b - both) }
  if (Object.values(parts).some((n) => n < 0 || !Number.isInteger(n))) throw new Error(`${id}: 部分の人数が負または整数でない ${JSON.stringify(parts)}`)
  return parts
}

/** 誤答（ミスの計算結果）が、正答とは別の選択肢にあることを確かめる */
function hasWrongChoice(id: string, value: number, why: string) {
  const q = v.get(id)
  const hit = q.choices.findIndex((c) => parseNumber(c) === value)
  if (hit < 0) throw new Error(`${id}: 誤答「${why}」の ${value} が選択肢にない`)
  if (hit === q.answer) throw new Error(`${id}: 誤答「${why}」が正答と同じになっている`)
}

// tut-hg-shugo-1: 部員45人、ピアノ14人、ギター25人、両方9人 → ギターだけ
{
  const p = checkParts('tut-hg-shugo-1', 45, 14, 25, 9)
  v.num('tut-hg-shugo-1', p.onlyB)
  hasWrongChoice('tut-hg-shugo-1', p.onlyA, 'ピアノだけ')
  hasWrongChoice('tut-hg-shugo-1', p.both, '両方')
  hasWrongChoice('tut-hg-shugo-1', p.none, 'どちらも弾けない')
  hasWrongChoice('tut-hg-shugo-1', 25, 'ギター全体（重なりを引き忘れ）')
}

// tut-hg-shugo-2: 客160人、フィルム72人、ケース95人、どちらも買わない21人 → 両方
// 全体 ＝ A ＋ B − 両方 ＋ どちらでもない を、両方について解く
{
  const both = 72 + 95 + 21 - 160
  const p = checkParts('tut-hg-shugo-2', 160, 72, 95, both)
  if (p.none !== 21) throw new Error('tut-hg-shugo-2: どちらでもない人数が21人にならない')
  v.num('tut-hg-shugo-2', both)
  hasWrongChoice('tut-hg-shugo-2', 72 + 95 - 160, 'どちらでもないを入れ忘れ')
  hasWrongChoice('tut-hg-shugo-2', 160 + 21 - 72 - 95, '式の＋と−を逆にした（160 ＝ 72 ＋ 95 ＋ □ − 21）')
  hasWrongChoice('tut-hg-shugo-2', p.onlyA, 'フィルムだけ')
  hasWrongChoice('tut-hg-shugo-2', 160 - 21, '少なくとも一方で止めた')
}

// tut-hg-shugo-3: 注文150件、配達62件、花束90件、配達の花束35件 → 店頭の鉢植え
// 2×2の表を、空欄が1つの行・列から埋める
{
  const total = 150
  const delivery = 62
  const bouquet = 90
  const deliveryBouquet = 35
  const shop = total - delivery // 店頭の計
  const shopBouquet = bouquet - deliveryBouquet // 店頭の花束
  const shopPot = shop - shopBouquet // 店頭の鉢植え
  // 確かめ：ベン図（配達・花束の円）の外側と同じになる
  if (checkParts('tut-hg-shugo-3', total, delivery, bouquet, deliveryBouquet).none !== shopPot) throw new Error('tut-hg-shugo-3: 表とベン図の結果が一致しない')
  v.num('tut-hg-shugo-3', shopPot)
  hasWrongChoice('tut-hg-shugo-3', delivery - deliveryBouquet, '配達の鉢植え')
  hasWrongChoice('tut-hg-shugo-3', shopBouquet, '店頭の花束')
  hasWrongChoice('tut-hg-shugo-3', total - bouquet, '鉢植えの計')
  hasWrongChoice('tut-hg-shugo-3', shop, '店頭の計')
}

// 説明4（3つの集合）の例：まん中 → 2つだけ → 1つだけ → 外側の順に埋めた数が、図と合うか
{
  const all = 50
  const [ja, ma, en] = [22, 20, 18]
  const [jaMa, maEn, jaEn, abc] = [7, 5, 6, 2] // 「両方」は3つとも得意な人を含む
  const ab = jaMa - abc
  const bc = maEn - abc
  const ac = jaEn - abc
  const a = ja - ab - ac - abc
  const b = ma - ab - bc - abc
  const c = en - ac - bc - abc
  const none = all - (a + b + c + ab + bc + ac + abc)
  const want = { a, b, c, ab, bc, ac, abc, none }
  if (Object.values(want).some((n) => n < 0)) throw new Error(`shugo 説明4: 負の部分がある ${JSON.stringify(want)}`)
  const tutorial = JSON.parse(readFileSync(join(TUTORIALS_DIR, 'higengo', 'shugo.json'), 'utf8')) as Tutorial
  const venn = tutorial.lessons[3].figures?.find((f): f is VennFigure => f.type === 'venn')
  if (!venn?.regions) throw new Error('shugo 説明4: ベン図が無い')
  for (const [k, n] of Object.entries(want) as [VennRegion, number][]) {
    if (parseNumber(venn.regions[k] ?? '') !== n) throw new Error(`shugo 説明4: 図の ${k} が ${venn.regions[k]}（計算では ${n}）`)
  }
}

/** 例題のベン図の各部分が、計算した人数と一致するかを確かめる */
function checkVenn(id: string, want: Partial<Record<VennRegion, number>>) {
  const venn = v.get(id).figures?.find((f): f is VennFigure => f.type === 'venn')
  if (!venn) throw new Error(`${id}: ベン図が無い`)
  for (const [k, n] of Object.entries(want) as [VennRegion, number][]) {
    if (parseNumber(venn.regions[k] ?? '') !== n) throw new Error(`${id}: 図の ${k} が ${venn.regions[k]}（計算では ${n}）`)
  }
}

// tut-hg-shugo-l1（★1）: 4年生80人、けん玉31人、こま回し26人、両方7人 → どちらもできない
{
  const p = checkParts('tut-hg-shugo-l1', 80, 31, 26, 7)
  v.num('tut-hg-shugo-l1', p.none)
  checkVenn('tut-hg-shugo-l1', { a: p.onlyA, b: p.onlyB, ab: p.both, none: p.none })
  hasWrongChoice('tut-hg-shugo-l1', 80 - 31 - 26, '全体から2つの円を引いた（両方を2回引いた）')
  hasWrongChoice('tut-hg-shugo-l1', 31 + 26 - 7, '少なくとも一方で止めた')
  hasWrongChoice('tut-hg-shugo-l1', 80 - (31 + 26 + 7), '両方を引かずに足した')
  hasWrongChoice('tut-hg-shugo-l1', 31 + 26, '2つの円を足しただけ')
}

// tut-hg-shugo-l2（★2）: 掃除50・料理35・洗濯32、「両方」16・10・14（3つすべてを含む）、3つすべて6 → 1つだけ
// まん中 → 2つだけ → 1つだけの順に埋める
{
  const id = 'tut-hg-shugo-l2'
  const [A, B, C] = [50, 35, 32] // 掃除・料理・洗濯
  const [AB, BC, AC, abc] = [16, 10, 14, 6]
  const ab = AB - abc
  const bc = BC - abc
  const ac = AC - abc
  const a = A - ab - ac - abc
  const b = B - ab - bc - abc
  const c = C - ac - bc - abc
  if ([ab, bc, ac, a, b, c].some((n) => n < 0)) throw new Error(`${id}: 負の部分がある`)
  v.num(id, a + b + c)
  checkVenn(id, { a, b, c, ab, bc, ac, abc })
  hasWrongChoice(id, (A - AB - AC - abc) + (B - AB - BC - abc) + (C - AC - BC - abc), '「両方」から3つすべてを引かずに2つだけに書いた')
  hasWrongChoice(id, (A - AB - AC) + (B - AB - BC) + (C - AC - BC), '1つだけを「円 − 両方 − 両方」とした')
  hasWrongChoice(id, ab + bc + ac, 'ちょうど2つ')
  hasWrongChoice(id, a + b + c + ab + bc + ac + abc, '1つ以上')
}

// tut-hg-shugo-l3（★3）: 中学生140人、ボウリング96人、スケート58人、ボウリングだけ ＝ スケートだけ × 3 → どちらもしなかった
// ボウリング − スケート ＝ ボウリングだけ − スケートだけ ＝ スケートだけ × (3 − 1)
{
  const id = 'tut-hg-shugo-l3'
  const [total, bowling, skate, ratio] = [140, 96, 58, 3]
  const skateOnly = (bowling - skate) / (ratio - 1)
  const both = skate - skateOnly
  const p = checkParts(id, total, bowling, skate, both)
  if (p.onlyA !== ratio * p.onlyB) throw new Error(`${id}: ボウリングだけ ${p.onlyA} が スケートだけ ${p.onlyB} の ${ratio} 倍になっていない`)
  v.num(id, p.none)
  checkVenn(id, { a: p.onlyA, b: p.onlyB, ab: p.both, none: p.none })
  hasWrongChoice(id, p.onlyB, 'スケートだけ')
  hasWrongChoice(id, p.both, '両方')
  hasWrongChoice(id, p.onlyA, 'ボウリングだけ')
  hasWrongChoice(id, total - p.onlyA - p.onlyB, '両方を引き忘れた')
}

v.done()
