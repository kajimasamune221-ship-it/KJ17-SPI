/**
 * 損益算（higengo/sonneki）の検算。
 * 問題文の条件（原価・利益の見込み・割引・個数）から計算し直し、
 * 選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 */
import { verify } from './verify-lib.ts'

const v = verify('higengo', 'sonneki')

/** 損益の金額を「◯円の利益／◯円の損失／損益なし」の文字列にする */
const yenLabel = (profit: number) => {
  const p = Math.round(profit)
  if (p === 0) return '損益なし'
  const s = Math.abs(p).toLocaleString('en-US') + '円'
  return p > 0 ? `${s}の利益` : `${s}の損失`
}
/** 原価に対する損益の割合（%）を「原価の◯%の利益／損失」の文字列にする */
const rateLabel = (pct: number) => {
  const r = Math.round(pct * 10) / 10
  if (r === 0) return '損益なし'
  return r > 0 ? `原価の${r}%の利益` : `原価の${-r}%の損失`
}
/** 条件を満たす最小の整数を 0〜max で探す */
const findInt = (max: number, pred: (x: number) => boolean) => {
  for (let x = 0; x <= max; x++) if (pred(x)) return x
  throw new Error('解が見つからない')
}

{ // hg-sonneki-001: 原価1,800円に3割の利益を見込んだ定価
  v.num('hg-sonneki-001', 1800 * (1 + 0.3))
}
{ // hg-sonneki-002: 原価3,000円、定価4,500円の2割引 → 利益
  const cost = 3000, list = 4500
  v.num('hg-sonneki-002', list * (1 - 0.2) - cost)
}
{ // hg-sonneki-003: 原価2,400円を3,000円で売る → 原価の何%の利益
  const cost = 2400, sell = 3000
  v.num('hg-sonneki-003', ((sell - cost) / cost) * 100)
}
{ // hg-sonneki-004: 原価の4割増しの定価が5,600円 → 原価
  v.num('hg-sonneki-004', 5600 / (1 + 0.4))
}
{ // hg-sonneki-005: 定価3,200円を2,720円で売る → 何%引き
  const list = 3200, sell = 2720
  v.num('hg-sonneki-005', ((list - sell) / list) * 100)
}
{ // hg-sonneki-006: 2,760円で売って原価の15%の利益 → 原価
  v.num('hg-sonneki-006', 2760 / (1 + 0.15))
}
{ // hg-sonneki-007: 80円で仕入れて120円で売る、利益6,000円 → 個数
  const cost = 80, sell = 120
  v.num('hg-sonneki-007', 6000 / (sell - cost))
}
{ // hg-sonneki-008: 原価2,000円、3割増しの定価の1割引 → 利益
  const cost = 2000
  v.num('hg-sonneki-008', cost * (1 + 0.3) * (1 - 0.1) - cost)
}
{ // hg-sonneki-009: 原価2,500円、6割増しの定価の2割引からさらに1割引 → 利益
  const cost = 2500
  v.num('hg-sonneki-009', cost * (1 + 0.6) * (1 - 0.2) * (1 - 0.1) - cost)
}
{ // hg-sonneki-010: 原価1,600円、25%増しの定価の30%引き → 損益
  const cost = 1600
  v.text('hg-sonneki-010', yenLabel(cost * (1 + 0.25) * (1 - 0.3) - cost))
}
{ // hg-sonneki-011: 原価2,400円、売価の20%が利益 → 売価
  const cost = 2400
  const sell = cost / (1 - 0.2)
  if (Math.abs((sell - cost) / sell - 0.2) > 1e-9) throw new Error('hg-sonneki-011: 売価の20%が利益になっていない')
  v.num('hg-sonneki-011', sell)
}
{ // hg-sonneki-012: 定価の2割引で原価の4%の利益 → 原価の何%の利益を見込むか
  const cost = 1
  const list = (cost * (1 + 0.04)) / (1 - 0.2)
  v.num('hg-sonneki-012', ((list - cost) / cost) * 100)
}
{ // hg-sonneki-013: 原価3,600円、定価の25%引きで原価の15%の利益 → 定価
  const cost = 3600
  v.num('hg-sonneki-013', (cost * (1 + 0.15)) / (1 - 0.25))
}
{ // hg-sonneki-014: 原価の25%増しの定価 → 損失を出さない最大の値引き率
  const cost = 1
  const list = cost * (1 + 0.25)
  v.num('hg-sonneki-014', ((list - cost) / list) * 100)
}
{ // hg-sonneki-015: A 400円×50個に20%、B 600円×50個に30% → 利益は仕入れ総額の何%
  const costA = 400 * 50, costB = 600 * 50
  v.num('hg-sonneki-015', ((costA * 0.2 + costB * 0.3) / (costA + costB)) * 100)
}
{ // hg-sonneki-016: 原価500円×200個、4割増しの定価で160個、残りを3割引 → 利益
  const cost = 500, n = 200, sold = 160
  const list = cost * (1 + 0.4)
  v.num('hg-sonneki-016', list * sold + list * (1 - 0.3) * (n - sold) - cost * n)
}

// 組問 sonneki-bento: 原価400円×120個、5割増しの定価、18時以降は3割引、18時までに90個
const B_COST = 400, B_N = 120, B_SOLD = 90
const B_LIST = B_COST * (1 + 0.5)
const B_LATE = B_LIST * (1 - 0.3)
{ // hg-sonneki-017: 定価
  v.num('hg-sonneki-017', B_LIST)
}
{ // hg-sonneki-018: 残りがすべて売れた場合の利益
  v.num('hg-sonneki-018', B_LIST * B_SOLD + B_LATE * (B_N - B_SOLD) - B_COST * B_N)
}
{ // hg-sonneki-019: 売れ残りは廃棄、利益15,000円以上 → 18時以降に最低何個
  const profit = (late: number) => B_LIST * B_SOLD + B_LATE * late - B_COST * B_N
  const n = findInt(B_N - B_SOLD, (late) => profit(late) >= 15000 - 1e-9)
  v.num('hg-sonneki-019', n)
}

{ // hg-sonneki-020: A（原価300円に3割）とB（原価500円に4割）を合わせて60個、利益7,600円 → Bの個数
  const pa = 300 * 0.3, pb = 500 * 0.4
  const b = findInt(60, (b) => Math.abs(pa * (60 - b) + pb * b - 7600) < 1e-9)
  v.num('hg-sonneki-020', b)
}
{ // hg-sonneki-021: 定価の1割引で180円の利益、2割引で60円の損失 → 原価
  // 0.9p − c = 180、0.8p − c = −60 を解く
  const p = (180 - -60) / (0.9 - 0.8)
  const c = 0.9 * p - 180
  if (Math.abs(0.8 * p - c - -60) > 1e-6) throw new Error('hg-sonneki-021: 2割引の条件を満たさない')
  v.num('hg-sonneki-021', c, 1e-9)
}
{ // hg-sonneki-022: 400個、5割増しの定価で75%、残りを4割引、利益42,000円 → 原価
  const n = 400
  const full = n * 0.75, disc = n - full
  // 原価 1 円あたりの利益
  const perCost = full * 1.5 + disc * 1.5 * (1 - 0.4) - n
  v.num('hg-sonneki-022', 42000 / perCost)
}
{ // hg-sonneki-023: 原価400円×250個、200個を定価、50個を半額、利益は仕入れ総額の26% → 定価
  const total = 400 * 250
  v.num('hg-sonneki-023', (total * (1 + 0.26)) / (200 + 50 * 0.5))
}
{ // hg-sonneki-024: 定価の1割引で原価の8%の利益 → 2割引では原価の何%の損益
  const cost = 100
  const list = (cost * (1 + 0.08)) / (1 - 0.1)
  v.text('hg-sonneki-024', rateLabel(((list * (1 - 0.2) - cost) / cost) * 100))
}

// ---- 追加分（025〜048） ----
{ // hg-sonneki-025: 定価の25%引きで3,600円 → 定価
  v.num('hg-sonneki-025', 3600 / (1 - 0.25))
}
{ // hg-sonneki-026: 250円で買い取り400円で売る → 利益は売価の何%
  const cost = 250, sell = 400
  v.num('hg-sonneki-026', ((sell - cost) / sell) * 100)
}
{ // hg-sonneki-027: 10本1束800円を3束、1本140円で全部売る → 利益は仕入れ値の何%
  const perBundle = 800, perBundleCount = 10, bundles = 3, price = 140
  const cost = perBundle * bundles
  const sales = price * perBundleCount * bundles
  v.num('hg-sonneki-027', ((sales - cost) / cost) * 100)
}
{ // hg-sonneki-028: 定価8,000円の15%引き、さらに1割引 → 支払額
  v.num('hg-sonneki-028', 8000 * (1 - 0.15) * (1 - 0.1))
}
{ // hg-sonneki-029: 2割引と3割引の売価の差が540円 → 定価
  v.num('hg-sonneki-029', 540 / ((1 - 0.2) - (1 - 0.3)))
}
{ // hg-sonneki-030: 1杯150円、材料費60円、借り賃9,000円 → 費用をまかなう最少杯数
  const price = 150, unit = 60, fixed = 9000
  v.num('hg-sonneki-030', findInt(10000, (n) => price * n - unit * n - fixed >= 0))
}
{ // hg-sonneki-031: 定価の2割引の値札から、さらに25%引き → 定価の何%引き
  v.num('hg-sonneki-031', (1 - (1 - 0.2) * (1 - 0.25)) * 100)
}
{ // hg-sonneki-032: 原価1,500円・4割の定価を1割値上げ、その2割引 → 利益
  const cost = 1500
  v.num('hg-sonneki-032', cost * (1 + 0.4) * (1 + 0.1) * (1 - 0.2) - cost)
}
{ // hg-sonneki-033: 定価の6掛けで仕入れ、定価の1割引で売る → 利益は仕入れ値の何%
  const list = 1
  const cost = list * 0.6, sell = list * (1 - 0.1)
  v.num('hg-sonneki-033', ((sell - cost) / cost) * 100)
}
{ // hg-sonneki-034: 利益が売価の2割 → 利益は原価の何%
  const sell = 1
  const profit = sell * 0.2, cost = sell - profit
  v.num('hg-sonneki-034', (profit / cost) * 100)
}
{ // hg-sonneki-035: 30個入り2,400円×5箱、120円で110個、残りを90円 → 利益
  const boxes = 5, perBox = 30, boxPrice = 2400
  const n = boxes * perBox, am = 110
  v.num('hg-sonneki-035', 120 * am + 90 * (n - am) - boxPrice * boxes)
}
{ // hg-sonneki-036: A店は原価の25%増しの1割引、B店は15%増し、差100円 → 原価
  const a = (1 + 0.25) * (1 - 0.1), b = 1 + 0.15
  v.num('hg-sonneki-036', 100 / (b - a))
}
{ // hg-sonneki-037: 売れた価格の10%が手数料、買値1,500円、利益300円 → 出品価格
  v.num('hg-sonneki-037', (1500 + 300) / (1 - 0.1))
}
{ // hg-sonneki-038: 500円（200枚以上は全部450円）、700円で売る。180枚全部 vs 200枚で190枚売れ10枚廃棄
  const unitCost = (n: number) => (n >= 200 ? 450 : 500)
  const profit = (bought: number, sold: number) => 700 * sold - unitCost(bought) * bought
  const a = profit(180, 180), b = profit(200, 190)
  const label = a === b ? 'どちらも同じ' : `${b > a ? 200 : 180}枚仕入れるほうが${Math.abs(b - a).toLocaleString('en-US')}円多い`
  v.text('hg-sonneki-038', label)
}

