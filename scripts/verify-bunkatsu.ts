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

// ---- 025〜048（追加分） ----
{ // 025: 頭金1/7、残りを18か月（18回）の均等払い → 月々の支払額
  const down = f(1, 7), n = 18
  frac('hg-bunkatsu-025', ONE.sub(down).div(n))
}
{ // 026: 頭金は代金の28%、残りを9回均等 → 1回分は代金の何%か
  const downPct = 28, n = 9
  v.num('hg-bunkatsu-026', f(100 - downPct).div(n).value)
}
{ // 027: 頭金1/6、残りを15回均等、4回分まで払った時点の支払済みの額（頭金を含む）
  const down = f(1, 6), n = 15, paid = 4
  const per = ONE.sub(down).div(n)
  frac('hg-bunkatsu-027', down.add(per.mul(paid)))
}
{ // 028: 156,000円、頭金1/3、残りを8回均等 → 1回分の金額
  const price = 156000, down = f(1, 3), n = 8
  v.num('hg-bunkatsu-028', ONE.sub(down).div(n).mul(price).value)
}
{ // 029: 頭金なし、毎回3/20ずつ。残りが3/20に満たなくなったら次の回に全額 → 最後の回と額
  const per = f(3, 20)
  let rest = ONE
  let full = 0
  while (!per.ge(rest)) { rest = rest.sub(per); full++ } // 残りが1回分より多い間は満額で払う
  v.text('hg-bunkatsu-029', `${full + 1}回目・${rest.n}/${rest.d}`)
}
{ // 030: 頭金なし10回。奇数回目は偶数回目の2倍、偶数回目どうしは同額 → 偶数回目の1回分
  const n = 10
  let units = 0
  for (let i = 1; i <= n; i++) units += i % 2 === 1 ? 2 : 1
  frac('hg-bunkatsu-030', ONE.div(units))
}
{ // 031: 一括払いは定価の1/20引き、12回払いは定価の1/12の手数料 → 支払額の合計の差
  const lump = ONE.sub(f(1, 20))
  const inst = ONE.add(f(1, 12))
  frac('hg-bunkatsu-031', inst.sub(lump))
}

// 032〜034（組問 bunkatsu-r2-1）: P＝申込時1/5・残り6回（手数料なし）、Q＝受講料の1/12の手数料込みで13回
const R2 = { pFirst: f(1, 5), pN: 6, qFee: f(1, 12), qN: 13 }
const r2PPer = ONE.sub(R2.pFirst).div(R2.pN)
const r2QPer = ONE.add(R2.qFee).div(R2.qN)
{ // 032: 1回分の差（P−Q）
  frac('hg-bunkatsu-032', r2PPer.sub(r2QPer))
}
{ // 033: 4回目まで払った時点の支払済みの額の差（Pは申込時の分を含む）
  const k = 4
  const paidP = R2.pFirst.add(r2PPer.mul(k))
  const paidQ = r2QPer.mul(k)
  frac('hg-bunkatsu-033', paidP.sub(paidQ))
}
{ // 034: Pの残額に残額の1/4の手数料が加わる（Qは変わらない）→ 1回分の差
  const pFeeRate = f(1, 4)
  const pPer = ONE.sub(R2.pFirst).mul(ONE.add(pFeeRate)).div(R2.pN)
  frac('hg-bunkatsu-034', pPer.sub(r2QPer))
}

