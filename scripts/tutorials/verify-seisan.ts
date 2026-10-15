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

// tut-hg-seisan-3: A 7,200円・B 4,500円・C 0円を3人で均等に。CはAから1,000円借りている → CがAに払う額
{
  const paid = { A: 7200, B: 4500, C: 0 }
  const share = (paid.A + paid.B + paid.C) / 3
  const loanCtoA = 1000 // CがAに返す額
  // CがAとBにそれぞれ払う。Aへは「Aの払いすぎ＋返すお金」、Bへは「Bの払いすぎ」
  const toA = paid.A - share + loanCtoA
  const toB = paid.B - share
  // Cが払う合計が「1人分＋返すお金」になることも確かめる
  if (toA + toB !== share - paid.C + loanCtoA) throw new Error('tut-hg-seisan-3: Cの支払いの合計が合わない')
  v.num('tut-hg-seisan-3', toA)
}

v.done()