// 組問 sonneki-r2-1: マグカップ 原価800円・5割、先月150個、今月の仕入れ値960円
const M_OLD = 800, M_NEW = 960, M_N = 150
const M_LIST = M_OLD * (1 + 0.5)
const M_LAST = (M_LIST - M_OLD) * M_N
{ // hg-sonneki-039: 定価据え置きの1個の利益は新しい仕入れ値の何%
  v.num('hg-sonneki-039', ((M_LIST - M_NEW) / M_NEW) * 100)
}
{ // hg-sonneki-040: 定価据え置きで先月と同じ利益の合計 → 個数
  v.num('hg-sonneki-040', findInt(10000, (n) => (M_LIST - M_NEW) * n >= M_LAST - 1e-9))
}
{ // hg-sonneki-041: 定価1割値上げ・販売数2割減 → 先月との比較
  const now = (M_LIST * (1 + 0.1) - M_NEW) * (M_N * (1 - 0.2))
  const d = Math.round(now - M_LAST)
  const label = d === 0 ? '変わらなかった' : `${Math.abs(d).toLocaleString('en-US')}円${d > 0 ? '増えた' : '減った'}`
  v.text('hg-sonneki-041', label)
}

// 組問 sonneki-r2-2: タオル 原価1,000円・4割、水筒 原価2,000円・3割、セットは定価の合計の1割引
const T_COST = 1000, T_RATE = 0.4, S_COST = 2000, S_RATE = 0.3
const T_LIST = T_COST * (1 + T_RATE), S_LIST = S_COST * (1 + S_RATE)
const SET_PROFIT = (T_LIST + S_LIST) * (1 - 0.1) - (T_COST + S_COST)
{ // hg-sonneki-042: タオル5枚・水筒3本を定価で → 利益
  v.num('hg-sonneki-042', (T_LIST - T_COST) * 5 + (S_LIST - S_COST) * 3)
}
{ // hg-sonneki-043: セット1組の利益はセットの原価の何%
  v.num('hg-sonneki-043', (SET_PROFIT / (T_COST + S_COST)) * 100)
}
{ // hg-sonneki-044: セットx組＋タオル12枚＋水筒8本、利益18,600円 → x
  const single = (T_LIST - T_COST) * 12 + (S_LIST - S_COST) * 8
  v.num('hg-sonneki-044', findInt(1000, (x) => Math.abs(SET_PROFIT * x + single - 18600) < 1e-6))
}
{ // hg-sonneki-045: 原価2,700円、定価の3割引のさらに1割引で原価の4割の利益 → 定価
  v.num('hg-sonneki-045', (2700 * (1 + 0.4)) / ((1 - 0.3) * (1 - 0.1)))
}
{ // hg-sonneki-046: 原価のx%増しの定価をx%引きで売り、原価の4%の損失 → x
  v.num('hg-sonneki-046', findInt(100, (x) => Math.abs((1 + x / 100) * (1 - x / 100) - (1 - 0.04)) < 1e-9))
}
{ // hg-sonneki-047: 原価1,200円、定価での利益が1割引での利益の2倍 → 定価
  const cost = 1200
  v.num('hg-sonneki-047', findInt(100000, (p) => Math.abs((p - cost) - 2 * (p * 0.9 - cost)) < 1e-6))
}
{ // hg-sonneki-048: 製作費100枚まで1,200円・超過分900円、売価2,000円、利益124,000円 → 枚数
  const costOf = (n: number) => (n <= 100 ? 1200 * n : 1200 * 100 + 900 * (n - 100))
  v.num('hg-sonneki-048', findInt(10000, (n) => n > 0 && 2000 * n - costOf(n) === 124000))
}

/** 条件を満たす最大の整数を max〜0 で探す */
const findMaxInt = (max: number, pred: (x: number) => boolean) => {
  for (let x = max; x >= 0; x--) if (pred(x)) return x
  throw new Error('解が見つからない')
}

{ // hg-sonneki-049: 1kgあたり3,200円で仕入れ、100gあたり480円で売る。1.5kg売れた → 利益
  const costPerKg = 3200, pricePer100g = 480, soldKg = 1.5
  const pricePerKg = pricePer100g * (1000 / 100)
  v.num('hg-sonneki-049', (pricePerKg - costPerKg) * soldKg)
}
{ // hg-sonneki-050: 25%値上げした値段を元に戻す → 値上げ後の値段から何%値下げ
  const before = 1, after = before * (1 + 0.25)
  v.num('hg-sonneki-050', ((after - before) / after) * 100)
}
{ // hg-sonneki-051: 定価1,200円、2本目は半額で2本 → 1本あたり定価の何%引き
  const list = 1200
  const pay = list + list * 0.5
  v.num('hg-sonneki-051', (1 - pay / (list * 2)) * 100)
}
{ // hg-sonneki-052: 材料費200円、予定600円→実際540円、利益が4,800円少ない → 瓶数
  const mat = 200, plan = 600, actual = 540, gap = 4800
  v.num('hg-sonneki-052', findInt(100000, (n) => n > 0 && (plan - mat) * n - (actual - mat) * n === gap))
}
{ // hg-sonneki-053: 原価24,000円・25%の利益見込みの定価から4,000円引き → 損益
  const cost = 24000
  const list = cost * (1 + 0.25)
  v.text('hg-sonneki-053', yenLabel(list - 4000 - cost))
}
{ // hg-sonneki-054: 定価6,000円、2割引と500円引きの順番 → 支払額の比較
  const list = 6000, rate = 0.2, coupon = 500
  const rateFirst = list * (1 - rate) - coupon
  const couponFirst = (list - coupon) * (1 - rate)
  const d = Math.round(couponFirst - rateFirst)
  const label = d === 0 ? 'どちらも同じ金額になる'
    : `${d > 0 ? '先に2割引する' : '先に500円引く'}ほうが${Math.abs(d).toLocaleString('en-US')}円安い`
  v.text('hg-sonneki-054', label)
}
{ // hg-sonneki-055: 原価4,000円・25%見込み、実際の利益は見込みの半分 → 定価の何%引き
  const cost = 4000
  const list = cost * (1 + 0.25)
  const sell = cost + (list - cost) / 2
  v.num('hg-sonneki-055', ((list - sell) / list) * 100)
}
{ // hg-sonneki-056: 2割を廃棄、残りを原価の5割増しで完売 → 利益は仕入れ総額の何%
  const total = 1
  const sales = total * (1 - 0.2) * (1 + 0.5)
  v.num('hg-sonneki-056', ((sales - total) / total) * 100)
}
{ // hg-sonneki-057: 利益が定価の25%、原価の8%の損失で売る → 定価の何%引き
  const list = 1
  const cost = list * (1 - 0.25)
  const sell = cost * (1 - 0.08)
  v.num('hg-sonneki-057', ((list - sell) / list) * 100)
}
{ // hg-sonneki-058: 60円×300本仕入れ、150円で250本売れ、残りは仕入れ値の半額で引き取り → 利益
  const cost = 60, n = 300, price = 150, sold = 250
  v.num('hg-sonneki-058', price * sold + cost * 0.5 * (n - sold) - cost * n)
}
{ // hg-sonneki-059: 300円の豆Aと500円の豆Bを3:2、100gあたり570円 → 利益は原価の何%
  const avg = (300 * 3 + 500 * 2) / (3 + 2)
  v.num('hg-sonneki-059', ((570 - avg) / avg) * 100)
}
{ // hg-sonneki-060: 原価の3割見込み、定価から260円引きで利益は原価の1割 → 原価
  v.num('hg-sonneki-060', findInt(100000, (c) => c > 0 && Math.abs((c * (1 + 0.3) - 260) - c - c * 0.1) < 1e-6))
}
{ // hg-sonneki-061: 税込み4,400円（消費税10%）、利益が税抜き価格の20% → 原価
  const taxIncluded = 4400, taxRate = 0.1, profitRate = 0.2
  const exTax = taxIncluded / (1 + taxRate)
  v.num('hg-sonneki-061', exTax * (1 - profitRate))
}
{ // hg-sonneki-062: 3,000円以上で送料600円を店が負担、1個1,000円（原価650円）2個と3個 → 利益の比較
  const price = 1000, cost = 650, freeFrom = 3000, ship = 600
  const profit = (k: number) => (price - cost) * k - (price * k >= freeFrom ? ship : 0)
  const d = profit(2) - profit(3)
  const label = d === 0 ? 'どちらも同じ' : `${d > 0 ? 2 : 3}個の注文のほうが${Math.abs(d).toLocaleString('en-US')}円多い`
  v.text('hg-sonneki-062', label)
}
{ // hg-sonneki-063: 500円で100枚、10円下げるごとに10枚増、原価300円 → 利益最大の売価
  let best = -Infinity, bestPrice = NaN
  for (let k = 0; k <= 50; k++) {
    const p = 500 - 10 * k
    const profit = (p - 300) * (100 + 10 * k)
    if (profit > best) { best = profit; bestPrice = p }
  }
  v.num('hg-sonneki-063', bestPrice)
}
{ // hg-sonneki-064: 医薬品35%・日用品20%・全体26% → 日用品の売上は医薬品の何倍
  // 0.35x + 0.20y = 0.26(x + y) → y/x = (0.35 - 0.26) / (0.26 - 0.20)
  const a = 0.35, b = 0.2, all = 0.26
  v.num('hg-sonneki-064', (a - all) / (all - b))
}
{ // hg-sonneki-065: 300円で売ると6,000円の利益、240円で売ると1,200円の損失 → 仕入れ値
  const n = (6000 + 1200) / (300 - 240)
  v.num('hg-sonneki-065', (300 * n - 6000) / n)
}
{ // hg-sonneki-066: 原価が2割上がり値段据え置き、利益が半分 → 元の利益は原価の何%
  v.num('hg-sonneki-066', findInt(100, (r) => Math.abs((1 + r / 100 - 1 * (1 + 0.2)) - r / 100 / 2) < 1e-9))
}

