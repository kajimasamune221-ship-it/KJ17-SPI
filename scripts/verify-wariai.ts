/**
 * 割合と比（higengo/wariai）の検算。
 * 問題文の条件の数値から計算し直し、選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 */
import { verify, gcd } from './verify-lib.ts'

const v = verify('higengo', 'wariai')

const lcm = (a: number, b: number) => (a / gcd(a, b)) * b
/** 比を最も簡単な整数の比の文字列にする（例: 16, 30 → "8:15"） */
const ratio = (a: number, b: number) => {
  const g = gcd(a, b)
  return `${a / g}:${b / g}`
}
/** 倍率から「◯%上がった／下がった／変わらない」の文字列にする */
const changeLabel = (factor: number) => {
  const pct = Math.round((factor - 1) * 1000) / 10
  if (pct === 0) return '変わらない'
  return pct > 0 ? `${pct}%上がった` : `${-pct}%下がった`
}
/** 条件を満たす最小の整数を 1〜max で探す */
const findInt = (max: number, pred: (x: number) => boolean) => {
  for (let x = 1; x <= max; x++) if (pred(x)) return x
  throw new Error('解が見つからない')
}

{ // hg-wariai-001: 従業員240人のうち84人が在宅勤務 → 全体の何%
  const total = 240, part = 84
  v.num('hg-wariai-001', (part / total) * 100)
}
{ // hg-wariai-002: 蔵書の18%が2,700冊 → 全体
  v.num('hg-wariai-002', 2700 / 0.18)
}
{ // hg-wariai-003: 7,200円を5:3 → 兄
  const total = 7200, a = 5, b = 3
  v.num('hg-wariai-003', (total / (a + b)) * a)
}
{ // hg-wariai-004: 3,000万円 → 3,450万円 の増加率
  const last = 3000, now = 3450
  v.num('hg-wariai-004', ((now - last) / last) * 100)
}
{ // hg-wariai-005: 男女比3:4、男性24人 → 全体
  const m = 3, f = 4, men = 24
  v.num('hg-wariai-005', (men / m) * (m + f))
}
{ // hg-wariai-006: 40%のうち35% → 全体の何%
  v.num('hg-wariai-006', 0.4 * 0.35 * 100)
}
{ // hg-wariai-007: A:B=2:3, B:C=4:5 → A:C
  const [a, b1] = [2, 3]
  const [b2, c] = [4, 5]
  const L = lcm(b1, b2)
  v.text('hg-wariai-007', ratio(a * (L / b1), c * (L / b2)))
}
{ // hg-wariai-008: 果汁:水=2:7、果汁300mL → 全体
  const juice = 2, water = 7
  v.num('hg-wariai-008', (300 / juice) * (juice + water))
}
{ // hg-wariai-009: 20%値上げ → 25%値下げ
  v.text('hg-wariai-009', changeLabel((1 + 0.2) * (1 - 0.25)))
}
{ // hg-wariai-010: 今年8,280人は前年の15%増 → 前年
  v.num('hg-wariai-010', 8280 / 1.15)
}
{ // hg-wariai-011: 比7:4、差1,800円 → 合計
  const a = 7, b = 4, diff = 1800
  v.num('hg-wariai-011', (diff / (a - b)) * (a + b))
}
{ // hg-wariai-012: 30%のうち15%が1,080人 → 全体
  v.num('hg-wariai-012', 1080 / (0.3 * 0.15))
}
{ // hg-wariai-013: A課40人の25%、B課60人の10% → 合計の割合
  const a = 40, b = 60
  v.num('hg-wariai-013', ((a * 0.25 + b * 0.1) / (a + b)) * 100)
}
{ // hg-wariai-014: 9,000円、A:B=3:2、B:C=4:5 → C
  const [a, b1] = [3, 2]
  const [b2, c] = [4, 5]
  const L = lcm(b1, b2)
  const A = a * (L / b1), B = L, C = c * (L / b2)
  v.num('hg-wariai-014', (9000 / (A + B + C)) * C)
}
{ // hg-wariai-015: AはBより25%多い、CはBより20%少ない → CはAの何%
  const B = 100
  const A = B * (1 + 0.25), C = B * (1 - 0.2)
  v.num('hg-wariai-015', (C / A) * 100)
}
{ // hg-wariai-016: 昨年800人の30%、今年は会員10%増で35% → 学生の増加数
  const last = 800
  const now = last * 1.1
  v.num('hg-wariai-016', now * 0.35 - last * 0.3)
}

// 組問 wariai-tsugaku: 400人、電車45%、バスは電車の2/3、残りを自転車:徒歩=3:2
const ALL = 400
const train = ALL * 0.45
const bus = (train * 2) / 3
const rest = ALL - train - bus
const bike = (rest * 3) / (3 + 2)
{ // hg-wariai-017: バスの人数
  v.num('hg-wariai-017', bus)
}
{ // hg-wariai-018: 自転車は全体の何%
  v.num('hg-wariai-018', (bike / ALL) * 100)
}
{ // hg-wariai-019: 電車の40%、バスの15%が1時間以上 → 全体の何%
  v.num('hg-wariai-019', ((train * 0.4 + bus * 0.15) / ALL) * 100)
}

{ // hg-wariai-020: 男女3:2 → 女性15人採用で6:5 → 採用前の人数
  // 男 3x、女 2x として 3x:(2x+15)=6:5 を満たす整数 x を探す
  const x = findInt(1000, (x) => 3 * x * 5 === (2 * x + 15) * 6)
  v.num('hg-wariai-020', 3 * x + 2 * x)
}
{ // hg-wariai-021: 兄:弟=7:5 → 兄が500円渡すと4:5 → はじめの兄
  const x = findInt(10000, (x) => (7 * x - 500) * 5 === (5 * x + 500) * 4)
  v.num('hg-wariai-021', 7 * x)
}
{ // hg-wariai-022: 今年520人（4%増）、男性10%増・女性20%減 → 今年の女性
  const last = 520 / 1.04
  const lastInt = Math.round(last)
  if (Math.abs(last - lastInt) > 1e-9) throw new Error('hg-wariai-022: 昨年の人数が整数にならない')
  const up = 1 + 0.1, down = 1 - 0.2
  // 昨年の男性 m を総当たりして、今年の合計が520人になるものを探す
  const m = findInt(lastInt, (m) => Math.abs(m * up + (lastInt - m) * down - 520) < 1e-9)
  v.num('hg-wariai-022', (lastInt - m) * down)
}
{ // hg-wariai-023: 会員60%、会員の40%・非会員の15%がクーポン → 利用者のうち会員の割合
  const member = 60, other = 40
  const useM = member * 0.4, useO = other * 0.15
  v.num('hg-wariai-023', (useM / (useM + useO)) * 100)
}
{ // hg-wariai-024: AはBより20%多い、CはAより25%少ない、C=54,000 → B
  const C = 54000
  const A = C / (1 - 0.25)
  v.num('hg-wariai-024', A / (1 + 0.2))
}

v.done()
