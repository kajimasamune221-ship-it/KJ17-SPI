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

// ---- 第2回の追加分（025〜048） ----

/** 1〜n の整数のうち条件を満たすものの個数（数え上げ） */
const countIf = (lo: number, hi: number, pred: (k: number) => boolean) => range(lo, hi).filter(pred).length

/**
 * 3集合のベン図。3つの人数・2つずつの重なり（3つすべてを含む）・3つすべてから7つの部分を出す。
 * 負の部分があれば null。
 */
function venn3(a: number, b: number, c: number, ab: number, bc: number, ca: number, abc: number) {
  const abOnly = ab - abc, bcOnly = bc - abc, caOnly = ca - abc
  const aOnly = a - abOnly - caOnly - abc, bOnly = b - abOnly - bcOnly - abc, cOnly = c - bcOnly - caOnly - abc
  const parts = [aOnly, bOnly, cOnly, abOnly, bcOnly, caOnly, abc]
  if (parts.some((p) => p < 0)) return null
  return { aOnly, bOnly, cOnly, abOnly, bcOnly, caOnly, abc, union: parts.reduce((s, p) => s + p, 0) }
}

{ // hg-shugo-025: 整理券1〜100、4の倍数 or 5の倍数 → 少なくとも一方
  v.num('hg-shugo-025', countIf(1, 100, (k) => k % 4 === 0 || k % 5 === 0))
}
{ // hg-shugo-026: 64人が1つか2つ選ぶ、延べ100 → 2つ選んだ人
  const n = 64, total = 100
  const sols = range(0, n).filter((two) => (n - two) * 1 + two * 2 === total)
  v.num('hg-shugo-026', unique('hg-shugo-026', sols))
}
{ // hg-shugo-027: 部署×在宅勤務の表 → 開発部で利用なし
  const rows = tableRows('hg-shugo-027')
  const want = [
    ['営業部', '18', '', '45'],
    ['開発部', '', '', '55'],
    ['計', '52', '', '100'],
  ]
  if (JSON.stringify(rows) !== JSON.stringify(want)) throw new Error(`hg-shugo-027: 表が一致しない ${JSON.stringify(rows)}`)
  const N = 100, salesYes = 18, sales = 45, dev = 55, yes = 52
  // 未知のマス（営業部で利用なし p、開発部で利用あり q、開発部で利用なし r）を総当たり
  const sols: number[] = []
  for (const p of range(0, N)) for (const q of range(0, N)) for (const r of range(0, N)) {
    if (salesYes + p !== sales || q + r !== dev || salesYes + q !== yes) continue
    if (salesYes + p + q + r !== N) continue
    sols.push(r)
  }
  v.num('hg-shugo-027', unique('hg-shugo-027', sols))
}
{ // hg-shugo-028: 50人、帽子32、日焼け止め27 → 帽子だけの最少
  v.num('hg-shugo-028', Math.min(...venn2(50, 32, 27).map((r) => r.aOnly)))
}
{ // hg-shugo-029: 90人、物理30・化学40・生物35、物理∩化学12、生物∩化学15、物理と生物は同時に選べない → どれも受講しない
  const sols: number[] = []
  for (const pb of range(0, 30)) for (const pcb of range(0, 12)) {
    if (pb + pcb !== 0) continue // 物理と生物の両方を選ぶ人はいない
    const r = venn3(30, 40, 35, 12, 15, pb + pcb, pcb) // a=物理 b=化学 c=生物、ab=物理∩化学 bc=化学∩生物 ca=生物∩物理
    if (!r) continue
    const none = 90 - r.union
    if (none >= 0) sols.push(none)
  }
  v.num('hg-shugo-029', unique('hg-shugo-029', sols))
}
{ // hg-shugo-030: 250人、ジム44%、保養所32%、両方18% → どちらも使わない（人数）
  const r = venn2(100, 44, 32).filter((r) => r.both === 18)
  v.num('hg-shugo-030', (250 * unique('hg-shugo-030', r.map((r) => r.none))) / 100)
}
{ // hg-shugo-031: 1〜99号室、数字7を含む
  v.num('hg-shugo-031', countIf(1, 99, (k) => String(k).includes('7')))
}

