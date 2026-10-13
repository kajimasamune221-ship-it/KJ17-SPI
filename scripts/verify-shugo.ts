/**
 * 集合（higengo/shugo）の検算。
 * ベン図の各部分の人数を変数とみなし、問題文の条件を満たす組合せを総当たりして答えを出す
 * （公式に頼らず、条件だけから決まることを確かめる）。表の組問は passage の表と検算データの一致も確かめる。
 */
import { verify } from './verify-lib.ts'

const v = verify('higengo', 'shugo')

const range = (lo: number, hi: number) => Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i)

/** 条件を満たす値がちょうど1つに決まることを確かめて返す */
function unique<T>(id: string, values: T[]): T {
  const set = [...new Set(values.map((x) => JSON.stringify(x)))]
  if (set.length !== 1) throw new Error(`${id}: 答えが1つに決まらない（候補 ${set.length} 個: ${set.slice(0, 5).join(', ')}）`)
  return JSON.parse(set[0]) as T
}

/**
 * 2集合のベン図。全体 n、A、B の人数が与えられたとき、重なり x としてありうる配置をすべて返す。
 * 各部分：Aだけ a-x、Bだけ b-x、両方 x、どちらでもない n-a-b+x（すべて0以上）
 */
function venn2(n: number, a: number, b: number) {
  return range(0, Math.min(a, b))
    .map((x) => ({ aOnly: a - x, bOnly: b - x, both: x, none: n - a - b + x }))
    .filter((r) => r.aOnly >= 0 && r.bOnly >= 0 && r.none >= 0)
}

/** passage の Markdown 表の本体（見出し・区切り行を除く）を取り出す */
function tableRows(id: string): string[][] {
  const passage = v.get(id).passage ?? ''
  return passage.split('\n').filter((l) => l.trim().startsWith('|')).slice(2)
    .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((s) => s.trim()))
}

{ // hg-shugo-001: 40人、犬15、猫12、両方5 → どちらも飼っていない
  const r = venn2(40, 15, 12).filter((r) => r.both === 5)
  v.num('hg-shugo-001', unique('hg-shugo-001', r.map((r) => r.none)))
}
{ // hg-shugo-002: 120人、英語48、スペイン語30、どちらも話せない54 → 両方
  const r = venn2(120, 48, 30).filter((r) => r.none === 54)
  v.num('hg-shugo-002', unique('hg-shugo-002', r.map((r) => r.both)))
}
{ // hg-shugo-003: 200人、A130、B90、両方55 → Aだけ
  const r = venn2(200, 130, 90).filter((r) => r.both === 55)
  v.num('hg-shugo-003', unique('hg-shugo-003', r.map((r) => r.aOnly)))
}
{ // hg-shugo-004: 映画館45%、美術館30%、どちらにも行かなかった40% → 両方（%）
  const r = venn2(100, 45, 30).filter((r) => r.none === 40)
  v.num('hg-shugo-004', unique('hg-shugo-004', r.map((r) => r.both)))
}
{ // hg-shugo-005: パソコン28、タブレット17、両方9 → 一方だけ（全体は不明なので十分大きく取る）
  const r = venn2(1000, 28, 17).filter((r) => r.both === 9)
  v.num('hg-shugo-005', unique('hg-shugo-005', r.map((r) => r.aOnly + r.bOnly)))
}
{ // hg-shugo-006: 40人、電車28、バス23 → 両方の最少
  v.num('hg-shugo-006', Math.min(...venn2(40, 28, 23).map((r) => r.both)))
}
{ // hg-shugo-007: 60人、A35、Aでない人のうちB12 → AもBもない
  // A を希望しない人の内訳を総当たり：(Bだけ, どちらもない)
  const notA = 60 - 35
  const sols = range(0, notA).map((bOnly) => ({ bOnly, none: notA - bOnly })).filter((r) => r.bOnly === 12)
  v.num('hg-shugo-007', unique('hg-shugo-007', sols.map((r) => r.none)))
}

