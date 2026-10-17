import { verify, parseNumber, permutations, product } from './verify-lib.ts'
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

// ---- 第3回の追加（049〜072） ----
{ // hg-waribiki-049: 1球12円、120球を超えた分は1球あたり半額、200球
  const price = 12, base = 120, n = 200
  v.num('hg-waribiki-049', price * Math.min(n, base) + (price / 2) * Math.max(0, n - base))
}
{ // hg-waribiki-050: 1枚3,200円、8枚以上で全部が2割5分引き、10枚
  const price = 3200, ratePct = 2 * 10 + 5, min = 8, n = 10
  const each = n >= min ? (price * (100 - ratePct)) / 100 : price
  v.num('hg-waribiki-050', each * n)
}
{ // hg-waribiki-051: 1回520円、10回つづり4,800円、8回しか使えない → 1回あたりの差
  const fare = 520, book = 4800, used = 8
  const diff = book / used - fare
  v.text('hg-waribiki-051', `${Math.abs(diff)}円${diff > 0 ? '高い' : '安い'}`)
}
{ // hg-waribiki-052: 20分まで300円、以後10分ごと100円（切り上げ）、65分
  const minutes = 65, baseMin = 20, unitMin = 10
  v.num('hg-waribiki-052', 300 + 100 * Math.ceil(Math.max(0, minutes - baseMin) / unitMin))
}
{ // hg-waribiki-053: 1個180円、6個入りボックス960円、ちょうど14個を最安で
  const n = 14, single = 180, box = 960, perBox = 6
  let best = Infinity
  for (let b = 0; b * perBox <= n; b++) best = Math.min(best, box * b + single * (n - perBox * b))
  v.num('hg-waribiki-053', best)
}
{ // hg-waribiki-054: 値札から3割引、さらにその価格から2割引 → 値札の何%引きか
  const tag = 100
  const pay = (((tag * (100 - 30)) / 100) * (100 - 20)) / 100
  v.num('hg-waribiki-054', ((tag - pay) / tag) * 100)
}
{ // hg-waribiki-055: 平日 大人950円・子ども450円、土日祝は1人200円増し、日曜に大人2・子ども3
  const dow = 0 // 日曜
  const add = dow === 0 || dow === 6 ? 200 : 0
  v.num('hg-waribiki-055', (950 + add) * 2 + (450 + add) * 3)
}
{ // hg-waribiki-056: 1ゲーム600円・貸し靴300円、4人以上はゲーム料金だけ2割引、5人×3ゲーム
  const people = 5, games = 3
  const gameFee = 600 * games * people
  const gamePay = people >= 4 ? (gameFee * (100 - 20)) / 100 : gameFee
  v.num('hg-waribiki-056', gamePay + 300 * people)
}
{ // hg-waribiki-057: 定期券 1か月9,800・3か月27,900・6か月52,900、8か月を最安で
  const months = 8
  let best = Infinity
  for (let c = 0; c <= 2; c++) for (let b = 0; b <= 3; b++) for (let a = 0; a <= 8; a++) {
    if (a + 3 * b + 6 * c >= months) best = Math.min(best, 9800 * a + 27900 * b + 52900 * c)
  }
  v.num('hg-waribiki-057', best)
}
{ // hg-waribiki-058: 1〜99枚15円・100〜499枚12円・500枚以上9円（全枚数に適用）、450枚以上を最安で
  const unit = (n: number) => (n >= 500 ? 9 : n >= 100 ? 12 : 15)
  let best = Infinity
  for (let n = 450; n <= 3000; n++) best = Math.min(best, unit(n) * n)
  v.num('hg-waribiki-058', best)
}
{ // hg-waribiki-059: 月額5,200円、800円引きの後に1割引、24か月
  const monthly = ((5200 - 800) * (100 - 10)) / 100
  v.num('hg-waribiki-059', monthly * 24)
}
{ // hg-waribiki-060: カーシェア15分ごと200円（切り上げ）、レンタカー12時間まで6,000円 → 何時間何分を超えると逆転
  const share = (m: number) => 200 * Math.ceil(m / 15)
  const rental = 6000
  let T = 0 // T分を超えるとすべてレンタカーのほうが安い、となる最小のT
  for (let m = 1; m <= 12 * 60; m++) if (!(rental < share(m))) T = m
  for (let m = T + 1; m <= 12 * 60; m++) if (!(rental < share(m))) throw new Error('hg-waribiki-060: 境目が一意でない')
  const h = Math.floor(T / 60), mm = T % 60
  v.text('hg-waribiki-060', mm ? `${h}時間${mm}分` : `${h}時間`)
}
{ // hg-waribiki-061: 平日1時間3,000円、土日祝25%増し、20時以降は1時間500円加算、土曜18〜21時
  const holiday = true
  let fee = 0
  for (let hour = 18; hour < 21; hour++) {
    fee += (holiday ? (3000 * 125) / 100 : 3000) + (hour >= 20 ? 500 : 0)
  }
  v.num('hg-waribiki-061', fee)
}
{ // hg-waribiki-062: 片道6,400円、21日以上前3割引、7〜20日前1割5分引き、行き25日前・帰り10日前、2人
  const fare = 6400
  const pay = (daysBefore: number) => (fare * (daysBefore >= 21 ? 70 : daysBefore >= 7 ? 85 : 100)) / 100
  v.num('hg-waribiki-062', (pay(25) + pay(10)) * 2)
}
{ // hg-waribiki-063: 大人1,500円・子ども900円、10人以上は全員1割引、12人で13,500円 → 大人の人数
  const total = 12
  const fee = (a: number) => ((1500 * a + 900 * (total - a)) * (total >= 10 ? 90 : 100)) / 100
  const hits = Array.from({ length: total + 1 }, (_, a) => a).filter((a) => fee(a) === 13500)
  if (hits.length !== 1) throw new Error('hg-waribiki-063: 大人の人数が一意に決まらない')
  v.num('hg-waribiki-063', hits[0])
}
{ // hg-waribiki-064: 1人1,000円、30人を超えた分は3割引、先生は生徒20人につき1人まで無料（人数に数えない）
  const students = 48, teachers = 3
  const free = Math.min(teachers, Math.floor(students / 20))
  const paid = students + teachers - free
  v.num('hg-waribiki-064', 1000 * Math.min(paid, 30) + ((1000 * (100 - 30)) / 100) * Math.max(0, paid - 30))
}
{ // hg-waribiki-065: 1回ごとに開始150円＋1分15円、1回の上限1,500円、12分・25分・120分
  const rides = [12, 25, 120]
  v.num('hg-waribiki-065', rides.reduce((s, m) => s + Math.min(1500, 150 + 15 * m), 0))
}
{ // hg-waribiki-066: 現金払いの20%をポイント還元、1回目15,000円を現金、2回目9,000円をポイント全部＋現金
  const p1 = 15000, p2 = 9000, ratePct = 20
  const points = (p1 * ratePct) / 100
  const cash = p1 + (p2 - Math.min(points, p2))
  v.num('hg-waribiki-066', ((p1 + p2 - cash) / (p1 + p2)) * 100)
}
{ // hg-waribiki-067: 学割1割引の後、A=15%引き か B=10,000円以上なら1,800円引き のどちらか1枚、11,000円
  const after = (11000 * 90) / 100
  const options = [after, (after * 85) / 100]
  if (after >= 10000) options.push(after - 1800)
  v.num('hg-waribiki-067', Math.min(...options))
}
{ // hg-waribiki-068: A=9,000円、B=2,400＋600n、C=1,000n → BがA・Cより安い回数の範囲
  const ok: number[] = []
  for (let n = 0; n <= 100; n++) {
    const A = 9000, B = 2400 + 600 * n, C = 1000 * n
    if (B < A && B < C) ok.push(n)
  }
  if (ok.length === 0 || ok[ok.length - 1] - ok[0] + 1 !== ok.length) throw new Error('hg-waribiki-068: 範囲が連続しない')
  v.text('hg-waribiki-068', `${ok[0]}回以上${ok[ok.length - 1]}回以下`)
}
{ // hg-waribiki-069: 基本料金に1,000枚分を含む、超過は1枚一定額、1,800枚13,200円・2,500枚15,300円 → 900枚
  const [n1, t1, n2, t2, incl] = [1800, 13200, 2500, 15300, 1000]
  const unit = (t2 - t1) / (n2 - n1)
  const base = t1 - unit * (n1 - incl)
  if (base + unit * (n2 - incl) !== t2) throw new Error('hg-waribiki-069: 2つの月の料金が整合しない')
  v.num('hg-waribiki-069', base + unit * Math.max(0, 900 - incl))
}

