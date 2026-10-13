import { verify, parseNumber, permutations } from './verify-lib.ts'
const v = verify('higengo', 'waribiki')

// 問題ごとに、問題文の条件の数値から計算し直す。答えの数値を直書きしない。

{ // hg-waribiki-001: 1人900円、20人を超えた分は2割引、28人
  const price = 900, base = 20, rate = 0.2, people = 28
  const total = price * base + price * (1 - rate) * (people - base)
  v.num('hg-waribiki-001', total)
}
{ // hg-waribiki-002: 大人2,400円・子ども1,500円、午後4時以降3割引、大人3・子ども2が午後5時
  const adult = 2400, child = 1500, rate = 0.3, entryHour = 17, nightFrom = 16
  const r = entryHour >= nightFrom ? 1 - rate : 1
  v.num('hg-waribiki-002', (adult * 3 + child * 2) * r)
}
{ // hg-waribiki-003: 1回330円、11回分3,300円の回数券
  const fare = 330, bookPrice = 3300, rides = 11
  v.num('hg-waribiki-003', fare - bookPrice / rides)
}
{ // hg-waribiki-004: 3時間まで800円、超過30分ごとに150円（切り上げ）、4時間20分
  const minutes = 4 * 60 + 20, baseMin = 180
  const units = Math.ceil(Math.max(0, minutes - baseMin) / 30)
  v.num('hg-waribiki-004', 800 + 150 * units)
}
{ // hg-waribiki-005: 基本600円＋1kgごとに120円（切り上げ）、4.3kg
  const kg = 4.3
  v.num('hg-waribiki-005', 600 + 120 * Math.ceil(kg))
}
{ // hg-waribiki-006: 5,000以上10,000未満は全体1割引、10,000以上は全体2割引、8,600円
  const amount = 8600
  const rate = amount >= 10000 ? 0.2 : amount >= 5000 ? 0.1 : 0
  v.num('hg-waribiki-006', amount * (1 - rate))
}
{ // hg-waribiki-007: 15人以上は全員1割5分引き、1人1,200円、18人
  const people = 18, price = 1200
  const rate = people >= 15 ? 0.15 : 0
  v.num('hg-waribiki-007', price * (1 - rate) * people)
}
{ // hg-waribiki-008: 18時まで30分200円、18時以降30分350円、16:30〜19:00、2人
  let perPerson = 0
  for (let t = 16 * 60 + 30; t < 19 * 60; t += 30) perPerson += t < 18 * 60 ? 200 : 350
  v.num('hg-waribiki-008', perPerson * 2)
}
{ // hg-waribiki-009: 1,000円、11〜30人目1割引、31人目以降2割引、42人
  let total = 0
  for (let i = 1; i <= 42; i++) total += 1000 * (i <= 10 ? 1 : i <= 30 ? 0.9 : 0.8)
  v.num('hg-waribiki-009', total)
}
{ // hg-waribiki-010: 1人800円、25人を超えた分25%引き、合計25,400円 → 人数
  const fee = (n: number) => 800 * Math.min(n, 25) + 800 * 0.75 * Math.max(0, n - 25)
  const hits = Array.from({ length: 200 }, (_, i) => i + 1).filter((n) => Math.abs(fee(n) - 25400) < 1e-6)
  if (hits.length !== 1) throw new Error('hg-waribiki-010: 人数が一意に決まらない')
  v.num('hg-waribiki-010', hits[0])
}
{ // hg-waribiki-011: 1回500円、15回分6,000円 → 何%引き
  const normal = 500, per = 6000 / 15
  v.num('hg-waribiki-011', ((normal - per) / normal) * 100)
}
{ // hg-waribiki-012: 6時間まで4,800円、超過1時間ごと900円（切り上げ）、料金8,400円 → 時間の範囲
  const fare = (min: number) => 4800 + 900 * Math.ceil(Math.max(0, min - 360) / 60)
  const ok: number[] = []
  for (let m = 1; m <= 24 * 60; m++) if (fare(m) === 8400) ok.push(m)
  const lo = (ok[0] - 1) / 60, hi = ok[ok.length - 1] / 60
  v.text('hg-waribiki-012', `${lo}時間を超え${hi}時間以内`)
}
{ // hg-waribiki-013: A=1,500+20x、B=3,300（60分まで無料）+10×超過 → 何分を超えるとBが安いか
  const A = (x: number) => 1500 + 20 * x
  const B = (x: number) => 3300 + 10 * Math.max(0, x - 60)
  let T = -1
  for (let x = 0; x <= 2000; x++) if (A(x) <= B(x)) T = x
  for (let x = T + 1; x <= 2000; x++) if (!(B(x) < A(x))) throw new Error('hg-waribiki-013: 境目が一意でない')
  v.num('hg-waribiki-013', T)
}
{ // hg-waribiki-014: 1泊9,000円、3泊目以降2割引、合計40,000円以上で5%引き、6泊
  let sum = 0
  for (let night = 1; night <= 6; night++) sum += night >= 3 ? 9000 * 0.8 : 9000
  if (sum >= 40000) sum *= 0.95
  v.num('hg-waribiki-014', sum)
}
{ // hg-waribiki-015: 1,500円、前売り300円引き、10枚以上で前売り価格から1割引、12枚
  const sheets = 12
  const advance = 1500 - 300
  const each = sheets >= 10 ? advance * 0.9 : advance
  v.num('hg-waribiki-015', each * sheets)
}
{ // hg-waribiki-016: 1.2kmまで500円、超えた300mごと100円（切り上げ）、運賃1,400円 → 距離
  const fare = (km: number) => 500 + 100 * Math.ceil(Math.max(0, Math.round(km * 1000) - 1200) / 300)
  v.match('hg-waribiki-016', (c) => { const km = parseNumber(c); return km !== null && fare(km) === 1400 }, '運賃1,400円になる距離')
}