// ポイントカード×アプリ会員の組問
{
  const rows = tableRows('hg-shugo-008')
  const want = [
    ['カードあり', '46', '', '108'],
    ['カードなし', '', '', ''],
    ['計', '75', '', '200'],
  ]
  if (JSON.stringify(rows) !== JSON.stringify(want)) throw new Error(`shugo-card: 表が一致しない ${JSON.stringify(rows)}`)
  const N = 200, cardYesApp = 46, cardYes = 108, app = 75
  // 未知の4マス（カードあり非会員 p、カードなし会員 q、カードなし非会員 r）を総当たり
  const sols: { p: number; q: number; r: number }[] = []
  for (const p of range(0, N)) for (const q of range(0, N)) {
    const r = N - cardYesApp - p - q
    if (r < 0) continue
    if (cardYesApp + p !== cardYes) continue
    if (cardYesApp + q !== app) continue
    sols.push({ p, q, r })
  }
  const s = unique('shugo-card', sols)
  v.num('hg-shugo-008', s.r)
  v.num('hg-shugo-009', N - s.r)
}

{ // hg-shugo-010: 100人、野球48・サッカー40・テニス36、両方16・12・14、どれもない14 → 3つすべて
  const sols: number[] = []
  for (const t of range(0, 12)) {
    // 各部分
    const ab = 16 - t, bc = 12 - t, ac = 14 - t
    const a = 48 - ab - ac - t, b = 40 - ab - bc - t, c = 36 - bc - ac - t
    const parts = [ab, bc, ac, a, b, c, t]
    if (parts.some((x) => x < 0)) continue
    const none = 100 - parts.reduce((s, x) => s + x, 0)
    if (none === 14) sols.push(t)
  }
  v.num('hg-shugo-010', unique('hg-shugo-010', sols))
}

// 研修X・Y・Zの組問
{
  const rows = tableRows('hg-shugo-011')
  const data = { X: 68, Y: 54, Z: 47, XY: 22, YZ: 18, XZ: 15, XYZ: 8 }
  const want = [
    ['X', `${data.X}人`], ['Y', `${data.Y}人`], ['Z', `${data.Z}人`],
    ['XとYの両方', `${data.XY}人`], ['YとZの両方', `${data.YZ}人`], ['XとZの両方', `${data.XZ}人`],
    ['X・Y・Zのすべて', `${data.XYZ}人`],
  ]
  if (JSON.stringify(rows) !== JSON.stringify(want)) throw new Error(`shugo-kenshu: 表が一致しない ${JSON.stringify(rows)}`)
  // ベン図の7部分を内側から決める
  const t = data.XYZ
  const xy = data.XY - t, yz = data.YZ - t, xz = data.XZ - t
  const x = data.X - xy - xz - t, y = data.Y - xy - yz - t, z = data.Z - yz - xz - t
  const parts = [x, y, z, xy, yz, xz, t]
  if (parts.some((p) => p < 0)) throw new Error('shugo-kenshu: 負の部分がある')
  const none = 150 - parts.reduce((s, p) => s + p, 0)
  if (none < 0) throw new Error('shugo-kenshu: 全体を超える')
  v.num('hg-shugo-011', none)
  v.num('hg-shugo-012', x)
  v.num('hg-shugo-013', xy + yz + xz)
}

