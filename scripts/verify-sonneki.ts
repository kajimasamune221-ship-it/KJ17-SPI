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
{ // hg-sonneki-086: 定価12,500円の2割引から、さらに半額
  v.num('hg-sonneki-086', 12500 * (1 - 0.2) * 0.5)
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
{ // hg-sonneki-094: すべて定価で売れるとき、損をしない（利益0円以上）最小の部数
  v.num('hg-sonneki-094', findInt(10000, (n) => clProfit(n, CL_LIST * n) >= 0))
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
{ // hg-sonneki-098: 定価4,000円の2割引から、さらに1割5分引き
  v.num('hg-sonneki-098', 4000 * (1 - 0.2) * (1 - 0.15))
}
{ // hg-sonneki-099: 原価48,000円、25%の利益の定価から値引きして原価の1割の利益 → 定価の何%引き
  const cost = 48000, list = cost * (1 + 0.25), sell = cost * (1 + 0.1)
  v.text('hg-sonneki-099', `${Math.round(((list - sell) / list) * 1000) / 10}%引き`)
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
{ // hg-sonneki-103: 毛糸（3割）の利益9,000円、布地（5割）の利益9,000円 → 売上の合計
  const yarnCost = 9000 / 0.3, clothCost = 9000 / 0.5
  v.num('hg-sonneki-103', yarnCost * (1 + 0.3) + clothCost * (1 + 0.5))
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
  v.num('hg-sonneki-105', findInt(10000, (p) => (p - 240) * 120 >= before))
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

v.done()
