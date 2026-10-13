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

v.done()