// 017〜019: 貸し会議室（平日9-17時 2,000円/時、17-22時 2,500円/時、土日祝 3,000円/時、30分単位、プロジェクター1,000円、会員は利用料金1割引）
function roomFee(day: 'weekday' | 'holiday', startMin: number, endMin: number, member: boolean, projector: boolean) {
  let usage = 0
  for (let t = startMin; t < endMin; t += 30) {
    const hourly = day === 'holiday' ? 3000 : t < 17 * 60 ? 2000 : 2500
    usage += hourly / 2
  }
  if (member) usage *= 0.9
  return usage + (projector ? 1000 : 0)
}
{ // hg-waribiki-017: 非会員、平日14:30〜18:30、プロジェクターあり
  v.num('hg-waribiki-017', roomFee('weekday', 14 * 60 + 30, 18 * 60 + 30, false, true))
}
{ // hg-waribiki-018: 会員、土曜10:00〜13:30、プロジェクターあり
  v.num('hg-waribiki-018', roomFee('holiday', 10 * 60, 13 * 60 + 30, true, true))
}
{ // hg-waribiki-019: 非会員、平日15時から、プロジェクターあり、9,000円以下で最長
  const start = 15 * 60
  let best = 0
  for (let end = start + 30; end <= 22 * 60; end += 30) if (roomFee('weekday', start, end, false, true) <= 9000) best = end - start
  const h = Math.floor(best / 60), m = best % 60
  v.text('hg-waribiki-019', m ? `${h}時間${m}分` : `${h}時間`)
}
{ // hg-waribiki-020: 1,200円、A=20人以上全員1割引、B=15人を超えた分2割引 → Bが安くなる最小人数
  const A = (n: number) => 1200 * 0.9 * n
  const B = (n: number) => 1200 * 15 + 1200 * 0.8 * (n - 15)
  let first = -1
  for (let n = 20; n <= 300; n++) if (B(n) < A(n)) { first = n; break }
  for (let n = first; n <= 300; n++) if (!(B(n) < A(n))) throw new Error('hg-waribiki-020: 単調でない')
  v.num('hg-waribiki-020', first)
}
{ // hg-waribiki-021: 5,000円まで割引なし、5,000〜10,000円の部分1割引、10,000円超の部分2割引、支払12,500円
  // 金額×10 で整数計算
  const pay10 = (x: number) => 10 * Math.min(x, 5000) + 9 * Math.min(Math.max(x - 5000, 0), 5000) + 8 * Math.max(x - 10000, 0)
  const hits: number[] = []
  for (let x = 0; x <= 30000; x++) if (pay10(x) === 125000) hits.push(x)
  if (hits.length !== 1) throw new Error('hg-waribiki-021: 割引前の金額が一意でない')
  v.num('hg-waribiki-021', hits[0])
}
{ // hg-waribiki-022: 2泊3日まで9,000円、超えた日数1日1,800円、延長5日以上で延長料金2割引、8泊9日
  const days = 8 + 1, baseDays = 2 + 1
  const ext = days - baseDays
  const extFee = 1800 * ext * (ext >= 5 ? 0.8 : 1)
  v.num('hg-waribiki-022', 9000 + extFee)
}
{ // hg-waribiki-023: 1回600円、5回券2,700円、12回券6,000円、17回分を最安で
  let best = Infinity
  for (let a = 0; a <= 4; a++) for (let b = 0; b <= 2; b++) for (let s = 0; s <= 17; s++) {
    if (5 * a + 12 * b + s >= 17) best = Math.min(best, 2700 * a + 6000 * b + 600 * s)
  }
  v.num('hg-waribiki-023', best)
}
{ // hg-waribiki-024: 1人2,000円、10〜14人は全員1割引、15人以上は全員2割引、14人が15人分で申し込む
  const fee = (n: number) => 2000 * n * (n >= 15 ? 0.8 : n >= 10 ? 0.9 : 1)
  v.num('hg-waribiki-024', fee(14) - fee(15))
}

