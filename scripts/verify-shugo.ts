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

// ---- 第3回（r3）：hg-shugo-073〜 ----
{ // hg-shugo-073: 150人、エコバッグ98・セルフレジ70・どちらもなし32 → エコバッグなしのうちセルフレジ利用
  const r = venn2(150, 98, 70).filter((r) => r.none === 32)
  v.num('hg-shugo-073', unique('hg-shugo-073', r.map((r) => r.bOnly)))
}
{ // hg-shugo-074: 1〜200のうち3の倍数または7の倍数
  v.num('hg-shugo-074', countIf(1, 200, (k) => k % 3 === 0 || k % 7 === 0))
}
{ // hg-shugo-075: 240人、大人172、前売り150、当日の子ども26 → 前売りの大人
  const sols: number[] = []
  for (const adultPre of range(0, 172)) {
    const adultDay = 172 - adultPre, kidPre = 150 - adultPre, kidDay = 240 - 172 - kidPre
    if (adultDay < 0 || kidPre < 0 || kidDay < 0) continue
    if (kidDay === 26) sols.push(adultPre)
  }
  v.num('hg-shugo-075', unique('hg-shugo-075', sols))
}
{ // hg-shugo-076: 45人、免許31・パスポート18 → 一方だけの最多
  v.num('hg-shugo-076', Math.max(...venn2(45, 31, 18).map((r) => r.aOnly + r.bOnly)))
}
{ // hg-shugo-077: テレワーク60%・時差25%・どちらもなし30%、テレワークだけ162人 → 全体
  const sols: number[] = []
  for (const n of range(1, 5000)) {
    if ((n * 60) % 100 || (n * 25) % 100 || (n * 30) % 100) continue
    const r = venn2(n, (n * 60) / 100, (n * 25) / 100).filter((r) => r.none === (n * 30) / 100)
    if (r.some((r) => r.aOnly === 162)) sols.push(n)
  }
  v.num('hg-shugo-077', unique('hg-shugo-077', sols))
}

// エアコン購入客の組問（取り付け工事×延長保証）
{
  const passage = v.get('hg-shugo-078').passage ?? ''
  const N = 120, work = 80, warranty = 50, none = 16
  for (const s of [`${N}人`, `${work}人`, `${warranty}人`, `${none}人`]) {
    if (!passage.includes(s)) throw new Error(`shugo-r3-01: 本文に ${s} がない`)
  }
  const r = unique('shugo-r3-01', venn2(N, work, warranty).filter((r) => r.none === none))
  v.num('hg-shugo-078', r.both)
  // 延長保証に加入した客のうち工事なしの割合（%）
  v.num('hg-shugo-079', (r.bOnly / warranty) * 100)
  // 工事なしの客（延長保証だけ p・どちらもなし q）から追加で申し込んだ人数を総当たり
  const after = (N * 85) / 100
  const sols: number[] = []
  for (const p of range(0, r.bOnly)) for (const q of range(0, r.none)) {
    if (work + p + q !== after) continue
    if (r.bOnly - p !== 15) continue
    sols.push(q)
  }
  v.num('hg-shugo-080', unique('hg-shugo-080', sols))
}

{ // hg-shugo-081: 200人、体験104・説明会90・個別76、2つだけ 30・16・20、どれもなし24 → 3つすべて
  const sols: number[] = []
  for (const abc of range(0, 76)) {
    const r = venn3(104, 90, 76, 30 + abc, 16 + abc, 20 + abc, abc) // ab・bc・ca は「2つだけ」＋3つすべて
    if (r && r.union === 200 - 24) sols.push(abc)
  }
  v.num('hg-shugo-081', unique('hg-shugo-081', sols))
}
{ // hg-shugo-082: 買い物62%・運動45%・読書28%、全員1つ以上、3つすべて5% → ちょうど2つ（%）
  const sols: number[] = []
  for (const one of range(0, 100)) for (const two of range(0, 100)) {
    if (one + two + 5 !== 100 || one + 2 * two + 3 * 5 !== 62 + 45 + 28) continue
    // 実際にベン図として組めるか（2つだけの内訳を総当たり）
    let ok = false
    for (const ab of range(0, two)) for (const bc of range(0, two - ab)) {
      const r = venn3(62, 45, 28, ab + 5, bc + 5, two - ab - bc + 5, 5)
      if (r && r.union === 100 && r.aOnly + r.bOnly + r.cOnly === one) ok = true
    }
    if (ok) sols.push(two)
  }
  v.num('hg-shugo-082', unique('hg-shugo-082', sols))
}
{ // hg-shugo-083: 110人、野菜の40%は果物も、果物だけ18人＝果物の3/7 → どちらもなし
  const sols: number[] = []
  for (const veg of range(0, 110)) for (const fruit of range(0, 110)) for (const both of range(0, Math.min(veg, fruit))) {
    if (both * 100 !== veg * 40) continue
    if (fruit - both !== 18 || 18 * 7 !== fruit * 3) continue
    const none = 110 - (veg + fruit - both)
    if (none >= 0) sols.push(none)
  }
  v.num('hg-shugo-083', unique('hg-shugo-083', sols))
}
{ // hg-shugo-084: 140人、テニスだけ＝軽音楽だけ×2、両方＝テニスの1/5、どちらもなし40% → テニス
  const sols: number[] = []
  const none = (140 * 40) / 100
  for (const tOnly of range(0, 140)) for (const lOnly of range(0, 140)) {
    const both = 140 - none - tOnly - lOnly
    if (both < 0) continue
    if (tOnly !== 2 * lOnly) continue
    if (both * 5 !== tOnly + both) continue
    sols.push(tOnly + both)
  }
  v.num('hg-shugo-084', unique('hg-shugo-084', sols))
}
{ // hg-shugo-085: 96世帯、全国紙41・地方紙35・どちらもなし34 → 全国紙だけ
  const r = venn2(96, 41, 35).filter((r) => r.none === 34)
  v.num('hg-shugo-085', unique('hg-shugo-085', r.map((r) => r.aOnly)))
}
{ // hg-shugo-086: 180世帯、宅配ボックス70%・置き配35%・両方25% → どちらもない世帯
  const n = 180
  const r = venn2(n, (n * 70) / 100, (n * 35) / 100).filter((r) => r.both === (n * 25) / 100)
  v.num('hg-shugo-086', unique('hg-shugo-086', r.map((r) => r.none)))
}
{ // hg-shugo-087: 40人、雨具24・地図31 → 少なくとも一方の最少
  v.num('hg-shugo-087', Math.min(...venn2(40, 24, 31).map((r) => r.aOnly + r.bOnly + r.both)))
}
{ // hg-shugo-088: 26役を18人で、1人1役か2役 → 2役の人数
  const sols: number[] = []
  for (const one of range(0, 18)) for (const two of range(0, 18)) {
    if (one + two === 18 && one + 2 * two === 26) sols.push(two)
  }
  v.num('hg-shugo-088', unique('hg-shugo-088', sols))
}
{ // hg-shugo-089: 1年160・2年140、自転車は全体の45%、自転車の1年＝自転車の2年＋15 → 自転車以外の2年
  const bike = ((160 + 140) * 45) / 100
  const sols: number[] = []
  for (const g2 of range(0, 140)) {
    const g1 = bike - g2
    if (g1 < 0 || g1 > 160) continue
    if (g1 - g2 === 15) sols.push(140 - g2)
  }
  v.num('hg-shugo-089', unique('hg-shugo-089', sols))
}
{ // hg-shugo-090: 1601〜2100年のうるう年
  const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
  v.num('hg-shugo-090', countIf(1601, 2100, leap))
}
{ // hg-shugo-091: 180人、サイクル64・タクシー52・遊覧船90、両方18・24・30、3つすべて8 → 2つ以上
  const r = venn3(64, 52, 90, 18, 24, 30, 8)
  if (!r || r.union > 180) throw new Error('hg-shugo-091: ベン図が組めない')
  v.num('hg-shugo-091', r.abOnly + r.bcOnly + r.caOnly + r.abc)
}
{ // hg-shugo-092: 90人、A54・B45、少なくとも一方を受けなかった61 → どちらも受けなかった
  const r = venn2(90, 54, 45).filter((r) => r.aOnly + r.bOnly + r.none === 61)
  v.num('hg-shugo-092', unique('hg-shugo-092', r.map((r) => r.none)))
}
{ // hg-shugo-093: 少なくとも一方の年度54人、延べ85人、新規＝やめた人＋5 → 今年度
  const sols: number[] = []
  for (const both of range(0, 85)) for (const quit of range(0, 85)) for (const fresh of range(0, 85)) {
    const last = both + quit, now = both + fresh
    if (last + now !== 85 || both + quit + fresh !== 54) continue
    if (fresh - quit !== 5) continue
    sols.push(now)
  }
  v.num('hg-shugo-093', unique('hg-shugo-093', sols))
}
{ // hg-shugo-094: 100人全員1つ以上、受付62・案内48・片付け40 → 2つ以上の最少（7部分を総当たり）
  let best = Infinity
  for (const ab of range(0, 48)) for (const bc of range(0, 40)) for (const ca of range(0, 40)) for (const abc of range(0, 40)) {
    const r = venn3(62, 48, 40, ab + abc, bc + abc, ca + abc, abc)
    if (!r || r.union !== 100) continue
    best = Math.min(best, ab + bc + ca + abc)
  }
  v.num('hg-shugo-094', best)
}
{ // hg-shugo-095: 陶芸52%・染め物38%、両方＝少なくとも一方の1/5、どちらもなし75人 → 参加者
  const sols: number[] = []
  for (const n of range(1, 5000)) {
    if ((n * 52) % 100 || (n * 38) % 100) continue
    const a = (n * 52) / 100, b = (n * 38) / 100
    for (const r of venn2(n, a, b)) {
      const union = r.aOnly + r.bOnly + r.both
      if (r.both * 5 === union && r.none === 75) sols.push(n)
    }
  }
  v.num('hg-shugo-095', unique('hg-shugo-095', sols))
}
{ // hg-shugo-096: 150人、地図86・天気80・乗換60、地図∩乗換34、3つ12、どれもなし6、地図∩天気＝天気∩乗換×2 → 天気∩乗換
  const sols: number[] = []
  for (const bc of range(12, 60)) {
    const r = venn3(86, 80, 60, 2 * bc, bc, 34, 12) // a=地図 b=天気 c=乗換、ca＝地図∩乗換
    if (r && r.union === 150 - 6) sols.push(bc)
  }
  v.num('hg-shugo-096', unique('hg-shugo-096', sols))
}

