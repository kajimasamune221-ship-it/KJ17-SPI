/**
 * 入門編「分割払い」（src/data/tutorials/higengo/bunkatsu.json）の例題の検算。
 * 例題の条件の数値から計算し直し、選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 * 分数は [分子, 分母] の整数の組で計算する（小数の誤差を出さないため。約分は v.frac がする）
 */
import { verifyTutorial } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'bunkatsu')

type Frac = [number, number]
const ONE: Frac = [1, 1]
const add = (a: Frac, b: Frac): Frac => [a[0] * b[1] + b[0] * a[1], a[1] * b[1]]
const sub = (a: Frac, b: Frac): Frac => [a[0] * b[1] - b[0] * a[1], a[1] * b[1]]
const mul = (a: Frac, b: Frac): Frac => [a[0] * b[0], a[1] * b[1]]
const divInt = (a: Frac, n: number): Frac => [a[0], a[1] * n]

// tut-hg-bunkatsu-1: 頭金が代金の2/5、残りを12回に分けて同じ額ずつ（手数料なし）→ 1回分
{
  const rest = sub(ONE, [2, 5])
  v.frac('tut-hg-bunkatsu-1', ...divInt(rest, 12))
}

// tut-hg-bunkatsu-2: 注文時に代金の2/7、届いたときにその時点の残額の3/10 → 2回の支払いのあとの未払い額
{
  const rest1 = sub(ONE, [2, 7])
  const atDelivery = mul(rest1, [3, 10])
  v.frac('tut-hg-bunkatsu-2', ...sub(rest1, atDelivery))
}

// tut-hg-bunkatsu-3: 頭金が総額の3/8、残額に手数料（残額の1/5）を加えて4回の均等払い → 1回分
{
  const rest = sub(ONE, [3, 8])
  const fee = mul(rest, [1, 5])
  v.frac('tut-hg-bunkatsu-3', ...divInt(add(rest, fee), 4))
}

// tut-hg-bunkatsu-l1: 頭金が代金の2/9、残りを7回の均等払い（手数料なし）→ 4回目まで払ったときの未払い額
{
  const per = divInt(sub(ONE, [2, 9]), 7)
  v.frac('tut-hg-bunkatsu-l1', ...mul(per, [7 - 4, 1]))
}

// tut-hg-bunkatsu-l2: 契約時に代金の1/7、納車時にその時点の残額の1/2、残りを9回の均等払い（手数料なし）
//   → 6回目まで払ったときの支払済みの額
{
  const first: Frac = [1, 7]
  const rest1 = sub(ONE, first)
  const atDelivery = mul(rest1, [1, 2])
  const per = divInt(sub(rest1, atDelivery), 9)
  const paid = add(add(first, atDelivery), mul(per, [6, 1]))
  // 確かめ：支払済み ＋ 残り3回分 ＝ 1
  const left = mul(per, [9 - 6, 1])
  const whole = add(paid, left)
  if (whole[0] !== whole[1]) throw new Error('tut-hg-bunkatsu-l2: 支払済みと残りの和が1にならない')
  v.frac('tut-hg-bunkatsu-l2', ...paid)
  // point の誤答「残額の1/2」を「代金の1/2」と読んだ答え（37/42）が選択肢にあること
  const wrongPer = divInt(sub(sub(ONE, first), [1, 2]), 9)
  const wrong = add(add(first, [1, 2]), mul(wrongPer, [6, 1]))
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a)
  const k = g(wrong[0], wrong[1])
  if (!v.get('tut-hg-bunkatsu-l2').choices.includes(`${wrong[0] / k}/${wrong[1] / k}`)) throw new Error('tut-hg-bunkatsu-l2: 誤答（代金の1/2と読んだ）が選択肢にない')
}

// tut-hg-bunkatsu-l3: 頭金は不明。残額に手数料（残額の1/9）を加えて8回の均等払い。1回分が代金の1/12 → 頭金
{
  const installments = mul([1, 12], [8, 1]) // 分割で払う額（残額＋手数料）
  const rest = mul(installments, [9, 10]) // 残額 × 10/9 ＝ 分割で払う額 なので、残額 ＝ 分割で払う額 × 9/10
  const down = sub(ONE, rest)
  // 確かめ：求めた頭金から計算し直すと、1回分が代金の1/12になる
  const r = sub(ONE, down)
  const back = divInt(add(r, mul(r, [1, 9])), 8)
  if (back[0] * 12 !== back[1]) throw new Error('tut-hg-bunkatsu-l3: 頭金から計算し直した1回分が1/12にならない')
  v.frac('tut-hg-bunkatsu-l3', ...down)
}

v.done()