// ---- 第2回の追加（025〜048） ----
{ // hg-waribiki-025: 1枚1,800円、30枚を超えた分は3割引、42枚
  const price = 1800, base = 30, ratePct = 30, n = 42
  v.num('hg-waribiki-025', price * base + (price * (100 - ratePct)) / 100 * (n - base))
}
{ // hg-waribiki-026: 1人3,500円、6人以上は全員1人400円引き、7人
  const price = 3500, off = 400, min = 6, n = 7
  const each = n >= min ? price - off : price
  v.num('hg-waribiki-026', each * n)
}
{ // hg-waribiki-027: 1,350円、全員1割引、割引後の1人分は10円未満切り捨て、6人
  const price = 1350, ratePct = 10, n = 6
  const each = Math.floor((price * (100 - ratePct)) / 100 / 10) * 10
  v.num('hg-waribiki-027', each * n)
}
{ // hg-waribiki-028: 1回150円、定期券2,400円 → 定期券のほうが安くなる最小の回数
  const fare = 150, pass = 2400
  let n = 1
  while (!(pass < fare * n)) n++
  v.num('hg-waribiki-028', n)
}
{ // hg-waribiki-029: 基本800円（10m³まで）、超過1m³ごと160円（切り上げ）、14,500リットル
  const liters = 14500, m3 = liters / 1000
  const units = Math.ceil(Math.max(0, m3 - 10))
  v.num('hg-waribiki-029', 800 + 160 * units)
}
{ // hg-waribiki-030: 割引前3,000円ごとに300円引き、10,800円
  const amount = 10800
  v.num('hg-waribiki-030', amount - 300 * Math.floor(amount / 3000))
}
{ // hg-waribiki-031: 定価18,000円、2割引のセール価格からさらに5%引き
  const list = 18000
  const sale = (list * (100 - 20)) / 100
  v.num('hg-waribiki-031', (sale * (100 - 5)) / 100)
}
{ // hg-waribiki-032: 通常1泊20,000円、8月1日の夜以降は1.5倍、7月29日から5泊
  let month = 7, day = 29, total = 0
  for (let i = 0; i < 5; i++) {
    total += month === 8 ? 20000 * 1.5 : 20000
    day++
    if (month === 7 && day > 31) { month = 8; day = 1 }
  }
  v.num('hg-waribiki-032', total)
}
{ // hg-waribiki-033: 1人1,300円、20人を超えた分2割引、18人＋14人を別々 vs まとめて32人
  const fee = (n: number) => 1300 * Math.min(n, 20) + ((1300 * 80) / 100) * Math.max(0, n - 20)
  v.num('hg-waribiki-033', fee(18) + fee(14) - fee(18 + 14))
}
{ // hg-waribiki-034: 大人1,400・子ども800・幼児無料、幼児を除き12人以上で全員2割引、大人5・子ども6・幼児2
  const adults = 5, children = 6, infants = 2
  const counted = adults + children // 幼児は数えない
  const gross = 1400 * adults + 800 * children + 0 * infants
  v.num('hg-waribiki-034', counted >= 12 ? (gross * 80) / 100 : gross)
}
{ // hg-waribiki-035: 1回700円、有料10回でスタンプがたまり次の1回無料（無料の回はスタンプなし）、32回
  let stamps = 0, freeNext = false, paid = 0
  for (let i = 1; i <= 32; i++) {
    if (freeNext) { freeNext = false; continue }
    paid++
    stamps++
    if (stamps === 10) { stamps = 0; freeNext = true }
  }
  v.num('hg-waribiki-035', 700 * paid)
}
{ // hg-waribiki-036: 基本500円、〜120kWh 20円、120〜300kWh 26円、300kWh〜 30円、340kWh
  const tiers: [number, number][] = [[120, 20], [300, 26], [Infinity, 30]]
  const use = 340
  let fee = 500, lower = 0
  for (const [upper, unit] of tiers) {
    fee += unit * Math.max(0, Math.min(use, upper) - lower)
    lower = upper
  }
  v.num('hg-waribiki-036', fee)
}
{ // hg-waribiki-037: 5,000円以上で送料750円無料、商品4,700円、180円の消耗品を最少個数追加
  const goods = 4700, line = 5000, ship = 750, item = 180
  const need = Math.ceil((line - goods) / item)
  const withItems = goods + item * need + (goods + item * need >= line ? 0 : ship)
  const withShip = goods + ship
  v.num('hg-waribiki-037', withShip - withItems)
}
{ // hg-waribiki-038: 2点で安いほうが半額、4点を2点ずつ2回で最安
  const items = [3000, 2600, 1800, 1200]
  let best = Infinity
  for (const p of permutations(items)) {
    const pay = (a: number, b: number) => a + b - Math.min(a, b) / 2
    best = Math.min(best, pay(p[0], p[1]) + pay(p[2], p[3]))
  }
  v.num('hg-waribiki-038', best)
}
{ // hg-waribiki-039: 年会費2,000円で8%引き → 割引前の代金が何円を超えると会員が得か
  const fee = 2000, ratePct = 8
  // 2,000＋x(1−0.08) と x が等しくなる x（これを超えると会員が得）
  const x = (fee * 100) / ratePct
  if (!(fee + (x + 100) * (100 - ratePct) / 100 < x + 100) || fee + ((x - 100) * (100 - ratePct)) / 100 < x - 100) throw new Error('hg-waribiki-039: 境目がおかしい')
  v.num('hg-waribiki-039', x)
}
{ // hg-waribiki-040: 1面1時間1,600円、18時以降は1面1時間400円加算、30分単位、2面を16:30〜19:30
  const courts = 2
  let perCourt = 0
  for (let t = 16 * 60 + 30; t < 19 * 60 + 30; t += 30) perCourt += (1600 + (t >= 18 * 60 ? 400 : 0)) / 2
  v.num('hg-waribiki-040', perCourt * courts)
}
{ // hg-waribiki-041: 1人1,500円、20人を超えた分4割引 → 平均1,200円以下になる最小人数
  const discounted = (1500 * (100 - 40)) / 100
  const total = (n: number) => 1500 * Math.min(n, 20) + discounted * Math.max(0, n - 20)
  let n = 1
  while (!(total(n) <= 1200 * n)) n++
  for (let m = n; m <= 500; m++) if (!(total(m) <= 1200 * m)) throw new Error('hg-waribiki-041: 単調でない')
  v.num('hg-waribiki-041', n)
}
{ // hg-waribiki-042: 30分ごと200円（切り上げ）、24時間ごとに最大1,800円、25時間20分
  const minutes = 25 * 60 + 20
  let fee = 0
  for (let start = 0; start < minutes; start += 24 * 60) {
    const len = Math.min(24 * 60, minutes - start)
    fee += Math.min(1800, 200 * Math.ceil(len / 30))
  }
  v.num('hg-waribiki-042', fee)
}
{ // hg-waribiki-043: 1回券 大人500・子ども300、1日券 大人4,500・子ども2,600、大人2人×8回、子ども3人×10回
  const people = [
    { count: 2, rides: 8, single: 500, day: 4500 },
    { count: 3, rides: 10, single: 300, day: 2600 },
  ]
  v.num('hg-waribiki-043', people.reduce((s, p) => s + p.count * Math.min(p.rides * p.single, p.day), 0))
}
{ // hg-waribiki-044: 平日500円・土日800円、8日目以降は1日300円引き、1日が火曜の月の8日〜21日
  const firstDow = 2 // 0=日曜、2=火曜
  let total = 0
  for (let d = 8; d <= 21; d++) {
    const dow = (firstDow + d - 1) % 7
    const weekend = dow === 0 || dow === 6
    const k = d - 8 + 1 // 借り始めから何日目か
    total += (weekend ? 800 : 500) - (k >= 8 ? 300 : 0)
  }
  v.num('hg-waribiki-044', total)
}
{ // hg-waribiki-045: 15人を超えた分が一定割合引き、20人28,500円・26人35,700円 → 割引率
  const [n1, t1, n2, t2, base] = [20, 28500, 26, 35700, 15]
  const unit = (t2 - t1) / (n2 - n1)
  const list = (t1 - unit * (n1 - base)) / base
  if (list * base + unit * (n2 - base) !== t2) throw new Error('hg-waribiki-045: 2つの団体の料金が整合しない')
  v.num('hg-waribiki-045', ((list - unit) / list) * 100)
}