// カルチャーセンターの組問（書道・生け花・茶道）
{
  const rows = tableRows('hg-shugo-097')
  const d = { A: 72, B: 58, C: 46, AB: 22, BC: 16, CA: 14, none: 44 }
  const want = [
    ['書道', `${d.A}人`], ['生け花', `${d.B}人`], ['茶道', `${d.C}人`],
    ['書道と生け花の両方', `${d.AB}人`], ['生け花と茶道の両方', `${d.BC}人`], ['書道と茶道の両方', `${d.CA}人`],
    ['どの教室にも通っていない', `${d.none}人`],
  ]
  if (JSON.stringify(rows) !== JSON.stringify(want)) throw new Error(`shugo-r3-02: 表が一致しない ${JSON.stringify(rows)}`)
  const N = 180
  const sols: number[] = []
  for (const abc of range(0, Math.min(d.AB, d.BC, d.CA))) {
    const r = venn3(d.A, d.B, d.C, d.AB, d.BC, d.CA, abc)
    if (r && r.union === N - d.none) sols.push(abc)
  }
  const abc = unique('shugo-r3-02', sols)
  const r = venn3(d.A, d.B, d.C, d.AB, d.BC, d.CA, abc)!
  // 生け花に通い、書道に通っていない：生け花だけ＋生け花と茶道だけ
  v.num('hg-shugo-097', r.bOnly + r.bcOnly)
  v.num('hg-shugo-098', abc)
  // 会費：人ごとに 3,000円＋(教室数－1)×1,500円 を足す
  const one = r.aOnly + r.bOnly + r.cOnly, two = r.abOnly + r.bcOnly + r.caOnly, three = r.abc
  v.num('hg-shugo-099', one * 3000 + two * (3000 + 1500) + three * (3000 + 1500 * 2))
}