{ // 035: 頭金は1回分の3倍、残りを15回均等 → 1回分
  const downTimes = 3, n = 15
  frac('hg-bunkatsu-035', ONE.div(downTimes + n))
}
{ // 036: 購入時1/8、引き渡し時は購入時の2倍 → 引き渡し前の残額に対する割合
  const buy = f(1, 8)
  const hand = buy.mul(2)
  frac('hg-bunkatsu-036', hand.div(ONE.sub(buy)))
}
{ // 037: 購入時1/3、引き渡し時に残額の2/5、残りを6回均等、3回目まで払った時点の未払い
  const buy = f(1, 3), handRate = f(2, 5), n = 6, paid = 3
  const r1 = ONE.sub(buy)
  const r2 = r1.sub(r1.mul(handRate))
  frac('hg-bunkatsu-037', r2.div(n).mul(n - paid))
}
{ // 038: 300,000円、申込時60,000円、手数料は残額の5%、12回均等 → 1回分
  const price = 300000, first = 60000, feePct = 5, n = 12
  const rest = f(price - first)
  v.num('hg-bunkatsu-038', rest.mul(f(100 + feePct, 100)).div(n).value)
}
{ // 039: 頭金1/5、残りを10回均等で1回分9,600円 → 総額
  const down = f(1, 5), n = 10, per = 9600
  v.num('hg-bunkatsu-039', f(per * n).div(ONE.sub(down)).value)
}
{ // 040: 総額の2/5をボーナス時（年2回×2年）の均等払い、残りを毎月24回 → 1回分の倍率
  const bonusShare = f(2, 5), bonusN = 2 * 2, months = 24
  const bonusPer = bonusShare.div(bonusN)
  const monthPer = ONE.sub(bonusShare).div(months)
  v.num('hg-bunkatsu-040', bonusPer.div(monthPer).value)
}
{ // 041: 頭金1/8、残りを14回均等。支払済み（頭金を含む）が未払いの2倍以上に初めてなる回
  const down = f(1, 8), n = 14
  const per = ONE.sub(down).div(n)
  let ans = -1
  for (let k = 1; k <= n; k++) {
    const paid = down.add(per.mul(k))
    if (paid.ge(ONE.sub(paid).mul(2))) { ans = k; break }
  }
  v.num('hg-bunkatsu-041', ans)
}
{ // 042: 頭金1/6、最初の6回は1/12ずつ、7回目以降は1/24ずつで完済 → 分割払いの回数
  const down = f(1, 6), firstN = 6, firstPer = f(1, 12), laterPer = f(1, 24)
  let rest = ONE.sub(down).sub(firstPer.mul(firstN))
  let count = firstN
  while (rest.n > 0) { rest = rest.sub(laterPer); count++ }
  if (rest.n !== 0) throw new Error('hg-bunkatsu-042: 7回目以降の額で割り切れない')
  v.num('hg-bunkatsu-042', count)
}
{ // 043: 契約時1/6、着工時に残額の3/10、完成時に残額の3/7、残りを5回均等 → 1回分
  const first = f(1, 6), startRate = f(3, 10), finishRate = f(3, 7), n = 5
  let rest = ONE.sub(first)
  rest = rest.sub(rest.mul(startRate))
  rest = rest.sub(rest.mul(finishRate))
  frac('hg-bunkatsu-043', rest.div(n))
}
{ // 044: 購入時36,000円、引き渡し時に残額の1/4、残りを9回で1回分12,000円 → 総額
  const buy = 36000, handRate = f(1, 4), n = 9, per = 12000
  const afterBuy = f(per * n).div(ONE.sub(handRate))
  v.num('hg-bunkatsu-044', afterBuy.add(buy).value)
}
{ // 045: 残額の1/3をボーナス2回、それ以外を毎月12回で1回分1/27 → 頭金
  const bonusRate = f(1, 3), months = 12, per = f(1, 27)
  const rest = per.mul(months).div(ONE.sub(bonusRate))
  frac('hg-bunkatsu-045', ONE.sub(rest))
}
{ // 046: 頭金1/5、手数料は残額の1/8、合計を12回均等。未払いが初めて手数料の額以下になる回
  const down = f(1, 5), feeRate = f(1, 8), n = 12
  const rest = ONE.sub(down)
  const fee = rest.mul(feeRate)
  const per = rest.add(fee).div(n)
  let ans = -1
  for (let k = 1; k <= n; k++) if (fee.ge(per.mul(n - k))) { ans = k; break }
  v.num('hg-bunkatsu-046', ans)
}
{ // 047: 申込時1/5、残りを4回。2回目以降は前の回より1/30ずつ多い → 4回目の額
  const first = f(1, 5), n = 4, step = f(1, 30)
  let stepUnits = 0 // 増加分の合計（0＋1＋…＋(n−1)）回分
  for (let i = 0; i < n; i++) stepUnits += i
  const a = ONE.sub(first).sub(step.mul(stepUnits)).div(n)
  frac('hg-bunkatsu-047', a.add(step.mul(n - 1)))
}
{ // 048: A案＝総額の1/30の手数料、B案＝頭金1/6＋残額のxの手数料。支払額の合計が等しい → x
  const feeA = f(1, 30), downB = f(1, 6)
  const totalA = ONE.add(feeA)
  const restB = ONE.sub(downB)
  // downB＋restB×(1＋x)＝totalA を x について解く
  const x = totalA.sub(downB).div(restB).sub(1)
  frac('hg-bunkatsu-048', x)
}