// 070〜072: 映画館の料金表（毎月1日は高校生以下を除き1,200円、20時以降は一般・大学生1,400円、安いほう、3Dは1人400円加算）
type MovieKind = 'ippan' | 'daigaku' | 'kokosei' | 'senior'
const MOVIE: Record<MovieKind, [string, number]> = {
  ippan: ['一般', 1900],
  daigaku: ['大学生・専門学校生', 1500],
  kokosei: ['高校生以下', 1000],
  senior: ['シニア（60歳以上）', 1300],
}
{ // 本文の表と検算用の表が一致しているか
  const passage = v.get('hg-waribiki-070').passage ?? ''
  for (const [label, price] of Object.values(MOVIE)) {
    const line = `| ${label} | ${price.toLocaleString('ja-JP')}円 |`
    if (!passage.includes(line)) throw new Error(`hg-waribiki-070〜072: 本文の表に「${line}」が無い`)
  }
}
function movieFee(people: MovieKind[], day1: boolean, startMin: number, threeD: boolean) {
  return people.reduce((sum, k) => {
    const candidates = [MOVIE[k][1]]
    if (day1 && k !== 'kokosei') candidates.push(1200)
    if (startMin >= 20 * 60 && (k === 'ippan' || k === 'daigaku')) candidates.push(1400)
    return sum + Math.min(...candidates) + (threeD ? 400 : 0)
  }, 0)
}
{ // hg-waribiki-070: 一般2人・高校生2人、平日（1日でない）18時、3D
  v.num('hg-waribiki-070', movieFee(['ippan', 'ippan', 'kokosei', 'kokosei'], false, 18 * 60, true))
}
{ // hg-waribiki-071: 毎月1日の21時、3D、一般1・大学生2・シニア1
  v.num('hg-waribiki-071', movieFee(['ippan', 'daigaku', 'daigaku', 'senior'], true, 21 * 60, true))
}
{ // hg-waribiki-072: 一般2・シニア1・大学生1、3D、(a)平日10時 (b)平日20時30分 (c)1日14時 → 最高と最安の差
  const group: MovieKind[] = ['ippan', 'ippan', 'senior', 'daigaku']
  const fees = [
    movieFee(group, false, 10 * 60, true),
    movieFee(group, false, 20 * 60 + 30, true),
    movieFee(group, true, 14 * 60, true),
  ]
  v.num('hg-waribiki-072', Math.max(...fees) - Math.min(...fees))
}


// ---- 073〜120（第3回の追加） ----
/** 割引率（%）を整数で掛ける（浮動小数点の誤差を避ける） */
const pctOff = (price: number, pct: number) => (price * (100 - pct)) / 100
{ // hg-waribiki-073: 1枚40円、150枚を超えた分は25%引き、230枚
  const unit = 40, base = 150, n = 230
  v.num('hg-waribiki-073', unit * Math.min(n, base) + pctOff(unit, 25) * Math.max(0, n - base))
}
{ // hg-waribiki-074: 1人1,800円、20人を超えた分は3割引、50人 → 割引なしと比べて何%安いか
  const p = 1800, base = 20, n = 50
  const full = p * n
  const paid = p * base + pctOff(p, 30) * (n - base)
  v.num('hg-waribiki-074', ((full - paid) / full) * 100)
}
{ // hg-waribiki-075: 弁当1個650円、30個を超え60個までの分は600円、60個を超えた分は520円、予算50,000円 → 最も多い個数
  const fee = (n: number) => 650 * Math.min(n, 30) + 600 * Math.max(0, Math.min(n, 60) - 30) + 520 * Math.max(0, n - 60)
  const budget = 50000
  let ans = -1
  for (let n = 1; n <= 1000; n++) if (fee(n) <= budget) ans = n
  for (let n = 1; n <= ans; n++) if (fee(n) > budget) throw new Error('hg-waribiki-075: 予算内の個数が連続しない')
  v.num('hg-waribiki-075', ans)
}
{ // hg-waribiki-076: 大人3,800円・小学生2,200円、全員1人500円引き、大人2・小学生3
  const people = [3800, 3800, 2200, 2200, 2200]
  v.num('hg-waribiki-076', people.reduce((s, p) => s + (p - 500), 0))
}
{ // hg-waribiki-077: 2回線なら500円、3回線以上なら1,000円をすべての回線から引く。下限990円
  const lines = [4980, 4980, 2980, 1490]
  const off = lines.length >= 3 ? 1000 : lines.length === 2 ? 500 : 0
  v.num('hg-waribiki-077', lines.reduce((s, p) => s + Math.max(990, p - off), 0))
}
{ // hg-waribiki-078: 1回240円、1日乗車券900円、6回乗る
  v.num('hg-waribiki-078', 240 * 6 - 900)
}
{ // hg-waribiki-079: 1回800円、年間パスポート2,800円（本人無料・同伴者1人200円引き）、夫婦で5回
  const visits = 5, fare = 800
  const options = [
    fare * 2 * visits, // どちらも買わない
    2800 + (fare - 200) * visits, // 1人だけ買う
    2800 * 2, // 2人とも買う
  ]
  v.num('hg-waribiki-079', Math.min(...options))
}
{ // hg-waribiki-080: 基本1,200円で3GBまで、超えた分は1GBごとに500円（切り上げ）、5.4GB
  const usedTenth = 54, includedTenth = 30
  v.num('hg-waribiki-080', 1200 + 500 * Math.ceil(Math.max(0, usedTenth - includedTenth) / 10))
}
{ // hg-waribiki-081: 100ページまで800円、超えた分20ページごとに50円（切り上げ）、カラー1ページ30円、168ページ（カラー12）×3冊
  const pages = 168, color = 12, books = 3
  const perBook = 800 + 50 * Math.ceil(Math.max(0, pages - 100) / 20) + 30 * color
  v.num('hg-waribiki-081', perBook * books)
}
{ // hg-waribiki-082: コーヒー300円・ケーキ450円・セット650円、コーヒー4杯とケーキ3個
  const coffee = 4, cake = 3
  let best = Infinity
  for (let s = 0; s <= Math.min(coffee, cake); s++) best = Math.min(best, 650 * s + 300 * (coffee - s) + 450 * (cake - s))
  v.num('hg-waribiki-082', best)
}
{ // hg-waribiki-083: A=1,500+30×300、B=1,200+36×昼+24×夜、合計300kWh → 夜間が何kWhを超えるとBが安いか
  const A = 1500 + 30 * 300
  const B = (night: number) => 1200 + 36 * (300 - night) + 24 * night
  const eq = Array.from({ length: 301 }, (_, x) => x).filter((x) => B(x) === A)
  if (eq.length !== 1) throw new Error('hg-waribiki-083: 境目が1つに決まらない')
  const T = eq[0]
  for (let x = 0; x <= 300; x++) if ((B(x) < A) !== (x > T)) throw new Error('hg-waribiki-083: 境目より多いときだけBが安い、になっていない')
  v.num('hg-waribiki-083', T)
}
{ // hg-waribiki-084: 1人1,200円、k人を超えた分は一定額引き、15人16,920円・20人21,120円 → 10人
  const sols: [number, number][] = []
  for (let k = 0; k <= 19; k++) {
    for (let q = 1; q < 1200; q++) {
      const fee = (n: number) => 1200 * Math.min(n, k) + q * Math.max(0, n - k)
      if (fee(15) === 16920 && fee(20) === 21120) sols.push([k, q])
    }
  }
  if (sols.length !== 1) throw new Error(`hg-waribiki-084: 割引の条件が1つに決まらない（${JSON.stringify(sols)}）`)
  const [k, q] = sols[0]
  v.num('hg-waribiki-084', 1200 * Math.min(10, k) + q * Math.max(0, 10 - k))
}