{ // hg-shugo-100: 1日が水曜日の31日間、日付が5の倍数か日曜日
  const weekday = (day: number) => (3 + day - 1) % 7 // 0＝日曜、3＝水曜
  v.num('hg-shugo-100', countIf(1, 31, (day) => day % 5 === 0 || weekday(day) === 0))
}
{ // hg-shugo-101: 60人、文系34、技術部28、技術部の文系7 → 営業部の理系
  const sols: number[] = []
  for (const salesSci of range(0, 60)) {
    const sci = 60 - 34, techSci = sci - salesSci, techArt = 28 - techSci, salesArt = 34 - techArt
    if (techSci < 0 || techArt < 0 || salesArt < 0) continue
    if (techArt === 7) sols.push(salesSci)
  }
  v.num('hg-shugo-101', unique('hg-shugo-101', sols))
}
{ // hg-shugo-102: 80人、金魚だけ18・カブトムシだけ12・ハムスターだけ9、ちょうど2種類15、3種類4 → どれもない
  v.num('hg-shugo-102', 80 - (18 + 12 + 9) - 15 - 4)
}
{ // hg-shugo-103: 延べ230・実際200、兼部は3つまで、2つ＝3つ×4 → 2つの人数
  const sols: number[] = []
  for (const two of range(0, 200)) for (const three of range(0, 200)) {
    const one = 200 - two - three
    if (one < 0 || two !== 4 * three) continue
    if (one + 2 * two + 3 * three === 230) sols.push(two)
  }
  v.num('hg-shugo-103', unique('hg-shugo-103', sols))
}
{ // hg-shugo-104: 86人、午前の3/5は午後も、午後だけ14、欠席者＝午前だけの半分 → 午後
  const sols: number[] = []
  for (const am of range(0, 86)) for (const both of range(0, am)) {
    if (both * 5 !== am * 3) continue
    const amOnly = am - both, pmOnly = 14, none = 86 - am - pmOnly
    if (none < 0 || none * 2 !== amOnly) continue
    sols.push(both + pmOnly)
  }
  v.num('hg-shugo-104', unique('hg-shugo-104', sols))
}
{ // hg-shugo-105: 200世帯、少なくとも一方5/8、両方1/8、太陽光だけ：蓄電池だけ＝4：1 → 太陽光
  const n = 200, union = (n * 5) / 8, both = n / 8
  const sols: number[] = []
  for (const sOnly of range(0, n)) for (const bOnly of range(0, n)) {
    if (sOnly + bOnly + both !== union || sOnly !== 4 * bOnly) continue
    sols.push(sOnly + both)
  }
  v.num('hg-shugo-105', unique('hg-shugo-105', sols))
}
{ // hg-shugo-106: 70人、海39・山29、一方だけ38 → どちらもなし
  const r = venn2(70, 39, 29).filter((r) => r.aOnly + r.bOnly === 38)
  v.num('hg-shugo-106', unique('hg-shugo-106', r.map((r) => r.none)))
}
{ // hg-shugo-107: 240人、男性＝女性＋40、賛成55%、賛成した男性＝反対した女性×2 → 反対した男性
  const sols: number[] = []
  for (const men of range(0, 240)) {
    const women = 240 - men
    if (men - women !== 40) continue
    for (const womenNo of range(0, women)) {
      const menYes = 2 * womenNo, womenYes = women - womenNo
      if (menYes > men) continue
      if (menYes + womenYes === (240 * 55) / 100) sols.push(men - menYes)
    }
  }
  v.num('hg-shugo-107', unique('hg-shugo-107', sols))
}
{ // hg-shugo-108: 1〜250のうち9で割ると4余るか12で割ると4余る
  v.num('hg-shugo-108', countIf(1, 250, (k) => k % 9 === 4 || k % 12 === 4))
}
{ // hg-shugo-109: 150人、ジェットコースター112・両方44・どちらもなし9 → 観覧車（両方を含む）
  const sols: number[] = []
  for (const wheel of range(0, 150)) {
    if (venn2(150, 112, wheel).some((r) => r.both === 44 && r.none === 9)) sols.push(wheel)
  }
  v.num('hg-shugo-109', unique('hg-shugo-109', sols))
}
{ // hg-shugo-110: 寮72人、朝食45・夕食34・両方19。両方の7人が夕食をやめ（朝食は続ける）、朝食だけの4人が朝食をやめる → 翌月どちらもなし
  const r = unique('hg-shugo-110', venn2(72, 45, 34).filter((r) => r.both === 19))
  // 1人ずつ（朝食, 夕食）の契約を並べ、条件どおりに書き換えてから数え直す
  type P = { b: boolean; d: boolean }
  const people: P[] = [
    ...Array.from({ length: r.aOnly }, () => ({ b: true, d: false })),
    ...Array.from({ length: r.bOnly }, () => ({ b: false, d: true })),
    ...Array.from({ length: r.both }, () => ({ b: true, d: true })),
    ...Array.from({ length: r.none }, () => ({ b: false, d: false })),
  ]
  const both0 = people.filter((p) => p.b && p.d), bOnly0 = people.filter((p) => p.b && !p.d)
  if (both0.length < 7 || bOnly0.length < 4) throw new Error('hg-shugo-110: 移る人数が足りない')
  both0.slice(0, 7).forEach((p) => { p.d = false })
  bOnly0.slice(0, 4).forEach((p) => { p.b = false })
  if (people.filter((p) => p.b).length !== 45 - 4 || people.filter((p) => p.d).length !== 34 - 7) throw new Error('hg-shugo-110: 翌月の人数が合わない')
  v.num('hg-shugo-110', people.filter((p) => !p.b && !p.d).length)
}
{ // hg-shugo-111: 1人2枚まで、購入者96人・150枚 → 1枚だけの人
  const sols: number[] = []
  for (const one of range(0, 96)) {
    const two = 96 - one
    if (one + 2 * two === 150) sols.push(one)
  }
  v.num('hg-shugo-111', unique('hg-shugo-111', sols))
}
{ // hg-shugo-112: 100人、旅行45・アルバイト38・運転免許30 → どれもしなかった人の最多（7部分を総当たり）
  let best = -Infinity
  for (const ab of range(0, 38)) for (const bc of range(0, 30)) for (const ca of range(0, 30)) for (const abc of range(0, 30)) {
    const r = venn3(45, 38, 30, ab + abc, bc + abc, ca + abc, abc)
    if (!r || r.union > 100) continue
    best = Math.max(best, 100 - r.union)
  }
  v.num('hg-shugo-112', best)
}
{ // hg-shugo-113: 英語50%・中国語20%・どちらも話せない38% → 英語を話せる人のうち中国語を話せない人の割合
  const r = unique('hg-shugo-113', venn2(100, 50, 20).filter((r) => r.none === 38))
  v.num('hg-shugo-113', (r.aOnly / 50) * 100)
}
{ // hg-shugo-114: 1〜500のうち2回かけてできる数か3回かけてできる数
  const sq = new Set(range(1, 500).map((k) => k * k).filter((x) => x <= 500))
  const cu = new Set(range(1, 500).map((k) => k * k * k).filter((x) => x <= 500))
  v.num('hg-shugo-114', countIf(1, 500, (k) => sq.has(k) || cu.has(k)))
}
{ // hg-shugo-115: 80人、男性の経験なし14・女性の経験あり20、経験あり＝経験なし×1.5 → 男性
  const rows = tableRows('hg-shugo-115')
  const want = [['男性', '', '14', ''], ['女性', '20', '', ''], ['計', '', '', '80']]
  if (JSON.stringify(rows) !== JSON.stringify(want)) throw new Error(`hg-shugo-115: 表が一致しない ${JSON.stringify(rows)}`)
  const sols: number[] = []
  for (const menYes of range(0, 80)) for (const womenNo of range(0, 80)) {
    const yes = menYes + 20, no = 14 + womenNo
    if (yes + no !== 80 || yes * 2 !== no * 3) continue
    sols.push(menYes + 14)
  }
  v.num('hg-shugo-115', unique('hg-shugo-115', sols))
}
{ // hg-shugo-116: 延べ430回、1回だけ150人、3回以上40人（平均4回）→ 2回の人
  const sols: number[] = []
  for (const two of range(0, 430)) if (150 * 1 + two * 2 + 40 * 4 === 430) sols.push(two)
  v.num('hg-shugo-116', unique('hg-shugo-116', sols))
}
{ // hg-shugo-117: 資料70%・アンケート45%・両方30%、どちらでもない20人が加わって20% → 開始時点の人数
  const sols: number[] = []
  for (const n of range(1, 5000)) {
    if ((n * 70) % 100 || (n * 45) % 100 || (n * 30) % 100) continue
    const r = venn2(n, (n * 70) / 100, (n * 45) / 100).filter((r) => r.both === (n * 30) / 100)
    if (r.some((r) => (r.none + 20) * 100 === (n + 20) * 20)) sols.push(n)
  }
  v.num('hg-shugo-117', unique('hg-shugo-117', sols))
}
{ // hg-shugo-118: 70人、アプリ46・新聞39、どちらでもない≦両方÷2 → 両方の範囲
  const ok = venn2(70, 46, 39).filter((r) => r.none * 2 <= r.both).map((r) => r.both)
  const lo = Math.min(...ok), hi = Math.max(...ok)
  if (ok.length !== hi - lo + 1) throw new Error('hg-shugo-118: 範囲がとぎれている')
  v.text('hg-shugo-118', `${lo}人以上${hi}人以下`)
}
{ // hg-shugo-119: 170人、英検78・漢検64・数検55、英漢26・漢数17、ちょうど2つ44、3つ6 → どれもなし
  const sols: number[] = []
  for (const ca of range(6, 55)) { // 英検と数検の両方（3つすべてを含む）
    const r = venn3(78, 64, 55, 26, 17, ca, 6)
    if (!r || r.union > 170) continue
    if (r.abOnly + r.bcOnly + r.caOnly !== 44) continue
    sols.push(170 - r.union)
  }
  v.num('hg-shugo-119', unique('hg-shugo-119', sols))
}
{ // hg-shugo-120: 100〜999のうち、数字0を含むか5の倍数
  v.num('hg-shugo-120', countIf(100, 999, (k) => String(k).includes('0') || k % 5 === 0))
}