// 組問 sonneki-r3-1: ピアス 材料費240円・売価600円・出店料6,000円・手数料は売上の15%
const PI_MAT = 240, PI_PRICE = 600, PI_STALL = 6000, PI_RATE = 0.15
const piKeep = (price: number) => price - price * PI_RATE - PI_MAT
{ // hg-sonneki-067: 1個売るごとに手元に残る金額
  v.num('hg-sonneki-067', piKeep(PI_PRICE))
}
{ // hg-sonneki-068: 出店料も含めて損をしない最小の個数
  v.num('hg-sonneki-068', findInt(10000, (n) => piKeep(PI_PRICE) * n - PI_STALL >= -1e-9))
}
{ // hg-sonneki-069: 50個売れる見込みで利益16,000円 → 売価
  const n = 50, target = 16000
  v.num('hg-sonneki-069', ((target + PI_STALL) / n + PI_MAT) / (1 - PI_RATE))
}

// 組問 sonneki-r3-2: メロン 1回目800円×30個、2回目1,000円×20個
const ME_LOTS: [number, number][] = [[800, 30], [1000, 20]]
const ME_TOTAL = ME_LOTS.reduce((s, [c, k]) => s + c * k, 0)
const ME_N = ME_LOTS.reduce((s, [, k]) => s + k, 0)
{ // hg-sonneki-070: 1個あたりの平均の仕入れ値
  v.num('hg-sonneki-070', ME_TOTAL / ME_N)
}
{ // hg-sonneki-071: 全部定価で売って利益を仕入れ総額の25% → 定価
  v.num('hg-sonneki-071', (ME_TOTAL * (1 + 0.25)) / ME_N)
}
{ // hg-sonneki-072: 定価1,200円で40個、残り10個を値引き、利益を仕入れ総額の20%以上 → 最大の値引き率
  const list = 1200, soldAtList = 40, rest = ME_N - soldAtList
  v.num('hg-sonneki-072', findMaxInt(100, (d) =>
    list * soldAtList + rest * list * (1 - d / 100) - ME_TOTAL >= ME_TOTAL * 0.2 - 1e-6))
}

// 組問 sonneki-r3-3: 中古カメラ 買い取り15,000円×8台、6割の利益、5台は定価・3台は2割引
const CA_COST = 15000, CA_N = 8, CA_RATE = 0.6, CA_FULL = 5, CA_DISC = 0.2
const caList = CA_COST * (1 + CA_RATE)
const caSales = caList * CA_FULL + caList * (1 - CA_DISC) * (CA_N - CA_FULL)
{ // hg-sonneki-073: 定価
  v.num('hg-sonneki-073', caList)
}
{ // hg-sonneki-074: 利益の合計（買い取り価格だけが費用）
  v.num('hg-sonneki-074', caSales - CA_COST * CA_N)
}
{ // hg-sonneki-075: 点検費用x円も費用に含め、利益が費用の2割 → x
  v.num('hg-sonneki-075', findInt(100000, (x) => Math.abs(caSales - (CA_COST + x) * CA_N - 0.2 * (CA_COST + x) * CA_N) < 1e-6))
}
{ // hg-sonneki-076: 原価1,250円、4割の利益を見込んだ定価の1割引 → 売価
  v.num('hg-sonneki-076', 1250 * (1 + 0.4) * (1 - 0.1))
}
{ // hg-sonneki-077: 900円を2割値上げし、値上げ後から2割値下げ
  v.num('hg-sonneki-077', 900 * (1 + 0.2) * (1 - 0.2))
}
{ // hg-sonneki-078: 5kg袋2,400円×2 と 10kg袋4,320円 → 何%安い
  const two = 2400 * 2, big = 4320
  v.match('hg-sonneki-078', (c) => c === `${((two - big) / two) * 100}%`, '10%')
}
{ // hg-sonneki-079: 送料200円を含む原価の25%の利益で3,000円 → 仕入れ値
  const price = 3000, ship = 200
  v.num('hg-sonneki-079', price / (1 + 0.25) - ship)
}
{ // hg-sonneki-080: 1.25倍 → 1.2倍 → 1.5倍 → 製造原価の何%増し
  const r = 1 * (1 + 0.25) * (1 + 0.2) * (1 + 0.5)
  v.text('hg-sonneki-080', `${Math.round((r - 1) * 1000) / 10}%増し`)
}
{ // hg-sonneki-081: 240丁作り原価50円・売価130円、売れ残り廃棄、利益15,000円以上 → 最小の丁数
  const made = 240, cost = 50, price = 130
  v.num('hg-sonneki-081', findInt(made, (n) => price * n - cost * made >= 15000))
}
{ // hg-sonneki-082: 仕入れ60,000円、ビール3割・日本酒5割、利益22,000円 → ビールの売上
  const total = 60000
  const sake = findInt(total, (x) => Math.abs(0.3 * (total - x) + 0.5 * x - 22000) < 1e-6)
  v.num('hg-sonneki-082', (total - sake) * (1 + 0.3))
}
{ // hg-sonneki-083: 25%引きで原価の1割の損失、320円引きで原価の12%の利益 → 定価
  const cost = findInt(100000, (c) => c > 0 && Math.abs((c * 0.9) / 0.75 - 320 - c * 1.12) < 1e-6)
  v.num('hg-sonneki-083', (cost * 0.9) / 0.75)
}
{ // hg-sonneki-084: 売価の10%のポイントも費用、利益は原価2,700円の2割 → 売価
  const cost = 2700
  v.num('hg-sonneki-084', findInt(100000, (p) => Math.abs(p - p * 0.1 - cost - cost * 0.2) < 1e-6))
}
{ // hg-sonneki-085: 1ダース12個1,980円で仕入れ、1個220円、4ダースすべて売れる → 利益
  const perDozen = 12, dozenCost = 1980, price = 220, dozens = 4
  v.num('hg-sonneki-085', price * perDozen * dozens - dozenCost * dozens)
}
{ // hg-sonneki-086: 定価20,000円を、その時点の価格から1割ずつ3回値下げ
  let price = 20000
  for (let i = 0; i < 3; i++) price = price * (1 - 0.1)
  v.num('hg-sonneki-086', price)
}
{ // hg-sonneki-087: 原価4,000円、4割の利益の定価の15%引きから800円引き → 損益
  const cost = 4000
  v.text('hg-sonneki-087', yenLabel(cost * (1 + 0.4) * (1 - 0.15) - 800 - cost))
}
{ // hg-sonneki-088: 売価800円・材料費240円 → 原価率
  v.match('hg-sonneki-088', (c) => c === `${(240 / 800) * 100}%`, '30%')
}
{ // hg-sonneki-089: 24本2,400円、4本は景品、20本を150円で売る → 利益は売上の何%
  const n = 24, caseCost = 2400, gift = 4, price = 150
  const sales = price * (n - gift)
  v.match('hg-sonneki-089', (c) => c === `${Math.round(((sales - caseCost) / sales) * 1000) / 10}%`, '20%')
}
{ // hg-sonneki-090: 原価の5割増しの売価、売価の1割が歩合給 → 利益は原価の何%
  const cost = 1, price = cost * (1 + 0.5)
  v.match('hg-sonneki-090', (c) => c === `${Math.round(((price - price * 0.1 - cost) / cost) * 1000) / 10}%`, '35%')
}
{ // hg-sonneki-091: パスタ1,000円（原価400円）・ドリンク400円（原価100円）、セットの利益は単品の利益の75% → セットの値段
  const items: [number, number][] = [[1000, 400], [400, 100]]
  const profit = items.reduce((s, [p, c]) => s + p - c, 0)
  const cost = items.reduce((s, [, c]) => s + c, 0)
  v.num('hg-sonneki-091', cost + profit * 0.75)
}
{ // hg-sonneki-092: 600円で50パック、540円で70パック、利益が同じ → 仕入れ値
  v.num('hg-sonneki-092', findInt(600, (x) => (600 - x) * 50 === (600 * (1 - 0.1) - x) * 70))
}
{ // hg-sonneki-093: 600円×200個、900円で売る予定、1割は不良で180円で買い取り → 予定の利益にする売価
  const cost = 600, n = 200, plan = 900, badRate = 0.1, buyback = 180
  const bad = n * badRate, good = n - bad
  const target = (plan - cost) * n
  v.num('hg-sonneki-093', findInt(10000, (p) => p * good + buyback * bad - cost * n >= target))
}

