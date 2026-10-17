/**
 * 仕事算（hg-shigoto）の検算。
 * 仕事全体（水槽の容量）を1とおき、各人・各管の単位時間あたりの仕事量を分数で表して、
 * 問題文の条件から日数・時間を計算し直して選択肢と照合する（答えの数値は直書きしない）。
 * 「何日目」「交互に作業」は1日ずつ進めて終わる日を数える。
 */
import { verify, gcd, nearlyEqual } from './verify-lib.ts'

const v = verify('higengo', 'shigoto')

/** 既約分数 */
class Fr {
  readonly n: number
  readonly d: number
  constructor(n: number, d = 1) {
    if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0) throw new Error(`不正な分数 ${n}/${d}`)
    if (d < 0) { n = -n; d = -d }
    const g = gcd(n, d) || 1
    this.n = n / g
    this.d = d / g
  }
  add(o: Fr | number): Fr { const b = fr(o); return new Fr(this.n * b.d + b.n * this.d, this.d * b.d) }
  sub(o: Fr | number): Fr { const b = fr(o); return new Fr(this.n * b.d - b.n * this.d, this.d * b.d) }
  mul(o: Fr | number): Fr { const b = fr(o); return new Fr(this.n * b.n, this.d * b.d) }
  div(o: Fr | number): Fr { const b = fr(o); return new Fr(this.n * b.d, this.d * b.n) }
  ge(o: Fr | number): boolean { const b = fr(o); return this.n * b.d >= b.n * this.d }
  get value(): number { return this.n / this.d }
}
const fr = (x: Fr | number) => (typeof x === 'number' ? new Fr(x) : x)
const f = (n: number, d = 1) => new Fr(n, d)
const ONE = f(1)
/** 1人（1本）で t（日・分・時間）かかるときの単位時間あたりの仕事量 */
const rate = (t: number) => f(1, t)
/** 単位時間あたりの仕事量の合計 */
const sum = (...rs: Fr[]) => rs.reduce((a, b) => a.add(b), f(0))

/** 「1時間30分」「11分15秒」「9分後」などを分に直す。時間の表記がなければ null */
function toMinutes(s: string): number | null {
  const h = s.match(/(\d+(?:\.\d+)?)時間/)
  const m = s.match(/(\d+(?:\.\d+)?)分/)
  const sec = s.match(/(\d+(?:\.\d+)?)秒/)
  if (!h && !m && !sec) return null
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0) + (sec ? Number(sec[1]) / 60 : 0)
}
/** 分で表した値と、時間表記の選択肢を照合する */
function minutes(id: string, value: Fr) {
  v.match(id, (c) => { const x = toMinutes(c); return x !== null && nearlyEqual(x, value.value) }, `${value.value}分`)
}
/** 毎日 dailyRates[(day-1) % len] ずつ進めたとき、累計が1以上になる日（最終日は途中で終わっても1日） */
function finishDay(dailyRates: Fr[]): number {
  let done = f(0)
  for (let day = 1; day <= 1000; day++) {
    done = done.add(dailyRates[(day - 1) % dailyRates.length])
    if (done.ge(ONE)) return day
  }
  throw new Error('終わらない')
}

{ // 001: A14日、B35日 → 2人で
  v.num('hg-shigoto-001', ONE.div(sum(rate(14), rate(35))).value)
}
{ // 002: A21分、B28分 → 2人で（分）
  minutes('hg-shigoto-002', ONE.div(sum(rate(21), rate(28))))
}
{ // 003: A18日、B24日、C36日 → 3人で
  v.num('hg-shigoto-003', ONE.div(sum(rate(18), rate(24), rate(36))).value)
}
{ // 004: 給水A30分、排水B45分を同時に開ける（分）
  minutes('hg-shigoto-004', ONE.div(rate(30).sub(rate(45))))
}
{ // 005: AとBで14日、A21日 → B1人
  const b = rate(14).sub(rate(21))
  v.num('hg-shigoto-005', ONE.div(b).value)
}
{ // 006: A16日の仕事をAが6日 → 残りの割合
  const r = ONE.sub(rate(16).mul(6))
  v.frac('hg-shigoto-006', r.n, r.d)
}
{ // 007: 4人で18日 → 6人で（1人1日の仕事量は同じ）
  const total = 4 * 18
  v.num('hg-shigoto-007', total / 6)
}
{ // 008: A5日、B8日の2人で、何日目に終わるか
  v.num('hg-shigoto-008', finishDay([sum(rate(5), rate(8))]))
}
{ // 009: A16日、B24日。2人で6日 → 残りをB1人で
  const a = rate(16), b = rate(24)
  const rest = ONE.sub(sum(a, b).mul(6))
  v.num('hg-shigoto-009', rest.div(b).value)
}
{ // 010: A20日、B30日。Aが5日 → 6日目から2人。全体の日数
  const a = rate(20), b = rate(30), solo = 5
  const rest = ONE.sub(a.mul(solo))
  v.num('hg-shigoto-010', rest.div(sum(a, b)).add(solo).value)
}
{ // 011: 4人で6時間。3人で2時間 → 5人に増やす。5人の時間（時間→分）
  const total = 4 * 6
  const rest = total - 3 * 2
  minutes('hg-shigoto-011', f(rest, 5).mul(60))
}
{ // 012: A12日、B15日、C20日。3人で2日 → Cが抜けてAとB。全体の日数
  const a = rate(12), b = rate(15), c = rate(20), first = 2
  const rest = ONE.sub(sum(a, b, c).mul(first))
  v.num('hg-shigoto-012', rest.div(sum(a, b)).add(first).value)
}
{ // 013: A4時間、B6時間 → 2人で（時間→分）
  minutes('hg-shigoto-013', ONE.div(sum(rate(4), rate(6))).mul(60))
}
{ // 014: 給水18分、排水栓を開けたままだと30分 → 排水栓だけで空にする時間（分）
  const drain = rate(18).sub(rate(30))
  minutes('hg-shigoto-014', ONE.div(drain))
}
{ // 015: A:B＝4:3、A14日 → 2人で
  const a = rate(14), b = a.mul(f(3, 4))
  v.num('hg-shigoto-015', ONE.div(sum(a, b)).value)
}