{ // hg-waribiki-085: 午前9〜13時200円・午後13〜17時300円・夜間17〜21時400円、中学生以下半額、10時〜15時、大人2・中学生1
  const slots = [[9, 13, 200], [13, 17, 300], [17, 21, 400]]
  const from = 10, to = 15
  const adult = slots.filter(([s, e]) => from < e && to > s).reduce((sum, [, , p]) => sum + p, 0)
  v.num('hg-waribiki-085', adult * 2 + adult / 2)
}
{ // hg-waribiki-086: 金・土の夜と祝日の前日の夜8,800円、他6,800円、11/2（木）〜11/6（月）の朝、11/3祝日
  const dow = (d: number) => (4 + (d - 2)) % 7 // 11/2 が木曜（0=日曜…4=木曜）
  const holidays = [3]
  let sum = 0
  for (let d = 2; d < 6; d++) {
    const high = dow(d) === 5 || dow(d) === 6 || holidays.includes(d + 1)
    sum += high ? 8800 : 6800
  }
  v.num('hg-waribiki-086', sum)
}
{ // hg-waribiki-087: 8〜20時は20分ごと200円（最大1,200円）、20〜翌8時は60分ごと100円（最大400円）。17:30〜翌9:10
  const start = 17 * 60 + 30, end = 24 * 60 + 9 * 60 + 10
  const cuts = [8 * 60, 20 * 60, 32 * 60, 44 * 60].filter((c) => c > start && c < end)
  const points = [start, ...cuts, end]
  let total = 0
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1]
    const h = (a % (24 * 60)) / 60
    const day = h >= 8 && h < 20
    const fee = day ? Math.min(1200, 200 * Math.ceil((b - a) / 20)) : Math.min(400, 100 * Math.ceil((b - a) / 60))
    total += fee
  }
  v.num('hg-waribiki-087', total)
}
{ // hg-waribiki-088: 定価6,500円の2割引、さらにセール価格から500円引き
  v.num('hg-waribiki-088', pctOff(6500, 20) - 500)
}
{ // hg-waribiki-089: 12,000円、店Aは15%引き→1,000円引き、店Bは1,000円引き→15%引き
  const A = pctOff(12000, 15) - 1000
  const B = pctOff(12000 - 1000, 15)
  const d = Math.abs(A - B)
  v.text('hg-waribiki-089', A === B ? 'どちらも同じ金額になる' : `店${A < B ? 'A' : 'B'}のほうが${d.toLocaleString('ja-JP')}円安い`)
}
{ // hg-waribiki-090: 初日は定価の2割引、以後毎日前日の価格の1割引 → 初めて定価の半額以下になる日
  let price = 0.8, day = 1
  while (price > 0.5) { price *= 0.9; day++ }
  v.text('hg-waribiki-090', `${day}日目`)
}
{ // hg-waribiki-091: A店は4,800円の2割引、B店は4,500円から600円引き
  const A = pctOff(4800, 20), B = 4500 - 600
  v.text('hg-waribiki-091', `${A < B ? 'A' : 'B'}店のほうが${Math.abs(A - B).toLocaleString('ja-JP')}円安い`)
}
{ // hg-waribiki-092: 購入60,000円（15,000円で買い取り）、レンタル月3,500円＋配送料5,000円 → 購入が安くなる最短の月数
  const buy = 60000 - 15000
  const rent = (m: number) => 3500 * m + 5000
  let ans = -1
  for (let m = 1; m <= 120; m++) if (buy < rent(m)) { ans = m; break }
  for (let m = ans; m <= 120; m++) if (!(buy < rent(m))) throw new Error('hg-waribiki-092: 購入が安い期間が連続しない')
  v.text('hg-waribiki-092', `${ans}か月`)
}
{ // hg-waribiki-093: 30分まで600円、超えると10分ごと150円（切り上げ）、料金1,350円 → 最長の時間
  const fee = (m: number) => 600 + 150 * Math.ceil(Math.max(0, m - 30) / 10)
  const ok = Array.from({ length: 600 }, (_, i) => i + 1).filter((m) => fee(m) === 1350)
  v.num('hg-waribiki-093', Math.max(...ok))
}
{ // hg-waribiki-094: 定価6,000円のx%引き、さらに10%引きで3,780円 → x
  const hits = Array.from({ length: 100 }, (_, x) => x).filter((x) => pctOff(pctOff(6000, x), 10) === 3780)
  if (hits.length !== 1) throw new Error('hg-waribiki-094: 割引率が1つに決まらない')
  v.num('hg-waribiki-094', hits[0])
}
{ // hg-waribiki-095: 1回の注文で20%引き（上限1,500円）、12,000円を1回 vs 6,000円ずつ2回
  const pay = (x: number) => x - Math.min((x * 20) / 100, 1500)
  v.num('hg-waribiki-095', Math.abs(pay(12000) - 2 * pay(6000)))
}
{ // hg-waribiki-096: 1人4,000円、2人1組は1割引、3人1組は2割5分引き、1人可・4人以上不可、7人 → 最安
  const perGroup: Record<number, number> = { 1: 4000, 2: pctOff(4000, 10) * 2, 3: pctOff(4000, 25) * 3 }
  const best = (n: number): number => (n === 0 ? 0 : Math.min(...[1, 2, 3].filter((g) => g <= n).map((g) => perGroup[g] + best(n - g))))
  v.num('hg-waribiki-096', best(7))
}

