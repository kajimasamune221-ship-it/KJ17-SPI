/**
 * 入門編「確率」（src/data/tutorials/higengo/kakuritsu.json）の例題の検算。
 * 例題の条件から、同じくらい起こりやすい場合を全部書き出して数え直し、選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 */
import { product, verifyTutorial } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'kakuritsu')

// tut-hg-kakuritsu-1: 赤玉4個・白玉6個・青玉5個から1個取り出す → 白玉の確率
const balls = [...Array<string>(4).fill('赤'), ...Array<string>(6).fill('白'), ...Array<string>(5).fill('青')]
v.frac('tut-hg-kakuritsu-1', balls.filter((b) => b === '白').length, balls.length)

// tut-hg-kakuritsu-2: 赤と青の2個のさいころ → 目の和が10以上
const die = [1, 2, 3, 4, 5, 6]
const dice = product([die, die])
v.frac('tut-hg-kakuritsu-2', dice.filter(([red, blue]) => red + blue >= 10).length, dice.length)

// tut-hg-kakuritsu-3: 古い電池2本・新しい電池3本の5本から、Aが1本、続けてBが残り4本から1本（戻さない） → ちょうど1人だけが古い電池
const batteries = ['古', '古', '新', '新', '新']
let all3 = 0
let hit3 = 0
batteries.forEach((a, i) => batteries.forEach((b, j) => {
  if (i === j) return // Aが取った電池は、Bは取れない
  all3++
  if ((a === '古') !== (b === '古')) hit3++
}))
v.frac('tut-hg-kakuritsu-3', hit3, all3)

// tut-hg-kakuritsu-4: 信号2か所、どちらも 2/5 で止まる（5つのうち2つが「止まる」と考える）、互いに関係ない → 少なくとも1か所で止まる
const signal = ['止まる', '止まる', '通れる', '通れる', '通れる']
const two = product([signal, signal])
v.frac('tut-hg-kakuritsu-4', two.filter((s) => s.includes('止まる')).length, two.length)

v.done()