// 水族館の組問（Web予約×音声ガイド）
{
  const passage = v.get('hg-shugo-032').passage ?? ''
  const N = 250, web = 150, guide = 90, none = 60
  for (const s of [`${N}人`, `${web}人`, `${guide}人`, `${none}人`]) {
    if (!passage.includes(s)) throw new Error(`shugo-r2-01: 本文に ${s} がない`)
  }
  const r = unique('shugo-r2-01', venn2(N, web, guide).filter((r) => r.none === none))
  v.num('hg-shugo-032', r.both)
  // Web予約なしの人のうち音声ガイドを借りた人の割合
  v.num('hg-shugo-033', (r.bOnly / (N - web)) * 100)
  // 年間パスポート70人（全員Web予約なし）のうち音声ガイドを借りた人の最少：
  // Web予約なしの人（ガイドあり bOnly・ガイドなし none）からパスポートの70人をどう選ぶかを総当たり
  const pass = 70
  const gs: number[] = []
  for (const g of range(0, r.bOnly)) for (const h of range(0, r.none)) if (g + h === pass) gs.push(g)
  v.num('hg-shugo-034', Math.min(...gs))
}

{ // hg-shugo-035: 会員番号1〜200、6の倍数 or 8の倍数 → どちらももらえない
  v.num('hg-shugo-035', countIf(1, 200, (k) => k % 6 !== 0 && k % 8 !== 0))
}
{ // hg-shugo-036: 90人、延べ126、1つだけ50、どれもない8 → 3つすべて
  const sols: number[] = []
  for (const two of range(0, 90)) for (const three of range(0, 90)) {
    if (50 + two + three + 8 !== 90) continue
    if (50 * 1 + two * 2 + three * 3 !== 126) continue
    sols.push(three)
  }
  v.num('hg-shugo-036', unique('hg-shugo-036', sols))
}
{ // hg-shugo-037: 120人、カレー58・唐揚げ49・ハンバーグ41、重なり21・17・15、3つとも8 → ちょうど1つ
  const r = venn3(58, 49, 41, 21, 17, 15, 8)
  if (!r || r.union > 120) throw new Error('hg-shugo-037: ベン図が成り立たない')
  v.num('hg-shugo-037', r.aOnly + r.bOnly + r.cOnly)
}
{ // hg-shugo-038: 出席者90人、大人は子どもより30人多い、招待状52人（うち子ども9人）→ 持参しなかった大人
  const sols: number[] = []
  for (const adult of range(0, 90)) {
    const child = 90 - adult
    if (adult - child !== 30) continue
    const adultInv = 52 - 9
    if (adultInv < 0 || adultInv > adult || 9 > child) continue
    sols.push(adult - adultInv)
  }
  v.num('hg-shugo-038', unique('hg-shugo-038', sols))
}
{ // hg-shugo-039: 75人、両方9、どちらもない＝両方×2、小説だけ＝雑誌だけ＋14 → 小説を借りた人
  const both = 9, none = both * 2
  const sols: number[] = []
  for (const nOnly of range(0, 75)) for (const mOnly of range(0, 75)) {
    if (nOnly + mOnly + both + none !== 75) continue
    if (nOnly - mOnly !== 14) continue
    sols.push(nOnly + both)
  }
  v.num('hg-shugo-039', unique('hg-shugo-039', sols))
}
{ // hg-shugo-040: 100〜300ページ、5で割り切れて7で割り切れない
  v.num('hg-shugo-040', countIf(100, 300, (k) => k % 5 === 0 && k % 7 !== 0))
}
{ // hg-shugo-041: 延べ96人、ちょうど2つ18人、3つ5人 → 実人数
  const sols = range(0, 96).filter((one) => one * 1 + 18 * 2 + 5 * 3 === 96).map((one) => one + 18 + 5)
  v.num('hg-shugo-041', unique('hg-shugo-041', sols))
}
{ // hg-shugo-042: 160世帯、92・64・58、夏∩運38、運∩清26、3つ15、どれもない22 → 夏∩清
  const sols: number[] = []
  for (const x of range(0, 58)) {
    const r = venn3(92, 64, 58, 38, 26, x, 15) // a=夏祭り b=運動会 c=清掃、ca=清掃∩夏祭り
    if (r && 160 - r.union === 22) sols.push(x)
  }
  v.num('hg-shugo-042', unique('hg-shugo-042', sols))
}
{ // hg-shugo-043: 36人、英和20・国語15・両方6 → 英和だけ4人が国語を買い、どちらもなし3人が英和を買う → 一方だけ
  const r0 = unique('hg-shugo-043', venn2(36, 20, 15).filter((r) => r.both === 6))
  const now = { aOnly: r0.aOnly - 4 + 3, bOnly: r0.bOnly, both: r0.both + 4, none: r0.none - 3 }
  if (Object.values(now).some((x) => x < 0)) throw new Error('hg-shugo-043: 移動後に負の部分がある')
  v.num('hg-shugo-043', now.aOnly + now.bOnly)
}
{ // hg-shugo-044: 1〜120で2でも3でも5でも割り切れない
  v.num('hg-shugo-044', countIf(1, 120, (k) => k % 2 !== 0 && k % 3 !== 0 && k % 5 !== 0))
}
{ // hg-shugo-045: 全員がちょうど2つ選ぶ、工場42・博物館35・植物園31 → 工場と博物館
  const sols: number[] = []
  for (const fm of range(0, 42)) for (const fp of range(0, 42)) for (const mp of range(0, 35)) {
    if (fm + fp === 42 && fm + mp === 35 && fp + mp === 31) sols.push(fm)
  }
  v.num('hg-shugo-045', unique('hg-shugo-045', sols))
}
{ // hg-shugo-046: 160人、平日の3/8・週末の1/2が女性、女性66人 → 平日の男性
  const sols: number[] = []
  for (const m of range(0, 160)) {
    const w = 160 - m
    if ((m * 3) % 8 || w % 2) continue
    if ((m * 3) / 8 + w / 2 === 66) sols.push(m - (m * 3) / 8)
  }
  v.num('hg-shugo-046', unique('hg-shugo-046', sols))
}
{ // hg-shugo-047: 家計簿60%（そのうち2/3は日記も）、家計簿なしで日記30人・どちらもない18人 → 日記
  const sols: number[] = []
  for (const n of range(1, 2000)) {
    if ((n * 60) % 100) continue
    const kakei = (n * 60) / 100
    if ((kakei * 2) % 3) continue
    if (n - kakei !== 30 + 18) continue
    sols.push((kakei * 2) / 3 + 30)
  }
  v.num('hg-shugo-047', unique('hg-shugo-047', sols))
}
{ // hg-shugo-048: 30人が異なる2人に投票、A22・B18・C12・D8 → AとBの両方の最少
  // 6通りの組（AB, AC, AD, BC, BD, CD）の人数を総当たり
  let best = Infinity
  for (const ab of range(0, 30)) for (const ac of range(0, 30)) for (const bc of range(0, 30)) {
    const ad = 22 - ab - ac, bd = 18 - ab - bc
    if (ad < 0 || bd < 0) continue
    const cd = 30 - ab - ac - ad - bc - bd
    if (cd < 0) continue
    if (ac + bc + cd !== 12 || ad + bd + cd !== 8) continue
    best = Math.min(best, ab)
  }
  v.num('hg-shugo-048', best)
}

