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
/** 倍率から「◯%増えた／減った／変わらない」の文字列にする */
const zogenLabel = (factor: number) => {
  const pct = Math.round((factor - 1) * 1000) / 10
  if (pct === 0) return '変わらない'
  return pct > 0 ? `${pct}%増えた` : `${-pct}%減った`
}
/** ア・イ・ウの正誤から「アだけ」「アとウ」などの選択肢の文字列にする */
const comboLabel = (truth: Record<string, boolean>) => {
  const t = Object.keys(truth).filter((k) => truth[k])
  if (t.length === 0) return 'どれも正しくない'
  if (t.length === 1) return `${t[0]}だけ`
  return t.join('と')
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

// ---- 第2回の追加（hg-wariai-025〜048） ----
{ // hg-wariai-025: 回答者450人の62%
  const total = 450, rate = 0.62
  v.num('hg-wariai-025', total * rate)
}
{ // hg-wariai-026: 打数400、打率3割2分5厘 → 安打数
  const atBats = 400
  const [wari, bu, rin] = [3, 2, 5]
  const avg = wari * 0.1 + bu * 0.01 + rin * 0.001
  v.num('hg-wariai-026', atBats * avg)
}
{ // hg-wariai-027: 45,000kWh → 39,600kWh の減少率（前年度が基準）
  const last = 45000, now = 39600
  v.num('hg-wariai-027', ((last - now) / last) * 100)
}
{ // hg-wariai-028: 前月3,500件、今月は前月比92% → 減った件数
  const last = 3500, r = 0.92
  v.num('hg-wariai-028', last - last * r)
}
{ // hg-wariai-029: 手取り250,000円の24%を貯金、その1/4で投資信託
  const pay = 250000
  v.num('hg-wariai-029', pay * 0.24 * (1 / 4))
}
{ // hg-wariai-030: 水340g＋食塩60g の濃度（分母は食塩水＝水＋食塩）
  const water = 340, salt = 60
  v.num('hg-wariai-030', (salt / (water + salt)) * 100)
}
{ // hg-wariai-031: 1年生が同数で、テニス部の30%・サッカー部の45% → 部員数の比
  // 1年生を n 人とすると テニス部 n/0.30、サッカー部 n/0.45。n を 30 と 45 の公倍数にとって整数で比べる
  const pT = 30, pS = 45
  const n = lcm(pT, pS)
  v.text('hg-wariai-031', ratio((n * 100) / pT, (n * 100) / pS))
}
{ // hg-wariai-032: 60%増えた後、増える前に戻る → 増えた月と比べた減少率
  const before = 100
  const up = before * (1 + 0.6)
  v.num('hg-wariai-032', ((up - before) / up) * 100)
}
{ // hg-wariai-033: 来場者の3/8が招待客、その2/5が海外で72人 → 招待客以外
  const overseas = 72
  const all = overseas / ((3 / 8) * (2 / 5))
  v.num('hg-wariai-033', all * (1 - 3 / 8))
}
{ // hg-wariai-034: 8%の300g と 14%の200g を混ぜる
  const [w1, c1, w2, c2] = [300, 0.08, 200, 0.14]
  v.num('hg-wariai-034', ((w1 * c1 + w2 * c2) / (w1 + w2)) * 100)
}
{ // hg-wariai-035: 12%の450g から水を蒸発させて18%に → 蒸発させる水
  const w = 450
  const salt = w * 0.12
  v.num('hg-wariai-035', w - salt / 0.18)
}
{ // hg-wariai-036: 焼き菓子40%（25%増）、パン60%（5%減） → 全体の増減
  const [sweets, bread] = [0.4, 0.6]
  v.text('hg-wariai-036', zogenLabel(sweets * (1 + 0.25) + bread * (1 - 0.05)))
}
{ // hg-wariai-037: 昨年4,000人・1年生15%、今年は全体5%減・1年生10%増 → ア・イ・ウの正誤
  const lastAll = 4000
  const lastFirst = lastAll * 0.15
  const nowAll = lastAll * (1 - 0.05)
  const nowFirst = lastFirst * (1 + 0.1)
  const eq = (a: number, b: number) => Math.abs(a - b) < 1e-9
  v.text('hg-wariai-037', comboLabel({
    ア: eq(nowFirst - lastFirst, 60),
    イ: nowFirst / nowAll > 0.18,
    ウ: eq((lastAll - lastFirst) - (nowAll - nowFirst), 260),
  }))
}
{ // hg-wariai-038: 赤:白=4:3、白:黄=5:2、赤は黄より98本多い → 白
  const [r, w1] = [4, 3]
  const [w2, y] = [5, 2]
  const L = lcm(w1, w2)
  const R = r * (L / w1), W = L, Y = y * (L / w2)
  v.num('hg-wariai-038', (98 / (R - Y)) * W)
}
{ // hg-wariai-039: 姉:妹=4:3 → 姉が妹に6枚、妹が友人から9枚 → 2:3 → はじめの姉
  const x = findInt(1000, (x) => (4 * x - 6) * 3 === (3 * x + 6 + 9) * 2)
  v.num('hg-wariai-039', 4 * x)
}
{ // hg-wariai-040: 文庫:単行=5:3、文庫10%減・単行20%増 → 翌月の比
  const [bunko, tanko] = [5, 3]
  v.text('hg-wariai-040', ratio(bunko * (100 - 10), tanko * (100 + 20)))
}
{ // 組問 wariai-r2-1: 参加者4,000人、フル:ハーフ:10km=3:5:2、女性はフル20%・ハーフ35%・10km45%
  const RUN = 4000
  const parts = [3, 5, 2]
  const female = [0.2, 0.35, 0.45]
  const sumParts = parts.reduce((a, b) => a + b, 0)
  const runners = parts.map((p) => (RUN * p) / sumParts) // [フル, ハーフ, 10km]
  const women = runners.map((n, i) => n * female[i])
  // hg-wariai-041: ハーフの女性
  v.num('hg-wariai-041', women[1])
  // hg-wariai-042: 参加者全体に占める女性の割合
  v.num('hg-wariai-042', (women.reduce((a, b) => a + b, 0) / RUN) * 100)
  // hg-wariai-043: 翌年は総数5%増、フル25%増、ハーフ同じ → 10kmの増減（前年が基準）
  const nextAll = RUN * (1 + 0.05)
  const nextFull = runners[0] * (1 + 0.25)
  const nextHalf = runners[1]
  v.text('hg-wariai-043', zogenLabel((nextAll - nextFull - nextHalf) / runners[2]))
}
{ // hg-wariai-044: 昨年は同量、A18%増・B6%減で差480kg → 今年のB
  const upA = 0.18, downB = 0.06
  const last = 480 / ((1 + upA) - (1 - downB))
  v.num('hg-wariai-044', last * (1 - downB))
}
{ // hg-wariai-045: 1年目20%減、2年目15%減、3年目は取り組み前の15%減 → 3年目は2年目と比べて
  const y2 = (1 - 0.2) * (1 - 0.15)
  const y3 = 1 - 0.15
  v.text('hg-wariai-045', zogenLabel(y3 / y2))
}
{ // hg-wariai-046: A300個で6%、Bは4%、合わせて5.2% → Bの個数（0.1%単位の整数で比べる）
  const a = 300
  const y = findInt(100000, (y) => a * 60 + y * 40 === (a + y) * 52)
  v.num('hg-wariai-046', y)
}
{ // hg-wariai-047: 大人:子ども=5:3、大人8%減・子ども25%増で総数42人増 → 8月の子ども
  // 7月の大人 5x・子ども 3x として、増減（%単位の整数）の合計が 42人×100 になる x を探す
  const x = findInt(100000, (x) => 5 * x * -8 + 3 * x * 25 === 42 * 100)
  v.num('hg-wariai-047', 3 * x * (1 + 0.25))
}
{ // hg-wariai-048: 合計330cm、A:B=7:4、同じ長さずつ切り取って5:2 → 切り取った長さ
  const A = (330 * 7) / (7 + 4), B = (330 * 4) / (7 + 4)
  const c = findInt(Math.min(A, B) - 1, (c) => (A - c) * 2 === (B - c) * 5)
  v.num('hg-wariai-048', c)
}

{ // hg-wariai-049: 160粒中136粒が発芽 → 発芽率を歩合で
  const sown = 160, sprouted = 136
  const n = Math.round((sprouted / sown) * 1000) // 1厘単位の整数
  const [wari, bu, rin] = [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10]
  v.text('hg-wariai-049', `${wari ? `${wari}割` : ''}${bu ? `${bu}分` : ''}${rin ? `${rin}厘` : ''}`)
}
{ // hg-wariai-050: 80軒中30軒が飲食店 → 飲食店は飲食店以外の何%
  const total = 80, food = 30
  v.num('hg-wariai-050', (food / (total - food)) * 100)
}
{ // hg-wariai-051: 54Lを4:3:2 → 最も多い班
  const total = 54, parts = [4, 3, 2]
  const sum = parts.reduce((a, b) => a + b, 0)
  v.num('hg-wariai-051', (total / sum) * Math.max(...parts))
}
{ // hg-wariai-052: 縦:横=3:5、周64cm → 面積
  const per = 64, t = 3, y = 5
  const half = per / 2
  v.num('hg-wariai-052', ((half * t) / (t + y)) * ((half * y) / (t + y)))
}
{ // hg-wariai-053: AはBの3/4、CはBの1.2倍(=6/5) → A:B:C
  const B = lcm(4, 5)
  const A = (B * 3) / 4, Cc = (B * 6) / 5
  const g = gcd(gcd(A, B), Cc)
  v.text('hg-wariai-053', `${A / g}:${B / g}:${Cc / g}`)
}
{ // hg-wariai-054: 18,500台が8%増
  v.num('hg-wariai-054', (18500 * (100 + 8)) / 100)
}
{ // hg-wariai-055: 35%が福祉、残りの20%が教育 → 全体の何%
  v.num('hg-wariai-055', (100 - 35) * 0.2)
}
{ // hg-wariai-056: 前売り65%・当日35%、差420人 → 全体
  const pre = 65, day = 100 - pre, diff = 420
  v.num('hg-wariai-056', (diff * 100) / (pre - day))
}
{ // hg-wariai-057: 15万円、まず1万円ずつ、残りを3:2:1 → A（万円）
  const total = 15, base = 1, parts = [3, 2, 1]
  const sum = parts.reduce((a, b) => a + b, 0)
  v.num('hg-wariai-057', base + ((total - base * parts.length) * parts[0]) / sum)
}
{ // hg-wariai-058: 重さ2:3:4、種類ごとの重さの合計が等しい、合計234個 → B
  const w = [2, 3, 4], total = 234
  const L = w.reduce((a, b) => lcm(a, b))
  const cnt = w.map((x) => L / x) // 個数の比（逆比）
  const sum = cnt.reduce((a, b) => a + b, 0)
  const counts = cnt.map((c) => (total * c) / sum)
  if (!counts.every((c, i) => Number.isInteger(c) && c * w[i] === counts[0] * w[0])) throw new Error('058: 重さの合計がそろわない')
  v.num('hg-wariai-058', counts[1])
}
{ // hg-wariai-059: 前年500人・40%、今年450人・46%（ア:ポイント差 イ:増加率 ウ:合格者数）
  const [n0, r0, n1, r1] = [500, 40, 450, 46]
  v.text('hg-wariai-059', comboLabel({
    ア: r1 - r0 === 6,
    イ: ((r1 - r0) / r0) * 100 === 6,
    ウ: n1 * r1 > n0 * r0,
  }))
}
{ // hg-wariai-060: 2年続けて同じ割合で増えて1.69倍 → 1年あたり何%増（%単位の整数で探す）
  const p = findInt(1000, (p) => (100 + p) * (100 + p) === 169 * 100)
  v.num('hg-wariai-060', p)
}
{ // hg-wariai-061: 営業部30%、その2/3が男性、全体の男性55% → 営業部以外の男性の割合
  const sales = 30, menAll = 55
  const salesMen = (sales * 2) / 3
  v.num('hg-wariai-061', ((menAll - salesMen) / (100 - sales)) * 100)
}
{ // hg-wariai-062: 20%と50%の合金で32%を1,500g → 50%の量
  const total = 1500
  const x = findInt(total - 1, (x) => (total - x) * 20 + x * 50 === total * 32)
  v.num('hg-wariai-062', x)
}
{ // hg-wariai-063: 160ha、野菜20%、米を12ha減らして野菜へ → 野菜の増加率
  const veg = (160 * 20) / 100
  v.num('hg-wariai-063', (12 / veg) * 100)
}
{ // hg-wariai-064: 母:子=4:1、15年後7:3 → 現在の子
  const x = findInt(200, (x) => (4 * x + 15) * 3 === (x + 15) * 7)
  v.num('hg-wariai-064', x)
}
{ // 組問 wariai-r3-1: 合計4,000個、小:中=3:2、中:大=6:5、小の1/3と中の1/4に時間指定
  const TOTAL = 4000
  const m = lcm(2, 6) // 中型の比をそろえる
  const r = [(3 * m) / 2, m, (5 * m) / 6] // 小:中:大
  const sum = r.reduce((a, b) => a + b, 0)
  const [small, mid, large] = r.map((x) => (TOTAL * x) / sum)
  // hg-wariai-065: 中型
  v.num('hg-wariai-065', mid)
  // hg-wariai-066: 時間指定ありは大型の何%
  v.num('hg-wariai-066', ((small / 3 + mid / 4) / large) * 100)
  // hg-wariai-067: 小10%減・大24%増・合計4,000のまま → 中型の増減（中型が基準）
  const midDelta = -(large * 0.24 - small * 0.1)
  const pct = Math.round((midDelta / mid) * 1000) / 10
  v.text('hg-wariai-067', pct < 0 ? `${-pct}%減らす` : `${pct}%増やす`)
}
{ // hg-wariai-068: (A+B):(B+C):(C+A)=5:6:7、合計2,700 → C
  const total = 2700, [ab, bc, ca] = [5, 6, 7]
  const k = total / ((ab + bc + ca) / 2)
  const C3 = total - ab * k
  const A3 = total - bc * k, B3 = total - ca * k
  if (B3 + C3 !== bc * k || C3 + A3 !== ca * k) throw new Error('068: 和が合わない')
  v.num('hg-wariai-068', C3)
}
{ // hg-wariai-069: 25%増→12%減→50羽増で最初の1.2倍 → 最初の数
  // x×1.25×0.88＋50＝1.2x を整数（1万倍）で判定
  const x = findInt(100000, (x) => x * 125 * 88 + 50 * 10000 === x * 120 * 100)
  v.num('hg-wariai-069', x)
}
{ // hg-wariai-070: A 10%300g、B 4%300g、A→B 100g、B→A 100g → Aの濃度
  let [aw, as, bw, bs] = [300, 300 * 0.1, 300, 300 * 0.04]
  const m1 = 100, s1 = (as * m1) / aw
  ;[aw, as, bw, bs] = [aw - m1, as - s1, bw + m1, bs + s1]
  const m2 = 100, s2 = (bs * m2) / bw
  ;[aw, as, bw, bs] = [aw + m2, as + s2, bw - m2, bs - s2]
  v.num('hg-wariai-070', (as / aw) * 100, 1e-6)
}
{ // hg-wariai-071: 前年400・350・250、合計を10%増、4月6%増・5月8%増 → 6月の必要増加率
  const last = [400, 350, 250]
  const lastSum = last.reduce((a, b) => a + b, 0)
  const need6 = (lastSum * 110 - last[0] * 106 - last[1] * 108) / 100
  v.num('hg-wariai-071', ((need6 - last[2]) / last[2]) * 100)
}
{ // hg-wariai-072: 5:3:2 → AからBとCへ同数ずつ計60冊 → 3:4:3。はじめのA
  const moved = 60
  const k = findInt(10000, (k) => 5 * k - moved === 3 * k && 3 * k + moved / 2 === 4 * k && 2 * k + moved / 2 === 3 * k)
  v.num('hg-wariai-072', 5 * k)
}
// ---- 第3回の追加（hg-wariai-073〜120） ----
{ // hg-wariai-073: レビュー1,250件のうち星5つ475件 → 何%
  const total = 1250, part = 475
  v.num('hg-wariai-073', (part / total) * 100)
}
{ // hg-wariai-074: 25,000人 → 28,500人 の増加率
  const before = 25000, now = 28500
  v.num('hg-wariai-074', ((now - before) / before) * 100)
}
{ // hg-wariai-075: 入館料15%値上げ・入館者20%減 → 収入の増減
  const price = 100 + 15, visitors = 100 - 20
  v.text('hg-wariai-075', zogenLabel((price * visitors) / (100 * 100)))
}
{ // hg-wariai-076: 6,000個の5%が不合格、そのうち80%修理・残り廃棄 → 廃棄の個数
  const made = 6000, failPct = 5, repairPct = 80
  const fail = (made * failPct) / 100
  v.num('hg-wariai-076', (fail * (100 - repairPct)) / 100)
}
{ // hg-wariai-077: 果汁30%と80%で50%を作る → 量の比（30%:80%）
  const lo = 30, hi = 80, target = 50
  // lo を x、hi を y 混ぜる：lo·x＋hi·y＝target·(x＋y) を満たす最小の整数の組を探す
  let found = ''
  for (let x = 1; x <= 20 && !found; x++) for (let y = 1; y <= 20 && !found; y++) {
    if (lo * x + hi * y === target * (x + y) && gcd(x, y) === 1) found = `${x}:${y}`
  }
  v.text('hg-wariai-077', found)
}
{ // hg-wariai-078: 支出45万円の20%が行事費、行事費だけ5万円増 → 行事費の割合
  const total = 45, pct = 20, add = 5
  const event = (total * pct) / 100 + add
  v.num('hg-wariai-078', (event / (total + add)) * 100)
}
{ // hg-wariai-079: 1人あたり大人:子ども＝5:2、大人8人・子ども6人で26,000円 → 大人1人
  const total = 26000, [ra, rc] = [5, 2], [na, nc] = [8, 6]
  const unit = total / (ra * na + rc * nc)
  if (!Number.isInteger(unit)) throw new Error('079: 比の1が整数でない')
  v.num('hg-wariai-079', unit * ra)
}
{ // hg-wariai-080: 売上の比5:4、社員数の比3:2、B支店の1人あたり60万円 → A支店の1人あたり
  const [sa, sb] = [5, 4], [ea, eb] = [3, 2], perB = 60
  v.num('hg-wariai-080', perB * ((sa / ea) / (sb / eb)))
}
{ // hg-wariai-081: 学生36%、学生以外が5人帰って学生40% → はじめの参加者
  const before = 36, after = 40, left = 5
  const n = findInt(10000, (n) => n * before === (n - left) * after && (n * before) % 100 === 0)
  v.num('hg-wariai-081', n)
}
{ // hg-wariai-082: 昨年AはBより20%多い、今年Aは10%減、今年AはBより20%少ない → Bの増加率
  const more = 20, aDown = 10, less = 20
  const bLast = 1000
  const aLast = (bLast * (100 + more)) / 100
  const aNow = (aLast * (100 - aDown)) / 100
  const bNow = (aNow * 100) / (100 - less) // 今年のA＝今年のB×(1−0.2)
  v.num('hg-wariai-082', ((bNow - bLast) / bLast) * 100)
}
{ // hg-wariai-083: x%上げて同じx%下げたら9%安い → x（整数%で探す）
  const x = findInt(99, (x) => (100 + x) * (100 - x) === 100 * (100 - 9))
  v.num('hg-wariai-083', x)
}
{ // hg-wariai-084: 3:2 の予定を 4:3 に変えてAが600円減 → 売上
  const diff = 600
  // A の取り分 3/5 → 4/7。T×3/5 − T×4/7 ＝ 600 を満たす T を探す（35T で比べる）
  const T = findInt(1000000, (T) => T * 3 * 7 - T * 4 * 5 === diff * 35)
  v.num('hg-wariai-084', T)
}
{ // hg-wariai-085: 3,500個の2割4分（＝2/10＋4/100）
  const total = 3500, wari = 2, bu = 4
  v.num('hg-wariai-085', total * (wari / 10 + bu / 100))
}
{ // hg-wariai-086: 1,600人が15%減
  const last = 1600, pct = 15
  v.num('hg-wariai-086', (last * (100 - pct)) / 100)
}
{ // hg-wariai-087: 500mLの2/5を飲み、残りの1/3を移す → 残り
  const total = 500
  const afterDrink = total - (total * 2) / 5
  v.num('hg-wariai-087', afterDrink - afterDrink / 3)
}
{ // hg-wariai-088: 合計96点を9:7 → A
  const total = 96, [a, b] = [9, 7]
  v.num('hg-wariai-088', (total / (a + b)) * a)
}
{ // hg-wariai-089: 欠席4%→5.5%（9人増）、全校生徒は同じ → 全校生徒
  // 1,000分率で比べる：N×55/1000 − N×40/1000 ＝ 9
  const n = findInt(100000, (n) => n * 55 - n * 40 === 9 * 1000 && (n * 40) % 1000 === 0 && (n * 55) % 1000 === 0)
  v.num('hg-wariai-089', n)
}
{ // hg-wariai-090: 4分 → 2分42秒 の減少率
  const before = 4 * 60, after = 2 * 60 + 42
  v.num('hg-wariai-090', ((before - after) / before) * 100)
}
{ // hg-wariai-091: A＝B×0.8、C＝B×1.5、D＝C×0.6 → DはAの何%
  const B = 1000
  const A = (B * 80) / 100, C = (B * 150) / 100, D = (C * 60) / 100
  v.num('hg-wariai-091', (D / A) * 100)
}
{ // hg-wariai-092: テレワーク40%、そのうち30%が子育て中、子育て中は全体の20% → 子育て中のうちテレワーク
  const all = 100, tele = (all * 40) / 100, both = (tele * 30) / 100, child = (all * 20) / 100
  if (both > child) throw new Error('092: 重なりが子育て中より多い')
  v.num('hg-wariai-092', (both / child) * 100)
}
{ // hg-wariai-093: 10%の食塩水360gに食塩xgを加えて20% → x
  const w = 360, before = 10, after = 20
  const salt = (w * before) / 100
  const x = findInt(1000, (x) => (salt + x) * 100 === after * (w + x))
  v.num('hg-wariai-093', x)
}
{ // hg-wariai-094: 昨年 食30・住25・他45、今年は総額10%減で 食36・住27・他37（ア 食費8%増 イ 住居費増 ウ その他20%以上減）
  const last = { food: 30, house: 25, other: 45 }, now = { food: 36, house: 27, other: 37 }
  if (now.food + now.house + now.other !== 100) throw new Error('094: 今年の内訳の合計が100%でない')
  const T0 = 1000, T1 = (T0 * 90) / 100
  const amt = (T: number, pct: number) => (T * pct) / 100
  v.text('hg-wariai-094', comboLabel({
    ア: (amt(T1, now.food) - amt(T0, last.food)) * 100 === 8 * amt(T0, last.food),
    イ: amt(T1, now.house) > amt(T0, last.house),
    ウ: (amt(T0, last.other) - amt(T1, now.other)) * 100 >= 20 * amt(T0, last.other),
  }))
}
{ // hg-wariai-095: 枚数の20%・売上の25%が当日券 → 当日券1枚は前売り券1枚の何倍
  const dayCnt = 20, dayAmt = 25
  const day = dayAmt / dayCnt, adv = (100 - dayAmt) / (100 - dayCnt)
  v.num('hg-wariai-095', day / adv)
}
{ // hg-wariai-096: 正社員:契約＝5:3、正社員25%退職・契約18人採用で同数 → はじめの社員数
  const k = findInt(10000, (k) => 5 * k * 75 === (3 * k + 18) * 100)
  v.num('hg-wariai-096', 8 * k)
}
{ // hg-wariai-097: 12%の砂糖水300gに水150g → 濃度
  const w = 300, pct = 12, water = 150
  v.num('hg-wariai-097', ((w * pct) / 100 / (w + water)) * 100)
}
{ // hg-wariai-098: トマト75・なす25、なすだけ20%増 → 全体の増加率
  const tomato = 75, egg = 25
  const now = tomato + (egg * 120) / 100
  v.num('hg-wariai-098', ((now - (tomato + egg)) / (tomato + egg)) * 100)
}
{ // hg-wariai-099: 3:2:4、にんじん（2）が160g → 合計
  const r = [3, 2, 4], carrot = 160
  const unit = carrot / r[1]
  v.num('hg-wariai-099', unit * r.reduce((a, b) => a + b, 0))
}
{ // hg-wariai-100: 客数4:5、支払額3:2 → 売上の比
  v.text('hg-wariai-100', ratio(4 * 3, 5 * 2))
}
{ // hg-wariai-101: 今年＝昨年の125%、昨年＝一昨年の160% → 一昨年は今年の何%
  const y2 = 100
  const y1 = (y2 * 160) / 100
  const y0 = (y1 * 125) / 100
  v.num('hg-wariai-101', (y2 / y0) * 100)
}
{ // hg-wariai-102: 1/4を売り、残りの2/5を出荷、その残りの1/3を加工、残り90kg → 収穫量
  const rest = 90
  const x = findInt(100000, (x) => x % 4 === 0 && ((x * 3) / 4) % 5 === 0 && ((x * 3 * 3) / 20) % 3 === 0 && (x * 3 * 3 * 2) / (4 * 5 * 3) === rest)
  v.num('hg-wariai-102', x)
}
{ // hg-wariai-103: 15%の食塩水400gからxg取り出し、同じ重さの水を加えて12% → x
  const w = 400, before = 15, after = 12
  // 残った食塩水 (400−x)g の食塩が、水を加えた後の 400g の 12% に等しい
  const x = findInt(w - 1, (x) => (w - x) * before === w * after)
  v.num('hg-wariai-103', x)
}
{ // hg-wariai-104: 店頭70%・ネット30%、店頭10%減・ネット40%増 → ネットの割合
  const store = (70 * 90) / 100, net = (30 * 140) / 100
  v.num('hg-wariai-104', (net / (store + net)) * 100)
}
{ // hg-wariai-105: 40%が園芸、残りを日用品:工具＝5:3、日用品150品目 → 全体
  const garden = 40, [d, t] = [5, 3], daily = 150
  const n = findInt(100000, (n) => (n * (100 - garden) * d) === daily * 100 * (d + t))
  v.num('hg-wariai-105', n)
}
{ // hg-wariai-106: 30人以上40人未満、眼鏡がちょうど37.5% → 眼鏡をかけていない人
  const cand = [] as number[]
  for (let n = 30; n < 40; n++) if ((n * 375) % 1000 === 0) cand.push(n)
  if (cand.length !== 1) throw new Error(`106: クラスの人数の候補が ${cand.length} 通り`)
  const n = cand[0]
  v.num('hg-wariai-106', n - (n * 375) / 1000)
}
{ // hg-wariai-107: 3/5が売れ、その1/4は値下げ、値下げせず売れた本は売れなかった本より12冊多い → 全体
  const diff = 12
  const n = findInt(100000, (n) => n % 20 === 0 && (n * 3 * 3) / 20 - (n * 2) / 5 === diff)
  v.num('hg-wariai-107', n)
}
{ // hg-wariai-108: 12%のジュース600Lに果汁100%をxL加えて20% → x
  const w = 600, now = 12, target = 20
  const x = findInt(10000, (x) => ((w * now) / 100 + x) * 100 === target * (w + x))
  v.num('hg-wariai-108', x)
}
{ // hg-wariai-109: 座席の72%が埋まり空席154席 → 座席数
  const filled = 72, empty = 154
  const n = findInt(100000, (n) => n * (100 - filled) === empty * 100)
  v.num('hg-wariai-109', n)
}
{ // hg-wariai-110: 赤:白＝5:6、赤:青＝3:4 → 白:青
  const [r1, w] = [5, 6], [r2, b] = [3, 4]
  const L = lcm(r1, r2)
  v.text('hg-wariai-110', ratio((w * L) / r1, (b * L) / r2))
}
{ // hg-wariai-111: A:B＝5:3、合計64L → 同じにするには何L移すか
  const total = 64, [a, b] = [5, 3]
  const A0 = (total * a) / (a + b)
  v.num('hg-wariai-111', A0 - total / 2)
}
{ // 組問 wariai-r3-2: 注文6,000件、スマホ3/5、パソコンは残りの3/4、残りが電話
  const TOTAL = 6000
  const sp = (TOTAL * 3) / 5
  const pc = ((TOTAL - sp) * 3) / 4
  const tel = TOTAL - sp - pc
  // hg-wariai-112: 電話の件数
  v.num('hg-wariai-112', tel)
  // hg-wariai-113: 全体10%増、スマホ20%増 → パソコンと電話の合計の増減
  const others0 = TOTAL - sp
  const others1 = (TOTAL * 110) / 100 - (sp * 120) / 100
  v.text('hg-wariai-113', zogenLabel(others1 / others0))
  // hg-wariai-114: キャンセル スマホ5%・パソコン8%・全体6.5% → 電話のキャンセル率
  const cancel = (TOTAL * 65) / 1000, cSp = (sp * 5) / 100, cPc = (pc * 8) / 100
  v.num('hg-wariai-114', ((cancel - cSp - cPc) / tel) * 100)
}
{ // hg-wariai-115: からあげ180→216、サラダ60→81、コロッケ90→99（ア 増加額最大 イ 増加率最大 ウ 合計20%超）
  const items = [{ name: 'からあげ', a: 180, b: 216 }, { name: 'サラダ', a: 60, b: 81 }, { name: 'コロッケ', a: 90, b: 99 }]
  const inc = items.map((x) => x.b - x.a)
  const rate = items.map((x) => (x.b - x.a) / x.a)
  const sum0 = items.reduce((s, x) => s + x.a, 0), sum1 = items.reduce((s, x) => s + x.b, 0)
  v.text('hg-wariai-115', comboLabel({
    ア: inc[0] === Math.max(...inc) && inc.filter((d) => d === inc[0]).length === 1,
    イ: rate[0] === Math.max(...rate),
    ウ: (sum1 - sum0) * 100 > 20 * sum0, // 「20%を超えて」は 20% を含まない
  }))
}
{ // hg-wariai-116: 羊:やぎ＝2:3、(羊＋やぎ):牛＝5:4、牛は羊より60頭多い → やぎ
  const k = findInt(10000, (k) => ((2 * k + 3 * k) * 4) % 5 === 0 && ((2 * k + 3 * k) * 4) / 5 - 2 * k === 60)
  v.num('hg-wariai-116', 3 * k)
}
{ // hg-wariai-117: 姉15,000円・妹9,000円、同じ値段のものを買って残り5:2 → 値段
  const sis = 15000, little = 9000
  const price = findInt(little - 1, (x) => (sis - x) * 2 === (little - x) * 5)
  v.num('hg-wariai-117', price)
}
{ // hg-wariai-118: 支払額12%減、売上10%増 → 客数の増加率（整数%で探す）
  const pct = findInt(1000, (p) => (100 - 12) * (100 + p) === (100 + 10) * 100)
  v.num('hg-wariai-118', pct)
}
{ // hg-wariai-119: 運動部75%・文化部25%、運動部20%減・文化部40人増で総数5%増 → 今年の文化部
  const sport = 75, down = 20, add = 40, up = 5
  // 今年の運動部 t×75/100×80/100 ＋ 今年の文化部 (t×25/100＋40) ＝ t×105/100（10,000倍して整数で比べる）
  const T = findInt(100000, (t) =>
    (t * sport) % 100 === 0 && (t * sport * (100 - down)) % 10000 === 0 &&
    t * sport * (100 - down) + (t * (100 - sport) + add * 100) * 100 === t * (100 + up) * 100)
  v.num('hg-wariai-119', (T * (100 - sport)) / 100 + add)
}
{ // hg-wariai-120: 普通:軽＝3:2、普通8台出て軽4台入り5:4 → はじめの普通車
  const x = findInt(10000, (x) => 4 * (3 * x - 8) === 5 * (2 * x + 4))
  v.num('hg-wariai-120', 3 * x)
}

// ---- r4（hg-wariai-121〜）ここから
{ // hg-wariai-121: 睡眠6時間36分は24時間の何%
  const sleep = 6 + 36 / 60
  v.num('hg-wariai-121', (sleep / 24) * 100)
}
{ // hg-wariai-122: 150台 → 177台 の増加率
  const last = 150, now = 177
  v.num('hg-wariai-122', ((now - last) / last) * 100)
}
{ // hg-wariai-123: 1:2:4 で280kg → 砂利（比4）
  const total = 280, r = [1, 2, 4]
  v.num('hg-wariai-123', (total * r[2]) / (r[0] + r[1] + r[2]))
}
{ // hg-wariai-124: 絵画45%、水彩画は全体の18% → 絵画のうち水彩画
  v.num('hg-wariai-124', (18 / 45) * 100)
}
{ // hg-wariai-125: 筆記60点満点の75%、実技40点満点の90% → 合計の得点率
  const pts = 60 * 0.75 + 40 * 0.9
  v.num('hg-wariai-125', (pts / (60 + 40)) * 100)
}
{ // hg-wariai-126: A:B＝2:5、B:C＝3:2 → A:B:C
  const [a, b1] = [2, 5], [b2, c] = [3, 2]
  const L = lcm(b1, b2)
  const t = [a * (L / b1), L, c * (L / b2)]
  const g = gcd(gcd(t[0], t[1]), t[2])
  v.text('hg-wariai-126', t.map((x) => x / g).join(':'))
}
{ // hg-wariai-127: 3月→4月 8%上がる→5月 5%下がる＝10,260円 → 3月
  const may = 10260
  const x = findInt(100000, (x) => x * 108 * 95 === may * 100 * 100)
  v.num('hg-wariai-127', x)
}
{ // hg-wariai-128: 定期40%・定期以外60%、定期15%減、全体同じ → 定期以外の増加率
  const teiki = 40, other = 60
  const otherNow = 100 - (teiki * (100 - 15)) / 100
  v.num('hg-wariai-128', ((otherNow - other) / other) * 100)
}
{ // hg-wariai-129: 目標25万円の72%が集まった → 1.2倍まであと何万円
  const goal = 25
  v.num('hg-wariai-129', (goal * 120) / 100 - (goal * 72) / 100)
}
{ // hg-wariai-130: 52人と20人に同じ人数を足して5:3 → 足した人数
  const x = findInt(1000, (x) => (52 + x) * 3 === (20 + x) * 5)
  v.num('hg-wariai-130', x)
}
{ // hg-wariai-131: 毎年10%増 → 初めて1.5倍を超えるのは何年後（「超える」は1.5倍ちょうどを含まない）
  let n = 0, f = 1
  while (!(f > 1.5)) { f *= 1.1; n++ }
  v.text('hg-wariai-131', `${n}年後`)
}
{ // hg-wariai-132: 県外3/5のうち1/3、県内2/5のうち1/4が寮、寮375人 → 寮の県外出身
  const t = findInt(100000, (t) => (t * 3) % 15 === 0 && (t * 2) % 20 === 0 && (t * 3) / 15 + (t * 2) / 20 === 375)
  v.num('hg-wariai-132', (t * 3) / 15)
}
{ // 組問 wariai-r4-1: 会員1,200人、平日20%、全日は平日の2.25倍、残りが休日。会費 平日5,000・休日7,000・全日9,000円
  const N = 1200, fee = { hei: 5000, kyu: 7000, zen: 9000 }
  const hei = (N * 20) / 100
  const zen = (hei * 225) / 100
  const kyu = N - hei - zen
  // hg-wariai-133: 休日プランの会員
  v.num('hg-wariai-133', kyu)
  // hg-wariai-134: 会費の合計に占める全日プランの割合
  const total = hei * fee.hei + kyu * fee.kyu + zen * fee.zen
  v.num('hg-wariai-134', ((zen * fee.zen) / total) * 100)
  // hg-wariai-135: 平日→全日に x 人変更して会費の合計が4%増 → x（平日の人数以下で探す）
  const x = findInt(hei, (x) => (total + x * (fee.zen - fee.hei)) * 100 === total * 104)
  v.num('hg-wariai-135', x)
}
{ // hg-wariai-136: 徒歩は車の60%、合計120人 → 徒歩
  const car = findInt(1000, (c) => (c * 60) % 100 === 0 && c + (c * 60) / 100 === 120)
  v.num('hg-wariai-136', (car * 60) / 100)
}
{ // hg-wariai-137: 犬:猫＝8:5、犬は猫より21匹多い → 猫
  const unit = 21 / (8 - 5)
  v.num('hg-wariai-137', unit * 5)
}
{ // hg-wariai-138: 12%減のあと、さらに25%減 → 10年前の何%
  v.num('hg-wariai-138', ((100 - 12) * (100 - 25)) / 100)
}
{ // hg-wariai-139: 4%250g＋10%350g＋水150g → 濃度
  const salt = (250 * 4) / 100 + (350 * 10) / 100
  v.num('hg-wariai-139', (salt / (250 + 350 + 150)) * 100)
}
{ // hg-wariai-140: 12,000円のうち35%がエアコン、エアコン分だけ半分 → 今月
  const total = 12000, ac = (total * 35) / 100
  v.num('hg-wariai-140', total - ac + ac / 2)
}
{ // hg-wariai-141: みかん:りんご＝2:3、みかん:なし＝4:5、りんご＋なし＝330 → みかん
  const m = findInt(10000, (m) => (m * 3) % 2 === 0 && (m * 5) % 4 === 0 && (m * 3) / 2 + (m * 5) / 4 === 330)
  v.num('hg-wariai-141', m)
}
{ // hg-wariai-142: 小説:図鑑＝5:2、図鑑160冊に40冊足す → 比
  const zukan = 160, novel = (zukan / 2) * 5
  v.text('hg-wariai-142', ratio(novel, zukan + 40))
}
{ // hg-wariai-143: 県外64% × 宿泊5/8 × 2泊以上30% → 全体の何%
  v.num('hg-wariai-143', (((64 * 5) / 8) * 30) / 100)
}
{ // hg-wariai-144: 水揚げ量 2年前2,400→昨年1,800→今年2,250トン（ア 昨年は2年前より25%減 イ 今年は昨年より25%増 ウ 今年は2年前より約6.7%減）
  const y0 = 2400, y1 = 1800, y2 = 2250
  /** 前の年の量をもとにした変化の割合（%、小数第1位で四捨五入） */
  const rate = (from: number, to: number) => Math.round(((to - from) / from) * 1000) / 10
  v.text('hg-wariai-144', comboLabel({
    ア: rate(y0, y1) === -25,
    イ: rate(y1, y2) === 25,
    ウ: rate(y0, y2) === -6.7,
  }))
}
{ // hg-wariai-145: 6.3kmが全長の35% → 全長
  v.num('hg-wariai-145', 6.3 / 0.35)
}
{ // hg-wariai-146: 250gを14%軽く → 改良後
  v.num('hg-wariai-146', (250 * (100 - 14)) / 100)
}
{ // hg-wariai-147: 270枚、A＝Bの2倍、C＝(A＋B)の半分 → A
  const b = findInt(1000, (b) => (3 * b) % 2 === 0 && 2 * b + b + (2 * b + b) / 2 === 270)
  v.num('hg-wariai-147', 2 * b)
}
{ // hg-wariai-148: 128GBの75%を使用、その2/5が写真
  v.num('hg-wariai-148', (((128 * 75) / 100) * 2) / 5)
}
{ // hg-wariai-149: 粉末30gで濃度6% → 水
  const whole = findInt(10000, (w) => 30 * 100 === w * 6)
  v.num('hg-wariai-149', whole - 30)
}
{ // hg-wariai-150: 面積3:5、森林40%・30% → 森林の比
  v.text('hg-wariai-150', ratio(3 * 40, 5 * 30))
}
{ // hg-wariai-151: 面積1.6倍・人口密度75% → 人口は何倍（人口＝面積×人口密度）
  v.num('hg-wariai-151', (160 * 75) / 10000)
}
{ // hg-wariai-152: 人口4%減、65歳以上の割合25%→30% → 65歳以上の増加率
  const before = (100 * 25) / 100, after = ((100 - 4) * 30) / 100
  v.num('hg-wariai-152', ((after - before) / before) * 100)
}
{ // hg-wariai-153: 月刊3/5（付録1/4）、週刊2/5（付録1/2）、付録付き週刊が9冊多い → 在庫全体
  const t = findInt(100000, (t) => t % 20 === 0 && (t * 2) / 5 / 2 - (t * 3) / 5 / 4 === 9)
  v.num('hg-wariai-153', t)
}
{ // hg-wariai-154: A:B＝3:2、Aの1/3をBへ、Bから15箱をAへで等しい → はじめのA（手順どおりに動かして探す）
  const A0 = findInt(10000, (a) => {
    if (a % 3 !== 0 || (a * 2) % 3 !== 0) return false
    let A = a, B = (a * 2) / 3
    const move = A / 3; A -= move; B += move
    A += 15; B -= 15
    return A === B
  })
  v.num('hg-wariai-154', A0)
}
{ // hg-wariai-155: 合計1,440枚、A＝(B＋C)÷2、B＝(A＋C)÷3 → C
  const T = 1440
  const A = findInt(T, (a) => a * 2 === T - a)
  const B = findInt(T, (b) => b * 3 === T - b)
  v.num('hg-wariai-155', T - A - B)
}
{ // hg-wariai-156: 20%500gから100g取り出して水100gを加える操作を2回 → 濃度
  const W = 500, out = 100
  let salt = (W * 20) / 100
  for (let i = 0; i < 2; i++) salt -= (salt * out) / W
  v.num('hg-wariai-156', (salt / W) * 100)
}
{ // 組問 wariai-r4-2: 1日目800人、2日目は25%多い。高校生は1日目70%、2日目52%
  const N1 = 800, N2 = (N1 * 125) / 100, r1 = 70, r2 = 52
  const h1 = (N1 * r1) / 100, h2 = (N2 * r2) / 100
  // hg-wariai-157: 2日目の高校生
  v.num('hg-wariai-157', h2)
  // hg-wariai-158: 2日間を合わせた高校生の割合
  v.num('hg-wariai-158', ((h1 + h2) / (N1 + N2)) * 100)
  // hg-wariai-159: 翌年 2日目は同じ、1日目が x 人（今年より多い）、割合は同じで合わせて62% → x
  const x = findInt(100000, (x) => x > N1 && x * r1 + N2 * r2 === 62 * (x + N2))
  v.num('hg-wariai-159', x)
}
{ // hg-wariai-160: 30〜70人、62.5%と35%がちょうど整数 → 社会人でない生徒（生徒数がただ1つに決まることも確かめる）
  const cands: number[] = []
  for (let n = 30; n <= 70; n++) if ((n * 625) % 1000 === 0 && (n * 35) % 100 === 0) cands.push(n)
  v.num('hg-wariai-160', cands.length === 1 ? cands[0] - (cands[0] * 625) / 1000 : NaN)
}
{ // hg-wariai-161: 今年は前年の135%で1,260人多い → 前年
  const prev = findInt(100000, (p) => p * 135 === (p + 1260) * 100)
  v.num('hg-wariai-161', prev)
}
{ // hg-wariai-162: A:B:C＝5:4:3、C は (A−B) より96人多い → C
  const k = findInt(1000, (k) => 3 * k - (5 * k - 4 * k) === 96)
  v.num('hg-wariai-162', 3 * k)
}
{ // hg-wariai-163: A:B＝3:2で分け、A 6人・B 5人で均等、1人あたりの差5,000円 → 総額
  const T = findInt(10000000, (t) => (t * 3) % 30 === 0 && (t * 2) % 25 === 0 && (t * 3) / 5 / 6 - (t * 2) / 5 / 5 === 5000)
  v.num('hg-wariai-163', T)
}
{ // hg-wariai-164: A＝B×1.2、C＝(A＋B)÷2×0.9＝1,980 → B（100倍して整数で比べる）
  const b = findInt(100000, (b) => 1980 * 2 * 100 * 100 === 90 * (120 * b + 100 * b))
  v.num('hg-wariai-164', b)
}
{ // hg-wariai-165: 12%・60%・28%、15歳未満25%減・65歳以上25%増・総人口5%減 → 15〜64歳の減少率
  const young = (12 * 75) / 100, old = (28 * 125) / 100, total = 95
  const mid = total - young - old
  v.num('hg-wariai-165', ((60 - mid) / 60) * 100)
}
{ // hg-wariai-166: 営業:開発＝4:3、男女 5:3 と 2:1 → 全体の男女比（24倍して整数にする）
  const dept = [4, 3], mf = [[5, 3], [2, 1]]
  const S = 24
  const men = dept.reduce((s, d, i) => s + (d * mf[i][0] * S) / (mf[i][0] + mf[i][1]), 0)
  const women = dept.reduce((s, d, i) => s + (d * mf[i][1] * S) / (mf[i][0] + mf[i][1]), 0)
  v.text('hg-wariai-166', ratio(men, women))
}
{ // hg-wariai-167: 5:2、両方25%使って600円ずつ足すと2:1 → はじめのA（100倍して整数で比べる）
  const k = findInt(100000, (k) => 5 * k * 75 + 600 * 100 === 2 * (2 * k * 75 + 600 * 100))
  v.num('hg-wariai-167', 5 * k)
}
{ // hg-wariai-168: 400人（男280・女120）、全体34%、男性25% → 女性の割合
  const tw = (400 * 34) / 100, m = (280 * 25) / 100
  v.num('hg-wariai-168', ((tw - m) / 120) * 100)
}
// ---- r4 ここまで

/** 倍率（A÷C）から「C室より◯%高い／安い」の文字列にする */
const vsLabel = (base: string, factor: number) => {
  const pct = Math.round((factor - 1) * 1000) / 10
  if (pct === 0) return `${base}と同じ`
  return pct > 0 ? `${base}より${pct}%高い` : `${base}より${-pct}%安い`
}
{ // hg-wariai-169: 今年12.6トン、平年9トン → 今年は平年の何%（10倍して整数で割る）
  v.num('hg-wariai-169', (126 / 90) * 100)
}
{ // hg-wariai-170: 水道代:ガス代＝4:7、合計15,400円 → ガス代
  v.num('hg-wariai-170', (15400 / (4 + 7)) * 7)
}
{ // hg-wariai-171: 部員45人→54人 → 増加率
  v.num('hg-wariai-171', ((54 - 45) / 45) * 100)
}
{ // hg-wariai-172: 市外40%、市外の35%が団体客で154人 → 市内から来た人
  const outside = findInt(100000, (o) => o * 35 === 154 * 100)
  const total = findInt(100000, (t) => t * 40 === outside * 100)
  v.num('hg-wariai-172', total - outside)
}
{ // hg-wariai-173: (A＋B):(A−B)＝7:3、A−B＝600 → A（Bを1個ずつ試す）
  const b = findInt(100000, (b) => ((b + 600) + b) * 3 === 600 * 7)
  v.num('hg-wariai-173', b + 600)
}
{ // hg-wariai-174: 30%の土20Lと60%の土10L → 腐葉土の割合
  v.num('hg-wariai-174', ((20 * 30) / 100 + (10 * 60) / 100) / (20 + 10) * 100)
}
{ // hg-wariai-175: A＝B×90%、B＝C×(1＋20%) → AはCと比べて
  const c = 100, b = (c * 120) / 100, a = (b * 90) / 100
  v.text('hg-wariai-175', vsLabel('C室', a / c))
}
{ // hg-wariai-176: 市内60%→50%、市内の利用者は5%減 → 市外の利用者の増加率（昨年の全体を100）
  const inB = 60, outB = 100 - inB
  const inA = (inB * 95) / 100
  const totalA = (inA * 100) / 50
  const outA = totalA - inA
  v.num('hg-wariai-176', ((outA - outB) / outB) * 100)
}
{ // hg-wariai-177: ソプラノ:アルト＝5:3、アルト18人、ソプラノはそのままで6:5に → 増やすアルト
  const sop = (18 / 3) * 5
  const alto = findInt(1000, (a) => sop * 5 === a * 6)
  v.num('hg-wariai-177', alto - 18)
}
{ // hg-wariai-178: 会員40人、参加者は70%以上75%未満、参加者の25%がちょうど高校生 → 高校生でない参加者（参加者が1通りに決まることも確かめる）
  const cands: number[] = []
  for (let p = 0; p <= 40; p++) if (p * 100 >= 40 * 70 && p * 100 < 40 * 75 && (p * 25) % 100 === 0) cands.push(p)
  v.num('hg-wariai-178', cands.length === 1 ? cands[0] - (cands[0] * 25) / 100 : NaN)
}
{ // hg-wariai-179: 20%安くなって6,400円 → 12か月で安くなる額
  const before = findInt(100000, (b) => b * 80 === 6400 * 100)
  v.num('hg-wariai-179', (before - 6400) * 12)
}
{ // hg-wariai-180: 4人×3泊・3人×2泊・2人×5泊の比で分け、C−B＝12,000円 → 総額
  const w = [4 * 3, 3 * 2, 2 * 5]
  const sum = w.reduce((s, x) => s + x, 0)
  const total = findInt(10000000, (t) => t * (w[2] - w[1]) === 12000 * sum)
  v.num('hg-wariai-180', total)
}
{ // hg-wariai-181: 昨日120個中54個、今日150個中63個 → 割合の差（ポイント）
  const y = (54 * 100) / 120, t = (63 * 100) / 150
  v.text('hg-wariai-181', y === t ? '昨日と今日で同じ' : y > t ? `昨日のほうが${y - t}ポイント高い` : `今日のほうが${t - y}ポイント高い`)
}
{ // hg-wariai-182: 600人の85%が投票、投票者の40%がA → Aの得票
  v.num('hg-wariai-182', (((600 * 85) / 100) * 40) / 100)
}
{ // hg-wariai-183: 縦25%増・横16%減 → 面積の増加率（100倍して整数で掛ける）
  v.num('hg-wariai-183', (125 * 84 - 100 * 100) / 100)
}
{ // hg-wariai-184: 費用7,500:4,500:3,000、利益の20%を残して残りを費用の比で分け、A−C＝6,000円 → 利益
  const cost = [7500, 4500, 3000], sum = cost.reduce((s, x) => s + x, 0)
  const P = findInt(1000000, (p) => p * 80 * (cost[0] - cost[2]) === 6000 * 100 * sum)
  v.num('hg-wariai-184', P)
}
{ // hg-wariai-185: 社会人:学生＝3:2、修了率40%・65% → 全体の修了率
  v.num('hg-wariai-185', (3 * 40 + 2 * 65) / (3 + 2))
}
{ // hg-wariai-186: 日帰り75%（4%増）・宿泊25%（24%増） → 増えた人数のうち宿泊客の割合
  const day = (75 * 4) / 100, stay = (25 * 24) / 100
  v.num('hg-wariai-186', (stay / (day + stay)) * 100, 1e-3)
}
{ // hg-wariai-187: 630枚、5:2 → 4:3（A店からB店へ移す） → 移した枚数はA店の在庫の何%
  const total = 630
  const A0 = (total * 5) / (5 + 2), A1 = (total * 4) / (4 + 3)
  const B0 = total - A0, B1 = total - A1
  if (B1 - B0 !== A0 - A1) throw new Error('hg-wariai-187: 移した枚数が合わない')
  v.num('hg-wariai-187', ((A0 - A1) / A0) * 100)
}
{ // hg-wariai-188: A×1/3＝B×1/4、B×2/5＝C×1/2、合計5,100m² → C（Aを1m²ずつ試す）
  let found = NaN, count = 0
  for (let a = 1; a <= 5100; a++) {
    if ((a * 4) % 3 !== 0) continue
    const b = (a * 4) / 3 // a/3 ＝ b/4
    if ((b * 4) % 5 !== 0) continue
    const c = (b * 4) / 5 // 2b/5 ＝ c/2
    if (a + b + c === 5100) { found = c; count++ }
  }
  v.num('hg-wariai-188', count === 1 ? found : NaN)
}
{ // hg-wariai-189: 弁当60%（販売数20%増・価格10%減）、総菜40%（販売数10%減・価格5%増） → 売上全体
  const total = (60 * 120 * 90 + 40 * 90 * 105) / (100 * 100)
  v.text('hg-wariai-189', zogenLabel(total / 100))
}
{ // 組問 wariai-r5-1: 依頼800件、スマホ45%、PCはスマホの2/3、残りその他。当日修理はスマホ40%・PC20%・その他14%
  const N = 800
  const sp = (N * 45) / 100, pc = (sp * 2) / 3, ot = N - sp - pc
  const rate = { sp: 40, pc: 20, ot: 14 }
  // hg-wariai-190: その他の家電の件数
  v.num('hg-wariai-190', ot)
  // hg-wariai-191: 当日に終わった依頼の割合
  const done = (sp * rate.sp + pc * rate.pc + ot * rate.ot) / 100
  v.num('hg-wariai-191', (done / N) * 100)
  // hg-wariai-192: 翌月、件数・PCとその他の割合は同じで、全体の当日修理が32% → スマホの割合
  const spDone = (N * 32) / 100 - (pc * rate.pc) / 100 - (ot * rate.ot) / 100
  v.num('hg-wariai-192', (spDone / sp) * 100)
}
{ // hg-wariai-193: 上半期は目標の45%、下半期は上半期の1.4倍 → 1年間は目標の何%
  const first = 45, second = (first * 14) / 10
  v.num('hg-wariai-193', first + second)
}
{ // hg-wariai-194: 7:5:4、B＝300着 → 全体
  v.num('hg-wariai-194', (300 / 5) * (7 + 5 + 4))
}
{ // hg-wariai-195: 4,800人の12.5%増
  v.num('hg-wariai-195', (4800 * 1125) / 1000)
}
{ // hg-wariai-196: 3事業部の売上（昨年→今年）でア・イ・ウを判定
  const last = { A: 4000, B: 2500, C: 1500 }, now = { A: 4400, B: 2800, C: 1800 }
  const ks = ['A', 'B', 'C'] as const
  const inc = (k: (typeof ks)[number]) => now[k] - last[k]
  const rate = (k: (typeof ks)[number]) => inc(k) / last[k]
  const L = ks.reduce((s, k) => s + last[k], 0), N = ks.reduce((s, k) => s + now[k], 0)
  const maxBy = (f: (k: (typeof ks)[number]) => number) => ks.reduce((m, k) => (f(k) > f(m) ? k : m))
  const a = maxBy(rate) === maxBy(inc)
  const i = Math.abs((N - L) / L - ks.reduce((s, k) => s + rate(k), 0) / 3) < 1e-12
  const u = now.A / N < last.A / L
  v.text('hg-wariai-196', comboLabel({ ア: a, イ: i, ウ: u }))
}
{ // hg-wariai-197: 70%が就職、その40%が県外。県内就職は就職しなかった人より156人多い → 卒業生（整数で探す）
  const n = findInt(100000, (n) => (n * 70 * 60) / 10000 - (n * 30) / 100 === 156)
  v.num('hg-wariai-197', n)
}
{ // hg-wariai-198: 講義＝GW×1.5、発表＝GW×50%、全体3時間30分 → 講義（分を「◯時間◯分」にして照合）
  const total = 3 * 60 + 30
  const gw = findInt(1000, (g) => (g * 15) / 10 + g + (g * 50) / 100 === total)
  const lec = (gw * 15) / 10
  v.text('hg-wariai-198', `${Math.floor(lec / 60)}時間${lec % 60}分`)
}
{ // hg-wariai-199: 12%400gから100g取り出し、20%を100g加える → 濃度
  const salt = (400 * 12) / 100 - (100 * 12) / 100 + (100 * 20) / 100
  v.num('hg-wariai-199', (salt / (400 - 100 + 100)) * 100)
}
{ // hg-wariai-200: 1ドル150円→125円、同じ円で受け取れるドル → 何%多いか
  const yen = 30000
  v.num('hg-wariai-200', ((yen / 125 - yen / 150) / (yen / 150)) * 100)
}
{ // hg-wariai-201: (1＋x)(1＋2x)＝1.32 → x（0.1%刻みで総当たりし、解がちょうど1つか確かめる）
  const sols: number[] = []
  for (let t = 1; t <= 1000; t++) if ((1000 + t) * (1000 + 2 * t) === 1320 * 1000) sols.push(t / 10)
  v.num('hg-wariai-201', sols.length === 1 ? sols[0] : NaN)
}
{ // hg-wariai-202: 15,000人、中学生32%、小学生だけ5%減 → 全体の減少率
  const total = 15000, junior = (total * 32) / 100
  const elem = total - junior
  v.num('hg-wariai-202', ((elem * 5) / 100 / total) * 100)
}
{ // hg-wariai-203: 60匹、赤:黒＝7:3、赤だけ移して3:2 → 移した赤
  const red = (60 * 7) / 10, black = 60 - red
  const left = findInt(1000, (r) => r * 2 === black * 3)
  v.num('hg-wariai-203', red - left)
}
{ // hg-wariai-204: 途中7:5、残り1:2、最終で同数 → 途中までの票は全体の何%（1つ分 a・b を総当たり）
  let share = NaN
  for (let a = 1; a <= 50 && isNaN(share); a++)
    for (let b = 1; b <= 100; b++)
      if (7 * a + b === 5 * a + 2 * b) { share = (12 * a) / (12 * a + 3 * b); break }
  v.num('hg-wariai-204', share * 100, 1e-3)
}
{ // hg-wariai-205: 1,080人が対象者の80% → 対象者
  v.num('hg-wariai-205', findInt(100000, (n) => n * 80 === 1080 * 100))
}
{ // hg-wariai-206: 小麦粉:米粉＝2:3、小麦粉の1/4が全粒粉、1.5kg → 全粒粉（g）
  const mix = 1.5 * 1000
  const wheat = (mix * 2) / (2 + 3)
  v.num('hg-wariai-206', wheat / 4)
}
{ // hg-wariai-207: 12%減って33,000人 → 前年
  v.num('hg-wariai-207', findInt(1000000, (p) => p * (100 - 12) === 33000 * 100))
}
{ // hg-wariai-208: 80%を出荷、出荷の15%が特選品で360個 → 収穫
  const shipped = findInt(100000, (s) => s * 15 === 360 * 100)
  v.num('hg-wariai-208', findInt(100000, (h) => h * 80 === shipped * 100))
}
{ // hg-wariai-209: A:B＝3:2、B:C＝5:4、C:D＝6:5 → A:D（A＝1,2,… と試して全員が整数になる最小の組）
  let ad = ''
  for (let a = 1; a <= 1000 && !ad; a++) {
    const b = (a * 2) / 3, c = (b * 4) / 5, d = (c * 5) / 6
    if ([b, c, d].every(Number.isInteger)) ad = ratio(a, d)
  }
  v.text('hg-wariai-209', ad)
}
{ // hg-wariai-210: A100g＋B200g→8%、A200g＋B100g→10% → Bの濃度（0.1%刻みで総当たり）
  const sols: number[] = []
  for (let a = 0; a <= 1000; a++)
    for (let b = 0; b <= 1000; b++)
      if (100 * a + 200 * b === 8 * 300 * 10 && 200 * a + 100 * b === 10 * 300 * 10) sols.push(b / 10)
  v.num('hg-wariai-210', sols.length === 1 ? sols[0] : NaN)
}
{ // hg-wariai-211: 会員30%、全体20%減・会員10%増 → 今月の会員の割合
  const mem = (30 * 110) / 100, total = (100 * 80) / 100
  v.num('hg-wariai-211', (mem / total) * 100)
}
{ // hg-wariai-212: 袋A60個（赤:白＝3:2）、袋B（赤:白＝1:3）、合わせて赤＝白 → 袋Bの玉
  const ra = (60 * 3) / 5, wa = 60 - ra
  const m = findInt(1000, (m) => ra + m === wa + 3 * m)
  v.num('hg-wariai-212', 4 * m)
}
{ // hg-wariai-213: 1年目25%減、2年目は1年目より20%減、2年目は取り組み前より72万枚少ない → 取り組み前（万枚）
  v.num('hg-wariai-213', findInt(100000, (x) => x * 10000 - x * 75 * 80 === 72 * 10000))
}
{ // 組問 wariai-r5-2: 1,200席、S:A:B＝2:3:5、料金9,000・6,000・4,000円、売れた割合90%・80%・60%
  const seats = [2, 3, 5].map((r) => (1200 * r) / 10)
  const price = [9000, 6000, 4000], rate = [90, 80, 60]
  const sold = seats.map((s, i) => (s * rate[i]) / 100)
  const sales = sold.map((n, i) => n * price[i])
  // hg-wariai-214: 売れたB席
  v.num('hg-wariai-214', sold[2])
  // hg-wariai-215: 売上の比 S:A:B
  const g = gcd(gcd(sales[0], sales[1]), sales[2])
  v.text('hg-wariai-215', sales.map((x) => x / g).join(':'))
  // hg-wariai-216: B席だけ値下げ、B席75%、合計は72,000円増 → 値下げ後のB席の料金
  const soldB = (seats[2] * 75) / 100
  v.num('hg-wariai-216', findInt(4000, (p) => sales[0] + sales[1] + soldB * p === sales.reduce((s, x) => s + x, 0) + 72000))
}
// ---- r5 ここまで

v.done()