// ---- 049〜072（追加分 第2回） ----
{ // 049: 頭金4/11、残りを14回均等 → 1回分
  const down = f(4, 11), n = 14
  frac('hg-bunkatsu-049', ONE.sub(down).div(n))
}
{ // 050: 注文時1/10、仮縫い時に注文時の3倍、残りを4回均等 → 1回分
  const order = f(1, 10), fitMul = 3, n = 4
  frac('hg-bunkatsu-050', ONE.sub(order).sub(order.mul(fitMul)).div(n))
}
{ // 051: 頭金20%、残りを16回、10回目まで払った時点の支払済み（%）
  const down = 20, n = 16, paid = 10
  v.num('hg-bunkatsu-051', down + ((100 - down) / n) * paid)
}
{ // 052: 頭金1/10、総額の3/10をボーナス2回、残りを毎月12回 → 毎月分
  const down = f(1, 10), bonus = f(3, 10), months = 12
  frac('hg-bunkatsu-052', ONE.sub(down).sub(bonus).div(months))
}
{ // 053: 頭金1/3、残り8回。未払いが初めて1/5以下になる回
  const down = f(1, 3), n = 8, target = f(1, 5)
  const rest = ONE.sub(down)
  const per = rest.div(n)
  let ans = -1
  for (let k = 1; k <= n; k++) if (target.ge(rest.sub(per.mul(k)))) { ans = k; break }
  v.num('hg-bunkatsu-053', ans)
}
{ // 054: 頭金1/8、残りを3回。2回目は1回目の2倍、3回目は2回目の2倍 → 3回目
  const down = f(1, 8), ratio = 2, times = 3
  const units: number[] = [1]
  while (units.length < times) units.push(units[units.length - 1] * ratio)
  const a = ONE.sub(down).div(units.reduce((s, x) => s + x, 0))
  frac('hg-bunkatsu-054', a.mul(units[times - 1]))
}
{ // 055: 頭金なし。6回払い（手数料1/20）と9回払い（手数料1/8）の1回分の比較
  const p6 = ONE.add(f(1, 20)).div(6), p9 = ONE.add(f(1, 8)).div(9)
  const d = p6.sub(p9)
  const label = d.n === 0 ? 'どちらも同じ'
    : d.n > 0 ? `6回払いのほうが代金の${d.n}/${d.d}多い` : `9回払いのほうが代金の${-d.n}/${d.d}多い`
  v.text('hg-bunkatsu-055', label)
}
// 056〜058（組問 bunkatsu-r3-1）: 契約時1/6、完了時に残額の1/5、残りに1/8の手数料を加えて12回
const R3 = { contract: f(1, 6), doneRate: f(1, 5), feeRate: f(1, 8), n: 12, price: 1920000 }
const r3AfterContract = ONE.sub(R3.contract)
const r3Done = r3AfterContract.mul(R3.doneRate)
const r3Rest = r3AfterContract.sub(r3Done)
{ // 056: 工事完了時の支払額
  frac('hg-bunkatsu-056', r3Done)
}
{ // 057: 分割払いの1回分
  frac('hg-bunkatsu-057', r3Rest.mul(ONE.add(R3.feeRate)).div(R3.n))
}
{ // 058: 総額1,920,000円のときの手数料の金額
  v.num('hg-bunkatsu-058', r3Rest.mul(R3.feeRate).mul(R3.price).value)
}
{ // 059: 頭金2/7、残りを8回 → 1回分は頭金のどれだけか
  const down = f(2, 7), n = 8
  frac('hg-bunkatsu-059', ONE.sub(down).div(n).div(down))
}
{ // 060: 購入時1/5、引き渡し時1/10、残り14回。9回目の後に残りを一括 → 一括の額
  const buy = f(1, 5), hand = f(1, 10), n = 14, paid = 9
  const per = ONE.sub(buy).sub(hand).div(n)
  frac('hg-bunkatsu-060', per.mul(n - paid))
}
{ // 061: 頭金1/5、1回分は頭金の1/4 → 回数
  const down = f(1, 5), ratio = f(1, 4)
  const count = ONE.sub(down).div(down.mul(ratio))
  if (count.d !== 1) throw new Error('hg-bunkatsu-061: 回数が整数にならない')
  v.num('hg-bunkatsu-061', count.value)
}
{ // 062: 頭金45,000円、残り15回で1回分は総額の1/20 → 総額
  const downYen = 45000, n = 15, per = f(1, 20)
  const downRate = ONE.sub(per.mul(n))
  v.num('hg-bunkatsu-062', f(downYen).div(downRate).value)
}
{ // 063: 頭金1/9、残額の3/8をボーナス2回、残りを毎月10回 → ボーナス月の支払額
  const down = f(1, 9), bonusRate = f(3, 8), bonusTimes = 2, months = 10
  const rest = ONE.sub(down)
  const bonus = rest.mul(bonusRate)
  frac('hg-bunkatsu-063', bonus.div(bonusTimes).add(rest.sub(bonus).div(months)))
}
{ // 064: 頭金1/6、残り10回。支払済みが初めて頭金の3倍を「超える」回
  const down = f(1, 6), n = 10, mul = 3
  const per = ONE.sub(down).div(n)
  const target = down.mul(mul)
  let ans = -1
  for (let k = 1; k <= n; k++) if (!target.ge(down.add(per.mul(k)))) { ans = k; break }
  v.num('hg-bunkatsu-064', ans)
}
{ // 065: 頭金なし。1〜3回目は未払いの1/4ずつ、4回目に残り全額 → 4回目の額
  const rate = f(1, 4), times = 3
  let unpaid = ONE
  for (let i = 0; i < times; i++) unpaid = unpaid.sub(unpaid.mul(rate))
  frac('hg-bunkatsu-065', unpaid)
}
{ // 066: 頭金3/10。X社＝総額の1/20、Y社＝残額の1/14 → 手数料の比較
  const down = f(3, 10)
  const x = f(1, 20), y = ONE.sub(down).mul(f(1, 14))
  const d = y.sub(x)
  const label = d.n === 0 ? 'どちらも同じ'
    : d.n > 0 ? `Y社のほうが代金の総額の${d.n}/${d.d}多い` : `X社のほうが代金の総額の${-d.n}/${d.d}多い`
  v.text('hg-bunkatsu-066', label)
}
{ // 067: 手数料は残額の1/12、支払額の合計が15/14 → 頭金
  const feeRate = f(1, 12), total = f(15, 14)
  // x＋(1−x)(1＋feeRate)＝total を x について解く
  const x = ONE.sub(total.sub(1).div(feeRate))
  frac('hg-bunkatsu-067', x)
}
{ // 068: 頭金1/5、手数料は残額の1/4、8回 → 1回分は支払額の合計のどれだけか
  const down = f(1, 5), feeRate = f(1, 4), n = 8
  const inst = ONE.sub(down).mul(ONE.add(feeRate))
  frac('hg-bunkatsu-068', inst.div(n).div(down.add(inst)))
}
{ // 069: 頭金3/7、手数料は残額の1/12、支払額の合計462,000円 → 総額
  const down = f(3, 7), feeRate = f(1, 12), paidYen = 462000
  const totalRate = down.add(ONE.sub(down).mul(ONE.add(feeRate)))
  v.num('hg-bunkatsu-069', f(paidYen).div(totalRate).value)
}
{ // 070: 頭金2/9、毎月10回で1回分1/18、残りはボーナス2回 → ボーナス払いは残額のどれだけか
  const down = f(2, 9), months = 10, per = f(1, 18)
  const rest = ONE.sub(down)
  frac('hg-bunkatsu-070', rest.sub(per.mul(months)).div(rest))
}
{ // 071: 頭金1/10、手数料は残額の1/6、12回。支払済みが初めて総額の9/10以上になる回
  const down = f(1, 10), feeRate = f(1, 6), n = 12, target = f(9, 10)
  const per = ONE.sub(down).mul(ONE.add(feeRate)).div(n)
  v.num('hg-bunkatsu-071', firstReach(down, per, n, target))
}
{ // 072: A案＝総額の1/10の手数料。B案＝頭金1/4、残額の(回数×1/120)の手数料 → B案がA案以下になる最大の回数
  const totalA = ONE.add(f(1, 10))
  const downB = f(1, 4), unit = f(1, 120)
  const restB = ONE.sub(downB)
  let best = -1
  for (let n = 1; n <= 200; n++) {
    const totalB = downB.add(restB.mul(ONE.add(unit.mul(n))))
    if (totalA.ge(totalB)) best = n
  }
  v.num('hg-bunkatsu-072', best)
}

