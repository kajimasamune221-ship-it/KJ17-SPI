/**
 * 入門編「場合の数」（src/data/tutorials/higengo/baai.json）の例題の検算。
 * 例題の条件から数え直し（書き出せるものは全部書き出して数え）、選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 */
import { C, P, product, verifyTutorial } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'baai')

// tut-hg-baai-1: Tシャツ（白・黒・赤）と帽子（白・黒）を1つずつ選び、違う色にする組み合わせ
const shirts = ['白', '黒', '赤']
const hats = ['白', '黒']
v.num('tut-hg-baai-1', product([shirts, hats]).filter(([shirt, hat]) => shirt !== hat).length)

// tut-hg-baai-2: 機種（A社の5機種またはB社の3機種）から1つ、さらに色（黒・白）から1つ。どの機種も2色ある
const models = [
  ...Array.from({ length: 5 }, (_, i) => `A社${i + 1}`),
  ...Array.from({ length: 3 }, (_, i) => `B社${i + 1}`),
]
const colors = ['黒', '白']
const plans = product([models, colors]).length
if (plans !== (5 + 3) * 2) throw new Error('tut-hg-baai-2: 書き出しと式 (5＋3)×2 が一致しない')
v.num('tut-hg-baai-2', plans)

// tut-hg-baai-3: 6人から、仕事が同じ3人を選ぶ（組合せ）。3人組を全部書き出して数える
const people = ['A', 'B', 'C', 'D', 'E', 'F']
const groups = new Set<string>()
for (const a of people) for (const b of people) for (const c of people) {
  if (a !== b && b !== c && a !== c) groups.add([a, b, c].sort().join(''))
}
if (groups.size !== P(6, 3) / (3 * 2 * 1) || groups.size !== C(6, 3)) throw new Error('tut-hg-baai-3: 書き出しと 6P3÷(3×2×1) が一致しない')
v.num('tut-hg-baai-3', groups.size)

v.done()
