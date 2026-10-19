/**
 * 入門編「仕事算」（src/data/tutorials/higengo/shigoto.json）の例題の検算。
 * 例題の条件の数値から計算し直し、選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 * 全体の仕事量（満水の量）は、かかる日数（分）の最小公倍数とおいて整数で計算する
 */
import { gcd, verifyTutorial } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'shigoto')

const lcm = (a: number, b: number) => (a / gcd(a, b)) * b

// tut-hg-shigoto-1: Aは1人で8日、Bは1人で24日 → 2人で一緒に行うと何日か
{
  const total = lcm(8, 24)
  const a = total / 8
  const b = total / 24
  v.num('tut-hg-shigoto-1', total / (a + b))
}

// tut-hg-shigoto-2: Aは10日、Bは25日。2人で5日行ってBが抜け、残りをAが1人で → 始めてから終わるまでの日数
{
  const total = lcm(10, 25)
  const a = total / 10
  const b = total / 25
  const together = 5
  const rest = total - (a + b) * together
  if (rest <= 0) throw new Error('tut-hg-shigoto-2: 2人で作っている間に終わってしまう')
  v.num('tut-hg-shigoto-2', together + rest / a)
}

// tut-hg-shigoto-3: 給水Aは12分で満水、排水Bは30分で空。最初の5分はA・Bとも開き、そのあとAだけ → 満水になるのは何分後か
{
  const full = lcm(12, 30)
  const fill = full / 12
  const drain = full / 30
  const bothOpen = 5
  const rest = full - (fill - drain) * bothOpen
  if (rest <= 0) throw new Error('tut-hg-shigoto-3: Bを閉める前に満水になってしまう')
  v.num('tut-hg-shigoto-3', bothOpen + rest / fill)
}

// tut-hg-shigoto-l1（★1）: 1人でAは14日、Bは28日、Cは56日 → 3人で一緒に行うと何日か
{
  const total = lcm(lcm(14, 28), 56)
  const perDay = total / 14 + total / 28 + total / 56
  v.num('tut-hg-shigoto-l1', total / perDay)
}

// tut-hg-shigoto-l2（★2）: Aは33日、Bは66日、Cは22日。AとBの2人で4日間 → そのあとCも加わって3人で残り → 始めてから終わるまでの日数
{
  const total = lcm(lcm(33, 66), 22)
  const [a, b, c] = [total / 33, total / 66, total / 22]
  const first = 4
  const rest = total - (a + b) * first
  if (rest <= 0) throw new Error('tut-hg-shigoto-l2: 2人の4日間で終わってしまう')
  v.num('tut-hg-shigoto-l2', first + rest / (a + b + c))
}

// tut-hg-shigoto-l3（★3）: Aは15日、Bは60日。2人で始め、Aは途中で5日間休んで戻った（Bは休まない） → 始めてから終わるまでの日数
// 1日ずつ進めて確かめる（Aが休むのは3日目からの5日間とする。休んだのがいつでも日数は同じ）
{
  const total = lcm(15, 60)
  const [a, b] = [total / 15, total / 60]
  const restFrom = 3
  const restDays = 5
  let done = 0
  let day = 0
  while (done < total) {
    day++
    const aWorks = day < restFrom || day >= restFrom + restDays
    done += b + (aWorks ? a : 0)
  }
  if (done !== total) throw new Error(`tut-hg-shigoto-l3: ${day}日目の途中で終わる（日数が整数にならない）`)
  if (day < restFrom + restDays) throw new Error('tut-hg-shigoto-l3: Aが戻る前に終わってしまう')
  // 解き方（もしAが休まなかったら全体＋Aの休んだ分 → 2人で一緒に進む日数）とも一致するか
  if ((total + a * restDays) / (a + b) !== day) throw new Error('tut-hg-shigoto-l3: 解き方の式と日数が一致しない')
  v.num('tut-hg-shigoto-l3', day)
}

v.done()