// ---- 第4回（r4）：hg-shugo-121〜 ----
{ // hg-shugo-121〜123: 会員240人、トレーニング150・プール96・どちらもなし54
  const r = unique('hg-shugo-121', venn2(240, 150, 96).filter((r) => r.none === 54))
  v.num('hg-shugo-121', r.both)
  // 122: プールの利用者のうち両方の割合（%）
  v.num('hg-shugo-122', (r.both / 96) * 100)
  // 123: 女性100人（トレーニング60・プール42・どちらもなし20）→ 男性のプールだけ
  const w = unique('hg-shugo-123w', venn2(100, 60, 42).filter((x) => x.none === 20))
  // 男性のベン図を、男性だけの人数（全体－女性）から作り直して求める
  const m = unique('hg-shugo-123m', venn2(240 - 100, 150 - 60, 96 - 42).filter((x) => x.none === 54 - 20))
  if (m.bOnly !== r.bOnly - w.bOnly) throw new Error('hg-shugo-123: 男女の「プールだけ」の和が全体と合わない')
  v.num('hg-shugo-123', m.bOnly)
}
{ // hg-shugo-124: 84人、自転車71・一輪車30・どちらもなし8 → 自転車だけ
  const r = unique('hg-shugo-124', venn2(84, 71, 30).filter((r) => r.none === 8))
  v.num('hg-shugo-124', r.aOnly)
}
{ // hg-shugo-125: 6:00〜9:00（両端を含む）、A 12分おき・B 20分おき（どちらも6:00発）→ 少なくとも一方が発車する時刻の数
  const times = range(0, 180).filter((t) => t % 12 === 0 || t % 20 === 0)
  v.num('hg-shugo-125', times.length)
}
{ // hg-shugo-126: 1,500人、ふれあい42%・えさやり25%・両方15% → どちらでもない人数
  const r = unique('hg-shugo-126', venn2(100, 42, 25).filter((r) => r.both === 15))
  v.num('hg-shugo-126', (1500 * r.none) / 100)
}
{ // hg-shugo-127: 80人、包丁50・エプロン42、どちらもなし6人以上 → 両方の最少
  const ok = venn2(80, 50, 42).filter((r) => r.none >= 6).map((r) => r.both)
  v.num('hg-shugo-127', Math.min(...ok))
}
{ // hg-shugo-128: 120件、コーン46・ベーコン52・チーズ61、両方18・24・20、3つ9 → ちょうど1つ
  const r = venn3(46, 52, 61, 18, 24, 20, 9)
  if (!r || r.union > 120) throw new Error('hg-shugo-128: ベン図が作れない')
  v.num('hg-shugo-128', r.aOnly + r.bOnly + r.cOnly)
}
{ // hg-shugo-129: 64人、徒歩のあり12・徒歩計28・ありの計27 → 車でなし
  const rows = tableRows('hg-shugo-129')
  const want = [['徒歩', '12', '', '28'], ['車', '', '', ''], ['計', '27', '', '64']]
  if (JSON.stringify(rows) !== JSON.stringify(want)) throw new Error(`hg-shugo-129: 表が一致しない ${JSON.stringify(rows)}`)
  const sols: number[] = []
  for (const walkNo of range(0, 64)) for (const carYes of range(0, 64)) for (const carNo of range(0, 64)) {
    if (12 + walkNo !== 28 || 12 + carYes !== 27 || 12 + walkNo + carYes + carNo !== 64) continue
    sols.push(carNo)
  }
  v.num('hg-shugo-129', unique('hg-shugo-129', sols))
}
{ // hg-shugo-130: 90人、インターン＝留学×3、両方12・どちらもなし26 → インターンだけ
  const sols: number[] = []
  for (const s of range(0, 90)) {
    for (const r of venn2(90, s, 3 * s)) if (r.both === 12 && r.none === 26) sols.push(r.bOnly)
  }
  v.num('hg-shugo-130', unique('hg-shugo-130', sols))
}
{ // hg-shugo-131: 夜景＝全体の5/8、夜景なしの2/5が朝市、朝市の2/3は夜景も、どちらもなし27 → 朝市
  const sols: number[] = []
  for (const n of range(1, 2000)) {
    if ((n * 5) % 8) continue
    const night = (n * 5) / 8, noNight = n - night
    if ((noNight * 2) % 5) continue
    const morningOnly = (noNight * 2) / 5, none = noNight - morningOnly
    if (none !== 27) continue
    for (const morning of range(morningOnly, n)) {
      if ((morning * 2) % 3) continue
      const both = (morning * 2) / 3
      if (morning - both !== morningOnly || both > night) continue
      sols.push(morning)
    }
  }
  v.num('hg-shugo-131', unique('hg-shugo-131', sols))
}
{ // hg-shugo-132: 印 A18・B15・C21、1つだけ20・3つ4、印なし＝2つ－2 → 応募作品の数
  const sols: number[] = []
  for (const two of range(0, 54)) {
    if (20 * 1 + two * 2 + 4 * 3 !== 18 + 15 + 21) continue
    const none = two - 2
    if (none < 0) continue
    // A・B・C の印の数に合う「2つの印」の内訳（AB・BC・CA）があることも確かめる
    const fits = range(0, two).some((ab) => range(0, two - ab).some((bc) => {
      const ca = two - ab - bc
      const a1 = 18 - 4 - ab - ca, b1 = 15 - 4 - ab - bc, c1 = 21 - 4 - bc - ca
      return a1 >= 0 && b1 >= 0 && c1 >= 0 && a1 + b1 + c1 === 20
    }))
    if (fits) sols.push(20 + two + 4 + none)
  }
  v.num('hg-shugo-132', unique('hg-shugo-132', sols))
}
{ // hg-shugo-133: 64人、焼きそば38・たこ焼き29・どちらもなし9 → 一方だけ
  const r = unique('hg-shugo-133', venn2(64, 38, 29).filter((r) => r.none === 9))
  v.num('hg-shugo-133', r.aOnly + r.bOnly)
}
{ // hg-shugo-134: 100人、一方だけ46・人間ドックなし58・どちらもなし21 → 歯科検診（両方を含む）
  const sols: number[] = []
  for (const dock of range(0, 100)) for (const dental of range(0, 100)) {
    for (const r of venn2(100, dock, dental)) {
      if (r.aOnly + r.bOnly === 46 && r.bOnly + r.none === 58 && r.none === 21) sols.push(dental)
    }
  }
  v.num('hg-shugo-134', unique('hg-shugo-134', sols))
}
{ // hg-shugo-135: 1〜180、6の倍数 or 10の倍数 → どちらでもない
  v.num('hg-shugo-135', countIf(1, 180, (k) => k % 6 !== 0 && k % 10 !== 0))
}
{ // hg-shugo-136: 朝食付き65%のうち2/5、朝食なしのうち1/5が駐車場 → 全体に対する%
  const breakfast = 65, noBreakfast = 100 - breakfast
  v.num('hg-shugo-136', (breakfast * 2) / 5 + (noBreakfast * 1) / 5)
}
{ // hg-shugo-137: 広報紙の30%がSNSも、SNSの40%が広報紙も、どちらでもない13% → SNS（%）
  // 割合を0.1%きざみの整数（千分率）で総当たりする
  const sols: number[] = []
  for (const paper of range(0, 1000)) {
    if ((paper * 3) % 10) continue
    const both = (paper * 3) / 10
    if ((both * 10) % 4) continue
    const sns = (both * 10) / 4
    const r = venn2(1000, paper, sns).find((x) => x.both === both)
    if (r && r.none === 130) sols.push(sns / 10)
  }
  v.num('hg-shugo-137', unique('hg-shugo-137', sols))
}
{ // hg-shugo-138: 50人、一眼レフ18・ミラーレス21 → どちらもなしの最少
  v.num('hg-shugo-138', Math.min(...venn2(50, 18, 21).map((r) => r.none)))
}
{ // hg-shugo-139: 90人、ピアノ52・ギター38・バイオリン21、両方15・8・11、どれもなし9 → ピアノだけ
  const sols: number[] = []
  for (const abc of range(0, 21)) {
    const r = venn3(52, 38, 21, 15, 8, 11, abc)
    if (r && r.union === 90 - 9) sols.push(r.aOnly)
  }
  v.num('hg-shugo-139', unique('hg-shugo-139', sols))
}
{ // hg-shugo-140: 100人、ホテル45・旅館40・キャンプ場35、2つ以上30・3つ8 → どれもなし（部分を総当たり）
  const sols: number[] = []
  for (const ab of range(0, 40)) for (const bc of range(0, 35)) for (const ca of range(0, 35)) {
    const abc = 8
    if (ab + bc + ca + abc !== 30) continue
    const r = venn3(45, 40, 35, ab + abc, bc + abc, ca + abc, abc)
    if (!r || r.union > 100) continue
    sols.push(100 - r.union)
  }
  v.num('hg-shugo-140', unique('hg-shugo-140', sols))
}
{ // hg-shugo-141: 80人、男性＝女性＋16、初めて22人のうち女性13 → 2回目以上の男性
  const sols: number[] = []
  for (const men of range(0, 80)) {
    const women = 80 - men
    if (men - women !== 16) continue
    const menFirst = 22 - 13
    if (menFirst < 0 || menFirst > men || 13 > women) continue
    sols.push(men - menFirst)
  }
  v.num('hg-shugo-141', unique('hg-shugo-141', sols))
}
{ // hg-shugo-142: 40人、コーヒーだけ＝紅茶だけ×2、両方3・どちらもなし22 → コーヒー（両方を含む）
  const sols: number[] = []
  for (const coffee of range(0, 40)) for (const tea of range(0, 40)) {
    for (const r of venn2(40, coffee, tea)) {
      if (r.aOnly === 2 * r.bOnly && r.both === 3 && r.none === 22) sols.push(coffee)
    }
  }
  v.num('hg-shugo-142', unique('hg-shugo-142', sols))
}
{ // hg-shugo-143: 来場者150人、全員1〜3棟、平均1.6棟、3棟すべて15人 → ちょうど2棟
  const total = (150 * 16) / 10
  const sols: number[] = []
  for (const two of range(0, 150)) {
    const one = 150 - 15 - two
    if (one < 0) continue
    if (one * 1 + two * 2 + 15 * 3 === total) sols.push(two)
  }
  v.num('hg-shugo-143', unique('hg-shugo-143', sols))
}
{ // hg-shugo-144: 100人、延べ215人、2日＝3日－5 → 1日だけ
  const sols: number[] = []
  for (const three of range(0, 100)) {
    const two = three - 5, one = 100 - three - two
    if (two < 0 || one < 0) continue
    if (one * 1 + two * 2 + three * 3 === 215) sols.push(one)
  }
  v.num('hg-shugo-144', unique('hg-shugo-144', sols))
}
{ // hg-shugo-145〜147: 600人、アプリ40%・メール30%・両方12%
  const N = 600
  const r = unique('hg-shugo-145', venn2(100, 40, 30).filter((x) => x.both === 12))
  const people = (pct: number) => (N * pct) / 100
  v.num('hg-shugo-145', people(r.none))
  // 146: メールの利用者のうちアプリを使っていない人の割合（%）
  v.num('hg-shugo-146', (r.bOnly / 30) * 100)
  // 147: アプリを使っていなかった人の一部が使い始めてアプリ55%、その1/3がメール利用者 → 両方（人）
  const before = { aOnly: people(r.aOnly), bOnly: people(r.bOnly), both: people(r.both), none: people(r.none) }
  const sols: number[] = []
  for (const fromMail of range(0, before.bOnly)) for (const fromNone of range(0, before.none)) {
    const added = fromMail + fromNone
    if (before.aOnly + before.both + added !== people(55)) continue
    if (fromMail * 3 !== added) continue
    sols.push(before.both + fromMail)
  }
  v.num('hg-shugo-147', unique('hg-shugo-147', sols))
}
{ // hg-shugo-148: 90世帯、固定電話なし33・CATVなし41・どちらもなし15 → 両方
  const sols: number[] = []
  for (const phone of range(0, 90)) for (const tv of range(0, 90)) {
    for (const r of venn2(90, phone, tv)) {
      if (r.bOnly + r.none === 33 && r.aOnly + r.none === 41 && r.none === 15) sols.push(r.both)
    }
  }
  v.num('hg-shugo-148', unique('hg-shugo-148', sols))
}
{ // hg-shugo-149: 1〜120、3の倍数・5の倍数 → ちょうど一方
  v.num('hg-shugo-149', countIf(1, 120, (k) => (k % 3 === 0) !== (k % 5 === 0)))
}
{ // hg-shugo-150: 101〜250、4の倍数 or 6の倍数
  v.num('hg-shugo-150', countIf(101, 250, (k) => k % 4 === 0 || k % 6 === 0))
}
{ // hg-shugo-151: 60人、単語35・リスニング40 → 単語だけ合格の最多
  v.num('hg-shugo-151', Math.max(...venn2(60, 35, 40).map((r) => r.aOnly)))
}
{ // hg-shugo-152: 60人全員が1つ以上、A40・B35・C30 → 3つすべての最多（7部分を総当たり）
  let best = -Infinity
  for (const ab of range(0, 35)) for (const bc of range(0, 30)) for (const ca of range(0, 30)) for (const abc of range(0, 30)) {
    const r = venn3(40, 35, 30, ab + abc, bc + abc, ca + abc, abc)
    if (!r || r.union !== 60) continue
    best = Math.max(best, abc)
  }
  v.num('hg-shugo-152', best)
}
{ // hg-shugo-153: 120世帯、懐中電灯96・非常食74・ラジオ41、両方60・28・33、3つ22 → ちょうど2つ
  const r = venn3(96, 74, 41, 60, 28, 33, 22)
  if (!r || r.union > 120) throw new Error('hg-shugo-153: ベン図が作れない')
  v.num('hg-shugo-153', r.abOnly + r.bcOnly + r.caOnly)
}
{ // hg-shugo-154: 48人、高校生20、大学生のあり11、なしの計30 → 高校生のあり
  const sols: number[] = []
  for (const hsYes of range(0, 20)) {
    const hsNo = 20 - hsYes, uni = 48 - 20, uniNo = uni - 11
    if (uniNo < 0 || hsNo + uniNo !== 30) continue
    sols.push(hsYes)
  }
  v.num('hg-shugo-154', unique('hg-shugo-154', sols))
}
{ // hg-shugo-155: 4月 平日54・週末40・両方14。5月：両方の一部が週末をやめ、新入生9人が週末だけ。5月の週末41 → 平日だけ
  const april = unique('hg-shugo-155', venn2(54 + 40 - 14, 54, 40).filter((r) => r.both === 14 && r.none === 0))
  const sols: number[] = []
  for (const quit of range(0, april.both)) {
    const both = april.both - quit, weekdayOnly = april.aOnly + quit, weekendOnly = april.bOnly + 9
    if (weekendOnly + both === 41) sols.push(weekdayOnly)
  }
  v.num('hg-shugo-155', unique('hg-shugo-155', sols))
}
{ // hg-shugo-156: シングルス38人・ダブルス21組（2人1組）・両方16人 → 出場した選手
  const doublesPlayers = 21 * 2
  const r = venn2(10000, 38, doublesPlayers).find((x) => x.both === 16)
  if (!r) throw new Error('hg-shugo-156: ベン図が作れない')
  v.num('hg-shugo-156', r.aOnly + r.bOnly + r.both)
}
{ // hg-shugo-157: 150人、定食96・サラダバー57・少なくとも一方132 → サラダバーだけ
  const r = unique('hg-shugo-157', venn2(150, 96, 57).filter((r) => r.aOnly + r.bOnly + r.both === 132))
  v.num('hg-shugo-157', r.bOnly)
}
{ // hg-shugo-158: 1〜250、2で割り切れるが3でも7でも割り切れない
  v.num('hg-shugo-158', countIf(1, 250, (k) => k % 2 === 0 && k % 3 !== 0 && k % 7 !== 0))
}
{ // hg-shugo-159: 常設展55%・企画展45%・両方20%、企画展だけ90人 → 回答者
  const r = unique('hg-shugo-159', venn2(100, 55, 45).filter((x) => x.both === 20))
  const sols = range(1, 5000).filter((n) => (n * r.bOnly) % 100 === 0 && (n * r.bOnly) / 100 === 90)
  v.num('hg-shugo-159', unique('hg-shugo-159', sols))
}
{ // hg-shugo-160: 海外60%のうち1/4がボランティアも、ボランティアのうち70%は海外なし → ボランティア（%）
  // 0.1%きざみ（千分率）で総当たり
  const sols: number[] = []
  const abroad = 600
  for (const vol of range(0, 1000)) {
    const both = abroad / 4
    if (both > vol) continue
    if ((vol - both) * 10 !== vol * 7) continue // ボランティアのうち海外に行ったことがない人が70%
    if (venn2(1000, abroad, vol).some((x) => x.both === both)) sols.push(vol / 10)
  }
  v.num('hg-shugo-160', unique('hg-shugo-160', sols))
}
{ // hg-shugo-161: 50個、4項目の合格 42・45・38・40 → すべて合格の最少
  // 製品ごとに「どの項目で不合格か」を割り当てる。すべて合格を最少にするには不合格を別々の製品に置くのが最善なので、
  // 不合格の延べ数を、1個の製品が不合格になる項目の数（1〜4）に配る組合せを総当たりして最少を確かめる
  const fails = [50 - 42, 50 - 45, 50 - 38, 50 - 40]
  const total = fails.reduce((s, x) => s + x, 0)
  let best = Infinity
  // k1〜k4：不合格の項目が1つ・2つ・3つ・4つの製品の数（延べ＝k1＋2k2＋3k3＋4k4）
  for (const k4 of range(0, Math.min(...fails))) for (const k3 of range(0, 50)) for (const k2 of range(0, 50)) {
    const k1 = total - 2 * k2 - 3 * k3 - 4 * k4
    if (k1 < 0 || k1 + k2 + k3 + k4 > 50) continue
    best = Math.min(best, 50 - (k1 + k2 + k3 + k4))
  }
  v.num('hg-shugo-161', best)
}
{ // hg-shugo-162: 7つの部分が分かっている → マドレーヌ（b を含む部分の合計）
  const parts = { a: 22, b: 15, c: 18, ab: 9, bc: 6, ac: 7, abc: 4 }
  v.num('hg-shugo-162', Object.entries(parts).filter(([k]) => k.includes('b')).reduce((s, [, x]) => s + x, 0))
}
{ // hg-shugo-163: 100人、54・33・43、どれもなし10、ちょうど2つ＝3つ×3 → ちょうど1つ（部分を総当たり）
  const sols: number[] = []
  for (const abc of range(0, 33)) for (const ab of range(0, 33)) for (const bc of range(0, 33)) {
    const ca = 3 * abc - ab - bc
    if (ca < 0) continue
    const r = venn3(54, 33, 43, ab + abc, bc + abc, ca + abc, abc)
    if (!r || r.union !== 100 - 10) continue
    sols.push(r.aOnly + r.bOnly + r.cOnly)
  }
  v.num('hg-shugo-163', unique('hg-shugo-163', sols))
}
{ // hg-shugo-164: 160人、市内105・土曜70、市外の平日：土曜＝6：5 → 平日の市内
  const sols: number[] = []
  for (const outWeekday of range(0, 160)) for (const inWeekday of range(0, 160)) {
    const out = 160 - 105, outSat = out - outWeekday, inSat = 105 - inWeekday
    if (outSat < 0 || inSat < 0) continue
    if (outWeekday * 5 !== outSat * 6) continue
    if (inSat + outSat !== 70) continue
    sols.push(inWeekday)
  }
  v.num('hg-shugo-164', unique('hg-shugo-164', sols))
}
{ // hg-shugo-165: 120人、中学生＝小学生×2、参加65%、小学生の参加率＝中学生－30ポイント → 参加した中学生
  const sols: number[] = []
  for (const elem of range(0, 120)) {
    const junior = 120 - elem
    if (junior !== 2 * elem) continue
    for (const jYes of range(0, junior)) for (const eYes of range(0, elem)) {
      if (jYes + eYes !== (120 * 65) / 100) continue
      // 参加率の差：jYes/junior − eYes/elem ＝ 30/100
      if ((jYes * elem - eYes * junior) * 100 !== 30 * junior * elem) continue
      sols.push(jYes)
    }
  }
  v.num('hg-shugo-165', unique('hg-shugo-165', sols))
}
{ // hg-shugo-166: 120人、工作だけ：実験だけ：両方＝5：3：4、どちらもなし30% → 実験
  const sols: number[] = []
  for (const k of range(1, 120)) {
    const aOnly = 5 * k, bOnly = 3 * k, both = 4 * k, none = 120 - aOnly - bOnly - both
    if (none * 100 === 120 * 30) sols.push(bOnly + both)
  }
  v.num('hg-shugo-166', unique('hg-shugo-166', sols))
}
{ // hg-shugo-167: 交通＝環境＋18、両方＝交通の1/4＝環境の1/3 → 少なくとも一方
  const sols: number[] = []
  for (const traffic of range(1, 1000)) {
    const env = traffic - 18
    if (env <= 0 || traffic % 4 || env % 3) continue
    if (traffic / 4 !== env / 3) continue
    sols.push(traffic + env - traffic / 4)
  }
  v.num('hg-shugo-167', unique('hg-shugo-167', sols))
}
{ // hg-shugo-168: 50人が2回か3回、延べ118回 → 3回の生徒
  const sols = range(0, 50).filter((three) => (50 - three) * 2 + three * 3 === 118)
  v.num('hg-shugo-168', unique('hg-shugo-168', sols))
}

