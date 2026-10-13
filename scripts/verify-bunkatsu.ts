/**
 * 分割払い（hg-bunkatsu）の検算。
 * 代金の総額を1とおき、問題文の条件（頭金・引き渡し時・手数料・ボーナス払い・回数）から
 * 分数のまま計算し直して選択肢と照合する（答えの数値は直書きしない）。
 */
import { verify, gcd } from './verify-lib.ts'

const v = verify('higengo', 'bunkatsu')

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
const frac = (id: string, x: Fr) => v.frac(id, x.n, x.d)

/** 支払済みの額（頭金＋k回分）が初めて target 以上になる k（分割払いの回数 n 以内） */
function firstReach(down: Fr, per: Fr, n: number, target: Fr): number {
  for (let k = 1; k <= n; k++) if (down.add(per.mul(k)).ge(target)) return k
  throw new Error('最後まで払っても届かない')
}

{ // 001: 頭金2/9、残りを7回均等
  const down = f(2, 9), n = 7
  frac('hg-bunkatsu-001', ONE.sub(down).div(n))
}
{ // 002: 頭金3/8、残りを10回均等
  const down = f(3, 8), n = 10
  frac('hg-bunkatsu-002', ONE.sub(down).div(n))
}
{ // 003: 購入時1/6・引き渡し時1/4（ともに総額に対する割合）、残りを5回
  const buy = f(1, 6), hand = f(1, 4), n = 5
  frac('hg-bunkatsu-003', ONE.sub(buy).sub(hand).div(n))
}
{ // 004: 購入時1/3、引き渡し時に残額の1/4 → 引き渡し時の支払額
  const buy = f(1, 3), handRate = f(1, 4)
  frac('hg-bunkatsu-004', ONE.sub(buy).mul(handRate))
}
{ // 005: 頭金2/7、残りを10回、4回目まで払った時点の未払い額
  const down = f(2, 7), n = 10, paid = 4
  const per = ONE.sub(down).div(n)
  frac('hg-bunkatsu-005', ONE.sub(down).sub(per.mul(paid)))
}
{ // 006: 頭金1/4、1回分1/12 → 回数
  const down = f(1, 4), per = f(1, 12)
  v.num('hg-bunkatsu-006', ONE.sub(down).div(per).value)
}
{ // 007: 頭金なし、手数料は総額の1/20、7回
  const fee = f(1, 20), n = 7
  frac('hg-bunkatsu-007', ONE.add(fee).div(n))
}
{ // 008: 総額84,000円、購入時1/4、残りを6回 → 1回分の金額
  const price = 84000, buy = f(1, 4), n = 6
  v.num('hg-bunkatsu-008', ONE.sub(buy).div(n).mul(price).value)
}
{ // 009: 購入時1/5、引き渡し時に残額の3/8、残りを5回
  const buy = f(1, 5), handRate = f(3, 8), n = 5
  const r1 = ONE.sub(buy)
  const r2 = r1.sub(r1.mul(handRate))
  frac('hg-bunkatsu-009', r2.div(n))
}
{ // 010: 頭金1/3、手数料は残額の1/10、6回
  const down = f(1, 3), feeRate = f(1, 10), n = 6
  const rest = ONE.sub(down)
  frac('hg-bunkatsu-010', rest.add(rest.mul(feeRate)).div(n))
}
{ // 011: 頭金2/5、手数料は残額の1/6、8回 → 支払額の合計
  const down = f(2, 5), feeRate = f(1, 6)
  const rest = ONE.sub(down)
  frac('hg-bunkatsu-011', down.add(rest.mul(ONE.add(feeRate))))
}
{ // 012: 頭金1/6、残額の2/5をボーナス2回、残りを毎月12回
  const down = f(1, 6), bonusRate = f(2, 5), months = 12
  const rest = ONE.sub(down)
  const bonus = rest.mul(bonusRate)
  frac('hg-bunkatsu-012', rest.sub(bonus).div(months))
}
{ // 013: 8回均等で1回分3/32 → 頭金
  const per = f(3, 32), n = 8
  frac('hg-bunkatsu-013', ONE.sub(per.mul(n)))
}
{ // 014: 購入時と引き渡し時が同額、残り9回で1回分1/15 → 購入時の支払額
  const per = f(1, 15), n = 9
  frac('hg-bunkatsu-014', ONE.sub(per.mul(n)).div(2))
}
{ // 015: 頭金1/9、残り12回、支払済みが初めて2/3以上になる回
  const down = f(1, 9), n = 12, target = f(2, 3)
  const per = ONE.sub(down).div(n)
  v.num('hg-bunkatsu-015', firstReach(down, per, n, target))
}