// 016〜018（組問）: 給水A24分、給水B40分、排水C60分
const A = rate(24), B = rate(40), C = rate(60)
{ // 016: Cを閉じてAとB
  minutes('hg-shigoto-016', ONE.div(sum(A, B)))
}
{ // 017: Cを開けたままAとB
  minutes('hg-shigoto-017', ONE.div(sum(A, B).sub(C)))
}
{ // 018: Aだけで12分 → その後A・B・Cを開けた状態。全体の時間
  const solo = 12
  const rest = ONE.sub(A.mul(solo))
  minutes('hg-shigoto-018', rest.div(sum(A, B).sub(C)).add(solo))
}

{ // 019: A12日、B24日。Aが途中で3日休む（Bは全日）。a(t−3)＋bt＝1 → t
  const a = rate(12), b = rate(24), off = 3
  const t = ONE.add(a.mul(off)).div(sum(a, b))
  v.num('hg-shigoto-019', t.value)
}
{ // 020: A＋B10日、B＋C15日、C＋A18日 → C1人
  const ab = rate(10), bc = rate(15), ca = rate(18)
  const c = bc.add(ca).sub(ab).div(2)
  v.num('hg-shigoto-020', ONE.div(c).value)
}
{ // 021: 給水A30分、B45分。同時に始め途中でBを止め、24分で満水 → Bを止めた時刻（分後）
  const a = rate(30), b = rate(45), total = 24
  const bTime = ONE.sub(a.mul(total)).div(b)
  minutes('hg-shigoto-021', bTime)
}
{ // 022: A6日、B9日が1日ずつ交互（Aから）
  v.num('hg-shigoto-022', finishDay([rate(6), rate(9)]))
}
{ // 023: A18日、B24日。Aが最初から、途中からBが加わり12日で終了 → Aが1人で作業した日数
  const a = rate(18), b = rate(24), total = 12
  const bDays = ONE.sub(a.mul(total)).div(b)
  v.num('hg-shigoto-023', f(total).sub(bDays).value)
}
{ // 024: A6時間、B9時間、C18時間。3人で1時間 → Cが抜けて1時間 → Bが抜けて残りをA（時間→分）
  const a = rate(6), b = rate(9), c = rate(18)
  const done = sum(a, b, c).mul(1).add(sum(a, b).mul(1))
  const hours = ONE.sub(done).div(a).add(2)
  minutes('hg-shigoto-024', hours.mul(60))
}

// ---- 025〜048（第2回の追加分） ----

/** 連立方程式 a1x＋b1y＝c1、a2x＋b2y＝c2 を分数で解く */
function solve2(a1: Fr | number, b1: Fr | number, c1: Fr | number, a2: Fr | number, b2: Fr | number, c2: Fr | number): [Fr, Fr] {
  const det = fr(a1).mul(b2).sub(fr(a2).mul(b1))
  const x = fr(c1).mul(b2).sub(fr(c2).mul(b1)).div(det)
  const y = fr(a1).mul(c2).sub(fr(a2).mul(c1)).div(det)
  return [x, y]
}