// 組問 sonneki-r3-4: カレンダー 印刷代400円/部・デザイン料60,000円・定価1,000円
const CL_PRINT = 400, CL_DESIGN = 60000, CL_LIST = 1000
const clProfit = (printed: number, sales: number) => sales - CL_PRINT * printed - CL_DESIGN
{ // hg-sonneki-094: 300部印刷・売れ残りは処分、損をしない（利益0円以上）ために定価で売る最少の部数
  const printed = 300
  v.num('hg-sonneki-094', findInt(printed, (n) => clProfit(printed, CL_LIST * n) >= 0))
}
{ // hg-sonneki-095: 300部、250部は定価、50部は半額 → 利益
  v.num('hg-sonneki-095', clProfit(300, CL_LIST * 250 + CL_LIST * 0.5 * 50))
}
{ // hg-sonneki-096: 400部、300部は定価・100部は半額、利益を費用の4割 → 定価
  const n = 400, full = 300, half = 100
  const cost = CL_PRINT * n + CL_DESIGN
  v.num('hg-sonneki-096', findInt(10000, (x) => Math.abs(x * full + x * 0.5 * half - cost * 1.4) < 1e-6))
}
{ // hg-sonneki-097: 原価250円、6割の利益の定価で120個 → 売上
  v.num('hg-sonneki-097', 250 * (1 + 0.6) * 120)
}
{ // hg-sonneki-098: 定価4,000円の2割引のセール価格から値引きして2,720円 → セール価格の何%引き
  const sale = 4000 * (1 - 0.2), last = 2720
  v.text('hg-sonneki-098', `${Math.round(((sale - last) / sale) * 1000) / 10}%引き`)
}
{ // hg-sonneki-099: 仕入れ値48,000円・定価60,000円、定価を8%値上げ → 利益は値上げ前の何%増し
  const cost = 48000, list = 60000
  const before = list - cost, after = list * (1 + 0.08) - cost
  v.text('hg-sonneki-099', `${Math.round(((after - before) / before) * 1000) / 10}%増し`)
}
{ // hg-sonneki-100: 5割の利益の定価の2割引で利益600円 → 原価
  v.num('hg-sonneki-100', findInt(100000, (c) => c > 0 && Math.abs(c * (1 + 0.5) * (1 - 0.2) - c - 600) < 1e-6))
}
{ // hg-sonneki-101: 3/4は原価の4割増し、1/4は原価の2割引 → 利益は仕入れ総額の何%
  const n = 4, cost = 1
  const sales = cost * (1 + 0.4) * (n * 3 / 4) + cost * (1 - 0.2) * (n / 4)
  v.text('hg-sonneki-101', `${Math.round(((sales - cost * n) / (cost * n)) * 1000) / 10}%`)
}
{ // hg-sonneki-102: 定価の2割引で売り、売価の5%が手数料、原価の14%の利益 → 定価は原価の何%増し
  const cost = 100
  const list = findInt(10000, (x) => Math.abs(x * (1 - 0.2) * (1 - 0.05) - cost * (1 + 0.14)) < 1e-6)
  v.text('hg-sonneki-102', `${((list - cost) / cost) * 100}%増し`)
}
{ // hg-sonneki-103: 毛糸（25%）の利益9,000円、布地（50%）の利益9,000円 → 売上の合計
  const yarnCost = 9000 / 0.25, clothCost = 9000 / 0.5
  v.num('hg-sonneki-103', yarnCost * (1 + 0.25) + clothCost * (1 + 0.5))
}
{ // hg-sonneki-104: 土曜 定価20個・2割引30個で28,500円、日曜 定価30個・2割引20個で31,500円 → 定価
  // 仕入れ値も未知数として総当たりし、両日の条件を満たす組を探す
  const sols: [number, number][] = []
  for (let list = 10; list <= 5000; list += 10) {
    for (let cost = 1; cost < list; cost++) {
      const sat = list * 20 + list * 0.8 * 30 - cost * 50
      const sun = list * 30 + list * 0.8 * 20 - cost * 50
      if (Math.abs(sat - 28500) < 1e-6 && Math.abs(sun - 31500) < 1e-6) sols.push([list, cost])
    }
  }
  if (sols.length !== 1) throw new Error(`hg-sonneki-104: 解が${sols.length}個`)
  v.num('hg-sonneki-104', sols[0][0])
}
{ // hg-sonneki-105: 原価200円・320円で150個 → 原価240円・120個で同じ利益 → 売価
  const before = (320 - 200) * 150
  v.num('hg-sonneki-105', findInt(10000, (p) => (p - 240) * 120 === before))
}

// 組問 sonneki-r3-5: バスツアー 料金9,000円・1人の費用4,000円・貸し切り代128,000円・早割は1割引
const TO_FEE = 9000, TO_PER = 4000, TO_BUS = 128000, TO_EARLY = 0.1
const toProfit = (normal: number, early: number) =>
  TO_FEE * normal + TO_FEE * (1 - TO_EARLY) * early - TO_PER * (normal + early) - TO_BUS
{ // hg-sonneki-106: 早割なしで損をしない（利益0円以上）最少人数
  v.num('hg-sonneki-106', findInt(45, (n) => toProfit(n, 0) >= 0))
}
{ // hg-sonneki-107: 40人のうち15人が早割 → 利益
  v.num('hg-sonneki-107', toProfit(40 - 15, 15))
}
{ // hg-sonneki-108: 早割は先着20人（必ず集まる）、利益60,000円以上の最少人数（定員45人）
  const n = findInt(45, (k) => k >= 20 && toProfit(k - 20, 20) >= 60000)
  v.num('hg-sonneki-108', n)
}
{ // hg-sonneki-109: 原価90円の石けん、3個セット400円 → セット1つの利益
  v.num('hg-sonneki-109', 400 - 90 * 3)
}
{ // hg-sonneki-110: 定価6,000円の3割引から、さらに定価の1割の金額を引く
  const list = 6000
  v.num('hg-sonneki-110', list * (1 - 0.3) - list * 0.1)
}
{ // hg-sonneki-111: 利益が定価の4割、定価の1割引で売る → 利益は原価の何%
  const list = 1, cost = list * (1 - 0.4), sell = list * (1 - 0.1)
  v.text('hg-sonneki-111', `${Math.round(((sell - cost) / cost) * 1000) / 10}%`)
}
{ // hg-sonneki-112: 定価の25%引きのセール価格から下取りで600円引いて4,800円 → 定価
  v.num('hg-sonneki-112', findInt(100000, (x) => Math.abs(x * (1 - 0.25) - 600 - 4800) < 1e-6))
}
{ // hg-sonneki-113: 売価400円・原価120円・1日の費用35,000円、利益20,000円以上 → 最少の個数
  v.num('hg-sonneki-113', findInt(10000, (n) => (400 - 120) * n - 35000 >= 20000))
}
{ // hg-sonneki-114: 原価50円×200個、定価120円で140個・2割引で40個・半額で残り → 利益
  const cost = 50, made = 200, list = 120
  const lots: [number, number][] = [[list, 140], [list * (1 - 0.2), 40], [list * 0.5, made - 140 - 40]]
  v.num('hg-sonneki-114', lots.reduce((s, [p, k]) => s + p * k, 0) - cost * made)
}
{ // hg-sonneki-115: ハンド原価400円×150個を520円、リップ原価200円×100個、利益を仕入れ総額の40% → リップの売価
  const total = 400 * 150 + 200 * 100
  v.num('hg-sonneki-115', findInt(10000, (p) => Math.abs((520 - 400) * 150 + (p - 200) * 100 - total * 0.4) < 1e-6))
}
{ // hg-sonneki-116: 一般30袋は定価・会員50袋は1割引で利益22,000円、全部定価なら6,000円多い → 原価
  // 定価・原価を総当たりして、2つの条件を満たす組を探す
  const sols: [number, number][] = []
  for (let list = 10; list <= 5000; list += 10) {
    for (let cost = 1; cost < list; cost++) {
      const actual = list * 30 + list * 0.9 * 50 - cost * 80
      const allList = list * 80 - cost * 80
      if (Math.abs(actual - 22000) < 1e-6 && Math.abs(allList - actual - 6000) < 1e-6) sols.push([list, cost])
    }
  }
  if (sols.length !== 1) throw new Error(`hg-sonneki-116: 解が${sols.length}個`)
  v.num('hg-sonneki-116', sols[0][1])
}
{ // hg-sonneki-117: 500円で仕入れる か 420円＋毎月9,600円 → 別の仕入れ先のほうが利益が多くなる最少の個数
  const n = findInt(100000, (k) => 420 * k + 9600 < 500 * k)
  for (let k = n; k < n + 1000; k++) if (!(420 * k + 9600 < 500 * k)) throw new Error('hg-sonneki-117: 単調でない')
  v.num('hg-sonneki-117', n)
}

// 組問 sonneki-r3-6: 新刊 定価1,600円・仕入れは定価の75%・返品は仕入れ値の8割・300冊
const BK_LIST = 1600, BK_IN = BK_LIST * 0.75, BK_BACK = BK_IN * 0.8, BK_N = 300
const bkReturnable = (sold: number) => BK_LIST * sold + BK_BACK * (BK_N - sold) - BK_IN * BK_N
{ // hg-sonneki-118: 1冊の利益は仕入れ値の何%
  v.text('hg-sonneki-118', `約${Math.round(((BK_LIST - BK_IN) / BK_IN) * 100)}%`)
}
{ // hg-sonneki-119: 240冊売れ、残りは返品 → 利益
  v.num('hg-sonneki-119', bkReturnable(240))
}
{ // hg-sonneki-120: 返品なしなら仕入れ値は定価の70% → 返品なしのほうが利益が多くなる最少の冊数
  const noReturn = (sold: number) => BK_LIST * sold - BK_LIST * 0.7 * BK_N
  const s = findInt(BK_N, (k) => noReturn(k) > bkReturnable(k) + 1e-6)
  for (let k = s; k <= BK_N; k++) if (!(noReturn(k) > bkReturnable(k) + 1e-6)) throw new Error('hg-sonneki-120: 単調でない')
  v.num('hg-sonneki-120', s)
}