// ---- 第5回（r5）：hg-shugo-169〜 ----
{ // hg-shugo-169: 120組、テント47・バーベキュー68・どちらもなし29 → バーベキューだけ
  const r = unique('hg-shugo-169', venn2(120, 47, 68).filter((x) => x.none === 29))
  v.num('hg-shugo-169', r.bOnly)
}
{ // hg-shugo-170: 出席番号1〜40、奇数 かつ 3の倍数
  v.num('hg-shugo-170', countIf(1, 40, (k) => k % 2 === 1 && k % 3 === 0))
}
{ // hg-shugo-171: 800人、エレベーター35%・エスカレーター60%・どちらもなし20% → エスカレーターだけ（人）
  const r = unique('hg-shugo-171', venn2(100, 35, 60).filter((x) => x.none === 20))
  v.num('hg-shugo-171', (800 * r.bOnly) / 100)
}
{ // hg-shugo-172: 200人、うちわ85・タオル64 → 少なくとも一方の最多
  v.num('hg-shugo-172', Math.max(...venn2(200, 85, 64).map((r) => r.aOnly + r.bOnly + r.both)))
}
{ // hg-shugo-173: 150匹（犬・猫）、犬88・ワクチン64・ワクチンの猫23 → ワクチン以外の犬
  const sols: number[] = []
  for (const dogVac of range(0, 88)) for (const dogOther of range(0, 88)) for (const catOther of range(0, 150)) {
    const catVac = 23
    if (dogVac + dogOther !== 88) continue
    if (dogVac + catVac !== 64) continue
    if (dogVac + dogOther + catVac + catOther !== 150) continue
    sols.push(dogOther)
  }
  v.num('hg-shugo-173', unique('hg-shugo-173', sols))
}
{ // hg-shugo-174: 60人、2問のテスト、2問正解33人、正解数の合計87 → 0問の生徒
  const sols: number[] = []
  for (const one of range(0, 60)) {
    const zero = 60 - 33 - one
    if (zero < 0) continue
    if (one * 1 + 33 * 2 === 87) sols.push(zero)
  }
  v.num('hg-shugo-174', unique('hg-shugo-174', sols))
}
{ // hg-shugo-175: 180人、統計78・情報69・会計52、両方29・19・24、3つ11 → ちょうど1つ
  const r = venn3(78, 69, 52, 29, 19, 24, 11)
  if (!r || r.union > 180) throw new Error('hg-shugo-175: ベン図が作れない')
  v.num('hg-shugo-175', r.aOnly + r.bOnly + r.cOnly)
}
{ // hg-shugo-176: 90世帯、自動車58、自動車だけ＝自転車だけ＋14、両方＝どちらもなし×2 → どちらもなし
  const sols: number[] = []
  for (const bike of range(0, 90)) for (const r of venn2(90, 58, bike)) {
    if (r.aOnly - r.bOnly === 14 && r.both === 2 * r.none) sols.push(r.none)
  }
  v.num('hg-shugo-176', unique('hg-shugo-176', sols))
}
{ // hg-shugo-177: 150人、乳しぼり＝乗馬＋15、両方21・どちらもなし34 → 乳しぼり
  const sols: number[] = []
  for (const ride of range(0, 150)) for (const r of venn2(150, ride, ride + 15)) {
    if (r.both === 21 && r.none === 34) sols.push(ride + 15)
  }
  v.num('hg-shugo-177', unique('hg-shugo-177', sols))
}
{ // hg-shugo-178: 240人、大人＝子ども×3、レンタル150のうち子ども42 → 借りなかった大人
  const sols: number[] = []
  for (const child of range(0, 240)) {
    const adult = 240 - child
    if (adult !== 3 * child) continue
    const adultRent = 150 - 42
    if (adultRent < 0 || adultRent > adult || 42 > child) continue
    sols.push(adult - adultRent)
  }
  v.num('hg-shugo-178', unique('hg-shugo-178', sols))
}
{ // hg-shugo-179: 120人、質問会75・スクーリング64、質問会だけ≧スクーリングだけ×2 → 両方の最少
  const ok = venn2(120, 75, 64).filter((r) => r.aOnly >= 2 * r.bOnly)
  v.num('hg-shugo-179', Math.min(...ok.map((r) => r.both)))
}
{ // hg-shugo-180: 有料20%（90%が投稿）、無料（15%が投稿）→ 投稿した会員のうち有料の割合（%）
  // 会員を1,000人とおいて人数で計算する
  const N = 1000
  const paid = (N * 20) / 100, free = N - paid
  const paidPost = (paid * 90) / 100, freePost = (free * 15) / 100
  v.num('hg-shugo-180', (paidPost / (paidPost + freePost)) * 100)
}
{ // hg-shugo-181〜183: 防災フェア240人、起震車128・消火器96・煙84、両方52・38・44、どれもなし54
  const N = 240, none = 54
  // 181: 起震車と消火器の少なくとも一方（2集合として、両方52を含む配置）
  const r2 = unique('hg-shugo-181', venn2(N, 128, 96).filter((x) => x.both === 52).map((x) => x.aOnly + x.bOnly + x.both))
  v.num('hg-shugo-181', r2)
  // 182: 3つすべて（総当たりして、和集合が N－none になるもの）
  const sols = range(0, 38).map((abc) => ({ abc, r: venn3(128, 96, 84, 52, 38, 44, abc) })).filter((x) => x.r && x.r.union === N - none)
  const abc = unique('hg-shugo-182', sols.map((x) => x.abc))
  v.num('hg-shugo-182', abc)
  // 183: ちょうど1つ
  const r3 = venn3(128, 96, 84, 52, 38, 44, abc)!
  v.num('hg-shugo-183', r3.aOnly + r3.bOnly + r3.cOnly)
}
{ // hg-shugo-184: 130人、ビート板41・流れるプール86・両方29 → 一方だけ
  const r = unique('hg-shugo-184', venn2(130, 41, 86).filter((x) => x.both === 29))
  v.num('hg-shugo-184', r.aOnly + r.bOnly)
}
{ // hg-shugo-185: 100〜999、百の位が偶数 または 一の位が偶数（0は偶数）
  v.num('hg-shugo-185', countIf(100, 999, (k) => Math.floor(k / 100) % 2 === 0 || k % 2 === 0))
}
{ // hg-shugo-186: 4種類からちょうど3種類、いちご52・チョコ47・抹茶41・チーズ25 → 抹茶を選ばなかった人
  const counts = [52, 47, 41, 25]
  const total = counts.reduce((s, x) => s + x, 0)
  // 回答者数 n を総当たり：選ばなかった人数（n－各人数）の合計が n（1人1つずつ選ばない）
  const sols = range(1, 300).filter((n) => counts.every((c) => c <= n) && counts.reduce((s, c) => s + (n - c), 0) === n && n * 3 === total)
  const n = unique('hg-shugo-186', sols)
  v.num('hg-shugo-186', n - 41)
}
{ // hg-shugo-187: 56人、年賀状だけ＝暑中見舞いだけ×3、両方7・どちらもなし13 → 年賀状
  const sols: number[] = []
  for (const card of range(0, 56)) for (const summer of range(0, 56)) for (const r of venn2(56, card, summer)) {
    if (r.aOnly === 3 * r.bOnly && r.both === 7 && r.none === 13) sols.push(card)
  }
  v.num('hg-shugo-187', unique('hg-shugo-187', sols))
}
{ // hg-shugo-188: 150人、演劇70・演奏会62・展示48、だけ33・28・19、どれもなし22 → 3つすべて（部分を総当たり）
  const sols: number[] = []
  for (const abc of range(0, 48)) for (const ab of range(0, 62)) for (const bc of range(0, 48)) for (const ca of range(0, 48)) {
    const a1 = 70 - ab - ca - abc, b1 = 62 - ab - bc - abc, c1 = 48 - bc - ca - abc
    if (a1 !== 33 || b1 !== 28 || c1 !== 19) continue
    if (a1 + b1 + c1 + ab + bc + ca + abc !== 150 - 22) continue
    sols.push(abc)
  }
  v.num('hg-shugo-188', unique('hg-shugo-188', sols))
}
{ // hg-shugo-189: 80人、100m走52・走り幅跳び37 → 100m走だけの範囲
  const vals = venn2(80, 52, 37).map((r) => r.aOnly)
  v.text('hg-shugo-189', `${Math.min(...vals)}人以上${Math.max(...vals)}人以下`)
}
{ // hg-shugo-190: 100人、男性 賛成：反対＝3：2、女性 4：5、賛成＝反対＋6 → 賛成した男性
  const sols: number[] = []
  for (const men of range(0, 100)) {
    const women = 100 - men
    if (men % 5 || women % 9) continue
    const menYes = (men / 5) * 3, menNo = (men / 5) * 2, womenYes = (women / 9) * 4, womenNo = (women / 9) * 5
    if (menYes + womenYes - (menNo + womenNo) !== 6) continue
    sols.push(menYes)
  }
  v.num('hg-shugo-190', unique('hg-shugo-190', sols))
}
{ // hg-shugo-191: 400人、テニス35%・水泳25%・両方15%、翌月100人がテニスだけで入会 → どちらもなしの割合（%）
  const r = unique('hg-shugo-191', venn2(400, 140, 100).filter((x) => x.both === 60))
  const after = { aOnly: r.aOnly + 100, bOnly: r.bOnly, both: r.both, none: r.none }
  const total = after.aOnly + after.bOnly + after.both + after.none
  v.num('hg-shugo-191', (after.none / total) * 100)
}
{ // hg-shugo-192: 40人が3曲から異なる2曲に1票ずつ、P31・Q27 → PとQの両方
  // 投票の組（PQ, PR, QR）の人数を総当たり
  const sols: number[] = []
  for (const pq of range(0, 40)) for (const pr of range(0, 40 - pq)) {
    const qr = 40 - pq - pr
    if (pq + pr === 31 && pq + qr === 27) sols.push(pq)
  }
  v.num('hg-shugo-192', unique('hg-shugo-192', sols))
}
{ // hg-shugo-193: 72人、散歩41・ラジオ体操26・どちらもなし17 → 両方
  const r = unique('hg-shugo-193', venn2(72, 41, 26).filter((x) => x.none === 17))
  v.num('hg-shugo-193', r.both)
}
{ // hg-shugo-194: 100人、韓国46・台湾40・タイ31、2つだけ12・7・9、3つ5 → 台湾だけ（部分の合計が各国の人数に合うか確かめる）
  const ab = 12, bc = 7, ca = 9, abc = 5
  const a1 = 46 - ab - ca - abc, b1 = 40 - ab - bc - abc, c1 = 31 - bc - ca - abc
  if ([a1, b1, c1].some((x) => x < 0) || a1 + b1 + c1 + ab + bc + ca + abc > 100) throw new Error('hg-shugo-194: ベン図が作れない')
  v.num('hg-shugo-194', b1)
}
{ // hg-shugo-195: 10〜99、十の位と一の位が同じ または 3の倍数
  v.num('hg-shugo-195', countIf(10, 99, (k) => Math.floor(k / 10) === k % 10 || k % 3 === 0))
}
{ // hg-shugo-196: 80人。7月 数学45・英語38・両方15。8月：英語だけ→両方 s人、どちらもなし→数学だけ t人。数学58・両方21 → どちらもなし
  const july = unique('hg-shugo-196', venn2(80, 45, 38).filter((x) => x.both === 15))
  const sols: number[] = []
  for (const s of range(0, july.bOnly)) for (const t of range(0, july.none)) {
    const both = july.both + s, math = july.aOnly + july.both + s + t
    if (both === 21 && math === 58) sols.push(july.none - t)
  }
  v.num('hg-shugo-196', unique('hg-shugo-196', sols))
}
{ // hg-shugo-197: 生徒会40%・部長15%・両方8%＝24人 → 生徒会だけ（人）
  const sols = range(1, 2000).filter((n) => (n * 8) % 100 === 0 && (n * 8) / 100 === 24)
  const n = unique('hg-shugo-197', sols)
  const r = unique('hg-shugo-197', venn2(100, 40, 15).filter((x) => x.both === 8))
  v.num('hg-shugo-197', (n * r.aOnly) / 100)
}
{ // hg-shugo-198: 表（大人・子ども × 団体・個人）→ 団体の計
  const rows = tableRows('hg-shugo-198')
  const want = [
    ['大人', '', '118', '172'],
    ['子ども', '85', '', ''],
    ['計', '', '', '300'],
  ]
  if (JSON.stringify(rows) !== JSON.stringify(want)) throw new Error(`hg-shugo-198: 表が一致しない ${JSON.stringify(rows)}`)
  const sols: number[] = []
  for (const adultGroup of range(0, 172)) for (const childInd of range(0, 300)) {
    if (adultGroup + 118 !== 172) continue
    if (172 + 85 + childInd !== 300) continue
    sols.push(adultGroup + 85)
  }
  v.num('hg-shugo-198', unique('hg-shugo-198', sols))
}
{ // hg-shugo-199: 80世帯、テレビ72・パソコン58・ゲーム機31 → 3つすべての最多（部分を総当たり）
  let best = -Infinity
  for (const abc of range(0, 31)) for (const ab of range(abc, 58)) for (const bc of range(abc, 31)) for (const ca of range(abc, 31)) {
    const r = venn3(72, 58, 31, ab, bc, ca, abc)
    if (!r || r.union > 80) continue
    best = Math.max(best, abc)
  }
  v.num('hg-shugo-199', best)
}
{ // hg-shugo-200: 75人が1〜3つ、延べ125、1つだけ＝2つ×2 → 1つだけ
  const sols: number[] = []
  for (const two of range(0, 75)) {
    const one = 2 * two, three = 75 - one - two
    if (three < 0) continue
    if (one + 2 * two + 3 * three === 125) sols.push(one)
  }
  v.num('hg-shugo-200', unique('hg-shugo-200', sols))
}
{ // hg-shugo-201: 前の賛成58%・後の賛成64%・変えた人18%・2回とも反対45人 → 2回とも賛成（人）
  const sols: number[] = []
  for (const n of range(1, 2000)) {
    if ((n * 58) % 100 || (n * 64) % 100 || (n * 18) % 100) continue
    const before = (n * 58) / 100, after = (n * 64) / 100, changed = (n * 18) / 100
    for (const yesToNo of range(0, before)) {
      const noToYes = changed - yesToNo
      if (noToYes < 0) continue
      const yesYes = before - yesToNo
      if (yesYes + noToYes !== after) continue
      const noNo = n - yesYes - yesToNo - noToYes
      if (noNo === 45) sols.push(yesYes)
    }
  }
  v.num('hg-shugo-201', unique('hg-shugo-201', sols))
}
{ // hg-shugo-202: 1〜500、(4の倍数 または 6の倍数) かつ 10の倍数でない
  v.num('hg-shugo-202', countIf(1, 500, (k) => (k % 4 === 0 || k % 6 === 0) && k % 10 !== 0))
}
{ // hg-shugo-203: 90戸、米62・野菜55・果物23、ちょうど2つ34・3つ9 → ちょうど1つ（2つだけの内訳を総当たりしても1つに決まる）
  const sols: number[] = []
  for (const ab of range(0, 34)) for (const bc of range(0, 34 - ab)) {
    const ca = 34 - ab - bc, abc = 9
    const r = venn3(62, 55, 23, ab + abc, bc + abc, ca + abc, abc)
    if (!r || r.union > 90) continue
    sols.push(r.aOnly + r.bOnly + r.cOnly)
  }
  v.num('hg-shugo-203', unique('hg-shugo-203', sols))
}
{ // hg-shugo-204: 日本語＝文化体験×2、両方15・少なくとも一方81 → 日本語
  const sols: number[] = []
  for (const culture of range(0, 200)) {
    const jp = 2 * culture
    const r = venn2(10000, jp, culture).find((x) => x.both === 15)
    if (r && r.aOnly + r.bOnly + r.both === 81) sols.push(jp)
  }
  v.num('hg-shugo-204', unique('hg-shugo-204', sols))
}
{ // hg-shugo-205: 市立3/5（そのうち1/3は隣の市も）、隣の市だけ3/20、どちらもなし40人 → 隣の市（人）
  const sols: number[] = []
  for (const n of range(1, 2000)) {
    if ((n * 3) % 5 || (n * 3) % 20) continue
    const city = (n * 3) / 5
    if (city % 3) continue
    const both = city / 3, nextOnly = (n * 3) / 20
    const r = venn2(n, city, both + nextOnly).find((x) => x.both === both)
    if (r && r.none === 40) sols.push(both + nextOnly)
  }
  v.num('hg-shugo-205', unique('hg-shugo-205', sols))
}
{ // hg-shugo-206: 100人、文庫本34・漫画28・雑誌25、文庫本と漫画の両方10 → 少なくとも1つの最多（部分を総当たり）
  let best = -Infinity
  for (const abc of range(0, 10)) for (const bc of range(abc, 25)) for (const ca of range(abc, 25)) {
    const r = venn3(34, 28, 25, 10, bc, ca, abc)
    if (!r || r.union > 100) continue
    best = Math.max(best, r.union)
  }
  v.num('hg-shugo-206', best)
}
{ // hg-shugo-207: 64人、男性38・電車42、電車の男性＝電車の女性×2 → バスの女性
  const sols: number[] = []
  for (const trainW of range(0, 42)) {
    const trainM = 42 - trainW
    if (trainM !== 2 * trainW) continue
    const women = 64 - 38, busW = women - trainW, busM = 38 - trainM
    if (busW < 0 || busM < 0) continue
    sols.push(busW)
  }
  v.num('hg-shugo-207', unique('hg-shugo-207', sols))
}
{ // hg-shugo-208: 土曜330・日曜270、2日とも＝実際の人数×1/4 → 実際の人数
  const sols = range(1, 2000).filter((n) => n % 4 === 0 && venn2(n, 330, 270).some((r) => r.both === n / 4 && r.none === 0))
  v.num('hg-shugo-208', unique('hg-shugo-208', sols))
}
{ // hg-shugo-209: 150人、胃の30%が眼も、眼48のうち胃なし21 → どちらもなし
  const sols: number[] = []
  for (const stomach of range(0, 150)) for (const r of venn2(150, stomach, 48)) {
    if (r.bOnly === 21 && r.both * 100 === stomach * 30) sols.push(r.none)
  }
  v.num('hg-shugo-209', unique('hg-shugo-209', sols))
}
{ // hg-shugo-210: 120人、A53・B44・C62、AとC28・BとC31、AとBの両方は全員C、Cだけ10 → AとBの両方
  const sols: number[] = []
  for (const ab of range(0, 44)) {
    const abc = ab // AとBの両方を受講した人は全員Cも受講した
    const r = venn3(53, 44, 62, ab, 31, 28, abc)
    if (!r || r.union > 120 || r.abOnly !== 0) continue
    if (r.cOnly === 10) sols.push(ab)
  }
  v.num('hg-shugo-210', unique('hg-shugo-210', sols))
}
{ // hg-shugo-211: 80人、昼食1,500円・果物狩り2,000円・両方は500円引き、昼食40・果物狩りだけ8、合計106,000円 → 果物狩り
  const sols: number[] = []
  for (const both of range(0, 40)) {
    const lunchOnly = 40 - both, fruitOnly = 8
    if (lunchOnly + fruitOnly + both > 80) continue
    const total = lunchOnly * 1500 + fruitOnly * 2000 + both * (1500 + 2000 - 500)
    if (total === 106000) sols.push(fruitOnly + both)
  }
  v.num('hg-shugo-211', unique('hg-shugo-211', sols))
}
{ // hg-shugo-212: バス40%（そのうち45%は地下鉄も）、地下鉄だけ24%、どちらもなし180人 → 地下鉄（人）
  const sols: number[] = []
  for (const n of range(1, 5000)) {
    if ((n * 40) % 100) continue
    const bus = (n * 40) / 100
    if ((bus * 45) % 100 || (n * 24) % 100) continue
    const both = (bus * 45) / 100, subwayOnly = (n * 24) / 100
    const r = venn2(n, bus, both + subwayOnly).find((x) => x.both === both)
    if (r && r.none === 180) sols.push(both + subwayOnly)
  }
  v.num('hg-shugo-212', unique('hg-shugo-212', sols))
}
{ // hg-shugo-213: 100人、忘年会58・旅行47・運動会39 → 2つ以上の最多（部分を総当たり）
  let best = -Infinity
  for (const abc of range(0, 39)) for (const ab of range(abc, 47)) for (const bc of range(abc, 39)) for (const ca of range(abc, 39)) {
    const r = venn3(58, 47, 39, ab, bc, ca, abc)
    if (!r || r.union > 100) continue
    best = Math.max(best, r.abOnly + r.bcOnly + r.caOnly + r.abc)
  }
  v.num('hg-shugo-213', best)
}
{ // hg-shugo-214: 登った45人（男性＝女性×2）、男性は全体の60%、登らなかった女性＝登らなかった男性－6 → 登らなかった女性
  const sols: number[] = []
  for (const n of range(1, 1000)) {
    if ((n * 60) % 100) continue
    const men = (n * 60) / 100, women = n - men
    for (const climbW of range(0, 45)) {
      const climbM = 45 - climbW
      if (climbM !== 2 * climbW) continue
      const restM = men - climbM, restW = women - climbW
      if (restM < 0 || restW < 0) continue
      if (restW === restM - 6) sols.push(restW)
    }
  }
  v.num('hg-shugo-214', unique('hg-shugo-214', sols))
}
{ // hg-shugo-215: 60人が2つか3つ、会話48・作文41・発音37 → 会話と作文の2つだけ（部分を総当たり）
  const sols: number[] = []
  for (const abc of range(0, 37)) for (const ab of range(0, 41)) for (const bc of range(0, 37)) {
    const ca = 60 - abc - ab - bc // 全員が2つか3つ（1つだけ・0は無い）
    if (ca < 0) continue
    if (ab + ca + abc !== 48 || ab + bc + abc !== 41 || bc + ca + abc !== 37) continue
    sols.push(ab)
  }
  v.num('hg-shugo-215', unique('hg-shugo-215', sols))
}
{ // hg-shugo-216: 九九の81個の答え、偶数 または 5の倍数
  let count = 0
  for (const a of range(1, 9)) for (const b of range(1, 9)) if ((a * b) % 2 === 0 || (a * b) % 5 === 0) count++
  v.num('hg-shugo-216', count)
}

v.done()
