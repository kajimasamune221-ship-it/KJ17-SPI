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

// tut-hg-kakuritsu-3: 梅2個・鮭3個の5個から、Aが1個、続けてBが残り4個から1個（戻さない） → ちょうど1人だけが梅
const onigiri = ['梅', '梅', '鮭', '鮭', '鮭']
let all3 = 0
let hit3 = 0
onigiri.forEach((a, i) => onigiri.forEach((b, j) => {
  if (i === j) return // Aが取ったおにぎりは、Bは取れない
  all3++
  if ((a === '梅') !== (b === '梅')) hit3++
}))
v.frac('tut-hg-kakuritsu-3', hit3, all3)

// tut-hg-kakuritsu-4: 1個につき 1/5 で当たり（5つのうち1つが当たりと考える）、2個買う → 少なくとも1個は当たり
const gum = ['当たり', 'はずれ', 'はずれ', 'はずれ', 'はずれ']
const two = product([gum, gum])
v.frac('tut-hg-kakuritsu-4', two.filter((g) => g.includes('当たり')).length, two.length)

v.done()