// 組問 sonneki-r4-1: ホールケーキ 原価2,400円・ホールのまま3,600円・8等分の切り売り1切れ540円
const CK_COST = 2400, CK_WHOLE = 3600, CK_PIECES = 8, CK_PIECE = 540
{ // hg-sonneki-121: 1台を切り売りして8切れすべて売れた → 利益
  v.num('hg-sonneki-121', CK_PIECE * CK_PIECES - CK_COST)
}
{ // hg-sonneki-122: 5台、2台はホール、3台は切り売りで20切れ540円・残りは半額 → 利益
  const made = 5, whole = 2, full = 20
  const pieces = (made - whole) * CK_PIECES
  const sales = CK_WHOLE * whole + CK_PIECE * full + (CK_PIECE / 2) * (pieces - full)
  v.num('hg-sonneki-122', sales - CK_COST * made)
}
{ // hg-sonneki-123: 10台、x台を切り売り（7切れ売れて1切れ廃棄）、利益13,000円以上 → 最少のx
  const made = 10, sold = 7
  const profit = (x: number) => CK_WHOLE * (made - x) + CK_PIECE * sold * x - CK_COST * made
  const x = findInt(made, (k) => profit(k) >= 13000)
  for (let k = x; k <= made; k++) if (profit(k) < 13000) throw new Error('hg-sonneki-123: 単調でない')
  v.num('hg-sonneki-123', x)
}
{ // hg-sonneki-124: 定価24,000円、A店35%引き、B店は2割引からさらに2割引 → B店が何円安い
  const list = 24000
  const a = list * (1 - 0.35), b = list * (1 - 0.2) * (1 - 0.2)
  if (!(b < a)) throw new Error('hg-sonneki-124: B店のほうが安くない')
  v.num('hg-sonneki-124', a - b)
}
{ // hg-sonneki-125: 80g・160円が、値段そのままで25%増量 → 1gあたり何%安い
  const g = 80, price = 160
  const before = price / g, after = price / (g * (1 + 0.25))
  v.text('hg-sonneki-125', `${Math.round(((before - after) / before) * 1000) / 10}%`)
}
{ // hg-sonneki-126: 売価の25%が利益、売価2,700円 → 原価
  v.num('hg-sonneki-126', 2700 * (1 - 0.25))
}
{ // hg-sonneki-127: 原価の2割増しの定価、仕入れ値2割減・定価1割下げ → 利益は新しい仕入れ値の何%
  const cost = 1, list = cost * (1 + 0.2), newCost = cost * (1 - 0.2), newList = list * (1 - 0.1)
  v.text('hg-sonneki-127', `${Math.round(((newList - newCost) / newCost) * 1000) / 10}%`)
}
{ // hg-sonneki-128: 焼きそば400円（原価150円）・フランクフルト300円（原価100円）、合わせて300個、売上102,000円 → 利益
  const total = 300, sales = 102000
  const y = findInt(total, (k) => 400 * k + 300 * (total - k) === sales)
  v.num('hg-sonneki-128', sales - (150 * y + 100 * (total - y)))
}
{ // hg-sonneki-129: 同じ割合で2回値下げして64% → 1回の値下げ率（1%刻みで総当たり）
  const hits: number[] = []
  for (let r = 1; r < 100; r++) if (Math.abs((1 - r / 100) ** 2 - 0.64) < 1e-9) hits.push(r)
  if (hits.length !== 1) throw new Error('hg-sonneki-129: 解が1つでない')
  v.text('hg-sonneki-129', `${hits[0]}%`)
}
{ // hg-sonneki-130: 250個作り廃棄あり・原価60円、180円で200個 か 150円で250個 → どちらが何円多い
  const made = 250, cost = 60
  const a = 180 * 200 - cost * made, b = 150 * 250 - cost * made
  const label = a > b ? `180円で売るほうが${(a - b).toLocaleString('en-US')}円多い` : `150円で売るほうが${(b - a).toLocaleString('en-US')}円多い`
  v.text('hg-sonneki-130', label)
}
{ // hg-sonneki-131: 原価の6割がそば粉、原価の5割増しの値段、そば粉25%値上がり → 利益は何%減
  const cost = 1, price = cost * 1.5, soba = cost * 0.6, other = cost - soba
  const before = price - cost, after = price - (soba * 1.25 + other)
  v.text('hg-sonneki-131', `${Math.round(((before - after) / before) * 1000) / 10}%`)
}
{ // hg-sonneki-132: 値段を1割上げると利益が1.5倍 → 値上げ前の利益は原価の何%（0.1%刻みで総当たり）
  const hits: number[] = []
  for (let k = 1; k <= 2000; k++) {
    const r = k / 1000
    const before = (1 + r) - 1, after = (1 + r) * 1.1 - 1
    if (Math.abs(after - before * 1.5) < 1e-9) hits.push(k / 10)
  }
  if (hits.length !== 1) throw new Error('hg-sonneki-132: 解が1つでない')
  v.text('hg-sonneki-132', `${hits[0]}%`)
}

// 組問 sonneki-r4-2: 定期便 1箱4,000円・初回1,000円・原価1,600円・送料500円（会社負担）
const TK_PRICE = 4000, TK_FIRST = 1000, TK_COST = 1600, TK_SHIP = 500
const tkTotal = (n: number) => (TK_FIRST - TK_COST - TK_SHIP) + (TK_PRICE - TK_COST - TK_SHIP) * (n - 1)
{ // hg-sonneki-133: 2回目以降の1回の利益
  v.num('hg-sonneki-133', TK_PRICE - TK_COST - TK_SHIP)
}
{ // hg-sonneki-134: 初回から6回受け取って解約 → 利益の合計
  v.num('hg-sonneki-134', tkTotal(6))
}
{ // hg-sonneki-135: 広告費5,000円を含めて利益0円以上 → 少なくとも何回目まで
  const ad = 5000
  const n = findInt(100, (k) => k >= 1 && tkTotal(k) - ad >= 0)
  v.text('hg-sonneki-135', `${n}回目`)
}
{ // hg-sonneki-136: 原価1,500円に4割の利益で税抜き定価、10%の消費税 → 税込み価格
  v.num('hg-sonneki-136', 1500 * (1 + 0.4) * (1 + 0.1))
}
{ // hg-sonneki-137: 2,000円を15%値上げし、値上げ後の1割引 → 値上げ前より何%高い
  const before = 2000, sale = before * (1 + 0.15) * (1 - 0.1)
  v.text('hg-sonneki-137', `${Math.round(((sale - before) / before) * 1000) / 10}%`)
}
{ // hg-sonneki-138: 型代60,000円＋1個300円、1個あたり500円以下 → 最少の個数
  v.num('hg-sonneki-138', findInt(100000, (n) => n > 0 && (60000 + 300 * n) / n <= 500))
}
{ // hg-sonneki-139: 80足のうち50足は定価、30足は2割引 → 全部定価より何%少ない
  const list = 100, all = list * 80, real = list * 50 + list * (1 - 0.2) * 30
  v.text('hg-sonneki-139', `${Math.round(((all - real) / all) * 1000) / 10}%`)
}
{ // hg-sonneki-140: 税込み価格が原価の1.32倍、消費税10% → 利益は原価の何%
  const cost = 1, net = (cost * 1.32) / (1 + 0.1)
  v.text('hg-sonneki-140', `${Math.round(((net - cost) / cost) * 1000) / 10}%`)
}
{ // hg-sonneki-141: プリンター原価12,000円を10,000円、インク原価800円を2,000円、利益4,500円以上 → 最少のインクの数
  const profit = (n: number) => (10000 - 12000) + (2000 - 800) * n
  v.num('hg-sonneki-141', findInt(1000, (n) => profit(n) >= 4500))
}
{ // hg-sonneki-142: 原価の5割増しの定価、40個は定価・20個は2割引、利益25,200円 → 原価
  const c = findInt(100000, (x) => {
    const list = x * 1.5
    return Math.abs(list * 40 + list * (1 - 0.2) * 20 - x * 60 - 25200) < 1e-6
  })
  v.num('hg-sonneki-142', c)
}
{ // hg-sonneki-143: A 家賃30万・粗利40%、B 家賃18万・粗利35% → A のほうが多くなる売上の境目（万円）
  const a = (s: number) => 0.4 * s - 30, b = (s: number) => 0.35 * s - 18
  // 0.1万円刻みで、A が B を上回り続ける最初の売上を探し、その直前の境目を求める
  let edge = -1
  for (let k = 0; k <= 100000; k++) {
    const s = k / 10
    if (a(s) > b(s) + 1e-9) { edge = (k - 1) / 10; break }
  }
  if (!(Math.abs(a(edge) - b(edge)) < 1e-9)) throw new Error('hg-sonneki-143: 境目で利益が同じにならない')
  v.num('hg-sonneki-143', edge)
}
{ // hg-sonneki-144: 原価5,000円・定価10,000円、毎回そのときの値段の2割引 → 原価を下回らない最後の回
  const cost = 5000
  let price = 10000, last = 0
  for (let k = 1; k <= 20; k++) {
    price *= 0.8
    if (price >= cost) last = k
    else break
  }
  v.text('hg-sonneki-144', `${last}回目`)
}