{ // 025: A45分、B90分 → 2人で（分）
  minutes('hg-shigoto-025', ONE.div(sum(rate(45), rate(90))))
}
{ // 026: 同じ性能のコピー機3台で40分 → 5台で（分）
  const total = 3 * 40
  minutes('hg-shigoto-026', f(total, 5))
}
{ // 027: Aは1日に1/10、Bは1日に1/15。2人で4日 → 終わった割合
  const done = sum(f(1, 10), f(1, 15)).mul(4)
  v.frac('hg-shigoto-027', done.n, done.d)
}
{ // 028: AとBで6時間、B15時間 → A1人（時間→分）
  const a = rate(6).sub(rate(15))
  minutes('hg-shigoto-028', ONE.div(a).mul(60))
}
{ // 029: 排水ポンプA4時間、B12時間 → 2台同時（時間→分）
  minutes('hg-shigoto-029', ONE.div(sum(rate(4), rate(12))).mul(60))
}
{ // 030: 6人で10日 → 4日で終えるのに必要な人数（全部で）
  const total = 6 * 10
  v.num('hg-shigoto-030', Math.ceil(total / 4))
}
{ // 031: 6日で2/5 → 同じペースで残りにかかる日数
  const perDay = f(2, 5).div(6)
  const rest = ONE.sub(f(2, 5))
  v.num('hg-shigoto-031', rest.div(perDay).value)
}
{ // 032: 1日に3/20ずつ → 何日目
  v.num('hg-shigoto-032', finishDay([f(3, 20)]))
}
{ // 033: 3人で4日、A12日、B10日 → C1人
  const c = rate(4).sub(rate(12)).sub(rate(10))
  v.num('hg-shigoto-033', ONE.div(c).value)
}
{ // 034: A20日。AとBで6日 → 残りをAが4日 → B1人
  const a = rate(20), both = 6, solo = 4
  const b = ONE.sub(a.mul(both + solo)).div(both)
  v.num('hg-shigoto-034', ONE.div(b).value)
}
{ // 035: 5人で12日。はじめ4日は5人 → 5日目から増員して9日で終了 → 増やした人数
  const people = 5, total = people * 12, first = 4, end = 9
  const after = (total - people * first) / (end - first)
  v.num('hg-shigoto-035', after - people)
}
{ // 036: Aの速さはBの1.5倍、2人で12日 → A1人
  const ratio = f(3, 2) // A÷B
  const a = rate(12).mul(ratio).div(ratio.add(1))
  v.num('hg-shigoto-036', ONE.div(a).value)
}
{ // 037: A24日。最初6日は通常、7日目から能率1.5倍 → 全体の日数
  const normal = rate(24), first = 6
  const rest = ONE.sub(normal.mul(first))
  v.num('hg-shigoto-037', rest.div(normal.mul(f(3, 2))).add(first).value)
}
{ // 038: A15日、B25日の2人で月曜日から。土日は休み → 終わる曜日
  const workDay = finishDay([sum(rate(15), rate(25))])
  const weekdays = ['月曜日', '火曜日', '水曜日', '木曜日', '金曜日']
  v.text('hg-shigoto-038', weekdays[(workDay - 1) % 5])
}
{ // 039: A30日、B60日、C12日。AとBで2日 → AがCと交代してBとC → 全体の日数
  const a = rate(30), b = rate(60), c = rate(12), first = 2
  const rest = ONE.sub(sum(a, b).mul(first))
  v.num('hg-shigoto-039', rest.div(sum(b, c)).add(first).value)
}
{ // 040: A12日、B18日。Bだけが途中で休み、8日で終了 → Bが休んだ日数
  const a = rate(12), b = rate(18), total = 8
  const bDays = ONE.sub(a.mul(total)).div(b)
  v.num('hg-shigoto-040', f(total).sub(bDays).value)
}

// 041〜043（組問 shigoto-r2-1）: 最初600人、毎分10人ずつ加わる、ゲート1つで毎分25人
const QUEUE = 600, JOIN = 10, GATE = 25
/** ゲート g 個で列がなくなるまでの時間（分） */
const clearTime = (g: number) => f(QUEUE, GATE * g - JOIN)
{ // 041: ゲート1つ
  minutes('hg-shigoto-041', clearTime(1))
}
{ // 042: ゲート2つ
  minutes('hg-shigoto-042', clearTime(2))
}
{ // 043: 8分以内に列をなくすのに必要な最少のゲート数
  const limit = 8
  let g = 1
  while (GATE * g <= JOIN || !f(limit).ge(clearTime(g))) g++
  v.num('hg-shigoto-043', g)
}

{ // 044: AとBで12日、A4日＋B28日でも終わる → A1人
  const [a] = solve2(12, 12, 1, 4, 28, 1)
  v.num('hg-shigoto-044', ONE.div(a).value)
}
{ // 045: 大人2人＋子ども1人で12時間、大人1人＋子ども4人でも12時間 → 大人1人（時間）
  // (2a＋c)×12＝1、(a＋4c)×12＝1
  const [a] = solve2(24, 12, 1, 12, 48, 1)
  v.num('hg-shigoto-045', ONE.div(a).value)
}
{ // 046: A12日、B8日、C6日がA→B→Cの順に1日ずつ交代 → 何日目
  v.num('hg-shigoto-046', finishDay([rate(12), rate(8), rate(6)]))
}
{ // 047: A6時間、B10時間。Aが始めて途中でBと交代、7時間で終了 → Aの作業時間（時間→分）
  const a = rate(6), b = rate(10), total = 7
  const x = ONE.sub(b.mul(total)).div(a.sub(b))
  minutes('hg-shigoto-047', x.mul(60))
}
{ // 048: 湧き水のある井戸。ポンプ3台で30分、4台で20分 → 6台で（分）
  const n1 = 3, t1 = 30, n2 = 4, t2 = 20, n3 = 6
  const inflow = f(n1 * t1 - n2 * t2, t1 - t2)
  const initial = f(n2 * t2).sub(inflow.mul(t2))
  minutes('hg-shigoto-048', initial.div(f(n3).sub(inflow)))
}

// ---- 049〜072（第3回の追加分） ----

