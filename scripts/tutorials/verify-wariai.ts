/**
 * 入門編「割合と比」（src/data/tutorials/higengo/wariai.json）の例題の検算。
 * 例題の条件の数値から計算し直し、選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 */
import { verifyTutorial } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'wariai')

// tut-hg-wariai-1: 入園者6,000人のうち子ども1,500人 → 全体の何%
v.num('tut-hg-wariai-1', (1500 / 6000) * 100)
// tut-hg-wariai-2: 学生が36%で54人 → 参加者全体
v.num('tut-hg-wariai-2', 54 / 0.36)
// tut-hg-wariai-3: テント代14,000円を A：B＝4：3 で出し合う → Aの分
v.num('tut-hg-wariai-3', (14000 / (4 + 3)) * 4)
// tut-hg-wariai-4: 50万円が10%増えて、そのあと10%減る（単位は万円）
v.num('tut-hg-wariai-4', 50 * 1.1 * 0.9)

// ★1〜★3 の問題
{ // tut-hg-wariai-l1: 生徒が昨年48人 → 今年60人。昨年と比べて何%増えたか
  const last = 48, now = 60
  v.num('tut-hg-wariai-l1', ((now - last) / last) * 100)
  // point：増えた分を今年でわると 20%
  if (Math.round(((now - last) / now) * 100) !== 20) throw new Error('tut-hg-wariai-l1: point の「20%」の説明が条件と合わない')
}
{ // tut-hg-wariai-l2: 売れた花の60%がバラ、バラの20%が赤いバラで36本 → 売れた花全体
  const rose = 0.6, red = 0.2, redCount = 36
  const roses = redCount / red
  v.num('tut-hg-wariai-l2', roses / rose)
  // point：途中で止めると180本、2回目をかけ算にすると108本
  if (Math.abs(roses - 180) > 1e-9 || Math.abs(roses * rose - 108) > 1e-9) throw new Error('tut-hg-wariai-l2: point の「180本・108本」の説明が条件と合わない')
}
{ // tut-hg-wariai-l3: 1分あたりの枚数が25%増え、1日の枚数を15%増やす → 動かす時間は何%短くなるか
  const speed = 1 + 0.25, amount = 1 + 0.15
  const time = amount / speed // 動かす時間の倍率
  v.num('tut-hg-wariai-l3', (1 - time) * 100)
  // 手順の途中の数：115 ÷ 125 ＝ 23 ÷ 25 ＝ 92 ÷ 100
  if (Math.abs(115 / 125 - time) > 1e-9 || Math.abs(23 / 25 - time) > 1e-9 || Math.abs(92 / 100 - time) > 1e-9) throw new Error('tut-hg-wariai-l3: 手順の途中の数が合わない')
  // point：25 − 15 ＝ 10% は引き算のわな
  if (Math.abs((1 - time) * 100 - (25 - 15)) < 1e-9) throw new Error('tut-hg-wariai-l3: point の「10%」が正答と同じになっている')
  // 手順の確かめ：1分100枚×200分 → 125枚×184分 が 20,000枚の1.15倍
  if (Math.abs(100 * speed * 200 * time - 20000 * amount) > 1e-6) throw new Error('tut-hg-wariai-l3: 手順の確かめの数が合わない')
}

v.done()