// 組問 sonneki-r4-3: 茶葉の量り売り 煎茶 100gあたり仕入れ600円・売値900円、玉露 100gあたり仕入れ1,500円・売値2,100円
const TE_SC = 600, TE_SP = 900, TE_GC = 1500, TE_GP = 2100
{ // hg-sonneki-145: 煎茶300g・玉露200g → 利益
  v.num('hg-sonneki-145', (TE_SP - TE_SC) * (300 / 100) + (TE_GP - TE_GC) * (200 / 100))
}
{ // hg-sonneki-146: 合わせて1.5kg・利益6,600円 → 玉露は何g（100g単位で総当たり）
  const units = 1500 / 100
  const hits: number[] = []
  for (let g = 0; g <= units; g++) if ((TE_SP - TE_SC) * (units - g) + (TE_GP - TE_GC) * g === 6600) hits.push(g)
  if (hits.length !== 1) throw new Error('hg-sonneki-146: 解が1つでない')
  v.match('hg-sonneki-146', (c) => c === `${(hits[0] * 100).toLocaleString('en-US')}g`, `${hits[0] * 100}g`)
}
{ // hg-sonneki-147: 煎茶200g＋玉露100g、別々に買うより1割安い値段、利益は箱代を含めた原価の2割以上 → 箱代の上限
  const price = (TE_SP * 2 + TE_GP) * (1 - 0.1), tea = TE_SC * 2 + TE_GC
  let maxBox = -1
  for (let x = 0; x <= 5000; x++) if (price - (tea + x) >= 0.2 * (tea + x) - 1e-9) maxBox = x
  v.num('hg-sonneki-147', maxBox)
}
{ // hg-sonneki-148: 1箱50個30,000円＋送料2,000円、1個あたりの原価の5割の利益 → 定価
  v.num('hg-sonneki-148', ((30000 + 2000) / 50) * (1 + 0.5))
}
{ // hg-sonneki-149: 原価120＋30＋150円、6割の利益の定価の1割引で200個 → 利益
  const cost = 120 + 30 + 150, sell = cost * (1 + 0.6) * (1 - 0.1)
  v.num('hg-sonneki-149', (sell - cost) * 200)
}
{ // hg-sonneki-150: 3,000円×40枚、30枚は5,000円・8枚は3割引・2枚は処分 → 利益
  v.num('hg-sonneki-150', 5000 * 30 + 5000 * (1 - 0.3) * 8 - 3000 * 40)
}
{ // hg-sonneki-151: 120円×60玉、40玉は200円、20玉は半分に切って1切れ110円 → 利益
  v.num('hg-sonneki-151', 200 * 40 + 110 * (20 * 2) - 120 * 60)
}
{ // hg-sonneki-152: 定価＝もとの原価×1.2＝新しい原価×1.5 → 仕入れ値は何%下がった
  const oldCost = 1, list = oldCost * 1.2, newCost = list / 1.5
  v.text('hg-sonneki-152', `${Math.round(((oldCost - newCost) / oldCost) * 1000) / 10}%`)
}
{ // hg-sonneki-153: 利益が値段の25%、原価が180円上がる → 割合を保つ値段の上げ幅（原価を総当たりして一定か確かめる）
  const rises = new Set<number>()
  for (let c = 300; c <= 1500; c += 30) rises.add(Math.round(((c + 180) / (1 - 0.25) - c / (1 - 0.25)) * 1e6) / 1e6)
  if (rises.size !== 1) throw new Error('hg-sonneki-153: 上げ幅が原価によって変わる')
  v.num('hg-sonneki-153', [...rises][0])
}
{ // hg-sonneki-154: 定価＝原価×1.5、2割引の利益は3割引の利益の何倍
  const cost = 1, list = cost * 1.5
  const r = (list * 0.8 - cost) / (list * 0.7 - cost)
  v.text('hg-sonneki-154', `${Math.round(r * 100) / 100}倍`)
}
{ // hg-sonneki-155: 売値4,200円、仕入れ20ドル → 利益が売値の2割を下回る為替レートの境目（1円刻み）
  const price = 4200, usd = 20
  const below = (r: number) => price - usd * r < price * 0.2 - 1e-9
  const first = findInt(1000, (r) => below(r))
  if (Math.abs(price - usd * (first - 1) - price * 0.2) > 1e-9) throw new Error('hg-sonneki-155: 境目でちょうど2割にならない')
  v.num('hg-sonneki-155', first - 1)
}
{ // hg-sonneki-156: 2,000円を2割値上げ、さらに25%値上げ → はじめから何%上がった
  const start = 2000, end = start * (1 + 0.2) * (1 + 0.25)
  v.text('hg-sonneki-156', `${Math.round(((end - start) / start) * 1000) / 10}%`)
}

// 組問 sonneki-r4-4: 着物レンタル 買い入れ60,000円・1回5,000円・クリーニング代1回1,000円
const KM_BUY = 60000, KM_FEE = 5000, KM_CLEAN = 1000
const kmProfit = (n: number) => (KM_FEE - KM_CLEAN) * n - KM_BUY
{ // hg-sonneki-157: 利益0円以上になる最少の回数
  v.text('hg-sonneki-157', `${findInt(1000, (n) => kmProfit(n) >= 0)}回`)
}
{ // hg-sonneki-158: 20回で処分 → 利益は費用の合計の何%
  const n = 20, cost = KM_BUY + KM_CLEAN * n
  v.text('hg-sonneki-158', `${Math.round((kmProfit(n) / cost) * 1000) / 10}%`)
}
{ // hg-sonneki-159: 問屋から1回2,000円で借りる（クリーニング代は問屋もち）より買い入れが多くなる最少の回数
  const rent = (n: number) => (KM_FEE - 2000) * n
  const n = findInt(1000, (k) => kmProfit(k) > rent(k))
  for (let k = n; k < n + 500; k++) if (!(kmProfit(k) > rent(k))) throw new Error('hg-sonneki-159: 単調でない')
  v.text('hg-sonneki-159', `${n}回`)
}
{ // hg-sonneki-160: 原価2,800円・3割5分の利益、3冊 → 利益
  v.num('hg-sonneki-160', 2800 * 0.35 * 3)
}
{ // hg-sonneki-161: 300円×400セット、300セットは600円・100セットは3割引 → 利益
  v.num('hg-sonneki-161', 600 * 300 + 600 * (1 - 0.3) * 100 - 300 * 400)
}
{ // hg-sonneki-162: 仕入れ1,300円・売価2,400円・手数料5%・梱包80円・運営費45,000円、利益60,000円以上 → 最少の個数
  const per = 2400 - 1300 - 2400 * 0.05 - 80
  v.num('hg-sonneki-162', findInt(100000, (n) => per * n - 45000 >= 60000))
}
{ // hg-sonneki-163: ばら50円・6個袋270円（袋代10円）、原価30円、360個で売上16,800円 → 利益
  const total = 360, sales = 16800
  const hits: number[] = []
  for (let b = 0; b * 6 <= total; b++) if (50 * (total - 6 * b) + 270 * b === sales) hits.push(b)
  if (hits.length !== 1) throw new Error('hg-sonneki-163: 袋の数が1つに決まらない')
  v.num('hg-sonneki-163', sales - 30 * total - 10 * hits[0])
}
{ // hg-sonneki-164: 平日200円・土曜160円で30個多く売れて売上同じ、原価80円 → 土曜の利益は平日と比べて
  const x = findInt(10000, (k) => k > 0 && 200 * k === 160 * (k + 30))
  const weekday = 200 * x - 80 * x, sat = 160 * (x + 30) - 80 * (x + 30)
  const d = sat - weekday
  const label = d === 0 ? '同じ' : d > 0 ? `${d.toLocaleString('en-US')}円多い` : `${(-d).toLocaleString('en-US')}円少ない`
  v.text('hg-sonneki-164', label)
}
{ // hg-sonneki-165: 400円で仕入れ600円で売る、100袋以上ならすべて1割引、120袋 → 利益
  const n = 120, unit = n >= 100 ? 400 * (1 - 0.1) : 400
  v.num('hg-sonneki-165', (600 - unit) * n)
}
{ // hg-sonneki-166: 仕入れ2,400円＋修理600円、4,500円で売る → 利益は費用の何%
  const cost = 2400 + 600
  v.text('hg-sonneki-166', `${Math.round(((4500 - cost) / cost) * 1000) / 10}%`)
}
{ // hg-sonneki-167: 100個焼き原価75円・1日2,100円・80個売れる、利益10,000円以上 → 最低の値段
  v.num('hg-sonneki-167', findInt(10000, (p) => p * 80 - (75 * 100 + 2100) >= 10000))
}
{ // hg-sonneki-168: 1割は売れない、売れる分の2/3は定価・1/3は半額、利益は仕入れ総額の2割 → 定価は原価の何%増し（0.1%刻み）
  const hits: number[] = []
  for (let k = 1000; k <= 3000; k++) {
    const list = k / 1000
    const good = 1 * (1 - 0.1)
    const sales = good * (2 / 3) * list + good * (1 / 3) * list * 0.5
    if (Math.abs(sales - 1 * 1.2) < 1e-9) hits.push(Math.round((list - 1) * 1000) / 10)
  }
  if (hits.length !== 1) throw new Error('hg-sonneki-168: 解が1つでない')
  v.text('hg-sonneki-168', `${hits[0]}%増し`)
}

// ---- 第5回（hg-sonneki-169〜216） ----
/** 金額を「1,234」の形にする */
const yen5 = (n: number) => Math.round(n).toLocaleString('en-US')