/** 0時からの経過分を「午前11時」「正午」「午後2時20分」の形にする */
function clock(min: number): string {
  if (!Number.isInteger(min)) throw new Error(`時刻が分単位で割り切れない: ${min}`)
  if (min === 12 * 60) return '正午'
  const h = Math.floor(min / 60), m = min % 60
  const head = h < 12 ? `午前${h}時` : `午後${h - 12}時`
  return m ? `${head}${m}分` : head
}

{ // 049: 雪かき A40分、B1時間（60分） → 2人で（分）
  minutes('hg-shigoto-049', ONE.div(sum(rate(40), rate(60))))
}
{ // 050: A10日、B14日の2人で最後まで → Aが受け持った割合（Aの1日分×2人の日数）
  const a = rate(10), b = rate(14)
  const days = ONE.div(sum(a, b))
  const share = a.mul(days)
  v.frac('hg-shigoto-050', share.n, share.d)
}
{ // 051: 栓だけで12分で空、蛇口だけで20分で満杯 → 両方で空になるまで（分）
  minutes('hg-shigoto-051', ONE.div(rate(12).sub(rate(20))))
}
{ // 052: 6人×1日8時間×10日 → 5人×1日6時間で何日
  const total = 6 * 8 * 10
  v.num('hg-shigoto-052', total / (5 * 6))
}
{ // 053: Aは1日1/6、Bは1日1/15 → 2人で何日目
  v.num('hg-shigoto-053', finishDay([sum(f(1, 6), f(1, 15))]))
}
{ // 054: A8日、B12日。Aが2日 → 残りをB1人。全体の日数
  const a = rate(8), b = rate(12), solo = 2
  v.num('hg-shigoto-054', ONE.sub(a.mul(solo)).div(b).add(solo).value)
}
{ // 055: 2人で3時間で3/4、A6時間 → B1人（時間）
  const both = f(3, 4).div(3)
  const b = both.sub(rate(6))
  v.num('hg-shigoto-055', ONE.div(b).value)
}
{ // 056: はじめ360人、窓口1つ毎分12人、窓口2つで20分 → 毎分加わる人数
  const initial = 360, perWindow = 12, windows = 2, t = 20
  v.num('hg-shigoto-056', (perWindow * windows * t - initial) / t)
}
{ // 057: A2時間30分（150分）、B3時間45分（225分） → 2人で（分）
  minutes('hg-shigoto-057', ONE.div(sum(rate(150), rate(225))))
}
{ // 058: A12日、B6日。2人で行うと各人の仕事量が2割減（0.8倍）
  const r = sum(rate(12), rate(6)).mul(f(8, 10))
  v.num('hg-shigoto-058', ONE.div(r).value)
}
{ // 059: A8日、B10日、C20日の3人 → 何日目
  v.num('hg-shigoto-059', finishDay([sum(rate(8), rate(10), rate(20))]))
}

// 060〜062（組問 shigoto-r3-1）: 印刷機A10時間、B15時間、C30時間
const PA = rate(10), PB = rate(15), PC = rate(30)
{ // 060: 3台同時（時間→分）
  minutes('hg-shigoto-060', ONE.div(sum(PA, PB, PC)).mul(60))
}
{ // 061: 3台で2時間 → Bが止まり残りをAとC。全体（時間→分）
  const first = 2
  const rest = ONE.sub(sum(PA, PB, PC).mul(first))
  minutes('hg-shigoto-061', rest.div(sum(PA, PC)).add(first).mul(60))
}
{ // 062: Aだけが途中で止まり、BとCは7時間動き続けて終了 → Aが止まっていた時間（時間→分）
  const total = 7
  const aWork = ONE.sub(sum(PB, PC).mul(total)).div(PA)
  minutes('hg-shigoto-062', f(total).sub(aWork).mul(60))
}

