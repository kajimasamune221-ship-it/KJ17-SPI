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

// tut-hg-shigoto-2: Aは18日、Bは27日。2人で6日行ってBが抜け、残りをAが1人で → 始めてから終わるまでの日数
{
  const total = lcm(18, 27)
  const a = total / 18
  const b = total / 27
  const together = 6
  const rest = total - (a + b) * together
  v.num('tut-hg-shigoto-2', together + rest / a)
}

// tut-hg-shigoto-3: 給水Aは18分で満水、排水Bは45分で空。最初の10分はA・Bとも開き、そのあとAだけ → 満水になるのは何分後か
{
  const full = lcm(18, 45)
  const fill = full / 18
  const drain = full / 45
  const bothOpen = 10
  const rest = full - (fill - drain) * bothOpen
  v.num('tut-hg-shigoto-3', bothOpen + rest / fill)
}

v.done()
