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

v.done()
