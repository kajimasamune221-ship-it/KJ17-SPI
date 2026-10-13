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

v.done()