{ // 063: ベテラン＝新人1.5人分。ベテラン2人＋新人3人で8日 → 新人4人
  const vet = f(3, 2)
  const total = vet.mul(2).add(3).mul(8)
  v.num('hg-shigoto-063', total.div(4).value)
}
{ // 064: A8時間、B16時間。午前9時に2人で開始、Aが途中で抜けて午後3時に終了 → Aが抜けた時刻
  const start = 9 * 60, end = 15 * 60
  const hours = (end - start) / 60
  const aHours = ONE.sub(rate(16).mul(hours)).div(rate(8))
  v.text('hg-shigoto-064', clock(start + aHours.mul(60).value))
}
{ // 065: A12日、B24日、C8日。A1人で開始、4日目からB、6日目からCも → 全体の日数
  const a = rate(12), b = rate(24), c = rate(8)
  const daily = (day: number) => (day >= 6 ? sum(a, b, c) : day >= 4 ? sum(a, b) : a)
  let done = f(0), day = 0
  while (!done.ge(ONE)) { day++; done = done.add(daily(day)) }
  v.num('hg-shigoto-065', day)
}
{ // 066: 列に毎分10人。開場後は改札機3台（1台毎分15人）で12分で列がなくなる → 列ができ始めたのは何分前
  const join = 10, gate = 15, gates = 3, t = 12
  const atOpen = gate * gates * t - join * t
  v.num('hg-shigoto-066', atOpen / join)
}
{ // 067: ABC6日、AB9日、BC12日 → B1人（(A+B)+(B+C)−(A+B+C)）
  const abc = rate(6), ab = rate(9), bc = rate(12)
  const b = ab.add(bc).sub(abc)
  v.num('hg-shigoto-067', ONE.div(b).value)
}
{ // 068: A+B 18分、A−C 45分、B−C 90分 → Aだけ（分）
  const ab = rate(18), ac = rate(45), bc = rate(90)
  const a = ab.add(ac.sub(bc)).div(2) // (A+B)+(A−B) = 2A
  minutes('hg-shigoto-068', ONE.div(a))
}
{ // 069: 通常20日、途中から能率2倍、14日で終了 → 通常の速さの日数
  const normal = rate(20), fast = normal.mul(2), total = 14
  // normal×x＋fast×(total−x)＝1
  const x = fast.mul(total).sub(1).div(fast.sub(normal))
  v.num('hg-shigoto-069', x.value)
}
{ // 070: A9日（毎日）、B12日（奇数日だけ） → 何日目
  v.num('hg-shigoto-070', finishDay([sum(rate(9), rate(12)), rate(9)]))
}
{ // 071: 羊24頭で9日、18頭で15日 → 36頭（羊1頭1日分＝1）
  const [h1, d1, h2, d2, h3] = [24, 9, 18, 15, 36]
  const grow = f(h2 * d2 - h1 * d1, d2 - d1)
  const initial = f(h1 * d1).sub(grow.mul(d1))
  v.num('hg-shigoto-071', initial.div(f(h3).sub(grow)).value)
}
{ // 072: ロボット2台で6時間、3台で3時間 → 1時間20分以内に終える最少台数
  const [n1, t1, n2, t2] = [2, 6, 3, 3]
  const inflow = f(n1 * t1 - n2 * t2, t1 - t2)
  const initial = f(n1 * t1).sub(inflow.mul(t1))
  const limit = f(80, 60)
  const ok = (n: number) => { const net = f(n).sub(inflow); return net.value > 0 && limit.ge(initial.div(net)) }
  let n = 1
  while (!ok(n)) n++
  v.num('hg-shigoto-072', n)
}


// ---- 073〜120（3倍化の追加分） ----

/** 給水・排水を phases の順にくり返したとき、水の量（満水＝1）が初めて1になる時刻（分）。phases は [1分あたりの増減, 分] */
function fillTimeCycle(phases: [Fr, number][]): Fr {
  let level = f(0), t = f(0)
  for (let k = 0; k < 1000; k++) {
    const [r, dur] = phases[k % phases.length]
    if (r.value > 0 && level.add(r.mul(dur)).ge(ONE)) return t.add(ONE.sub(level).div(r))
    level = level.add(r.mul(dur))
    if (level.value < 0) level = f(0)
    t = t.add(dur)
  }
  throw new Error('満水にならない')
}
/** ニュートン算：n1台でt1、n2台でt2かかる（1台1単位時間の量を1）→ [はじめの量, 単位時間に増える量] */
function newtonBase(n1: number, t1: number, n2: number, t2: number): [Fr, Fr] {
  const inflow = f(n1 * t1 - n2 * t2, t1 - t2)
  return [f(n1 * t1).sub(inflow.mul(t1)), inflow]
}

{ // 073: 窓ガラス A3時間、B7時間 → 2人で（時間→分）
  minutes('hg-shigoto-073', ONE.div(sum(rate(3), rate(7))).mul(60))
}
{ // 074: ホースA36分、B45分 → 2本同時（分）
  minutes('hg-shigoto-074', ONE.div(sum(rate(36), rate(45))))
}
{ // 075: AとBで6時間、A8時間 → B1人（時間→分）
  minutes('hg-shigoto-075', ONE.div(rate(6).sub(rate(8))).mul(60))
}
{ // 076: A12時間、B20時間。2人で3時間 → 残りの割合
  const rest = ONE.sub(sum(rate(12), rate(20)).mul(3))
  v.frac('hg-shigoto-076', rest.n, rest.d)
}
{ // 077: フォークリフト1台＝作業員5人分。リフト2台＋作業員4人で6日 → 作業員12人
  const lift = 5, total = (lift * 2 + 4) * 6
  v.num('hg-shigoto-077', total / 12)
}
{ // 078: 1日6時間ずつで A8日、B12日。2人で毎日6時間 → 最終日の作業時間（時間→分）
  const perDay = 6
  const a = rate(perDay * 8), b = rate(perDay * 12) // 1時間あたり
  const hours = ONE.div(sum(a, b))
  const fullDays = Math.ceil(hours.value / perDay) - 1
  minutes('hg-shigoto-078', hours.sub(perDay * fullDays).mul(60))
}
{ // 079: A12日、B18日、C9日。AとBで3日 → Bが抜けてCが加わりAとCで残り → 全体の日数
  const a = rate(12), b = rate(18), c = rate(9), first = 3
  const rest = ONE.sub(sum(a, b).mul(first))
  v.num('hg-shigoto-079', rest.div(sum(a, c)).add(first).value)
}
{ // 080: 2人で8日の予定、B24日。Aが休んで10日かかった（Bは毎日） → Aが休んだ日数
  const both = rate(8), b = rate(24), days = 10
  const a = both.sub(b)
  const aDays = ONE.sub(b.mul(days)).div(a)
  v.num('hg-shigoto-080', f(days).sub(aDays).value)
}
{ // 081: 窓口3つで24分、5つで8分 → 8つ（分）
  const [initial, inflow] = newtonBase(3, 24, 5, 8)
  minutes('hg-shigoto-081', initial.div(f(8).sub(inflow)))
}
{ // 082: 給水A20分、排水B40分。Aだけ10分 → Bだけ5分 をくり返す → 満水の時刻（分）
  minutes('hg-shigoto-082', fillTimeCycle([[rate(20), 10], [f(0).sub(rate(40)), 5]]))
}
{ // 083: 2人で6日、その時点でAの量＝Bの量×2。その後B1人で6日 → A1人の日数
  const k = 2, both = 6, solo = 6
  // Bの1日の量を b とすると、both×(k×b＋b)＋solo×b＝1
  const b = ONE.div(both * (k + 1) + solo)
  v.num('hg-shigoto-083', ONE.div(b.mul(k)).value)
}
{ // 084: A10日、B15日、C30日。AB → BC → CA の順に2人ずつ日替わり → 何日目
  const a = rate(10), b = rate(15), c = rate(30)
  v.num('hg-shigoto-084', finishDay([sum(a, b), sum(b, c), sum(c, a)]))
}

