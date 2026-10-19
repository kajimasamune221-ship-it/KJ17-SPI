/**
 * 入門編「代金精算」（src/data/tutorials/higengo/seisan.json）の例題の検算。
 * 例題の条件の数値から計算し直し、選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 */
import { verifyTutorial } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'seisan')

/**
 * 選択肢の「XがYにN円」をすべて読み取ってお金を動かし、各人が最後に出したことになる額を返す。
 * 受け渡しが1つも読み取れないときは null
 */
function settle(paid: Record<string, number>, choice: string): Record<string, number> | null {
  const after = { ...paid }
  let n = 0
  for (const [, from, to, amount] of choice.matchAll(/([A-Z])が([A-Z])に([\d,]+)円/g)) {
    if (!(from in after) || !(to in after)) return null
    const yen = Number(amount.replace(/,/g, ''))
    after[from] += yen
    after[to] -= yen
    n++
  }
  return n ? after : null
}

// tut-hg-seisan-1: 4人の費用10,800円をCが全額立て替え → 何も払っていないAがCに払う額（＝1人分）
{
  const total = 10800
  const share = total / 4
  const paidA = 0
  v.num('tut-hg-seisan-1', share - paidA)
}

// tut-hg-seisan-2: A 7,300円・B 3,500円・C 1,200円を3人で均等に → 選択肢のとおりに払うと全員が1人分になるもの
{
  const paid = { A: 7300, B: 3500, C: 1200 }
  const share = (paid.A + paid.B + paid.C) / 3
  v.match(
    'tut-hg-seisan-2',
    (c) => {
      const after = settle(paid, c)
      return after !== null && Object.values(after).every((x) => x === share)
    },
    `全員が${share}円`,
  )
}

// tut-hg-seisan-3: A 8,200円・B 2,200円・C 1,000円を3人で均等に。AはBから700円借りている
//   → BとCがそれぞれAに払って精算するとき、BがAに払う額
{
  const paid = { A: 8200, B: 2200, C: 1000 }
  const share = (paid.A + paid.B + paid.C) / 3
  const loanAfromB = 700 // AがBに返す額
  // 差し引きの残高（＋は受け取る、−は払う）＝「払った額 − 1人分」＋ 貸している額 − 借りている額
  const balance = {
    A: paid.A - share - loanAfromB,
    B: paid.B - share + loanAfromB,
    C: paid.C - share,
  }
  if (balance.A + balance.B + balance.C !== 0) throw new Error('tut-hg-seisan-3: 残高の合計が0にならない')
  // 「BとCがそれぞれAに払う」形になること（B・Cが払う側、Aが受け取る側）
  if (!(balance.A > 0 && balance.B < 0 && balance.C < 0)) throw new Error('tut-hg-seisan-3: BとCがAに払う形にならない')
  v.num('tut-hg-seisan-3', -balance.B)
}

// tut-hg-seisan-l1: A 6,800円・B 3,600円・C 0円・D 0円を4人で均等に。CとDがAとBに払って精算 → Aが受け取る合計
{
  const paid = { A: 6800, B: 3600, C: 0, D: 0 }
  const share = (paid.A + paid.B + paid.C + paid.D) / 4
  // 「CとDがAとBに払う」形になること（A・Bが払いすぎ、C・Dが不足）。このときAが受け取る合計は払い方によらない
  if (!(paid.A > share && paid.B > share && paid.C < share && paid.D < share)) throw new Error('tut-hg-seisan-l1: CとDがAとBに払う形にならない')
  // 確かめ：払いすぎ（＋）の合計と、足りない（−）の合計が同じ大きさ
  const plus = Object.values(paid).filter((x) => x > share).reduce((s, x) => s + (x - share), 0)
  const minus = Object.values(paid).filter((x) => x < share).reduce((s, x) => s + (share - x), 0)
  if (plus !== minus) throw new Error('tut-hg-seisan-l1: 払いすぎと不足の合計が一致しない')
  v.num('tut-hg-seisan-l1', paid.A - share)
}

// tut-hg-seisan-l2: 日数の比 A:B:C ＝ 2:1:1 で負担。A 11,400円・B 5,400円・C 0円
//   → CがAとBのそれぞれに払って精算するとき、CがAに払う額（＝Aの払いすぎ）
{
  const paid = { A: 11400, B: 5400, C: 0 }
  const ratio = { A: 2, B: 1, C: 1 }
  const unit = (paid.A + paid.B + paid.C) / (ratio.A + ratio.B + ratio.C) // 比の1つ分
  const over = { A: paid.A - unit * ratio.A, B: paid.B - unit * ratio.B, C: paid.C - unit * ratio.C }
  // 「CがAとBのそれぞれに払う」形になること（A・Bが払いすぎ、Cが不足）
  if (!(over.A > 0 && over.B > 0 && over.C < 0)) throw new Error('tut-hg-seisan-l2: CがAとBに払う形にならない')
  if (over.A + over.B + over.C !== 0) throw new Error('tut-hg-seisan-l2: 差し引きの合計が0にならない')
  v.num('tut-hg-seisan-l2', over.A)
}

// tut-hg-seisan-l3: A 19,200円・B 6,000円・C 2,800円・D 0円を4人で均等に。
//   DはAから3,000円を借りている（DがAに返す）・CはAに5,000円を貸している（AがCに返す）
//   → 選択肢のとおりに払うと、全員の差し引きが0になるもの
{
  const paid = { A: 19200, B: 6000, C: 2800, D: 0 }
  const share = (paid.A + paid.B + paid.C + paid.D) / 4
  // 差し引きの残高（＋は受け取る、−は払う）＝「払った額 − 1人分」＋ 返してもらう額 − 返す額
  const balance = {
    A: paid.A - share + 3000 - 5000,
    B: paid.B - share,
    C: paid.C - share + 5000,
    D: paid.D - share - 3000,
  }
  if (Object.values(balance).reduce((s, x) => s + x, 0) !== 0) throw new Error('tut-hg-seisan-l3: 残高の合計が0にならない')
  // 貸し借りのせいで、Cは受け取る側に変わる（費用だけなら払う側）
  if (!(paid.C - share < 0 && balance.C > 0)) throw new Error('tut-hg-seisan-l3: Cが受け取る側に変わらない')
  // settle は払う人の残高を増やし、受け取る人の残高を減らす → 全員が0になれば精算が終わる
  v.match(
    'tut-hg-seisan-l3',
    (c) => {
      const after = settle(balance, c)
      return after !== null && Object.values(after).every((x) => x === 0)
    },
    '全員の残高が0',
  )
}

v.done()
