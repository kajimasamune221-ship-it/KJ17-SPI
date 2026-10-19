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

// tut-hg-sonneki-l1: 原価1,600円に原価の3割5分の利益を見込んで定価をつける → 定価
{
  const cost = 1600
  v.num('tut-hg-sonneki-l1', cost * (1 + 0.35))
}
// tut-hg-sonneki-l2: 原価2,200円、定価の2割引で売っても原価の2割の利益が出る → 定価
{
  const cost = 2200
  const sell = cost * (1 + 0.2) // 2割引で売った値段
  v.num('tut-hg-sonneki-l2', sell / (1 - 0.2))
}
// tut-hg-sonneki-l3: 定価の1割引で売ると600円の利益、定価の半額で売ると1,400円の損失 → 原価
{
  // 定価 L・原価 C：0.9L − C ＝ 600、0.5L − C ＝ −1,400 を解き、2つの条件を満たすかも確かめる
  const list = (600 - -1400) / (0.9 - 0.5)
  const cost = list * 0.9 - 600
  if (Math.abs(list * 0.5 - cost - -1400) > 1e-6) throw new Error('tut-hg-sonneki-l3: 半額の条件と合わない')
  v.num('tut-hg-sonneki-l3', cost, 1e-6)
}

v.done()
