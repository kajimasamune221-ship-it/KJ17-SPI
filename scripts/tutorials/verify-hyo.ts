/**
 * 入門編「表の読み取り」（src/data/tutorials/higengo/hyo.json）の例題の検算。
 * 例題の表の数値を配列で持ち、passage の表と一致することを確かめてから、設問の条件どおりに計算し直す。
 */
import { verifyTutorial, parseNumber, nearlyEqual } from '../verify-lib.ts'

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

{ // tut-hg-hyo-2: ハンバーガー店の注文の件数。南口店の注文のうち持ち帰りの割合
  const id = 'tut-hg-hyo-2'
  const shops = { 北口店: [62, 38], 南口店: [35, 15], 本町店: [33, 47] }
  const rows = Object.entries(shops).map(([s, [eat, out]]) => [s, eat, out, eat + out])
  const eatIn = rows.reduce((a, r) => a + (r[1] as number), 0)
  const takeOut = rows.reduce((a, r) => a + (r[2] as number), 0)
  const all = eatIn + takeOut
  checkTable(id, [...rows, ['合計', eatIn, takeOut, all]])
  const [eat, out] = shops.南口店
  const answer = (out / (eat + out)) * 100
  v.num(id, answer)
  mistake(id, '15%', (out / takeOut) * 100) // 持ち帰りの合計をもとにした（point）
  mistake(id, '約7%', (out / all) * 100) // 全体をもとにした
  mistake(id, '約22%', ((eat + out) / all) * 100) // 南口店が全体に占める割合
  mistake(id, '約43%', (out / eat) * 100) // 店内をもとにした
  mistake(id, '70%', (eat / (eat + out)) * 100) // 店内の列を読んだ
  // ほかの店の行を読みちがえても、正答と同じ割合にならない（偶然の正解を防ぐ）
  for (const [s, [e, o]] of Object.entries(shops)) {
    if (s !== '南口店' && Math.abs((o / (e + o)) * 100 - answer) < 3) throw new Error(`${id}: ${s}の持ち帰りの割合が正答に近すぎる`)
  }
}

{ // tut-hg-hyo-3: 駅の乗車人数。中央駅の2024年→2025年の増加率（約何%）
  const id = 'tut-hg-hyo-3'
  const t = { 北駅: [3120, 3380], 中央駅: [4870, 5860], 南駅: [2640, 2510], 港駅: [5950, 6300] }
  checkTable(id, Object.entries(t).map(([k, [a, b]]) => [k, a, b]))
  const [before, after] = t.中央駅
  const diff = after - before
  approx(id, (diff / before) * 100, 2)
  // 手順4の概算：上から1けたに四捨五入（990 → 1,000、4,870 → 5,000）すると、正答の約20%になる
  const round1 = (n: number) => { const p = 10 ** Math.floor(Math.log10(n)); return Math.round(n / p) * p }
  const ans = v.get(id).choices[v.get(id).answer]
  if (!nearlyEqual(parseNumber(ans) ?? NaN, (round1(diff) / round1(before)) * 100)) throw new Error(`${id}: 手順4の概算 ${round1(diff)} ÷ ${round1(before)} が正答と合わない`)
  mistake(id, '約17%', (diff / after) * 100) // 2025年をもとにした
  mistake(id, '約25%', (round1(diff) / (Math.floor(before / 1000) * 1000)) * 100) // 4,870 を 4,000 に切り捨てて丸めすぎた
  mistake(id, '約83%', (before / after) * 100) // 2024年 ÷ 2025年
  mistake(id, '約120%', (after / before) * 100) // 2025年 ÷ 2024年（増加率ではなく前年比）
}