// ---- 073〜120（追加分 第3回） ----
/** a＞b（Fr どうし） */
const gt = (a: Fr, b: Fr) => !b.ge(a)
// 073〜075（組問 bunkatsu-r3-2）: 契約時1/10・着工時1/5（総額基準）、完成時に残額の3/7、残りを12回（手数料なし）
const RA = { contract: f(1, 10), start: f(1, 5), doneRate: f(3, 7), n: 12 }
const raDone = ONE.sub(RA.contract).sub(RA.start).mul(RA.doneRate)
const raRest = ONE.sub(RA.contract).sub(RA.start).sub(raDone)
const raPer = raRest.div(RA.n)
{ // 073: 完成時の支払額
  frac('hg-bunkatsu-073', raDone)
}
{ // 074: 未払いが初めて総額の1/8以下になる回
  const target = f(1, 8)
  let ans = -1
  for (let k = 1; k <= RA.n; k++) if (target.ge(raRest.sub(raPer.mul(k)))) { ans = k; break }
  v.num('hg-bunkatsu-074', ans)
}
{ // 075: 完成時の支払額が1回分より760,000円多い → 総額
  v.num('hg-bunkatsu-075', f(760000).div(raDone.sub(raPer)).value)
}
{ // 076: 頭金3/10、残りを14回
  frac('hg-bunkatsu-076', ONE.sub(f(3, 10)).div(14))
}
{ // 077: 頭金1/5、残り12回、5回目まで払った時点の未払い
  const rest = ONE.sub(f(1, 5)), n = 12, paid = 5
  frac('hg-bunkatsu-077', rest.sub(rest.div(n).mul(paid)))
}
{ // 078: 頭金なし、手数料は代金の6%、10回 → 1回分（%）
  const fee = 6, n = 10
  v.num('hg-bunkatsu-078', (100 + fee) / n)
}
{ // 079: ベッドフレーム：マットレス＝2：3。前者は頭金なし8回、後者は頭金1/3・残り10回 → 1回目の合計
  const frame = f(2, 5), mat = f(3, 5)
  const framePer = frame.div(8)
  const matPer = mat.sub(mat.mul(f(1, 3))).div(10)
  frac('hg-bunkatsu-079', framePer.add(matPer))
}
{ // 080: 頭金1/5、手数料は残額の1/8、1回分3/40 → 回数
  const total = ONE.sub(f(1, 5)).mul(ONE.add(f(1, 8)))
  const n = total.div(f(3, 40))
  if (n.d !== 1) throw new Error('hg-bunkatsu-080: 回数が整数にならない')
  v.num('hg-bunkatsu-080', n.value)
}
{ // 081: 頭金1/5、ボーナス2回（1回分は毎月払いの3倍）＋毎月10回 → ボーナスの合計
  const rest = ONE.sub(f(1, 5)), bonusTimes = 2, bonusMul = 3, months = 10
  const x = rest.div(bonusTimes * bonusMul + months)
  frac('hg-bunkatsu-081', x.mul(bonusTimes * bonusMul))
}
{ // 082: 頭金1/10、最初の8回は1/20、9回目から3/40、端数は最後に → 最後の回と額
  let unpaid = ONE.sub(f(1, 10)), k = 0
  let last = f(0)
  while (unpaid.n > 0) {
    k++
    const due = k <= 8 ? f(1, 20) : f(3, 40)
    last = unpaid.ge(due) ? due : unpaid
    unpaid = unpaid.sub(last)
  }
  v.text('hg-bunkatsu-082', `${k}回目・${last.n}/${last.d}`)
}
{ // 083: 着工時に残額の1/2を払い、それが契約時の2倍。残りを8回 → 1回分
  const rate = f(1, 2), mul = 2, n = 8
  // (1−x)×rate＝mul×x を x について解く
  const x = rate.div(rate.add(mul))
  frac('hg-bunkatsu-083', ONE.sub(x).sub(x.mul(mul)).div(n))
}
{ // 084: 購入時1/4、設置時に残額の1/3、残りに1/5の手数料 → 手数料は支払額の合計のどれだけか
  const r1 = ONE.sub(f(1, 4))
  const rest = r1.sub(r1.mul(f(1, 3)))
  const fee = rest.mul(f(1, 5))
  frac('hg-bunkatsu-084', fee.div(ONE.add(fee)))
}
{ // 085: 頭金16%、残り12回 → 1回分（%）
  const down = 16, n = 12
  v.num('hg-bunkatsu-085', (100 - down) / n)
}
{ // 086: 注文時1/8、途中3/8、納品時に残り → 納品時は注文時の何倍か
  const order = f(1, 8), mid = f(3, 8)
  v.num('hg-bunkatsu-086', ONE.sub(order).sub(mid).div(order).value)
}
{ // 087: 1回分4%を20回 → 頭金（%）
  const per = 4, n = 20
  v.num('hg-bunkatsu-087', 100 - per * n)
}
{ // 088: 頭金1/5、残額の1/4をボーナス2回 → ボーナス1回分
  const rest = ONE.sub(f(1, 5))
  frac('hg-bunkatsu-088', rest.mul(f(1, 4)).div(2))
}
{ // 089: 契約時1/9、着工時に残額の1/4、中間時は着工時と同額、完成時に残り → 完成時
  const contract = f(1, 9)
  const start = ONE.sub(contract).mul(f(1, 4))
  const mid = start
  frac('hg-bunkatsu-089', ONE.sub(contract).sub(start).sub(mid))
}
{ // 090: 頭金1/3、手数料は残額の1/8、9回。6回目まで払った時点の未払い（手数料込み）
  const total = ONE.sub(f(1, 3)).mul(ONE.add(f(1, 8))), n = 9, paid = 6
  frac('hg-bunkatsu-090', total.sub(total.div(n).mul(paid)))
}
{ // 091: 頭金1/5、手数料は残額の1/4、10回 → 手数料は1回分の何倍か
  const rest = ONE.sub(f(1, 5))
  const fee = rest.mul(f(1, 4))
  const per = rest.add(fee).div(10)
  v.num('hg-bunkatsu-091', fee.div(per).value)
}
{ // 092: 頭金1/10、残額の1/3をボーナス（6・12か月後）、残りを毎月12回。支払済みが初めて2/3以上になる月
  const down = f(1, 10), rest = ONE.sub(down)
  const bonus = rest.mul(f(1, 3)).div(2)
  const monthly = rest.sub(rest.mul(f(1, 3))).div(12)
  const target = f(2, 3)
  let ans = -1
  for (let m = 1; m <= 12; m++) {
    const bonusCount = (m >= 6 ? 1 : 0) + (m >= 12 ? 1 : 0)
    const paid = down.add(monthly.mul(m)).add(bonus.mul(bonusCount))
    if (paid.ge(target)) { ans = m; break }
  }
  v.num('hg-bunkatsu-092', ans)
}
{ // 093: 360,000円、頭金1/6、手数料は残額の8%、20回 → 1回分（円）
  const price = 360000
  const rest = price - price / 6
  const fee = (rest * 8) / 100
  v.num('hg-bunkatsu-093', (rest + fee) / 20)
}
{ // 094: 手数料は残額の1/5、12回。1回分が頭金の1/4 → 頭金
  const k = ONE.add(f(1, 5)).div(12) // 1回分は残額の k 倍
  const ratio = f(1, 4)
  // k×(1−x)＝ratio×x を x について解く
  frac('hg-bunkatsu-094', k.div(k.add(ratio)))
}
{ // 095: 頭金1/6、毎月24回＋ボーナス4回。ボーナス月の支払額はボーナスのない月の5倍 → ボーナスの合計
  const rest = ONE.sub(f(1, 6)), months = 24, bonusTimes = 4, mul = 5
  const x = rest.div(months + bonusTimes * (mul - 1))
  frac('hg-bunkatsu-095', x.mul(bonusTimes * (mul - 1)))
}
{ // 096: 1/12か1/18を14回で完済 → 1/12の回数（総当たり）
  const n = 14
  const hits: number[] = []
  for (let a = 0; a <= n; a++) if (f(a, 12).add(f(n - a, 18)).sub(ONE).n === 0) hits.push(a)
  if (hits.length !== 1) throw new Error(`hg-bunkatsu-096: 解が ${hits.length} 個`)
  v.num('hg-bunkatsu-096', hits[0])
}
// 097〜099（組問 bunkatsu-r3-3）: 定価216,000円。一括は1/12引き、分割は頭金1/6・残額に1/15の手数料・12回
const RB = { price: 216000, discount: f(1, 12), down: f(1, 6), feeRate: f(1, 15), n: 12 }
const rbLump = f(RB.price).mul(ONE.sub(RB.discount))
const rbDown = f(RB.price).mul(RB.down)
const rbRest = f(RB.price).sub(rbDown)
const rbFee = rbRest.mul(RB.feeRate)
const rbPer = rbRest.add(rbFee).div(RB.n)
{ // 097: 分割払いの1回分（円）
  v.num('hg-bunkatsu-097', rbPer.value)
}
{ // 098: 分割払いの支払額の合計と一括払いの差（円）
  v.num('hg-bunkatsu-098', rbDown.add(rbRest).add(rbFee).sub(rbLump).value)
}
{ // 099: 支払済み（頭金込み）が初めて一括払いの額を上回る回
  let ans = -1
  for (let k = 1; k <= RB.n; k++) if (gt(rbDown.add(rbPer.mul(k)), rbLump)) { ans = k; break }
  v.num('hg-bunkatsu-099', ans)
}
{ // 100: 購入時30%、設置時に残額の40% → 設置後の未払い（%）
  const buy = 30, setRate = 40
  v.num('hg-bunkatsu-100', ((100 - buy) * (100 - setRate)) / 100)
}
{ // 101: 頭金1/5、残り10回。支払済みが初めて半分以上になる回
  const down = f(1, 5), n = 10
  v.num('hg-bunkatsu-101', firstReach(down, ONE.sub(down).div(n), n, f(1, 2)))
}
{ // 102: 130,000円を6回。2〜6回目は 130,000÷6 の1,000円未満切り捨て、端数は1回目 → 1回目（円）
  const price = 130000, n = 6
  const base = Math.floor(price / n / 1000) * 1000
  v.num('hg-bunkatsu-102', price - base * (n - 1))
}
{ // 103: 購入時1/4、引き渡し時に残額の1/3、残り6回 → 引き渡し時は1回分の何倍か
  const r1 = ONE.sub(f(1, 4))
  const hand = r1.mul(f(1, 3))
  const per = r1.sub(hand).div(6)
  v.num('hg-bunkatsu-103', hand.div(per).value)
}
{ // 104: 購入時1/6、設置時1/4、残り7回。4回目まで払った時点の未払いは支払済みのどれだけか
  const buy = f(1, 6), set = f(1, 4), n = 7, paidCount = 4
  const per = ONE.sub(buy).sub(set).div(n)
  const paid = buy.add(set).add(per.mul(paidCount))
  frac('hg-bunkatsu-104', ONE.sub(paid).div(paid))
}
{ // 105: 残り10回、1回分は頭金の2/5 → 頭金
  const n = 10, ratio = f(2, 5)
  // x＋n×ratio×x＝1
  frac('hg-bunkatsu-105', ONE.div(ONE.add(ratio.mul(n))))
}
{ // 106: X＝定価の1/20引き、Y＝頭金1/5＋残額の1/16の手数料、Z＝定価の1/24の手数料 → 少ない順
  const totals: [string, Fr][] = [
    ['X', ONE.sub(f(1, 20))],
    ['Y', f(1, 5).add(ONE.sub(f(1, 5)).mul(ONE.add(f(1, 16))))],
    ['Z', ONE.add(f(1, 24))],
  ]
  if (new Set(totals.map(([, t]) => t.value)).size !== totals.length) throw new Error('hg-bunkatsu-106: 同じ額がある')
  const order = [...totals].sort((a, b) => a[1].value - b[1].value).map(([name]) => name)
  v.text('hg-bunkatsu-106', order.join('＜'))
}
{ // 107: 購入時に頭金と1回目を合わせて1/3、15回 → 1回分
  const paidAtBuy = f(1, 3), n = 15
  // (paidAtBuy−x)＋n×x＝1 を x について解く
  frac('hg-bunkatsu-107', ONE.sub(paidAtBuy).div(n - 1))
}
{ // 108: 頭金1/6、手数料は残額の1/5、10回。6回目の後に一括で払うと残り回数分の手数料が免除 → 一括の額
  const rest = ONE.sub(f(1, 6)), n = 10, paidCount = 6
  const fee = rest.mul(f(1, 5))
  const per = rest.add(fee).div(n)
  const left = n - paidCount
  frac('hg-bunkatsu-108', per.mul(left).sub(fee.div(n).mul(left)))
}
{ // 109: 頭金1/4、手数料は残額の1/15、8回 → 1回分
  frac('hg-bunkatsu-109', ONE.sub(f(1, 4)).mul(ONE.add(f(1, 15))).div(8))
}
{ // 110: 頭金1/10、12回。1〜6回目は7〜12回目の2倍 → 1回目
  const rest = ONE.sub(f(1, 10)), front = 6, back = 6, mul = 2
  const x = rest.div(front * mul + back)
  frac('hg-bunkatsu-110', x.mul(mul))
}
{ // 111: 168,000円、頭金1/4、1回分を9,500円以下にする最小の回数
  const price = 168000, limit = 9500
  const rest = f(price).sub(f(price, 4))
  let ans = -1
  for (let n = 1; n <= 100; n++) if (f(limit).ge(rest.div(n))) { ans = n; break }
  v.num('hg-bunkatsu-111', ans)
}
{ // 112: A＝頭金なし10回、B＝頭金1/3・残り6回 → 1回分の比較
  const a = ONE.div(10), b = ONE.sub(f(1, 3)).div(6)
  const d = b.sub(a)
  const label = d.n === 0 ? 'どちらも同じ'
    : d.n > 0 ? `Bのほうが代金の${d.n}/${d.d}多い` : `Aのほうが代金の${-d.n}/${d.d}多い`
  v.text('hg-bunkatsu-112', label)
}
{ // 113: 頭金1/5で1回分1/20 → 回数。同じ回数で頭金1/3 → 1回分
  const n = ONE.sub(f(1, 5)).div(f(1, 20))
  if (n.d !== 1) throw new Error('hg-bunkatsu-113: 回数が整数にならない')
  frac('hg-bunkatsu-113', ONE.sub(f(1, 3)).div(n))
}
{ // 114: 頭金1/6、手数料は残額の1/10、11回 → 1回分は頭金のどれだけか
  const down = f(1, 6)
  const per = ONE.sub(down).mul(ONE.add(f(1, 10))).div(11)
  frac('hg-bunkatsu-114', per.div(down))
}
{ // 115: 頭金1/6、残額の2/5をボーナス2回、残りを毎月12回。毎月6回目とボーナス1回目の後の未払い
  const down = f(1, 6), rest = ONE.sub(down)
  const bonus = rest.mul(f(2, 5)).div(2)
  const monthly = rest.sub(rest.mul(f(2, 5))).div(12)
  frac('hg-bunkatsu-115', ONE.sub(down).sub(monthly.mul(6)).sub(bonus))
}
{ // 116: 頭金1/4、13回。1回目と13回目は他の回の半額 → 2回目
  const rest = ONE.sub(f(1, 4))
  const units = f(1, 2).add(11).add(f(1, 2))
  frac('hg-bunkatsu-116', rest.div(units))
}
{ // 117: 頭金1/4、手数料は残額の1/12。1回分を総額の1/15以下にする最小の回数
  const total = ONE.sub(f(1, 4)).mul(ONE.add(f(1, 12))), limit = f(1, 15)
  let ans = -1
  for (let n = 1; n <= 100; n++) if (limit.ge(total.div(n))) { ans = n; break }
  v.num('hg-bunkatsu-117', ans)
}
{ // 118: 頭金1/4、手数料は残額の1/9。合計の2/5をボーナス2回、残りを毎月10回 → 毎月の1回分は頭金のどれだけか
  const down = f(1, 4)
  const total = ONE.sub(down).mul(ONE.add(f(1, 9)))
  const monthly = total.sub(total.mul(f(2, 5))).div(10)
  frac('hg-bunkatsu-118', monthly.div(down))
}
{ // 119: A＝頭金なし10回、B＝頭金1/3・残り12回。A案の支払済みが初めてB案を上回る回
  const a = ONE.div(10), downB = f(1, 3), b = ONE.sub(downB).div(12)
  let ans = -1
  for (let k = 1; k <= 10; k++) if (gt(a.mul(k), downB.add(b.mul(k)))) { ans = k; break }
  v.num('hg-bunkatsu-119', ans)
}
{ // 120: A＝総額の1/10の手数料。B＝頭金（1/10きざみ）＋残額の1/6の手数料。B案のほうが少なくなる最小の頭金
  const totalA = ONE.add(f(1, 10))
  let ans: Fr | null = null
  for (let k = 1; k <= 9; k++) {
    const x = f(k, 10)
    const totalB = x.add(ONE.sub(x).mul(ONE.add(f(1, 6))))
    if (gt(totalA, totalB)) { ans = x; break }
  }
  if (!ans) throw new Error('hg-bunkatsu-120: 条件を満たす頭金がない')
  frac('hg-bunkatsu-120', ans)
}

v.done()