// ---- 第2回の追加（049〜072）----
{ // hg-shugo-049: 56人、水泳24、そろばん19、どちらもなし20 → 両方
  const r = venn2(56, 24, 19).filter((r) => r.none === 20)
  v.num('hg-shugo-049', unique('hg-shugo-049', r.map((r) => r.both)))
}
{ // hg-shugo-050: 1〜150のうち6でも9でも割り切れる数
  v.num('hg-shugo-050', countIf(1, 150, (k) => k % 6 === 0 && k % 9 === 0))
}
{ // hg-shugo-051: 年代×受講方法の表 → 30歳以上で会場
  const rows = tableRows('hg-shugo-051')
  const want = [
    ['30歳未満', '38', '', '64'],
    ['30歳以上', '', '', '56'],
    ['計', '71', '', '120'],
  ]
  if (JSON.stringify(rows) !== JSON.stringify(want)) throw new Error(`hg-shugo-051: 表が一致しない ${JSON.stringify(rows)}`)
  const N = 120, youngOnline = 38, young = 64, old = 56, online = 71
  // 未知のマス（30歳未満で会場 p、30歳以上でオンライン q、30歳以上で会場 r）を総当たり
  const sols: number[] = []
  for (const p of range(0, N)) for (const q of range(0, N)) for (const r of range(0, N)) {
    if (youngOnline + p !== young || q + r !== old || youngOnline + q !== online) continue
    if (youngOnline + p + q + r !== N) continue
    sols.push(r)
  }
  v.num('hg-shugo-051', unique('hg-shugo-051', sols))
}
{ // hg-shugo-052: 150人、動画84・音楽66・ゲーム40、動画∩音楽32・音楽∩ゲーム18・動画∩ゲーム22、すべて10 → どれもなし
  const r = venn3(84, 66, 40, 32, 18, 22, 10) // a=動画 b=音楽 c=ゲーム、ca=ゲーム∩動画
  if (!r) throw new Error('hg-shugo-052: ベン図が成り立たない')
  v.num('hg-shugo-052', 150 - r.union)
}
{ // hg-shugo-053: 180人、自家用車2/3、バイク1/4、どちらもなし1/6 → 両方
  const n = 180
  const r = venn2(n, (n * 2) / 3, n / 4).filter((r) => r.none === n / 6)
  v.num('hg-shugo-053', unique('hg-shugo-053', r.map((r) => r.both)))
}
{ // hg-shugo-054: 120世帯、延べ130世帯、どちらにも参加しなかった28 → 両方
  const sols: number[] = []
  for (const both of range(0, 120)) for (const one of range(0, 120)) {
    if (one + both + 28 === 120 && one + 2 * both === 130) sols.push(both)
  }
  v.num('hg-shugo-054', unique('hg-shugo-054', sols))
}
{ // hg-shugo-055: 75人、SNS48、メルマガ39 → 両方の最多と最少
  const both = venn2(75, 48, 39).map((r) => r.both)
  const max = Math.max(...both), min = Math.min(...both)
  v.match('hg-shugo-055', (c) => {
    const m = c.match(/最多(\d+)人、最少(\d+)人/)
    return !!m && Number(m[1]) === max && Number(m[2]) === min
  }, `最多${max}・最少${min}`)
}
{ // hg-shugo-056: 90人、平日だけ34、土日だけ21、利用なし7 → 平日に利用
  const sols: number[] = []
  for (const both of range(0, 90)) if (34 + 21 + both + 7 === 90) sols.push(34 + both)
  v.num('hg-shugo-056', unique('hg-shugo-056', sols))
}
{ // hg-shugo-057: 84人、露天51、大浴場46、どちらもなし9 → 一方だけ
  const r = venn2(84, 51, 46).filter((r) => r.none === 9)
  v.num('hg-shugo-057', unique('hg-shugo-057', r.map((r) => r.aOnly + r.bOnly)))
}
{ // hg-shugo-058: 90件、軽38、日帰り58、宿泊の普通車＝宿泊の軽の3倍 → 日帰りの軽
  const sols: number[] = []
  for (const kd of range(0, 90)) for (const ks of range(0, 90)) for (const fd of range(0, 90)) {
    const fs = 90 - kd - ks - fd
    if (fs < 0) continue
    if (kd + ks === 38 && kd + fd === 58 && fs === 3 * ks) sols.push(kd)
  }
  v.num('hg-shugo-058', unique('hg-shugo-058', sols))
}
{ // hg-shugo-059: 200人、図書館96・体育館70・公民館62、図∩体30・体∩公22・図∩公26、どれもなし38 → 図書館と体育館だけ
  const sols: number[] = []
  for (const abc of range(0, 22)) {
    const r = venn3(96, 70, 62, 30, 22, 26, abc) // a=図書館 b=体育館 c=公民館
    if (r && 200 - r.union === 38) sols.push(r.abOnly)
  }
  v.num('hg-shugo-059', unique('hg-shugo-059', sols))
}
{ // hg-shugo-060: 160人、パンフ112、記念品75 → パンフだけの最多
  v.num('hg-shugo-060', Math.max(...venn2(160, 112, 75).map((r) => r.aOnly)))
}
{ // hg-shugo-061: 電子36%、紙82%、両方＝電子の3/4、どちらもなし18人 → 会員数
  const sols: number[] = []
  for (const n of range(1, 5000)) {
    if ((n * 36) % 100 || (n * 82) % 100) continue
    const e = (n * 36) / 100, paper = (n * 82) / 100
    if ((e * 3) % 4) continue
    const both = (e * 3) / 4
    if (n - (e + paper - both) === 18) sols.push(n)
  }
  v.num('hg-shugo-061', unique('hg-shugo-061', sols))
}
{ // hg-shugo-062: 70人、水彩＝油彩の2倍、両方9、どちらもなし10 → 水彩
  const sols: number[] = []
  for (const oil of range(0, 70)) {
    const water = 2 * oil
    if (venn2(70, water, oil).some((r) => r.both === 9 && r.none === 10)) sols.push(water)
  }
  v.num('hg-shugo-062', unique('hg-shugo-062', sols))
}
{ // hg-shugo-063: 80人が1〜3つ選ぶ、延べ156、1つだけ22 → 2つ
  const sols: number[] = []
  for (const two of range(0, 80)) for (const three of range(0, 80)) {
    if (22 + two + three === 80 && 22 + 2 * two + 3 * three === 156) sols.push(two)
  }
  v.num('hg-shugo-063', unique('hg-shugo-063', sols))
}
{ // hg-shugo-064: 1〜200のうち3で割り切れるか一の位が5
  v.num('hg-shugo-064', countIf(1, 200, (k) => k % 3 === 0 || k % 10 === 5))
}
{ // hg-shugo-065: 95人、カット68、カラーなし52、どちらもなし9 → 両方
  const n = 95
  const r = venn2(n, 68, n - 52).filter((r) => r.none === 9)
  v.num('hg-shugo-065', unique('hg-shugo-065', r.map((r) => r.both)))
}
{ // hg-shugo-066: 78人、いちご50、ブルーベリー38、一方だけ＝両方×2 → どちらもなし
  const r = venn2(78, 50, 38).filter((r) => r.aOnly + r.bOnly === 2 * r.both)
  v.num('hg-shugo-066', unique('hg-shugo-066', r.map((r) => r.none)))
}
{ // hg-shugo-067: 400人、市内35%、フル60%、市外のうち70%がフル → 市内でハーフ
  const n = 400, inside = (n * 35) / 100, outside = n - inside, full = (n * 60) / 100
  const outFull = (outside * 70) / 100
  const sols: number[] = []
  for (const inFull of range(0, inside)) if (inFull + outFull === full) sols.push(inside - inFull)
  v.num('hg-shugo-067', unique('hg-shugo-067', sols))
}
{ // hg-shugo-068: 120世帯、トマト58・ナス43・キュウリ26、ト∩ナ19・ナ∩キ9、キュウリ⊂トマト → ちょうど2種類
  const sols: number[] = []
  for (const ca of range(0, 26)) for (const abc of range(0, 9)) {
    const r = venn3(58, 43, 26, 19, 9, ca, abc) // a=トマト b=ナス c=キュウリ、ca=キュウリ∩トマト
    if (!r || r.union > 120) continue
    if (r.cOnly !== 0 || r.bcOnly !== 0) continue // キュウリはすべてトマトにも入る
    sols.push(r.abOnly + r.bcOnly + r.caOnly)
  }
  v.num('hg-shugo-068', unique('hg-shugo-068', sols))
}
{ // hg-shugo-069: 60人、ヨガ38・ピラティス33・エアロ29、1人2つまで → 2つ受講の最少
  // 2つ受講の組（ヨガとピラ yp、ヨガとエアロ ya、ピラとエアロ pa）を総当たりし、1つだけ・受講なしが0以上になるもの
  let best = Infinity
  for (const yp of range(0, 33)) for (const ya of range(0, 29)) for (const pa of range(0, 29)) {
    const y = 38 - yp - ya, p = 33 - yp - pa, a = 29 - ya - pa
    if (y < 0 || p < 0 || a < 0) continue
    const none = 60 - (yp + ya + pa) - (y + p + a)
    if (none < 0) continue
    best = Math.min(best, yp + ya + pa)
  }
  v.num('hg-shugo-069', best)
}
{ // hg-shugo-070: 運動部64%（そのうち1/4は文化部も）、文化部40%、どちらもなし30人 → 運動部だけ
  const sols: number[] = []
  for (const n of range(1, 5000)) {
    if ((n * 64) % 100 || (n * 40) % 100) continue
    const sports = (n * 64) / 100, culture = (n * 40) / 100
    if (sports % 4) continue
    const both = sports / 4
    if (n - (sports + culture - both) === 30) sols.push(sports - both)
  }
  v.num('hg-shugo-070', unique('hg-shugo-070', sols))
}
{ // hg-shugo-071: 120人、A84・B77・C71・D68、1個18人・2個30人 → 4個
  const total = 84 + 77 + 71 + 68
  const sols: number[] = []
  for (const three of range(0, 120)) for (const four of range(0, 120)) {
    if (18 + 30 + three + four === 120 && 18 * 1 + 30 * 2 + three * 3 + four * 4 === total) sols.push(four)
  }
  v.num('hg-shugo-071', unique('hg-shugo-071', sols))
}
{ // hg-shugo-072: 1〜300のうち3・4・5のちょうど1つだけで割り切れる数
  v.num('hg-shugo-072', countIf(1, 300, (k) => [3, 4, 5].filter((d) => k % d === 0).length === 1))
}

v.done()