// ★1〜★3 の問題
{ // tut-hg-hyo-l1: 貸し農園の区画。中央農園の区画のうち、借りられている区画の割合
  const id = 'tut-hg-hyo-l1'
  const t = { 北農園: [80, 68], 中央農園: [160, 104], 南農園: [60, 54] }
  checkTable(id, Object.entries(t).map(([k, [all, used]]) => [k, all, used]))
  const [all, used] = t.中央農園
  v.num(id, (used / all) * 100)
  const usedSum = Object.values(t).reduce((a, [, u]) => a + u, 0)
  mistake(id, '約46%', (used / usedSum) * 100) // 借りられている区画の合計をもとにした（point）
  mistake(id, '35%', ((all - used) / all) * 100) // 借りられていない区画の割合
  mistake(id, '85%', (t.北農園[1] / t.北農園[0]) * 100) // 北農園の行を読んだ
  mistake(id, '約154%', (all / used) * 100) // わる向きが逆
}

{ // tut-hg-hyo-l2: コミュニティバスのアンケート。利用すると答えた人の数は2024年→2025年でどう変わったか
  const id = 'tut-hg-hyo-l2'
  const t: Record<string, [number, number]> = { '2023年': [1500, 30], '2024年': [1200, 35], '2025年': [1650, 28] }
  checkTable(id, Object.entries(t).map(([y, [n, p]]) => [y, n, p]))
  const users = (y: string) => (t[y][0] * t[y][1]) / 100
  const before = users('2024年'), after = users('2025年')
  if (before !== 420 || after !== 462) throw new Error(`${id}: 手順の人数（420人・462人）が条件と合わない`)
  const rate = ((after - before) / before) * 100
  // 「◯%増えた」は＋、「◯%減った」は−として、増減率と一致する選択肢を探す
  v.match(id, (c) => {
    const n = parseNumber(c)
    if (n === null) return false
    return nearlyEqual(c.includes('減') ? -n : n, rate)
  }, `${rate}%`)
  const [p24, p25] = [t['2024年'][1], t['2025年'][1]]
  mistake(id, '20%減った', ((p24 - p25) / p24) * 100) // %どうしで増減率を出した（point）
  mistake(id, '7%減った', p24 - p25) // %の差をそのまま答えた
  mistake(id, '約9.1%増えた', ((after - before) / after) * 100) // 2025年をもとにした
  mistake(id, '37.5%増えた', ((t['2025年'][0] - t['2024年'][0]) / t['2024年'][0]) * 100) // 回答者数の増加率
}

{ // tut-hg-hyo-l3: 種の発芽率。トマトの3つのトレイを合わせた発芽率（%を平均しない）
  const id = 'tut-hg-hyo-l3'
  const t: [string, string, number, number][] = [['A', 'トマト', 200, 95], ['B', 'トマト', 500, 50], ['C', 'なす', 250, 30], ['D', 'トマト', 300, 80]]
  checkTable(id, t)
  const sprout = (rs: typeof t) => rs.reduce((a, r) => a + (r[2] * r[3]) / 100, 0)
  const seeds = (rs: typeof t) => rs.reduce((a, r) => a + r[2], 0)
  const tomato = t.filter((r) => r[1] === 'トマト')
  const answer = (sprout(tomato) / seeds(tomato)) * 100
  v.num(id, answer)
  mistake(id, '75%', tomato.reduce((a, r) => a + r[3], 0) / tomato.length) // %をそのまま平均した（point）
  mistake(id, '60.4%', (sprout(t) / seeds(t)) * 100) // なすのトレイCまで合わせた
  mistake(id, '32%', 100 - answer) // 芽が出なかった種の割合
  // 図の合計の行が、計算と合う
  const total = v.get(id).figures?.[0]
  const last = total?.type === 'table' ? total.rows[total.rows.length - 1].cells : []
  if (last[1] !== `${seeds(tomato).toLocaleString('en-US')}粒` || last[3] !== `${sprout(tomato)}粒` || last[2] !== `${answer}%`) {
    throw new Error(`${id}: 図の合計の行 ${JSON.stringify(last)} が計算と合わない`)
  }
}

v.done()
