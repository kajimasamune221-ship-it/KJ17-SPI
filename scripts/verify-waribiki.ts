import { verify, parseNumber } from './verify-lib.ts'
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

v.done()
