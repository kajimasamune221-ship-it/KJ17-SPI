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

v.done()
