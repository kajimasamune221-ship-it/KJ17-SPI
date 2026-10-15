/**
 * 入門編「損益算」（src/data/tutorials/higengo/sonneki.json）の例題の検算。
 * 例題の条件の数値から計算し直し、選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 */
import { verifyTutorial } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'sonneki')

// tut-hg-sonneki-1: 原価650円、定価900円、定価から100円値引きして売る → 利益＝売価−原価
{
  const cost = 650
  const sell = 900 - 100
  v.num('tut-hg-sonneki-1', sell - cost)
}
// tut-hg-sonneki-2: 原価4,000円に原価の5割の利益を見込んで定価、定価の1割引で売る → 利益
{
  const cost = 4000
  const list = cost * (1 + 0.5)
  const sell = list * (1 - 0.1)
  v.num('tut-hg-sonneki-2', sell - cost)
}
// tut-hg-sonneki-3: 原価の6割の利益を見込んだ定価の25%引きで売ると利益420円 → 原価
{
  const profitRate = (1 + 0.6) * (1 - 0.25) - 1 // 原価を1としたときの利益
  v.num('tut-hg-sonneki-3', 420 / profitRate, 1e-6)
}

v.done()
