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

// tut-hg-baai-l1: 6個のアプリから4個を選び、横に並んだ4つの場所に左から1個ずつ置く（置く場所が違えば別の置き方）
const apps = ['a', 'b', 'c', 'd', 'e', 'f']
const layouts = product([apps, apps, apps, apps]).filter((row) => new Set(row).size === 4).length
if (layouts !== P(6, 4)) throw new Error('tut-hg-baai-l1: 書き出しと 6P4 が一致しない')
v.num('tut-hg-baai-l1', layouts)

// tut-hg-baai-l2: 0・1・3・4・7・8 のマグネット（1個ずつ）から3個を左から貼ってできる3けたの整数（百の位は0にできない）
const magnets = [0, 1, 3, 4, 7, 8]
const integers = new Set(
  product([magnets, magnets, magnets])
    .filter(([h, t, o]) => new Set([h, t, o]).size === 3 && h !== 0)
    .map(([h, t, o]) => h * 100 + t * 10 + o),
)
v.num('tut-hg-baai-l2', integers.size)

// tut-hg-baai-l3: お寺3か所・神社3か所・庭園2か所の8か所から4か所を選ぶ（順番は考えない）。どの種類からも1か所以上
const spots = ['寺1', '寺2', '寺3', '社1', '社2', '社3', '庭1', '庭2']
let tours = 0
for (let a = 0; a < spots.length; a++) for (let b = a + 1; b < spots.length; b++) {
  for (let c = b + 1; c < spots.length; c++) for (let d = c + 1; d < spots.length; d++) {
    const kinds = new Set([spots[a], spots[b], spots[c], spots[d]].map((s) => s[0]))
    if (kinds.size === 3) tours++
  }
}
if (tours !== C(8, 4) - C(6, 4) - C(5, 4) - C(5, 4)) throw new Error('tut-hg-baai-l3: 書き出しと 8C4 − 6C4 − 5C4 − 5C4 が一致しない')
v.num('tut-hg-baai-l3', tours)

v.done()