{ // 085: 餃子 A60分、B90分、C180分 → 3人で（分）
  minutes('hg-shigoto-085', ONE.div(sum(rate(60), rate(90), rate(180))))
}
{ // 086: 同じ性能のミシン5台で12時間 → 8台（時間→分）
  minutes('hg-shigoto-086', f(5 * 12, 8).mul(60))
}
{ // 087: A8日、B16日。AとBで2日 → Aが抜けて残りをB → 全体の日数
  const a = rate(8), b = rate(16), both = 2
  v.num('hg-shigoto-087', ONE.sub(sum(a, b).mul(both)).div(b).add(both).value)
}
{ // 088: はじめ168人、毎分4人加わる、レーン1本毎分6人 × 3本（分）
  minutes('hg-shigoto-088', f(168, 6 * 3 - 4))
}
{ // 089: 450通、A90分、B135分。同時に始めて同時に終わるように分担 → Aの通数
  const total = 450, a = f(total, 90), b = f(total, 135)
  const time = f(total).div(a.add(b))
  v.num('hg-shigoto-089', a.mul(time).value)
}
{ // 090: いま満水の1/4。ポンプA12時間、B18時間（空→満水） → 満水まで（時間→分）
  const rest = ONE.sub(f(1, 4))
  minutes('hg-shigoto-090', rest.div(sum(rate(12), rate(18))).mul(60))
}
{ // 091: A16日、B48日。2人で行うとそれぞれ20%増 → 日数
  const boost = f(6, 5)
  v.num('hg-shigoto-091', ONE.div(sum(rate(16), rate(48)).mul(boost)).value)
}
{ // 092: 給水A36分、排水B72分。途中でBが開いて50分で満水 → Bが開いた時刻（分後）
  const a = rate(36), b = rate(72), total = 50
  // Aは total 分ずっと給水し、Bは (total − x) 分開いていた：a×total − b×(total − x)＝1
  const bOpen = a.mul(total).sub(1).div(b)
  minutes('hg-shigoto-092', f(total).sub(bOpen))
}
{ // 093: A9日、B18日。A・A・B の順に1日ずつ → 何日目
  v.num('hg-shigoto-093', finishDay([rate(9), rate(9), rate(18)]))
}
{ // 094: Aが1人なら (22−2) 日。A:B＝5:4。途中からBに交代して22日 → Aの日数
  const total = 22, delay = 2
  const a = rate(total - delay), b = a.mul(f(4, 5))
  // a×x＋b×(total−x)＝1
  const x = ONE.sub(b.mul(total)).div(a.sub(b))
  v.num('hg-shigoto-094', x.value)
}
{ // 095: 熟練2人＋見習い2人で9日、熟練1人＋見習い4人で12日 → 見習い6人
  // 熟練1人＝a（見習い1人＝1）：(2a＋2)×9＝(a＋4)×12
  const a = f(4 * 12 - 2 * 9, 2 * 9 - 12)
  const total = a.mul(2).add(2).mul(9)
  v.num('hg-shigoto-095', total.div(6).value)
}
{ // 096: 同じ量の仕事P・Q。A（P）15日、B（Q）20日、C12日。CはPからQへ移り、同時に終わる → CがPにいた日数
  const a = rate(15), b = rate(20), c = rate(12)
  const days = f(2).div(sum(a, b, c))
  const cOnP = ONE.sub(a.mul(days)).div(c)
  v.num('hg-shigoto-096', cOnP.value)
}