{ // hg-waribiki-097: 1カット50円、10カットを超えた分は30円、24カット
  const n = 24
  v.num('hg-waribiki-097', 50 * Math.min(n, 10) + 30 * Math.max(0, n - 10))
}
{ // hg-waribiki-098: 1ゲーム300円、1日に5ゲームを超えた分は200円、4・9・7ゲーム
  const days = [4, 9, 7]
  v.num('hg-waribiki-098', days.reduce((s, g) => s + 300 * Math.min(g, 5) + 200 * Math.max(0, g - 5), 0))
}
{ // hg-waribiki-099: 大人1,600・中学生1,000・小学生600・3歳以下無料、雨の日は払う人全員300円引き
  const family = [1600, 1600, 1000, 600, 0]
  v.num('hg-waribiki-099', family.filter((p) => p > 0).reduce((s, p) => s + (p - 300), 0))
}
{ // hg-waribiki-100: 1人2,000円、申込20人以上で全員1割5分引き（申込時の人数で判定）、欠席者は割引後の半額、22人申込・3人欠席
  const applied = 22, absent = 3
  const unit = applied >= 20 ? pctOff(2000, 15) : 2000
  v.num('hg-waribiki-100', unit * (applied - absent) + (unit / 2) * absent)
}
{ // hg-waribiki-101: 5,000円で5,500円分、1杯550円 → 1杯あたり実際に払った額
  const cups = 5500 / 550
  v.num('hg-waribiki-101', 5000 / cups)
}
{ // hg-waribiki-102: 6か月用48,000円、1か月用9,000円、2か月と10日で払い戻し（端数の日は1か月）、手数料220円
  const months = 2, days = 10
  const used = months + (days > 0 ? 1 : 0)
  v.num('hg-waribiki-102', 48000 - 9000 * used - 220)
}
{ // hg-waribiki-103: 1回250円、普通回数券11枚2,500円（いつでも）、昼間回数券14枚2,500円（平日10〜16時）、昼間20回・それ以外12回
  const dayRides = 20, otherRides = 12
  let best = Infinity
  for (let x = 0; x <= 3; x++) {
    for (let y = 0; y <= 4; y++) {
      const dayLeft = Math.max(0, dayRides - 14 * x)
      const all = dayLeft + otherRides
      const cash = all - Math.min(11 * y, all)
      best = Math.min(best, 2500 * (x + y) + 250 * cash)
    }
  }
  v.num('hg-waribiki-103', best)
}
{ // hg-waribiki-104: 入れるとき500円、午前0時を過ぎるたびに500円、金曜23:30〜日曜0:30
  const start = 5 * 1440 + 23 * 60 + 30, end = 7 * 1440 + 30 // 日曜0時を 0 とした分（金曜＝5日目）
  let midnights = 0
  for (let tm = start + 1; tm <= end; tm++) if (tm % 1440 === 0) midnights++
  v.num('hg-waribiki-104', 500 + 500 * midnights)
}
{ // hg-waribiki-105: 基本2,500円、10kmを超えた距離5kmごと600円（切り上げ）、1階から1つ上がるごと800円、23km・5階
  const km = 23, floor = 5
  v.num('hg-waribiki-105', 2500 + 600 * Math.ceil(Math.max(0, km - 10) / 5) + 800 * Math.max(0, floor - 1))
}
{ // hg-waribiki-106: 基本1,500円＋0.5kgごと400円（切り上げ）、重さは実重量と容積重量（cm³÷5,000）の重いほう
  const ship = (kg: number, a: number, b: number, c: number) => {
    const w = Math.max(kg, (a * b * c) / 5000)
    return 1500 + 400 * Math.ceil(Math.round(w * 1000) / 500) // 0.5kg＝500g 単位
  }
  v.num('hg-waribiki-106', ship(4.2, 40, 30, 25) + ship(7.3, 30, 30, 20))
}
{ // hg-waribiki-107: 1L168円、会員4円引き、40L以上なら全量さらに2円引き、45L
  const L = 45
  v.num('hg-waribiki-107', (168 - 4 - (L >= 40 ? 2 : 0)) * L)
}
{ // hg-waribiki-108: A=30分ごと250円、B=1時間ごと450円（1回の上限1,200円）、50分・100分・190分
  const uses = [50, 100, 190]
  const A = uses.reduce((s, m) => s + 250 * Math.ceil(m / 30), 0)
  const B = uses.reduce((s, m) => s + Math.min(1200, 450 * Math.ceil(m / 60)), 0)
  v.num('hg-waribiki-108', Math.min(A, B))
}

{ // hg-waribiki-109: 3〜4点は1割引、5点以上は2割引。4点（2,400・1,800・1,500・1,300）に500円の1点を足すと
  const pay = (items: number[]) => {
    const sum = items.reduce((s, p) => s + p, 0)
    return pctOff(sum, items.length >= 5 ? 20 : items.length >= 3 ? 10 : 0)
  }
  const four = [2400, 1800, 1500, 1300]
  const d = pay(four) - pay([...four, 500])
  v.text('hg-waribiki-109', d > 0 ? `${d.toLocaleString('ja-JP')}円安くなる` : d < 0 ? `${(-d).toLocaleString('ja-JP')}円高くなる` : '変わらない')
}
{ // hg-waribiki-110: 10,000円で1,000円券12枚、おつりなし、2,450・3,780・5,600円の3会計 → 購入代金＋現金の最小
  const buys = [2450, 3780, 5600]
  let bestCash = Infinity
  for (let a = 0; a <= 12; a++) {
    for (let b = 0; a + b <= 12; b++) {
      for (let c = 0; a + b + c <= 12; c++) {
        const tickets = [a, b, c]
        const cash = buys.reduce((s, x, i) => s + Math.max(0, x - 1000 * tickets[i]), 0)
        bestCash = Math.min(bestCash, cash)
      }
    }
  }
  v.num('hg-waribiki-110', 10000 + bestCash)
}
{ // hg-waribiki-111: 5月・10月は大人1,000円、ほかは600円、中学生以下無料、大人2・中学生1で4月・5月・10月
  const months = [4, 5, 10]
  const adult = (m: number) => (m === 5 || m === 10 ? 1000 : 600)
  v.num('hg-waribiki-111', months.reduce((s, m) => s + adult(m) * 2 + 0, 0))
}
{ // hg-waribiki-112: 片道4,200円、深夜（0〜4時に走行）3割引、休日（土日祝に走行）2割引、大きいほうだけ
  // 時刻は日曜0時からの分（金曜＝5日目、土曜＝6日目、次の日曜＝7日目）
  const overlaps = (a: number, b: number, s: number, e: number) => a < e && b > s
  const fee = (a: number, b: number) => {
    let night = false, holiday = false
    for (let d = 0; d <= 8; d++) {
      if (overlaps(a, b, d * 1440, d * 1440 + 240)) night = true
      if ((d % 7 === 0 || d % 7 === 6) && overlaps(a, b, d * 1440, (d + 1) * 1440)) holiday = true
    }
    return pctOff(4200, Math.max(night ? 30 : 0, holiday ? 20 : 0))
  }
  const trip1 = fee(5 * 1440 + 23 * 60 + 20, 6 * 1440 + 50)
  const trip2 = fee(7 * 1440 + 18 * 60, 7 * 1440 + 19 * 60 + 30)
  v.num('hg-waribiki-112', trip1 + trip2)
}
{ // hg-waribiki-113: 片道10,670円、往復割引1割引 → 学生割引2割引、割引ごとに10円未満切り捨て、往復
  const floor10 = (x: number) => Math.floor(x / 10) * 10
  const oneWay = floor10(pctOff(floor10(pctOff(10670, 10)), 20))
  v.num('hg-waribiki-113', oneWay * 2)
}
{ // hg-waribiki-114: 6,000・2,500・1,500円、1点20%引きクーポンを先に、クーポン後9,000円以上なら10%引き
  const items = [6000, 2500, 1500]
  const options = [-1, 0, 1, 2].map((ci) => {
    const sum = items.reduce((s, p, i) => s + (i === ci ? pctOff(p, 20) : p), 0)
    return sum >= 9000 ? pctOff(sum, 10) : sum
  })
  v.num('hg-waribiki-114', Math.min(...options))
}
{ // hg-waribiki-115: A=6,000＋8n、B=1,000枚まで15円・超えた分5円、100枚単位 → Aが安い範囲
  const A = (n: number) => 6000 + 8 * n
  const B = (n: number) => 15 * Math.min(n, 1000) + 5 * Math.max(0, n - 1000)
  const ok: number[] = []
  for (let n = 100; n <= 10000; n += 100) if (A(n) < B(n)) ok.push(n)
  if (!ok.length || ok[ok.length - 1] === 10000 || ok.some((n, i) => i > 0 && n - ok[i - 1] !== 100)) throw new Error('hg-waribiki-115: 範囲が1つの区間にならない')
  const fmt = (n: number) => n.toLocaleString('ja-JP')
  v.text('hg-waribiki-115', `${fmt(ok[0])}枚以上${fmt(ok[ok.length - 1])}枚以下`)
}
{ // hg-waribiki-116: 大人は子どもより500円高い、10人以上で全員2割引、大人4・子ども6で8,000円 → 大人（割引前）
  const hits: number[] = []
  for (let c = 1; c <= 5000; c++) if (pctOff(4 * (c + 500) + 6 * c, 20) === 8000) hits.push(c)
  if (hits.length !== 1) throw new Error('hg-waribiki-116: 料金が1つに決まらない')
  v.num('hg-waribiki-116', hits[0] + 500)
}
{ // hg-waribiki-117: 基本1,000円＋20m³まで150円・超えた分120円、従量だけ1割引、5,320円 → 使用量
  const bill = (x: number) => 1000 + pctOff(150 * Math.min(x, 20) + 120 * Math.max(0, x - 20), 10)
  const hits = Array.from({ length: 300 }, (_, i) => i + 1).filter((x) => bill(x) === 5320)
  if (hits.length !== 1) throw new Error('hg-waribiki-117: 使用量が1つに決まらない')
  v.num('hg-waribiki-117', hits[0])
}