{ // hg-shugo-014: 80人、北海道54、沖縄47 → どちらもないの最多
  v.num('hg-shugo-014', Math.max(...venn2(80, 54, 47).map((r) => r.none)))
}
{ // hg-shugo-015: 男子18・女子22、眼鏡15、眼鏡なし女子14 → 眼鏡の男子
  const sols = range(0, 18).filter((m) => {
    const f = 15 - m // 眼鏡の女子
    return f >= 0 && f <= 22 && 22 - f === 14
  })
  v.num('hg-shugo-015', unique('hg-shugo-015', sols))
}
{ // hg-shugo-016: りんご3/5、みかん1/2、両方1/4、どちらもない18人 → 全体
  const sols = range(1, 2000).filter((n) => {
    if ((n * 3) % 5 || n % 2 || n % 4) return false
    const r = venn2(n, (n * 3) / 5, n / 2).find((r) => r.both === n / 4)
    return r !== undefined && r.none === 18
  })
  v.num('hg-shugo-016', unique('hg-shugo-016', sols))
}
{ // hg-shugo-017: 90人、A48（そのうち1/4がBも）、B30 → どちらも参加しない
  const both = 48 / 4
  const r = venn2(90, 48, 30).filter((r) => r.both === both)
  v.num('hg-shugo-017', unique('hg-shugo-017', r.map((r) => r.none)))
}
{ // hg-shugo-018: 60人、A36、B28 → どちらもないの範囲
  const nones = venn2(60, 36, 28).map((r) => r.none)
  v.text('hg-shugo-018', `${Math.min(...nones)}人以上${Math.max(...nones)}人以下`)
}
{ // hg-shugo-019: 300人、A40%、B35%、どちらもない37% → Aだけ（人数）
  const n = 300
  const a = (n * 40) / 100, b = (n * 35) / 100, none = (n * 37) / 100
  const r = venn2(n, a, b).filter((r) => r.none === none)
  v.num('hg-shugo-019', unique('hg-shugo-019', r.map((r) => r.aOnly)))
}
{ // hg-shugo-020: 120人、正解者96・87・75 → 3問すべて正解の最少
  // 不正解者の集合 W1(24)・W2(33)・W3(45) の各部分を総当たりし、「すべて正解＝どの W にも入らない人」の最少を求める
  const n = 120, w = [n - 96, n - 87, n - 75]
  let best = Infinity
  for (const w12 of range(0, Math.min(w[0], w[1])))
    for (const w13 of range(0, Math.min(w[0], w[2]) - 0))
      for (const w23 of range(0, Math.min(w[1], w[2])))
        for (const w123 of range(0, Math.min(...w))) {
          const o1 = w[0] - w12 - w13 - w123, o2 = w[1] - w12 - w23 - w123, o3 = w[2] - w13 - w23 - w123
          if (o1 < 0 || o2 < 0 || o3 < 0) continue
          const wrong = o1 + o2 + o3 + w12 + w13 + w23 + w123
          if (wrong > n) continue
          best = Math.min(best, n - wrong)
        }
  v.num('hg-shugo-020', best)
}
{ // hg-shugo-021: 80人、テレビ52・新聞23・ネット28、どれもない9、3つすべて6 → ちょうど2つ
  const t = 6, n = 80, none = 9, [T, N, I] = [52, 23, 28]
  const sols: number[] = []
  for (const tn of range(0, 30)) for (const ti of range(0, 30)) for (const ni of range(0, 30)) {
    const tOnly = T - tn - ti - t, nOnly = N - tn - ni - t, iOnly = I - ti - ni - t
    if (tOnly < 0 || nOnly < 0 || iOnly < 0) continue
    if (tOnly + nOnly + iOnly + tn + ti + ni + t + none !== n) continue
    sols.push(tn + ti + ni)
  }
  v.num('hg-shugo-021', unique('hg-shugo-021', sols))
}
{ // hg-shugo-022: 80人、Aの2/5がBも、Bの1/3がAも、どちらもない17 → A
  const sols: number[] = []
  for (const a of range(0, 80)) for (const b of range(0, 80)) {
    if ((a * 2) % 5 || b % 3) continue
    const both = (a * 2) / 5
    if (both !== b / 3) continue
    if (venn2(80, a, b).some((r) => r.both === both && r.none === 17)) sols.push(a)
  }
  v.num('hg-shugo-022', unique('hg-shugo-022', sols))
}
{ // hg-shugo-023: 300人、下宿120、バイト55%、バイトの自宅生＝バイトの下宿生×1.5 → バイトなしの自宅生
  const n = 300, geshuku = 120, jitaku = n - geshuku, baito = (n * 55) / 100
  const sols: number[] = []
  for (const gB of range(0, geshuku)) for (const jB of range(0, jitaku)) {
    if (gB + jB !== baito) continue
    if (jB * 2 !== gB * 3) continue
    sols.push(jitaku - jB)
  }
  v.num('hg-shugo-023', unique('hg-shugo-023', sols))
}
{ // hg-shugo-024: 100人、P62、Q45、Pだけ＝Qだけ×2 → どちらもない
  const r = venn2(100, 62, 45).filter((r) => r.aOnly === 2 * r.bOnly)
  v.num('hg-shugo-024', unique('hg-shugo-024', r.map((r) => r.none)))
}

v.done()