{ // 097: 排水口AとBで6分、Aだけ10分 → Bだけ（分）
  minutes('hg-shigoto-097', ONE.div(rate(6).sub(rate(10))))
}
{ // 098: Bの1日の量＝Aの3/4、A12日 → B1人
  v.num('hg-shigoto-098', ONE.div(rate(12).mul(f(3, 4))).value)
}
{ // 099: A7日、B14日 → 2人で何日目
  v.num('hg-shigoto-099', finishDay([sum(rate(7), rate(14))]))
}
{ // 100: A10日、B15日。2人で作業、雨で何日か休んで全部で9日 → 休んだ日数
  const work = ONE.div(sum(rate(10), rate(15)))
  v.num('hg-shigoto-100', f(9).sub(work).value)
}
{ // 101: AとBで10日。Aが3日＋2人で8日でも終わる → B1人
  const both = rate(10)
  const a = ONE.sub(both.mul(8)).div(3)
  v.num('hg-shigoto-101', ONE.div(both.sub(a)).value)
}
{ // 102: 部屋Qの床＝部屋Pの1.5倍。AはPを8日、BはQを36日 → 2人でQ
  const aOnQ = rate(8).div(f(3, 2)), b = rate(36)
  v.num('hg-shigoto-102', ONE.div(sum(aOnQ, b)).value)
}
{ // 103: 14人で8日の予定。はじめ3日は14人、4日目から減って2日遅れ → 移った人数
  const people = 14, plan = 8, first = 3, delay = 2
  const rest = people * plan - people * first
  const after = rest / (plan + delay - first)
  v.num('hg-shigoto-103', people - after)
}
{ // 104: A10時間、B15時間。A1人で2時間 → 2人で3時間 → B1人で残り（時間→分）
  const a = rate(10), b = rate(15)
  const done = a.mul(2).add(sum(a, b).mul(3))
  minutes('hg-shigoto-104', ONE.sub(done).div(b).add(2 + 3).mul(60))
}
{ // 105: はじめ480人、毎分12人加わる、ゲート1つ毎分18人。10分間は2つ → 4つ（分）
  const queue = 480, join = 12, gate = 18, first = 10
  const left = queue - (gate * 2 - join) * first
  minutes('hg-shigoto-105', f(left, gate * 4 - join).add(first))
}
{ // 106: Aは2人より6日多い、Bは2人の3倍の日数 → 2人の日数
  const extra = 6, k = 3
  // 2人の日数をTとすると、Aの1日の量＝1/T−1/(kT) → Aの日数＝T×k/(k−1)。T×k/(k−1)−T＝extra
  const t = f(extra).div(f(k, k - 1).sub(1))
  const check = rate(t.value).sub(f(1).div(t.mul(k))).sub(f(1).div(t.add(extra)))
  if (check.n !== 0) throw new Error('hg-shigoto-106: 条件に合わない')
  v.num('hg-shigoto-106', t.value)
}
{ // 107: A6日、B18日、C9日。Aが1/3 → Bが残りの半分 → BとCで残り → 全体の日数
  const a = rate(6), b = rate(18), c = rate(9)
  const p1 = f(1, 3), p2 = ONE.sub(p1).div(2), p3 = ONE.sub(p1).sub(p2)
  v.num('hg-shigoto-107', p1.div(a).add(p2.div(b)).add(p3.div(sum(b, c))).value)
}
{ // 108: ポンプ4台で30分、6台で15分 → 5台で10分のあと7台（分）
  const [initial, inflow] = newtonBase(4, 30, 6, 15)
  const first = 10
  const left = initial.sub(f(5).sub(inflow).mul(first))
  minutes('hg-shigoto-108', left.div(f(7).sub(inflow)).add(first))
}

{ // 109: ワックスがけ A1時間50分（110分）、B2時間12分（132分） → 2人で（分）
  minutes('hg-shigoto-109', ONE.div(sum(rate(60 + 50), rate(2 * 60 + 12))))
}
{ // 110: AとBで1時間45分（105分）、A3時間（180分） → B1人（分）
  minutes('hg-shigoto-110', ONE.div(rate(105).sub(rate(180))))
}
{ // 111: 12人で5日 → 3日で終えるのに増やす人数
  const total = 12 * 5
  v.num('hg-shigoto-111', Math.ceil(total / 3) - 12)
}
{ // 112: 未発送480個、毎日40個増える、窯1台で1日80個 × 2台 → 何日後
  v.num('hg-shigoto-112', f(480, 80 * 2 - 40).value)
}
{ // 113: 給水A20分、B60分。2本で8分 → Bが止まりAだけ（分）
  const a = rate(20), b = rate(60), first = 8
  const rest = ONE.sub(sum(a, b).mul(first))
  minutes('hg-shigoto-113', rest.div(a).add(first))
}
{ // 114: Aの3日分＝Bの5日分、A16日 → 2人で
  const a = rate(16), b = a.mul(f(3, 5))
  v.num('hg-shigoto-114', ONE.div(sum(a, b)).value)
}
{ // 115: A5時間、B10時間。9時A → 10時からA・B → 正午〜13時休み → 13時からB → 終わる時刻
  const a = rate(5), b = rate(10)
  const done = a.mul(1).add(sum(a, b).mul(2))
  const bHours = ONE.sub(done).div(b)
  v.text('hg-shigoto-115', clock(13 * 60 + bHours.mul(60).value))
}
{ // 116: A2時間、B5時間。A→Bに交代して3時間 → Bの時間（時間→分）
  const a = rate(2), b = rate(5), total = 3
  // a×x＋b×(total−x)＝1（xはAの時間）
  const x = ONE.sub(b.mul(total)).div(a.sub(b))
  minutes('hg-shigoto-116', f(total).sub(x).mul(60))
}
{ // 117: 1/3入った状態から A＋B（給水−排水）で40分で満水、Bだけで10分で空 → Aだけで空から満水（分）
  const start = f(1, 3)
  const b = start.div(10)
  const net = ONE.sub(start).div(40)
  minutes('hg-shigoto-117', ONE.div(net.add(b)))
}
{ // 118: A6日＋B8日＝A3日＋B12日＝全体 → B1人
  const [, b] = solve2(6, 8, 1, 3, 12, 1)
  v.num('hg-shigoto-118', ONE.div(b).value)
}
{ // 119: A12日、B18日。Aは月水金、Bは火木土、日曜休み。月曜にAから → 何日目（日曜も数える）
  const a = rate(12), b = rate(18), none = f(0)
  v.num('hg-shigoto-119', finishDay([a, b, a, b, a, b, none]))
}
{ // 120: A12日、B24日。Aが1人でx日 → 2人で2x日 → 全体の日数
  const a = rate(12), b = rate(24)
  const x = ONE.div(a.add(sum(a, b).mul(2)))
  v.num('hg-shigoto-120', x.mul(3).value)
}