// 組問 sonneki-r5-1: 卵 10個入り1パック320円、卵1個の原価20円、パック代1パック10円
const EG_PRICE = 320, EG_PER = 10, EG_COST = 20, EG_PACK = 10
const EG_PACK_COST = EG_COST * EG_PER + EG_PACK
{ // hg-sonneki-169: 1パックが320円で売れたときの利益
  v.num('hg-sonneki-169', EG_PRICE - EG_PACK_COST)
}
{ // hg-sonneki-170: 800個のうち5%はひび（1個10円で引き取り）、残りをパックにしてすべて売れた → 利益
  const eggs = 800, cracked = eggs * 0.05, takeBack = 10
  const packs = (eggs - cracked) / EG_PER
  if (!Number.isInteger(packs)) throw new Error('hg-sonneki-170: パックの数が整数でない')
  v.num('hg-sonneki-170', EG_PRICE * packs + takeBack * cracked - EG_COST * eggs - EG_PACK * packs)
}
{ // hg-sonneki-171: 90パック、売れ残りは1パック200円で引き取り、利益8,000円以上 → 320円で売る最少のパック数
  const packs = 90, takeBack = 200, goal = 8000
  const profit = (n: number) => EG_PRICE * n + takeBack * (packs - n) - EG_PACK_COST * packs
  const n = findInt(packs, (k) => profit(k) >= goal)
  for (let k = n; k <= packs; k++) if (profit(k) < goal) throw new Error('hg-sonneki-171: 単調でない')
  v.num('hg-sonneki-171', n)
}
{ // hg-sonneki-172: 800円で買い取り2,000円で売る → 利益は買い取り価格の何%
  const buy = 800, sell = 2000
  v.num('hg-sonneki-172', ((sell - buy) / buy) * 100)
}
{ // hg-sonneki-173: 税抜き8,500円、A：2割引→消費税10%、B：消費税10%→2割引 → 支払額の比較
  const base = 8500
  const a = Math.round(base * (1 - 0.2) * (1 + 0.1)), b = Math.round(base * (1 + 0.1) * (1 - 0.2))
  const label = a === b ? `どちらも${yen5(a)}円で同じ` : `${a < b ? 'A' : 'B'}のほうが${yen5(Math.abs(a - b))}円安い`
  v.text('hg-sonneki-173', label)
}
{ // hg-sonneki-174: 100gあたりの値段は原価の1.5倍、250gで1,800円 → 100gあたりの原価
  const grams = 250, price = 1800, mult = 1.5
  v.num('hg-sonneki-174', price / (grams / 100) / mult)
}
{ // hg-sonneki-175: たこ焼き480個、8個入り500円 か 6個入り400円、1個25円・舟1舟10円 → どちらが何円多い
  const total = 480, cost = 25, boat = 10
  const profit = (per: number, price: number) => {
    const boats = total / per
    if (!Number.isInteger(boats)) throw new Error('hg-sonneki-175: 舟の数が整数でない')
    return price * boats - cost * total - boat * boats
  }
  const p8 = profit(8, 500), p6 = profit(6, 400)
  if (p8 === p6) throw new Error('hg-sonneki-175: 同じ')
  v.text('hg-sonneki-175', `${p8 > p6 ? '8個入り' : '6個入り'}のほうが${yen5(Math.abs(p8 - p6))}円多い`)
}
{ // hg-sonneki-176: 宅配サービスのかつ丼 売価1,200円・手数料30%・原価300円 → 手数料40%で同じ利益になる売価
  const price = 1200, mat = 300
  const now = price * (1 - 0.3) - mat
  const x = (now + mat) / (1 - 0.4)
  if (Math.abs(x * (1 - 0.4) - mat - now) > 1e-9) throw new Error('hg-sonneki-176: 利益が同じでない')
  v.num('hg-sonneki-176', x)
}
{ // hg-sonneki-177: 福袋 中身の定価合計は福袋の2倍、仕入れ値は定価の4割 → 利益は仕入れ値の合計の何%
  const bag = 1, list = bag * 2, cost = list * 0.4
  v.num('hg-sonneki-177', ((bag - cost) / cost) * 100)
}
{ // hg-sonneki-178: カプセルトイ 1回300円×100個、中身90円×80・150円×15・480円×5、場所代は売上の15% → 利益
  const sales = 300 * 100
  const cost = 90 * 80 + 150 * 15 + 480 * 5
  if (80 + 15 + 5 !== 100) throw new Error('hg-sonneki-178: 個数の合計が100でない')
  v.num('hg-sonneki-178', sales - sales * 0.15 - cost)
}
{ // hg-sonneki-179: 直売所（200円・手数料は売れた分の20%・袋代8円は全袋）とスーパー（120円で全部）→ 境目の売れる割合
  const direct = (r: number) => 200 * r * (1 - 0.2) - 8
  const superMarket = 120
  // 1%刻みで、直売所のほうが多くなる最小の割合を探し、その1つ手前で同じになることを確かめる
  let edge = -1
  for (let p = 0; p <= 100; p++) if (direct(p / 100) > superMarket + 1e-9) { edge = p; break }
  if (edge < 1 || Math.abs(direct((edge - 1) / 100) - superMarket) > 1e-9) throw new Error('hg-sonneki-179: 境目がちょうど同じにならない')
  v.num('hg-sonneki-179', edge - 1)
}
{ // hg-sonneki-180: 6,000円・仕入れ2,400円・送料600円、100着中10着返品（返金・戻り送料600円・1,000円で引き取り）→ 返品なしより何円少ない
  const price = 6000, cost = 2400, ship = 600, resale = 1000, sent = 100, back = 10
  const none = price * sent - cost * sent - ship * sent
  const real = price * (sent - back) + resale * back - cost * sent - ship * (sent + back)
  v.num('hg-sonneki-180', none - real)
}

// 組問 sonneki-r5-2: ランチビュッフェ 大人3,600円（原価1,200円）・小学生1,800円（原価700円）、人件費など1日60,000円
const BF_A = 3600, BF_AC = 1200, BF_K = 1800, BF_KC = 700, BF_FIX = 60000
const bfProfit = (adults: number, kids: number, adultPrice = BF_A, kidPrice = BF_K) =>
  (adultPrice - BF_AC) * adults + (kidPrice - BF_KC) * kids - BF_FIX
const changeLabel = (d: number) => (d === 0 ? '変わらない' : `${yen5(Math.abs(d))}円${d > 0 ? '増える' : '減る'}`)
{ // hg-sonneki-181: 大人40人・小学生10人の日の利益
  v.num('hg-sonneki-181', bfProfit(40, 10))
}
{ // hg-sonneki-182: 小学生無料 → 大人48人・小学生30人。大人40人・小学生10人の日と比べて
  v.text('hg-sonneki-182', changeLabel(bfProfit(48, 30, BF_A, 0) - bfProfit(40, 10)))
}
{ // hg-sonneki-183: 平日は大人だけ30人。料金3,000円で利益が下げる前より多くなる最少の人数
  const before = bfProfit(30, 0)
  const n = findInt(1000, (k) => bfProfit(k, 0, 3000) > before)
  if (bfProfit(n - 1, 0, 3000) !== before) throw new Error('hg-sonneki-183: 1人少ないときに同じにならない')
  v.num('hg-sonneki-183', n)
}
{ // hg-sonneki-184: 8,000円、カードは手数料3%、現金は2%引き → 手元に残るお金の差
  const price = 8000
  const cash = price * (1 - 0.02), card = price * (1 - 0.03)
  const d = Math.round(cash - card)
  v.text('hg-sonneki-184', d === 0 ? 'どちらも同じ' : `${d > 0 ? '現金払い' : 'カード払い'}のほうが${yen5(Math.abs(d))}円多い`)
}
{ // hg-sonneki-185: 定価12,000円 → 4割引 → 25%引き → 会員5%引き
  v.num('hg-sonneki-185', 12000 * (1 - 0.4) * (1 - 0.25) * (1 - 0.05))
}
{ // hg-sonneki-186: いちご大福4個（120円）・みかん大福2個（150円）・箱代50円、1箱1,500円 → 利益
  v.num('hg-sonneki-186', 1500 - (120 * 4 + 150 * 2 + 50))
}
{ // hg-sonneki-187: 180円×300個（原価60円）・人件費12,000円 → 200円×1割減・人件費14,400円
  const now = (180 - 60) * 300 - 12000
  const after = (200 - 60) * (300 * (1 - 0.1)) - 14400
  v.text('hg-sonneki-187', changeLabel(Math.round(after - now)))
}
{ // hg-sonneki-188: 10,000円で20%のポイント → ポイントで2,000円の品物 → 値段の合計に対して何%引き
  const first = 10000, points = first * 0.2, second = 2000
  if (points !== second) throw new Error('hg-sonneki-188: ポイントで2つ目がちょうど買えない')
  const pct = ((first + second - first) / (first + second)) * 100
  v.text('hg-sonneki-188', Number.isInteger(pct) ? `${pct}%引き` : `約${Math.round(pct)}%引き`)
}
{ // hg-sonneki-189: 原価1,800円、定価の2割引で売ると値引き額と利益が等しい → 定価（1円刻みで総当たり）
  const cost = 1800
  const hits: number[] = []
  for (let p = cost; p <= 20000; p++) if (Math.abs(p * 0.2 - (p * 0.8 - cost)) < 1e-9) hits.push(p)
  if (hits.length !== 1) throw new Error('hg-sonneki-189: 解が1つでない')
  v.num('hg-sonneki-189', hits[0])
}
{ // hg-sonneki-190: 80個焼き、8個は試食、60個は240円、残りは100円、原価90円 → 利益
  const made = 80, sample = 8, full = 60
  const rest = made - sample - full
  v.num('hg-sonneki-190', 240 * full + 100 * rest - 90 * made)
}
{ // hg-sonneki-191: 原価の5割増しの定価、残りは定価の半額、利益を仕入れ総額の2割以上 → 定価で売る割合（1%刻み）
  // 仕入れ100個・1個100円として整数で計算する
  const n = 100, cost = 100, list = cost * 1.5, half = list / 2
  const p = findInt(n, (k) => list * k + half * (n - k) >= cost * n * 1.2)
  v.num('hg-sonneki-191', (p / n) * 100)
}
{ // hg-sonneki-192: 3,500円・食材費1,500円・準備費34,000円・スタッフは客20人ごとに1人（日当10,000円）→ 損をしない最少人数
  const profit = (n: number) => (3500 - 1500) * n - 34000 - 10000 * Math.ceil(n / 20)
  const n = findInt(60, (k) => k >= 1 && profit(k) >= 0)
  for (let k = n; k <= 60; k++) if (profit(k) < 0) throw new Error('hg-sonneki-192: それより多い人数で損をする')
  v.num('hg-sonneki-192', n)
}

