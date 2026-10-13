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

v.done()