{ // 121: 障子 A50分、B1時間15分（75分） → 2人で（分）
  minutes('hg-shigoto-121', ONE.div(sum(rate(50), rate(60 + 15))))
}
{ // 122: 池540L、毎分18L入り6L流れ出る（分）
  const cap = 540, inflow = 18, leak = 6
  minutes('hg-shigoto-122', f(cap, inflow - leak))
}
{ // 123: 大人6人で4時間、子ども＝大人の1/2 → 大人2人＋子ども4人（時間→分）
  const adult = f(1), child = f(1, 2)
  const total = adult.mul(6 * 4)
  minutes('hg-shigoto-123', total.div(adult.mul(2).add(child.mul(4))).mul(60))
}
{ // 124: AとB 1時間12分（72分）、A 2時間（120分） → B1人（分）
  minutes('hg-shigoto-124', ONE.div(rate(60 + 12).sub(rate(2 * 60))))
}
{ // 125: A＝Bの2倍。2人で6日で3/4 → 残りをB1人
  const doneShare = f(3, 4), days = 6, ratioA = 2
  const both = doneShare.div(days)
  const b = both.div(ratioA + 1)
  v.num('hg-shigoto-125', ONE.sub(doneShare).div(b).value)
}
{ // 126: A18日、B12日。A3日 → 2人で3日 → 残りB → 全体の日数
  const a = rate(18), b = rate(12), aOnly = 3, both = 3
  const done = a.mul(aOnly).add(sum(a, b).mul(both))
  v.num('hg-shigoto-126', ONE.sub(done).div(b).add(aOnly + both).value)
}
{ // 127: A30日、B20日、C12日。3人で始めCが途中で抜け、全体10日 → Cの日数
  const a = rate(30), b = rate(20), c = rate(12), days = 10
  v.num('hg-shigoto-127', ONE.sub(sum(a, b).mul(days)).div(c).value)
}
{ // 128: A10日、B15日。2人で作業、Bは3の倍数の日に休む → 何日目
  const a = rate(10), b = rate(15)
  v.num('hg-shigoto-128', finishDay([sum(a, b), sum(a, b), a]))
}
{ // 129: 窓口1つ毎分6人。2つで40分、3つで16分 → はじめの人数
  const gate = 6
  const [initial] = newtonBase(gate * 2, 40, gate * 3, 16)
  v.num('hg-shigoto-129', initial.value)
}
{ // 130: BはAより5日多い、2人で6日 → A（整数の日数を総当たり）
  const diff = 5, both = 6
  const sols: number[] = []
  for (let x = 1; x <= 200; x++) if (sum(rate(x), rate(x + diff)).sub(rate(both)).n === 0) sols.push(x)
  if (sols.length !== 1) throw new Error('hg-shigoto-130: 解が1つに決まらない')
  v.num('hg-shigoto-130', sols[0])
}
{ // 131: A1/3→B残りで16日、B1/3→A残りで14日 → A1人
  const [a] = solve2(f(1, 3), f(2, 3), 16, f(2, 3), f(1, 3), 14)
  v.num('hg-shigoto-131', a.value)
}
{ // 132: P＝Qの1.5倍。AでP45分、BでQ60分。P満水後AをQへ → 両方満水（分）
  const q = 120, p = (q * 3) / 2
  const a = f(p, 45), b = f(q, 60)
  const tP = f(p).div(a)
  if (!f(q).div(b).ge(tP)) throw new Error('hg-shigoto-132: Qが先に満水になる')
  const rest = f(q).sub(b.mul(tP))
  minutes('hg-shigoto-132', tP.add(rest.div(a.add(b))))
}

v.done()