// 118〜120: スポーツクラブの料金表（時間外は1回1,100円、入会金5,500円、2人目から月会費3,000円引き）
type Visit = { weekday: boolean; hour: number }
const CLUB: Record<string, { label: string; fee: number; ok: (x: Visit) => boolean }> = {
  regular: { label: 'レギュラー会員', fee: 9800, ok: () => true },
  day: { label: 'デイタイム会員', fee: 6600, ok: (x) => x.weekday && x.hour >= 10 && x.hour < 17 },
  night: { label: 'ナイト会員', fee: 7200, ok: (x) => x.weekday && x.hour >= 17 && x.hour < 23 },
}
const CLUB_VISITOR = 2200, CLUB_OUTSIDE = 1100, CLUB_JOIN = 5500, CLUB_FAMILY_OFF = 3000
{ // 本文の表と検算用の値が一致しているか
  const passage = v.get('hg-waribiki-118').passage ?? ''
  const lines = [
    '| レギュラー会員 | 9,800円 | いつでも |',
    '| デイタイム会員 | 6,600円 | 平日の10時〜17時 |',
    '| ナイト会員 | 7,200円 | 平日の17時〜23時 |',
    '| ビジター（会員でない人） | 1回2,200円 | いつでも |',
    '1回につき1,100円', '入会金5,500円', '1人あたり3,000円引き',
  ]
  for (const line of lines) if (!passage.includes(line)) throw new Error(`hg-waribiki-118〜120: 本文に「${line}」が無い`)
}
const clubMonth = (plan: string, visits: Visit[]) =>
  plan === 'visitor' ? CLUB_VISITOR * visits.length : CLUB[plan].fee + CLUB_OUTSIDE * visits.filter((x) => !CLUB[plan].ok(x)).length
const rep = (n: number, x: Visit) => Array.from({ length: n }, () => x)
{ // hg-waribiki-118: デイタイム会員、平日の昼7回・平日19時から2回・日曜1回
  const visits = [...rep(7, { weekday: true, hour: 13 }), ...rep(2, { weekday: true, hour: 19 }), ...rep(1, { weekday: false, hour: 13 })]
  v.num('hg-waribiki-118', clubMonth('day', visits))
}
{ // hg-waribiki-119: 平日19時以降6回・土日2回 → 最も安い種類と料金
  const visits = [...rep(6, { weekday: true, hour: 19 }), ...rep(2, { weekday: false, hour: 13 })]
  const plans = ['regular', 'day', 'night', 'visitor']
  const fees = plans.map((p) => clubMonth(p, visits))
  const min = Math.min(...fees)
  if (fees.filter((f) => f === min).length !== 1) throw new Error('hg-waribiki-119: 最も安い種類が1つに決まらない')
  const best = plans[fees.indexOf(min)]
  const label = best === 'visitor' ? 'ビジター' : CLUB[best].label
  v.text('hg-waribiki-119', `${label}で${min.toLocaleString('ja-JP')}円`)
}
{ // hg-waribiki-120: 夫婦2人がレギュラー会員で3か月（入会金込み）vs 2人ともビジター → 1人月何回以上で会員が安いか
  const months = 3
  const member = CLUB_JOIN * 2 + months * (CLUB.regular.fee + (CLUB.regular.fee - CLUB_FAMILY_OFF))
  const visitor = (n: number) => CLUB_VISITOR * n * 2 * months
  let ans = -1
  for (let n = 0; n <= 100; n++) if (member < visitor(n)) { ans = n; break }
  v.text('hg-waribiki-120', `${ans}回`)
}