// 016〜018（組問）: 頭金1/4、手数料は残額の1/9、10回均等
const G1 = { down: f(1, 4), feeRate: f(1, 9), n: 10 }
const g1Inst = ONE.sub(G1.down).mul(ONE.add(G1.feeRate)) // 分割払いの合計（残額＋手数料）
const g1Per = g1Inst.div(G1.n)
{ // 016: 1回分
  frac('hg-bunkatsu-016', g1Per)
}
{ // 017: 支払額の合計
  frac('hg-bunkatsu-017', G1.down.add(g1Inst))
}
{ // 018: 4回目まで払った時点の未払い額（手数料込みの合計から支払済みを引く）
  const paid = 4
  const total = G1.down.add(g1Inst)
  frac('hg-bunkatsu-018', total.sub(G1.down).sub(g1Per.mul(paid)))
}

{ // 019: 購入時1/6、残りを7回。1回目は2回目以降の2倍、2〜7回目は同額 → 2回目
  const buy = f(1, 6), n = 7
  const units = 2 + (n - 1) // 2回目以降の1回分を1とした合計
  frac('hg-bunkatsu-019', ONE.sub(buy).div(units))
}
{ // 020: A案（頭金なし・総額の1/8の手数料）とB案（頭金1/3・残額の1/12の手数料）の支払額の合計の差
  const totalA = ONE.add(ONE.mul(f(1, 8)))
  const downB = f(1, 3)
  const restB = ONE.sub(downB)
  const totalB = downB.add(restB.mul(ONE.add(f(1, 12))))
  frac('hg-bunkatsu-020', totalA.sub(totalB))
}
{ // 021: 頭金1/4、9回で1回分1/10 → 手数料は残額のどれだけか
  const down = f(1, 4), n = 9, per = f(1, 10)
  const rest = ONE.sub(down)
  const fee = per.mul(n).sub(rest)
  frac('hg-bunkatsu-021', fee.div(rest))
}
{ // 022: 頭金1/4、残額の1/3をボーナス2回（手数料なし）、残りを毎月11回で毎月分に1/10の手数料
  const down = f(1, 4), bonusRate = f(1, 3), months = 11, feeRate = f(1, 10)
  const rest = ONE.sub(down)
  const monthlyBase = rest.sub(rest.mul(bonusRate))
  frac('hg-bunkatsu-022', monthlyBase.mul(ONE.add(feeRate)).div(months))
}
{ // 023: 購入時x、引き渡し時に残額の1/3、残りを6回で1回分1/15 → x
  const handRate = f(1, 3), n = 6, per = f(1, 15)
  const afterBuy = per.mul(n).div(ONE.sub(handRate))
  frac('hg-bunkatsu-023', ONE.sub(afterBuy))
}
{ // 024: 頭金1/10、手数料は残額の1/9、10回。支払済みが手数料込み合計の半分以上に初めてなる回
  const down = f(1, 10), feeRate = f(1, 9), n = 10
  const inst = ONE.sub(down).mul(ONE.add(feeRate))
  const per = inst.div(n)
  const total = down.add(inst)
  v.num('hg-bunkatsu-024', firstReach(down, per, n, total.div(2)))
}

v.done()
