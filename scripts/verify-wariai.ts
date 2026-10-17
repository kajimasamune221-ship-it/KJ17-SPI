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
{ // hg-wariai-082: 昨年AはBより20%多い、今年Aは10%減、今年AはBより10%少ない → Bの増加率
  const bLast = 1000
  const aLast = (bLast * 120) / 100
  const aNow = (aLast * 90) / 100
  const bNow = (aNow * 100) / 90 // 今年のA＝今年のB×0.9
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
{ // hg-wariai-094: 昨年 食30・住25・他45、今年は総額10%減で 食35・住27・他38（ア 食費5%増 イ 住居費増 ウ その他20%以上減）
  const last = { food: 30, house: 25, other: 45 }, now = { food: 35, house: 27, other: 38 }
  const T0 = 1000, T1 = (T0 * 90) / 100
  const amt = (T: number, pct: number) => (T * pct) / 100
  v.text('hg-wariai-094', comboLabel({
    ア: (amt(T1, now.food) - amt(T0, last.food)) * 100 === 5 * amt(T0, last.food),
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
{ // hg-wariai-119: 運動部70%→63%、運動部は同じ、文化部だけ30人増 → 運動部の人数
  const T = findInt(100000, (t) => t * 70 === 63 * (t + 30) && (t * 70) % 100 === 0)
  v.num('hg-wariai-119', (T * 70) / 100)
}
{ // hg-wariai-120: 普通:軽＝3:2、普通8台出て軽4台入り5:4 → はじめの普通車
  const x = findInt(10000, (x) => 4 * (3 * x - 8) === 5 * (2 * x + 4))
  v.num('hg-wariai-120', 3 * x)
}

v.done()
