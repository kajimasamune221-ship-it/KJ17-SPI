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

v.done()