// 組問 sonneki-r5-3: 燻製工房 生のサーモン1kgあたり2,400円、燻製にすると重さが2割減る
const SM_PER_KG = 2400, SM_KEEP = 1 - 0.2
/** 燻製100gあたりの原価（生のサーモンの仕入れ値） */
const SM_COST100 = (100 / SM_KEEP) * (SM_PER_KG / 1000)
{ // hg-sonneki-193: 100gあたり420円で売る → 100gあたりの利益
  v.num('hg-sonneki-193', 420 - SM_COST100)
}
{ // hg-sonneki-194: 利益を売価の5割にする売価（100gあたり）
  const price = SM_COST100 / (1 - 0.5)
  if (Math.abs((price - SM_COST100) / price - 0.5) > 1e-9) throw new Error('hg-sonneki-194: 利益が売価の5割でない')
  v.num('hg-sonneki-194', price)
}
{ // hg-sonneki-195: 100gあたり600円、月の費用180,000円、利益100,000円以上 → 最少の仕入れ量（kg、整数）
  const profit = (kg: number) => kg * 1000 * SM_KEEP / 100 * 600 - SM_PER_KG * kg - 180000
  const kg = findInt(1000, (k) => profit(k) >= 100000)
  v.num('hg-sonneki-195', kg)
}
{ // hg-sonneki-196: 入浴料480円→540円、費用300円 → 1人あたりの利益の増加率（約◯%）
  const before = 480 - 300, after = 540 - 300
  const pct = ((after - before) / before) * 100
  v.text('hg-sonneki-196', Number.isInteger(pct) ? `${pct}%` : `約${Math.round(pct)}%`)
}
{ // hg-sonneki-197: 定価1,500円 → 3割引 → その半額
  v.num('hg-sonneki-197', 1500 * (1 - 0.3) * 0.5)
}
{ // hg-sonneki-198: 20着4,000円、15着600円・5着100円 → 利益
  v.num('hg-sonneki-198', 600 * 15 + 100 * (20 - 15) - 4000)
}
{ // hg-sonneki-199: 仕入れ2,000円・定価2,500円、3割は400円引き、2割は1割引、残りは定価 → 平均の利益は仕入れ値の何%
  const cost = 2000, list = 2500
  const avg = 0.3 * (list - 400) + 0.2 * list * 0.9 + 0.5 * list
  const pct = Math.round(((avg - cost) / cost) * 1000) / 10
  v.text('hg-sonneki-199', `${pct}%`)
}
{ // hg-sonneki-200: 仕入れ値1,140円、利益が売価の2割以上、10円単位 → 最も安い売価（10円刻みで総当たり）
  const cost = 1140
  let best = -1
  for (let x = 10; x <= 10000; x += 10) if (x - cost >= x * 0.2 - 1e-9) { best = x; break }
  v.num('hg-sonneki-200', best)
}
{ // hg-sonneki-201: S350円（原価70）・M420円（100）・L520円（130）、200杯を2:5:3 → 利益
  const total = 200, ratio = [2, 5, 3], unit = [350 - 70, 420 - 100, 520 - 130]
  const sum = ratio.reduce((s, r) => s + r, 0)
  const cups = ratio.map((r) => (total * r) / sum)
  if (!cups.every(Number.isInteger)) throw new Error('hg-sonneki-201: 杯数が整数でない')
  v.num('hg-sonneki-201', cups.reduce((s, c, i) => s + c * unit[i], 0))
}
{ // hg-sonneki-202: A 15%引き・B 3,000円引き・C 5%引き後1,500円引き → Aが最も安くなるのは定価が何円より高いとき（1円刻み）
  const a = (x: number) => x * 0.85, b = (x: number) => x - 3000, c = (x: number) => x * 0.95 - 1500
  const best = (x: number) => a(x) < b(x) - 1e-9 && a(x) < c(x) - 1e-9
  let edge = -1
  for (let x = 1; x <= 100000; x++) if (best(x)) { edge = x; break }
  for (let x = edge; x <= 100000; x += 97) if (!best(x)) throw new Error('hg-sonneki-202: 境目より高いのにAが最も安くない')
  // 境目の定価（ちょうどの金額ではAは最も安くない）
  v.num('hg-sonneki-202', edge - 1)
}
{ // hg-sonneki-203: 定価は原価の1.6倍、「n枚買うと1枚無料」で利益を原価の合計の25%以上 → 最小のn
  const n = findInt(100, (k) => k >= 1 && 1.6 * k >= 1.25 * (k + 1) - 1e-9)
  v.text('hg-sonneki-203', `${n}枚`)
}
{ // hg-sonneki-204: チラシ4,000枚×10円、クーポン50円引き、250円・費用90円、もとからの300枚＋新しい420枚
  const none = (250 - 90) * 300
  const flyer = (250 - 50 - 90) * (300 + 420) - 10 * 4000
  const d = flyer - none
  v.text('hg-sonneki-204', `${yen5(Math.abs(d))}円${d > 0 ? '増えた' : '減った'}`)
}

// 組問 sonneki-r5-4: 野球場の生ビール 1杯800円・原価260円、売り子の固定給3,000円＋歩合給（売価の15%）
const ST_PRICE = 800, ST_COST = 260, ST_FIX = 3000, ST_RATE = 0.15
const ST_KEEP = ST_PRICE - ST_COST - ST_PRICE * ST_RATE
{ // hg-sonneki-205: 1杯ごとに球場に残る金額
  v.num('hg-sonneki-205', ST_KEEP)
}
{ // hg-sonneki-206: 球場に残る金額の合計を25,000円以上にする最少の杯数
  const n = findInt(1000, (k) => ST_KEEP * k - ST_FIX >= 25000)
  v.num('hg-sonneki-206', n)
}
{ // hg-sonneki-207: 新しいしくみ（固定給なし・歩合20%）より今のしくみの給料が少なくなる最少の杯数
  const now = (n: number) => ST_FIX + ST_PRICE * ST_RATE * n
  const next = (n: number) => ST_PRICE * 0.2 * n
  const n = findInt(1000, (k) => now(k) < next(k) - 1e-9)
  if (Math.abs(now(n - 1) - next(n - 1)) > 1e-9) throw new Error('hg-sonneki-207: 1杯少ないときに同じにならない')
  v.num('hg-sonneki-207', n)
}
{ // hg-sonneki-208: 定価8,000円、2割引→会員15%引き、ただし値引きは合わせて定価の3割引まで
  const list = 8000
  const raw = list * (1 - 0.2) * (1 - 0.15)
  v.num('hg-sonneki-208', Math.max(raw, list * (1 - 0.3)))
}
{ // hg-sonneki-209: 名刺 100枚1,500円・500枚4,500円 → 1枚あたり何%安い
  const a = 1500 / 100, b = 4500 / 500
  v.num('hg-sonneki-209', ((a - b) / a) * 100)
}
{ // hg-sonneki-210: おせち40個（原価9,000円・定価15,000円）、予約の12個は定価の1割引、残りの28個は定価 → 利益
  const made = 40, cost = 9000, list = 15000, reserved = 12
  const rest = made - reserved
  v.num('hg-sonneki-210', list * (1 - 0.1) * reserved + list * rest - cost * made)
}
{ // hg-sonneki-211: うどん400円（原価120）×150杯、天ぷら150円（原価60）：6割が1個・残りの1/4が2個
  const guests = 150
  const one = guests * 0.6, two = (guests - one) / 4
  if (!Number.isInteger(one) || !Number.isInteger(two)) throw new Error('hg-sonneki-211: 人数が整数でない')
  const tempura = one + two * 2
  v.num('hg-sonneki-211', (400 - 120) * guests + (150 - 60) * tempura)
}
{ // hg-sonneki-212: 仕入れ値1,900円、客の半分が1割引、平均の利益を仕入れ値の2割 → 定価（1円刻みで総当たり）
  const cost = 1900
  const hits: number[] = []
  for (let p = cost; p <= 10000; p++) if (Math.abs((p + p * 0.9) / 2 - cost * 1.2) < 1e-9) hits.push(p)
  if (hits.length !== 1) throw new Error('hg-sonneki-212: 解が1つでない')
  v.num('hg-sonneki-212', hits[0])
}
{ // hg-sonneki-213: 原価の25%の利益を見込んだ定価、見込んだ利益の4割を値引き → 定価の何%
  const cost = 1, list = cost * 1.25
  v.num('hg-sonneki-213', (((list - cost) * 0.4) / list) * 100)
}
{ // hg-sonneki-214: 定価は原価の1.5倍、2割引・原価5%減 → 利益の合計が上回るのは売れる数が何倍を超えるとき
  const before = 1.5 - 1, after = 1.5 * 0.8 - 1 * 0.95
  const k = before / after
  // 境目の倍率ちょうどで同じ、少し超えると多くなる
  if (!(after * (k + 0.01) > before && Math.abs(after * k - before) < 1e-9)) throw new Error('hg-sonneki-214: 境目が正しくない')
  v.text('hg-sonneki-214', Number.isInteger(Math.round(k * 1e9) / 1e9) ? `${Math.round(k)}倍` : `約${Math.round(k * 10) / 10}倍`)
}
{ // hg-sonneki-215: 300円・原価120円・売れ残り廃棄、200個 か 250個（売れる数は200個以上）→ 250個のほうが多くなる最少の売れる数
  const profit = (made: number, demand: number) => 300 * Math.min(made, demand) - 120 * made
  let s = -1
  for (let d = 200; d <= 250; d++) if (profit(250, d) > profit(200, d)) { s = d; break }
  for (let d = s; d <= 250; d++) if (!(profit(250, d) > profit(200, d))) throw new Error('hg-sonneki-215: 単調でない')
  v.num('hg-sonneki-215', s)
}
{ // hg-sonneki-216: 税込み2,376円（店内10%・持ち帰り8%）、原価900円、持ち帰りだけ箱代50円、店内600・持ち帰り400 → 店内300・持ち帰り700
  const inside = 2376 / 1.1 - 900, out = 2376 / 1.08 - 900 - 50
  const month = (a: number, b: number) => inside * a + out * b
  const d = Math.round(month(300, 700) - month(600, 400))
  v.text('hg-sonneki-216', d === 0 ? '変わらなかった' : `${yen5(Math.abs(d))}円${d > 0 ? '増えた' : '減った'}`)
}

v.done()