// ---- 121〜168（第4回で追加） ----
const ceilDiv = (a: number, b: number) => Math.ceil(a / b)
{ // hg-waribiki-121: バラ1本280円、15本を超えた分は2割引、25本
  const p = 280, base = 15, n = 25
  v.num('hg-waribiki-121', p * Math.min(n, base) + pctOff(p, 20) * Math.max(0, n - base))
}
{ // hg-waribiki-122: 大人3,000・子ども1,600円、8人以上で大人1割引・子ども2割引、大人4・子ども5
  const adults = 4, kids = 5
  const group = adults + kids >= 8
  v.num('hg-waribiki-122', (group ? pctOff(3000, 10) : 3000) * adults + (group ? pctOff(1600, 20) : 1600) * kids)
}
{ // hg-waribiki-123: 定期10,500円、区間外のQ〜R 180円（行きも帰りも）、P〜R 4往復
  const trips = 4
  v.num('hg-waribiki-123', 10500 + 180 * 2 * trips)
}
{ // hg-waribiki-124: 100枚まで2,000円、超えた分50枚ごと800円（切り上げ）、380枚
  v.num('hg-waribiki-124', 2000 + 800 * ceilDiv(Math.max(0, 380 - 100), 50))
}
{ // hg-waribiki-125: 30分ごと200円（切り上げ）、買い物2,000円以上で1時間・5,000円以上で2時間無料、2時間40分、3,800円 → 5,100円
  const park = (min: number, buy: number) => {
    const free = buy >= 5000 ? 120 : buy >= 2000 ? 60 : 0
    return 200 * ceilDiv(Math.max(0, min - free), 30)
  }
  const stay = 2 * 60 + 40
  v.num('hg-waribiki-125', (5100 + park(stay, 5100)) - (3800 + park(stay, 3800)))
}
{ // hg-waribiki-126: 通常30分ごと250円（切り上げ）、ナイトパック22時から8時間2,000円、前後は通常料金、20:50〜翌6:10
  const start = 20 * 60 + 50, end = 24 * 60 + 6 * 60 + 10, packStart = 22 * 60, packEnd = packStart + 8 * 60
  const before = Math.max(0, packStart - start), after = Math.max(0, end - packEnd)
  v.num('hg-waribiki-126', 250 * ceilDiv(before, 30) + 2000 + 250 * ceilDiv(after, 30))
}
{ // hg-waribiki-127: 1人2,000円、20人以上で全員2割引、合計40,000円 → 人数
  const fee = (n: number) => (n >= 20 ? pctOff(2000, 20) : 2000) * n
  const hits = Array.from({ length: 500 }, (_, i) => i + 1).filter((n) => fee(n) === 40000)
  if (hits.length !== 1) throw new Error('hg-waribiki-127: 人数が1つに決まらない')
  v.num('hg-waribiki-127', hits[0])
}
{ // hg-waribiki-128: 15%値上げ → 値上げ後の価格の2割引 → 値上げ前と比べて何%安いか
  const before = 100
  const raised = (before * (100 + 15)) / 100
  const sale = pctOff(raised, 20)
  v.num('hg-waribiki-128', ((before - sale) / before) * 100)
}
{ // hg-waribiki-129: みかん1箱3,200円、5箱を超えた分2,700円、送料1箱800円（6箱以上は一律4,000円）、8箱
  const n = 8
  const goods = 3200 * Math.min(n, 5) + 2700 * Math.max(0, n - 5)
  const ship = n >= 6 ? 4000 : 800 * n
  v.num('hg-waribiki-129', goods + ship)
}
{ // hg-waribiki-130: サイトA＝10%引き（3,000円まで）、サイトB＝20,000以上40,000未満で2,500円引き・40,000以上で4,000円引き → Bが安い範囲
  const payA = (x: number) => x - Math.min(x / 10, 3000)
  const payB = (x: number) => x - (x >= 40000 ? 4000 : x >= 20000 ? 2500 : 0)
  const MAX = 200000
  // 1円ごとに調べ、Bが安くなる金額の区間を集める
  const ranges: [number, number][] = []
  for (let x = 1; x <= MAX; x++) {
    if (!(payB(x) < payA(x))) continue
    const last = ranges[ranges.length - 1]
    if (last && last[1] === x - 1) last[1] = x
    else ranges.push([x, x])
  }
  // 1円未満の端数がある金額でも区間が「lo円以上 hi+1円未満」になることを、両端のすぐ外と内で確かめる
  for (const [lo, hi] of ranges) {
    if (payB(lo - 0.01) < payA(lo - 0.01)) throw new Error('hg-waribiki-130: 区間の下の端が整数で決まらない')
    if (hi < MAX && !(payB(hi + 0.99) < payA(hi + 0.99))) throw new Error('hg-waribiki-130: 区間の上の端が整数で決まらない')
  }
  const yen = (n: number) => `${n.toLocaleString('ja-JP')}円`
  const label = ([lo, hi]: [number, number]) => (hi === MAX ? `${yen(lo)}以上` : `${yen(lo)}以上${yen(hi + 1)}未満`)
  const text = ranges.length === 1 ? `${label(ranges[0])}のときだけ` : ranges.map((r) => `${label(r)}のとき`).join('と、')
  v.text('hg-waribiki-130', text)
}
{ // hg-waribiki-131: 基本2,000円＋30枚まで a円・超えた分 b円、24枚6,320円・42枚8,600円 → 51枚
  const base = 2000
  const a = (6320 - base) / 24
  const b = (8600 - base - a * 30) / (42 - 30)
  const fee = (n: number) => base + a * Math.min(n, 30) + b * Math.max(0, n - 30)
  if (fee(24) !== 6320 || fee(42) !== 8600) throw new Error('hg-waribiki-131: 単価が条件に合わない')
  v.num('hg-waribiki-131', fee(51))
}
{ // hg-waribiki-132: 1人2,800円、20人を超えた分1人700円引き、割引額の上限10,500円 → 平均が最も安い人数
  const avg = (n: number) => (2800 * n - Math.min(700 * Math.max(0, n - 20), 10500)) / n
  const ns = Array.from({ length: 300 }, (_, i) => i + 1)
  const min = Math.min(...ns.map(avg))
  const best = ns.filter((n) => Math.abs(avg(n) - min) < 1e-9)
  if (best.length !== 1) throw new Error('hg-waribiki-132: 最も安い人数が1つに決まらない')
  v.num('hg-waribiki-132', best[0])
}
{ // hg-waribiki-133: 1,000円以上の会計に1枚だけ使える200円引き券を2枚、260円×10個、1回 vs 5個ずつ2回
  const pay = (amount: number, coupon: boolean) => (coupon && amount >= 1000 ? amount - 200 : amount)
  const once = pay(260 * 10, true)
  const twice = pay(260 * 5, true) + pay(260 * 5, true)
  const d = Math.abs(once - twice)
  v.text('hg-waribiki-133', once === twice ? 'どちらも同じ金額になる' : `${twice < once ? '2回に分けるほう' : '1回の会計のほう'}が${d.toLocaleString('ja-JP')}円安い`)
}
{ // hg-waribiki-134: 平日の基本50,000円、土日祝は基本料金だけ2割増し、午前指定は5,000円加算、土曜の午前
  const base = 50000, holiday = true
  v.num('hg-waribiki-134', (holiday ? (base * 120) / 100 : base) + 5000)
}
{ // hg-waribiki-135: 定価の30%引きで2,450円 → 値引き額
  const sale = 2450
  const list = (sale * 100) / (100 - 30)
  if (pctOff(list, 30) !== sale) throw new Error('hg-waribiki-135: 定価が合わない')
  v.num('hg-waribiki-135', list - sale)
}
{ // hg-waribiki-136: 1人2,000円、2人以上のグループは全員が1人あたり「人数×100円」引き（1人600円まで）、8人
  const n = 8, price = 2000
  const off = n >= 2 ? Math.min(n * 100, 600) : 0
  v.num('hg-waribiki-136', (price - off) * n)
}
{ // hg-waribiki-137: 入金1,000→1,050、3,000→3,300、5,000→5,600、使える額12,000円以上 → 入金の最小
  let best = Infinity
  for (let a = 0; a <= 15; a++) for (let b = 0; b <= 5; b++) for (let c = 0; c <= 3; c++) {
    if (1050 * a + 3300 * b + 5600 * c >= 12000) best = Math.min(best, 1000 * a + 3000 * b + 5000 * c)
  }
  v.num('hg-waribiki-137', best)
}
{ // hg-waribiki-138: 基本3,000円＋400字ごと1,200円（切り上げ）、特急便は合計の25%増し、2,900字
  const normal = 3000 + 1200 * ceilDiv(2900, 400)
  v.num('hg-waribiki-138', (normal * 125) / 100)
}
{ // hg-waribiki-139: 時間料金（1時間550円＋30分ごと250円）、3時間パック（1,500円＋30分ごと300円）、1日2,500円、4時間40分
  const m = 4 * 60 + 40
  const hourly = 550 + 250 * ceilDiv(Math.max(0, m - 60), 30)
  const pack = 1500 + 300 * ceilDiv(Math.max(0, m - 180), 30)
  v.num('hg-waribiki-139', Math.min(hourly, pack, 2500))
}

