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

v.done()