// 046〜048: 宅配便の運賃表（持ち込み1個100円引き、同じあて先へ2個以上なら2個目以降1個50円引き、クール便は60・80が220円、100・120が330円加算）
const TAKUHAI: Record<number, [number, number, number]> = {
  60: [800, 900, 1100],
  80: [1000, 1100, 1350],
  100: [1250, 1350, 1600],
  120: [1500, 1650, 1900],
}
{ // 本文の表と検算用の表が一致しているか
  const fmt = (n: number) => n.toLocaleString('ja-JP')
  const passage = v.get('hg-waribiki-046').passage ?? ''
  for (const [size, row] of Object.entries(TAKUHAI)) {
    const line = `| ${size} | ${row.map((x) => `${fmt(x)}円`).join(' | ')} |`
    if (!passage.includes(line)) throw new Error(`hg-waribiki-046〜048: 本文の表に「${line}」が無い`)
  }
}
function takuhai(sizes: number[], area: 0 | 1 | 2, mochikomi: boolean, cool: boolean) {
  let total = 0
  sizes.forEach((size, i) => {
    total += TAKUHAI[size][area]
    if (mochikomi) total -= 100
    if (i >= 1) total -= 50
    if (cool) total += size <= 80 ? 220 : 330
  })
  return total
}
const [KENNAI, KINRIN, ENPO] = [0, 1, 2] as const
{ // hg-waribiki-046: 80と100を遠方の同じあて先へ持ち込み
  v.num('hg-waribiki-046', takuhai([80, 100], ENPO, true, false))
}
{ // hg-waribiki-047: 60を3個、近隣の同じあて先へクール便・集荷
  v.num('hg-waribiki-047', takuhai([60, 60, 60], KINRIN, false, true))
}
{ // hg-waribiki-048: 県内・持ち込みで、120を1個 vs 80を2個
  const one = takuhai([120], KENNAI, true, false)
  const two = takuhai([80, 80], KENNAI, true, false)
  const fmt = (n: number) => n.toLocaleString('ja-JP')
  const ans = one < two ? `1個にまとめるほうが${fmt(two - one)}円安い` : `2個に分けるほうが${fmt(one - two)}円安い`
  v.text('hg-waribiki-048', ans)
}

v.done()