// 140〜142: キャンプ場の料金表（通常期・繁忙期、未就学児無料、2泊目以降は区画の使用料2割引、1区画6人まで）
const CAMP = {
  site: [4000, 6000], adult: [800, 1000], kid: [400, 500], power: [1000, 1000],
}
{ // 本文の表と検算用の値が一致しているか
  const passage = v.get('hg-waribiki-140').passage ?? ''
  const lines = [
    '| 区画の使用料（1区画1泊） | 4,000円 | 6,000円 |',
    '| 入場料（大人1人1泊） | 800円 | 1,000円 |',
    '| 入場料（小学生1人1泊） | 400円 | 500円 |',
    '| 電源の使用料（1区画1泊） | 1,000円 | 1,000円 |',
    '土曜日の夜と、8月1日〜8月31日の夜', '2泊目以降の区画の使用料が1泊あたり2割引', '6人まで',
  ]
  for (const line of lines) if (!passage.includes(line)) throw new Error(`hg-waribiki-140〜142: 本文に「${line}」が無い`)
}
type CampNight = { month: number; saturday: boolean }
const campFee = (nights: CampNight[], adults: number, kids: number, preschool: number, power: boolean) => {
  const sites = Math.ceil((adults + kids + preschool) / 6)
  let total = 0
  nights.forEach((nt, i) => {
    const busy = nt.saturday || nt.month === 8 ? 1 : 0
    const site = i >= 1 ? pctOff(CAMP.site[busy], 20) : CAMP.site[busy]
    total += sites * (site + (power ? CAMP.power[busy] : 0)) + adults * CAMP.adult[busy] + kids * CAMP.kid[busy]
  })
  return total
}
{ // hg-waribiki-140: 6月の金曜1泊、大人2・小学生1・未就学児1、電源あり
  v.num('hg-waribiki-140', campFee([{ month: 6, saturday: false }], 2, 1, 1, true))
}
{ // hg-waribiki-141: 7月の金曜・土曜の2泊、大人4、電源なし
  v.num('hg-waribiki-141', campFee([{ month: 7, saturday: false }, { month: 7, saturday: true }], 4, 0, 0, false))
}
{ // hg-waribiki-142: 7月の金・土・日の3泊、大人6・小学生2・未就学児2、区画は最少、電源あり
  const nights = [{ month: 7, saturday: false }, { month: 7, saturday: true }, { month: 7, saturday: false }]
  v.num('hg-waribiki-142', campFee(nights, 6, 2, 2, true))
}
{ // hg-waribiki-143: 大人6,500・中学生以下4,500、1そう4〜6人、各ボートで最も高い1人が無料、大人5・子ども8
  const A = 5, K = 8, PA = 6500, PK = 4500
  // ボートごとの（大人, 子ども）の分け方をすべて調べる
  const splits = (n: number, k: number): number[][] =>
    k === 1 ? [[n]] : Array.from({ length: n + 1 }, (_, i) => i).flatMap((i) => splits(n - i, k - 1).map((r) => [i, ...r]))
  let best = Infinity
  for (let k = 1; k <= Math.floor((A + K) / 4); k++) { // 1そう4人以上なので、そう数は (人数÷4) 以下
    for (const as of splits(A, k)) for (const ks of splits(K, k)) {
      if (as.some((a, i) => a + ks[i] < 4 || a + ks[i] > 6)) continue
      const free = as.reduce((s, a, i) => s + (a > 0 ? PA : ks[i] > 0 ? PK : 0), 0)
      best = Math.min(best, PA * A + PK * K - free)
    }
  }
  v.num('hg-waribiki-143', best)
}
{ // hg-waribiki-144: 5,000以上5%・10,000以上10%・20,000以上15%（全体）、A6,000・B14,000をまとめて比で分ける → Aが安くなる額
  const rate = (x: number) => (x >= 20000 ? 15 : x >= 10000 ? 10 : x >= 5000 ? 5 : 0)
  const a = 6000, b = 14000
  const alone = pctOff(a, rate(a))
  const share = (pctOff(a + b, rate(a + b)) * a) / (a + b)
  v.num('hg-waribiki-144', alone - share)
}
{ // hg-waribiki-145: 5kgまで1泊3,000円、超えた1kgごと1泊300円（切り上げ）、8.4kg、3泊
  const grams = 8400, nights = 3
  v.num('hg-waribiki-145', (3000 + 300 * ceilDiv(Math.max(0, grams - 5000), 1000)) * nights)
}
{ // hg-waribiki-146: 大人ランチ平日1,800・土日2,200、ディナー3,200、小学生は半額、日曜ランチ・大人2・小学生1
  const adultFee = (day: string, meal: 'lunch' | 'dinner') => (meal === 'dinner' ? 3200 : day === '土' || day === '日' ? 2200 : 1800)
  const adult = adultFee('日', 'lunch')
  v.num('hg-waribiki-146', adult * 2 + adult / 2)
}
{ // hg-waribiki-147: 素泊まり7,800＋夕食2,600＋朝食900 vs 2食付き10,900、2人
  const d = ((7800 + 2600 + 900) - 10900) * 2
  v.text('hg-waribiki-147', d > 0 ? `2食付きのプランのほうが${d.toLocaleString('ja-JP')}円安い` : `素泊まりで食事を別に頼むほうが${(-d).toLocaleString('ja-JP')}円安い`)
}
{ // hg-waribiki-148: 税抜4,800円の15%引き → 消費税10%
  v.num('hg-waribiki-148', (pctOff(4800, 15) * 110) / 100)
}
{ // hg-waribiki-149: 料理5,000円（20人を超えた分は1,000円引き）、飲み放題1,800円、26人・飲み放題22人
  const n = 26, drink = 22
  v.num('hg-waribiki-149', 5000 * Math.min(n, 20) + 4000 * Math.max(0, n - 20) + 1800 * drink)
}
{ // hg-waribiki-150: 1人3,400円、誕生月の人1人無料、ほかの人は5人まで1割引、8人
  const others = 8 - 1, disc = Math.min(5, others)
  v.num('hg-waribiki-150', 0 + pctOff(3400, 10) * disc + 3400 * (others - disc))
}
{ // hg-waribiki-151: 来店1個（水曜2個）、15個で次の来店が無料、月・水・金に来店 → 無料までに代金を払った回数
  const week = [1, 2, 1] // 月・水・金
  let stamps = 0, paid = 0
  while (stamps < 15) { stamps += week[paid % 3]; paid++ }
  v.num('hg-waribiki-151', paid)
}
{ // hg-waribiki-152: 厚さ1cm以内、100g180・250g230・500g310・1kg360円、0.4cmの冊子120・140・160g → 最安
  const fee = (g: number) => (g <= 100 ? 180 : g <= 250 ? 230 : g <= 500 ? 310 : g <= 1000 ? 360 : Infinity)
  const books = [120, 140, 160], thick = 4 // 厚さは mm 単位（0.4cm＝4mm、1cm＝10mm）
  let best = Infinity
  // 3冊を荷物に割り当てる（荷物の番号 0〜2）
  for (const assign of product([[0, 1, 2], [0, 1, 2], [0, 1, 2]])) {
    let total = 0
    for (let p = 0; p < 3; p++) {
      const idx = assign.map((a, i) => (a === p ? i : -1)).filter((i) => i >= 0)
      if (!idx.length) continue
      if (idx.length * thick > 10) { total = Infinity; break }
      total += fee(idx.reduce((s, i) => s + books[i], 0))
    }
    best = Math.min(best, total)
  }
  v.num('hg-waribiki-152', best)
}
{ // hg-waribiki-153: 1個目定価・2個目3割引・3個目半額を3個ごとにくり返す、400円×7個
  const price = 400, n = 7
  let total = 0
  for (let i = 0; i < n; i++) total += i % 3 === 0 ? price : i % 3 === 1 ? pctOff(price, 30) : price / 2
  v.num('hg-waribiki-153', total)
}
{ // hg-waribiki-154: 1回230円、回数券10回分2,000円（日をまたいでよい）、1日乗車券700円、乗車4・2・3回
  const rides = [4, 2, 3]
  let best = Infinity
  for (const pass of product(rides.map(() => [false, true]))) {
    const cashRides = rides.reduce((s, r, i) => s + (pass[i] ? 0 : r), 0)
    for (let books = 0; books <= 2; books++) {
      const cost = 700 * pass.filter(Boolean).length + 2000 * books + 230 * Math.max(0, cashRides - 10 * books)
      best = Math.min(best, cost)
    }
  }
  v.num('hg-waribiki-154', best)
}
{ // hg-waribiki-155: 100kgまで10kgごと200円・超えた分10kgごと300円（切り上げ）、135kgと98kgを2回 vs まとめて1回
  const fee = (w: number) => 200 * ceilDiv(Math.min(w, 100), 10) + 300 * ceilDiv(Math.max(0, w - 100), 10)
  const w1 = 1420 - 1285, w2 = 1388 - 1290
  v.num('hg-waribiki-155', fee(w1 + w2) - (fee(w1) + fee(w2)))
}
{ // hg-waribiki-156: 18〜19時は30分ごと200円・19時以降30分ごと400円（それぞれ切り上げ）、合計2,600円 → 26日の時刻の範囲
  const fee = (t: number) => 200 * ceilDiv(Math.min(t, 60), 30) + 400 * ceilDiv(Math.max(0, t - 60), 30) // t：18時からの分
  const rest = 2600 - [20, 50, 70].reduce((s, t) => s + fee(t), 0)
  const ok = Array.from({ length: 6 * 60 }, (_, i) => i + 1).filter((t) => fee(t) === rest)
  if (!ok.length || ok.some((t, i) => i > 0 && t - ok[i - 1] !== 1)) throw new Error('hg-waribiki-156: 時刻の範囲が1つの区間にならない')
  const clock = (t: number) => { const m = 18 * 60 + t; return `${Math.floor(m / 60)}時${m % 60 ? `${m % 60}分` : ''}` }
  v.text('hg-waribiki-156', `${clock(ok[0] - 1)}を過ぎてから、${clock(ok[ok.length - 1])}まで`)
}
{ // hg-waribiki-157: 1コマ2,500円、12コマを超えた分は800円引き、20コマ
  const n = 20
  v.num('hg-waribiki-157', 2500 * Math.min(n, 12) + (2500 - 800) * Math.max(0, n - 12))
}
{ // hg-waribiki-158: 子ども1,600・大人800円、5人以上は合計から1,000円引き、大人2・子ども4
  const adults = 2, kids = 4
  const sum = 1600 * kids + 800 * adults
  v.num('hg-waribiki-158', adults + kids >= 5 ? sum - 1000 : sum)
}
{ // hg-waribiki-159: 対象商品の合計（割引前）5,000円以上で対象商品1割引、対象外は判定に含めない、対象2,800・1,600、対象外900
  const target = 2800 + 1600, other = 900
  v.num('hg-waribiki-159', (target >= 5000 ? pctOff(target, 10) : target) + other)
}
{ // hg-waribiki-160: 平日8〜19時は30秒ごと22円・ほかは30秒ごと11円、時間帯ごとに切り上げ、18:56:20〜19:04:50
  const sec = (h: number, m: number, s: number) => h * 3600 + m * 60 + s
  const start = sec(18, 56, 20), end = sec(19, 4, 50), border = sec(19, 0, 0)
  v.num('hg-waribiki-160', 22 * ceilDiv(border - start, 30) + 11 * ceilDiv(end - border, 30))
}
{ // hg-waribiki-161: 大人2・子ども3で5,100円、大人3・子ども1で5,200円 → 大人1人
  const hits: number[] = []
  for (let a = 1; a <= 5200; a++) {
    const c = 5200 - 3 * a
    if (c > 0 && 2 * a + 3 * c === 5100) hits.push(a)
  }
  if (hits.length !== 1) throw new Error('hg-waribiki-161: 参加費が1つに決まらない')
  v.num('hg-waribiki-161', hits[0])
}
{ // hg-waribiki-162: 20%引き（1点あたりの値引き2,000円まで）→ カードでさらに5%引き、15,000円
  const price = 15000
  const sale = price - Math.min((price * 20) / 100, 2000)
  v.num('hg-waribiki-162', pctOff(sale, 5))
}

