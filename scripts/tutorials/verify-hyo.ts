/**
 * 入門編「表の読み取り」（src/data/tutorials/higengo/hyo.json）の例題の検算。
 * 例題の表の数値を配列で持ち、passage の表と一致することを確かめてから、設問の条件どおりに計算し直す。
 */
import { verifyTutorial, parseNumber } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'hyo')

/** passage の Markdown 表（見出し行・区切り行を除く本体）が、検算に使う配列と一致することを確かめる */
function checkTable(id: string, rows: (string | number)[][]) {
  const passage = v.get(id).passage ?? ''
  const lines = passage.split('\n').filter((l) => l.trim().startsWith('|'))
  const got = lines.slice(2).map((l) =>
    l.trim().replace(/^\||\|$/g, '').split('|').map((s) => s.trim().replace(/,/g, '')),
  )
  const want = rows.map((r) => r.map(String))
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    throw new Error(`${id}: passage の表と検算データが一致しない\n  表: ${JSON.stringify(got)}\n  検算: ${JSON.stringify(want)}`)
  }
}

/**
 * 「約◯%」の問題。正答の選択肢は計算値との差が tol 以内（四捨五入で一致）であること、
 * それ以外の選択肢は計算値から gap 以上離れていること（紛れないこと）を確かめる
 */
function approx(id: string, value: number, gap: number, tol = 0.5) {
  const ex = v.get(id)
  const ans = ex.choices[ex.answer]
  v.match(id, (c) => {
    const n = parseNumber(c)
    if (n === null) return false
    const d = Math.abs(n - value)
    return c === ans ? d <= tol : d < gap
  }, `約${value.toFixed(3)}`)
}

/** point などで説明している誤答が、その計算から出ることを確かめる（説明と選択肢のずれを防ぐ） */
function mistake(id: string, choice: string, value: number) {
  const ex = v.get(id)
  if (!ex.choices.includes(choice)) throw new Error(`${id}: 誤答「${choice}」が選択肢にない`)
  const n = parseNumber(choice)
  if (n === null || Math.round(value) !== Math.round(n)) throw new Error(`${id}: 誤答「${choice}」が計算 ${value} と合わない`)
}

{ // tut-hg-hyo-1: プールの利用者数（単位：百人）。8月の東公園＋西公園
  const id = 'tut-hg-hyo-1'
  const t = { 市民プール: [42, 64], 東公園プール: [25, 31], 西公園プール: [18, 27] }
  checkTable(id, Object.entries(t).map(([k, [jul, aug]]) => [k, jul, aug]))
  const UNIT = 100
  v.num(id, (t.東公園プール[1] + t.西公園プール[1]) * UNIT)
  mistake(id, '58人', t.東公園プール[1] + t.西公園プール[1]) // 単位の見落とし
  mistake(id, '4,300人', (t.東公園プール[0] + t.西公園プール[0]) * UNIT) // 7月の列
  mistake(id, '10,100人', (t.東公園プール[0] + t.東公園プール[1] + t.西公園プール[0] + t.西公園プール[1]) * UNIT) // 7月も足した
  mistake(id, '12,200人', (t.市民プール[1] + t.東公園プール[1] + t.西公園プール[1]) * UNIT) // 3つとも足した
}

{ // tut-hg-hyo-2: 部活動の人数。2年生のうち文化部の割合
  const id = 'tut-hg-hyo-2'
  const grades = { '1年': [54, 26], '2年': [45, 30], '3年': [41, 24] }
  const rows = Object.entries(grades).map(([g, [s, c]]) => [g, s, c, s + c])
  const sports = rows.reduce((a, r) => a + (r[1] as number), 0)
  const culture = rows.reduce((a, r) => a + (r[2] as number), 0)
  checkTable(id, [...rows, ['合計', sports, culture, sports + culture]])
  const [s2, c2] = grades['2年']
  v.num(id, (c2 / (s2 + c2)) * 100)
  mistake(id, '37.5%', (c2 / culture) * 100) // 文化部の合計をもとにした
  mistake(id, '約14%', (c2 / (sports + culture)) * 100) // 全体をもとにした
  mistake(id, '約34%', ((s2 + c2) / (sports + culture)) * 100) // 2年生が全体に占める割合
  mistake(id, '60%', (s2 / (s2 + c2)) * 100) // 運動部の列を読んだ
  mistake(id, '約67%', (c2 / s2) * 100) // 運動部をもとにした
}

{ // tut-hg-hyo-3: 駅の乗車人数。中央駅の2024年→2025年の増加率（約何%）
  const id = 'tut-hg-hyo-3'
  const t = { 北駅: [3120, 3380], 中央駅: [4870, 5860], 南駅: [2640, 2510], 港駅: [5950, 6300] }
  checkTable(id, Object.entries(t).map(([k, [a, b]]) => [k, a, b]))
  const [before, after] = t.中央駅
  approx(id, ((after - before) / before) * 100, 2)
  mistake(id, '約17%', ((after - before) / after) * 100) // 2025年をもとにした
  mistake(id, '約25%', (1000 / 4000) * 100) // 4,870 を 4,000 に丸めすぎた
  mistake(id, '約83%', (before / after) * 100) // 2024年 ÷ 2025年
  mistake(id, '約120%', (after / before) * 100) // 2025年 ÷ 2024年（増加率ではなく前年比）
}

v.done()