// 163〜165: フェリーの運賃（未就学児は大人1人につき1人無料、乗用車に運転者1人分の2等運賃を含む、往復で旅客運賃1割引）
const FERRY = { adult: [3600, 6000], kid: [1800, 3000] } // [2等, 1等]
{ // 本文の表と検算用の値が一致しているか
  const passage = v.get('hg-waribiki-163').passage ?? ''
  const lines = [
    '| 大人（中学生以上） | 3,600円 | 6,000円 |', '| 小学生 | 1,800円 | 3,000円 |',
    '大人1人につき1人まで無料', '4m未満は12,000円、4m以上5m未満は15,000円、5m以上6m未満は18,000円',
    '運転する人1人分の2等の旅客運賃が含まれる', '旅客運賃が1割引',
  ]
  for (const line of lines) if (!passage.includes(line)) throw new Error(`hg-waribiki-163〜165: 本文に「${line}」が無い`)
}
const ferry = (adults: number, kids: number, preschool: number, carCm: number | null, grade: 0 | 1, roundTrip: boolean) => {
  const car = carCm === null ? 0 : carCm < 400 ? 12000 : carCm < 500 ? 15000 : carCm < 600 ? 18000 : NaN
  const payingAdults = adults - (carCm === null ? 0 : 1) // 運転する人は乗用車の運賃に含まれる（2等の場合）
  const paidPre = Math.max(0, preschool - adults)
  const passenger = payingAdults * FERRY.adult[grade] + (kids + paidPre) * FERRY.kid[grade]
  const oneWay = car + (roundTrip ? pctOff(passenger, 10) : passenger)
  return oneWay * (roundTrip ? 2 : 1)
}
{ // hg-waribiki-163: 大人2・小学生1・未就学児2、車なし、2等、片道
  v.num('hg-waribiki-163', ferry(2, 1, 2, null, 0, false))
}
{ // hg-waribiki-164: 大人3（1人が運転）・小学生2、4.7mの車、2等、片道
  v.num('hg-waribiki-164', ferry(3, 2, 0, 470, 0, false))
}
{ // hg-waribiki-165: 大人2（1人が運転）・小学生1・未就学児3、3.8mの車、2等、往復同時購入
  v.num('hg-waribiki-165', ferry(2, 1, 3, 380, 0, true))
}
{ // hg-waribiki-166: 10,000以上20,000未満で全体1割引・20,000以上で全体2割5分引き、支払い15,750円 → 割引前の金額をすべて
  const pay = (x: number) => (x >= 20000 ? (x * 75) / 100 : x >= 10000 ? (x * 90) / 100 : x)
  const hits = Array.from({ length: 200000 }, (_, i) => i + 1).filter((x) => pay(x) === 15750)
  if (!hits.length || hits.length > 2) throw new Error('hg-waribiki-166: 割引前の金額の数が想定外')
  const yen = (n: number) => `${n.toLocaleString('ja-JP')}円`
  v.text('hg-waribiki-166', hits.length === 1 ? `${yen(hits[0])}だけ` : `${yen(hits[0])}と${yen(hits[1])}の両方`)
}
{ // hg-waribiki-167: 1人1,000円、団体割引（15人以上で全員2割引）か学生割引（学生だけ3割引）、16人 → 学生割引が安くなる人数
  const n = 16
  const group = n >= 15 ? pctOff(1000, 20) * n : 1000 * n
  const student = (s: number) => pctOff(1000, 30) * s + 1000 * (n - s)
  const ok = Array.from({ length: n + 1 }, (_, s) => s).filter((s) => student(s) < group)
  if (!ok.length || ok[ok.length - 1] !== n || ok.some((s, i) => i > 0 && s - ok[i - 1] !== 1)) throw new Error('hg-waribiki-167: 範囲が「○人以上」にならない')
  v.num('hg-waribiki-167', ok[0])
}
{ // hg-waribiki-168: 定価12,500円の2割引 → クーポンx%引き → 消費税10%、8,000円以下にする最小の整数x
  const pay = (x: number) => (pctOff(pctOff(12500, 20), x) * 110) / 100
  const ok = Array.from({ length: 101 }, (_, x) => x).filter((x) => pay(x) <= 8000 + 1e-9)
  v.num('hg-waribiki-168', ok[0])
}

v.done()
