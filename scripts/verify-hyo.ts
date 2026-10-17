/**
 * 表の読み取り（higengo/hyo）の検算。
 * 各組問の表の数値を配列で持ち、passage の表と一致することを確かめてから、問題文の条件どおりに計算し直す。
 */
import { verify, parseNumber } from './verify-lib.ts'

const v = verify('higengo', 'hyo')

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const argmax = (xs: number[]) => xs.indexOf(Math.max(...xs))
const argmin = (xs: number[]) => xs.indexOf(Math.min(...xs))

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
 * 「約◯%」のような概数の問題。
 * 正答の選択肢は計算値との差が tol 以内（四捨五入で一致）であること、
 * それ以外の選択肢は計算値から gap 以上離れていること（紛れないこと）を確かめる。
 */
function approx(id: string, value: number, gap: number, tol = 0.5) {
  const q = v.get(id)
  const ans = q.choices[q.answer]
  v.match(id, (c) => {
    const n = parseNumber(c)
    if (n === null) return false
    const d = Math.abs(n - value)
    return c === ans ? d <= tol : d < gap
  }, `約${value.toFixed(3)}`)
}

/** 「確実にいえるのはどれか」: 各選択肢の真偽を表から計算し、真のものがちょうど1つで answer であること */
function judge(id: string, statements: Record<string, boolean>) {
  const q = v.get(id)
  for (const c of q.choices) {
    if (!(c in statements)) throw new Error(`${id}: 選択肢「${c}」の真偽判定が検算にない`)
  }
  if (Object.keys(statements).length !== q.choices.length) throw new Error(`${id}: 検算の記述数が選択肢数と違う`)
  v.match(id, (c) => statements[c] === true, '確実にいえる記述')
}

/** passage に表が複数あるとき: 表ごと（「|」で始まる行の連続ごと）に、本体が検算データと一致することを確かめる */
function checkTables(id: string, tables: (string | number)[][][]) {
  const passage = v.get(id).passage ?? ''
  const blocks: string[][] = []
  let cur: string[] | null = null
  for (const l of passage.split('\n')) {
    if (l.trim().startsWith('|')) {
      if (!cur) blocks.push((cur = []))
      cur.push(l)
    } else cur = null
  }
  const got = blocks.map((b) =>
    b.slice(2).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((s) => s.trim().replace(/,/g, ''))),
  )
  const want = tables.map((t) => t.map((r) => r.map(String)))
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    throw new Error(`${id}: passage の表と検算データが一致しない\n  表: ${JSON.stringify(got)}\n  検算: ${JSON.stringify(want)}`)
  }
}

/** passage（または設問文）に、検算で使う条件の文字列が書かれていることを確かめる */
function mustInclude(id: string, ...texts: string[]) {
  const q = v.get(id)
  const all = `${q.passage ?? ''}\n${q.stem}`
  for (const t of texts) if (!all.includes(t)) throw new Error(`${id}: 本文・設問文に「${t}」がない`)
}

/** ア・イの2つの記述の正誤 → 4択の選択肢の文言 */
function pairLabel([a, b]: boolean[]): string {
  return a && b ? 'アもイも正しい' : a ? 'アは正しいがイは誤り' : b ? 'アは誤りだがイは正しい' : 'アもイも誤り'
}

/** ア・イ・ウの正誤 → 「アだけ」「アとウ」「アとイとウ」などの選択肢の文言（正しいものが無いときは一致する選択肢が無い） */
function comboLabel(truth: boolean[]): string {
  const t = ['ア', 'イ', 'ウ'].filter((_, i) => truth[i])
  if (t.length === 0) return '(正しいものが無い)'
  return t.length === 1 ? `${t[0]}だけ` : t.join('と')
}

// ---------------------------------------------------------------------------
{ // hyo-01: 地域別の売上高（百万円）
  const names = ['北部', '中部', '南部', '西部']
  const prev = [240, 360, 150, 250]
  const cur = [264, 342, 189, 305]
  checkTable('hg-hyo-001', [...names.map((n, i) => [n, prev[i], cur[i]]), ['合計', sum(prev), sum(cur)]])

  { // hg-hyo-001: 前年度に対する増加率が最も大きい地域
    const rate = names.map((_, i) => (cur[i] - prev[i]) / prev[i])
    v.text('hg-hyo-001', names[argmax(rate)])
  }
  { // hg-hyo-002: 今年度の合計に占める中部の割合（約◯%）
    approx('hg-hyo-002', (cur[1] / sum(cur)) * 100, 3)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-02: 年代別の回答者数・利用率・有料会員率
  const names = ['20代', '30代', '40代', '50代']
  const n = [400, 500, 600, 500]
  const use = [75, 62, 48, 30] // 回答者に対する%
  const paidRate = [30, 40, 50, 20] // 利用者に対する%
  checkTable('hg-hyo-003', names.map((x, i) => [x, n[i], use[i], paidRate[i]]))
  const users = n.map((x, i) => (x * use[i]) / 100)
  const paid = n.map((x, i) => (x * use[i] * paidRate[i]) / 10000)

  { // hg-hyo-003: 利用者数が最も多い年代
    v.text('hg-hyo-003', names[argmax(users)])
  }
  { // hg-hyo-004: 回答者全体に占める有料会員の割合（約◯%）
    approx('hg-hyo-004', (sum(paid) / sum(n)) * 100, 3)
  }
  { // hg-hyo-005: 40代の有料会員数は50代の何倍か
    v.num('hg-hyo-005', paid[2] / paid[3])
  }
}

// ---------------------------------------------------------------------------
{ // hyo-03: 商品別の出荷量（ケース）。列は 4月・5月・6月
  const names = ['P', 'Q', 'R', 'S']
  const ship = [
    [1200, 1500, 1800],
    [2000, 1800, 1700],
    [800, 1000, 1300],
    [1000, 1200, 1200],
  ]
  const total = [0, 1, 2].map((m) => sum(ship.map((r) => r[m])))
  checkTable('hg-hyo-006', [...names.map((x, i) => [x, ...ship[i]]), ['合計', ...total]])
  const [P, Q, R, S] = [0, 1, 2, 3]
  const [APR, MAY, JUN] = [0, 1, 2]

  { // hg-hyo-006: 6月の合計に占める商品Pの割合
    v.num('hg-hyo-006', (ship[P][JUN] / total[JUN]) * 100)
  }
  { // hg-hyo-007: 確実にいえるもの
    const inc = ship.map((r) => r[JUN] - r[APR])
    const incRate = ship.map((r) => (r[JUN] - r[APR]) / r[APR])
    judge('hg-hyo-007', {
      '4月から6月にかけて出荷量が増えた数は、商品Rが最も多い。': argmax(inc) === R,
      '4月から6月にかけての出荷量の増加率は、商品Pが最も高い。': argmax(incRate) === P,
      '商品Sの出荷量は、4月から6月まで毎月増えている。': ship[S][APR] < ship[S][MAY] && ship[S][MAY] < ship[S][JUN],
      '5月の出荷量の合計は、4月より15%多い。': total[MAY] * 100 === total[APR] * 115,
      '出荷量の合計に占める商品Qの割合は、6月のほうが4月より小さい。':
        ship[Q][JUN] / total[JUN] < ship[Q][APR] / total[APR],
    })
  }
  { // hg-hyo-008: 7月の合計は6月の10%増、Q・R・Sは6月と同じ → Pの増加率（約◯%）
    const julTotal = (total[JUN] * 110) / 100
    const julP = julTotal - (ship[Q][JUN] + ship[R][JUN] + ship[S][JUN])
    approx('hg-hyo-008', ((julP - ship[P][JUN]) / ship[P][JUN]) * 100, 3)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-04: 交通手段別の通勤者の割合（%）。A地区 3,000人、B地区 5,000人
  const modes = ['鉄道', 'バス', '自動車', '自転車', '徒歩']
  const a = [45, 16, 24, 10, 5]
  const b = [30, 24, 34, 8, 4]
  const NA = 3000
  const NB = 5000
  if (sum(a) !== 100 || sum(b) !== 100) throw new Error('hyo-04: 割合の合計が100%でない')
  checkTable('hg-hyo-009', modes.map((m, i) => [m, a[i], b[i]]))
  const ca = a.map((p) => (NA * p) / 100)
  const cb = b.map((p) => (NB * p) / 100)
  const [RAIL, BUS, CAR, BIKE, WALK] = [0, 1, 2, 3, 4]

  { // hg-hyo-009: A地区の鉄道利用者数
    v.num('hg-hyo-009', ca[RAIL])
  }
  { // hg-hyo-010: バス利用者数は B地区がA地区の何倍か
    v.num('hg-hyo-010', cb[BUS] / ca[BUS])
  }
  { // hg-hyo-011: 確実にいえるもの
    judge('hg-hyo-011', {
      '主に自動車を利用する通勤者の人数は、B地区がA地区の2倍以上である。': cb[CAR] >= 2 * ca[CAR],
      '主に鉄道を利用する通勤者の人数は、A地区のほうがB地区より多い。': ca[RAIL] > cb[RAIL],
      '2つの地区を合わせると、主に徒歩で通勤する人は通勤者全体の4.5%である。':
        (ca[WALK] + cb[WALK]) * 1000 === (NA + NB) * 45,
      '主に自転車を利用する通勤者の人数は、A地区のほうがB地区より多い。': ca[BIKE] > cb[BIKE],
      'B地区で主に鉄道またはバスを利用する通勤者は、合わせて3,000人以上である。': cb[RAIL] + cb[BUS] >= 3000,
    })
  }
}

// ---------------------------------------------------------------------------
{ // hyo-05: 図書館の貸出冊数の合計と構成比（%）。列は 小説・実用書・児童書
  const years = ['2023年度', '2024年度', '2025年度']
  const total = [40000, 50000, 60000]
  const share = [
    [45, 25, 30],
    [40, 28, 32],
    [35, 30, 35],
  ]
  for (const r of share) if (sum(r) !== 100) throw new Error('hyo-05: 構成比の合計が100%でない')
  checkTable('hg-hyo-012', years.map((y, i) => [y, total[i], ...share[i]]))
  const count = share.map((r, i) => r.map((p) => (total[i] * p) / 100)) // count[年度][分類]
  const [NOVEL, PRACT, CHILD] = [0, 1, 2]
  const [Y23, Y24, Y25] = [0, 1, 2]

  { // hg-hyo-012: 2025年度の児童書の冊数
    v.num('hg-hyo-012', count[Y25][CHILD])
  }
  { // hg-hyo-013: 確実にいえるもの
    judge('hg-hyo-013', {
      '小説の貸出冊数は、年度を追うごとに減っている。':
        count[Y23][NOVEL] > count[Y24][NOVEL] && count[Y24][NOVEL] > count[Y25][NOVEL],
      '2024年度の児童書の貸出冊数は、2023年度より2%増えた。':
        count[Y24][CHILD] * 100 === count[Y23][CHILD] * 102,
      '3つの年度とも、小説の貸出冊数は児童書の貸出冊数より多い。':
        [Y23, Y24, Y25].every((y) => count[y][NOVEL] > count[y][CHILD]),
      '児童書の貸出冊数は、2023年度から2025年度にかけて2倍になった。':
        count[Y25][CHILD] === 2 * count[Y23][CHILD],
      '2025年度の実用書の貸出冊数は、2023年度の1.8倍である。':
        count[Y25][PRACT] * 10 === count[Y23][PRACT] * 18,
    })
  }
  { // hg-hyo-014: 2023→2025年度の小説の冊数の変化
    const r = count[Y25][NOVEL] / count[Y23][NOVEL]
    const pct = Math.round(Math.abs(r - 1) * 100)
    const expected = r === 1 ? '変わらなかった' : r > 1 ? `約${pct}%増加した` : `約${pct}%減少した`
    v.text('hg-hyo-014', expected)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-06: 宅配料金（円）。列は 県内・近隣地方・遠方
  const sizes = ['60', '80', '100', '120']
  const regions = ['県内', '近隣地方', '遠方']
  const table = [
    [800, 1000, 1300],
    [1000, 1250, 1600],
    [1250, 1500, 1900],
    [1500, 1800, 2300],
  ]
  checkTable('hg-hyo-015', sizes.map((s, i) => [s, ...table[i]]))
  const fee = (size: string, region: string) => table[sizes.indexOf(size)][regions.indexOf(region)]
  /** 同じ日に出す荷物の支払額: 持ち込みは1個100円引き → 3個以上なら残りの合計から10%引き */
  const pay = (items: { size: string; region: string; carryIn: boolean }[]) => {
    let t = sum(items.map((x) => fee(x.size, x.region) - (x.carryIn ? 100 : 0)))
    if (items.length >= 3) t = (t * 9) / 10
    return t
  }

  { // hg-hyo-015: 120・遠方 と 80・近隣地方 を1個ずつ（持ち込みなし、2個なので割引なし）
    v.num('hg-hyo-015', pay([
      { size: '120', region: '遠方', carryIn: false },
      { size: '80', region: '近隣地方', carryIn: false },
    ]))
  }
  { // hg-hyo-016: 同じ日に 60・県内 ×2 と 100・遠方 ×1、すべて持ち込み
    v.num('hg-hyo-016', pay([
      { size: '60', region: '県内', carryIn: true },
      { size: '60', region: '県内', carryIn: true },
      { size: '100', region: '遠方', carryIn: true },
    ]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-07: 部署別の社員数と1人あたり平均残業時間
  const depts = ['営業', '開発', '総務', '製造']
  const n = [40, 60, 20, 80]
  const h = [18, 22, 8, 15]
  checkTable('hg-hyo-017', depts.map((d, i) => [d, n[i], h[i]]))
  const totals = n.map((x, i) => x * h[i])
  const MFG = 3

  { // hg-hyo-017: 開発部の残業時間の合計
    v.num('hg-hyo-017', totals[1])
  }
  { // hg-hyo-018: 全社員の1人あたり平均
    v.num('hg-hyo-018', sum(totals) / sum(n))
  }
  { // hg-hyo-019: 製造部だけ変わって全体平均が18時間 → 製造部の1人あたり
    const target = 18
    const others = sum(totals) - totals[MFG]
    v.num('hg-hyo-019', (target * sum(n) - others) / n[MFG])
  }
}

// ---------------------------------------------------------------------------
{ // hyo-08: 3店舗の売上高の指数（各店舗の1月 = 100）
  const months = ['1月', '2月', '3月', '4月']
  const base = [400, 250, 600] // 1月の売上高（万円）。店舗A・B・C
  const idx = [
    [100, 100, 100],
    [80, 120, 95],
    [120, 140, 105],
    [125, 160, 110],
  ]
  checkTable('hg-hyo-020', months.map((m, i) => [m, ...idx[i]]))
  const sales = idx.map((r) => r.map((x, s) => (base[s] * x) / 100)) // sales[月][店舗]
  const [A, B] = [0, 1]

  { // hg-hyo-020: 2〜4月で AとBの売上高の差が最も小さい月（一部だけ同点なら一致する選択肢がなく失敗する）
    const diffs = [1, 2, 3].map((m) => Math.abs(sales[m][A] - sales[m][B]))
    const min = Math.min(...diffs)
    const ties = diffs.filter((d) => d === min).length
    v.text('hg-hyo-020', ties === 3 ? '3か月とも同じ' : ties === 1 ? months[1 + argmin(diffs)] : '(同点あり)')
  }
  { // hg-hyo-021: 店舗Aの3月は2月の何%増しか
    v.num('hg-hyo-021', (sales[2][A] / sales[1][A] - 1) * 100)
  }
  { // hg-hyo-022: 3店舗合計の4月は1月の約何%増しか
    approx('hg-hyo-022', (sum(sales[3]) / sum(sales[0]) - 1) * 100, 3)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-09: 町の人口と65歳以上の割合
  const towns = ['東町', '西町', '南町', '北町']
  const pop = [24000, 18000, 36000, 12000]
  const rate = [25, 35, 20, 40]
  checkTable('hg-hyo-023', towns.map((t, i) => [t, pop[i], rate[i]]))
  const old = pop.map((p, i) => (p * rate[i]) / 100)

  { // hg-hyo-023: 65歳以上の人数が多い順
    if (new Set(old).size !== old.length) throw new Error('hg-hyo-023: 人数に同数がある')
    const order = towns.map((t, i) => ({ t, c: old[i] })).sort((x, y) => y.c - x.c).map((x) => x.t)
    v.text('hg-hyo-023', order.join(' → '))
  }
  { // hg-hyo-024: 4町全体の65歳以上の割合
    v.num('hg-hyo-024', (sum(old) / sum(pop)) * 100)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r2-01: 水道料金の段階制。基本料金 + 区分ごとの従量料金
  const BASE = 800
  const tiers = [
    { label: '1〜10m³', upto: 10, price: 100 },
    { label: '11〜20m³', upto: 20, price: 160 },
    { label: '21〜30m³', upto: 30, price: 220 },
    { label: '31m³以上', upto: Infinity, price: 300 },
  ]
  checkTable('hg-hyo-025', tiers.map((t) => [t.label, t.price]))
  mustInclude('hg-hyo-025', `基本料金${BASE}円`)
  /** 使用量 u（m³）の1か月の水道料金 */
  const fee = (u: number) => {
    let f = BASE
    let lower = 0
    for (const t of tiers) {
      f += Math.max(0, Math.min(u, t.upto) - lower) * t.price
      lower = t.upto
    }
    return f
  }

  { // hg-hyo-025: 9m³
    mustInclude('hg-hyo-025', '9m³')
    v.num('hg-hyo-025', fee(9))
  }
  { // hg-hyo-026: 26m³
    mustInclude('hg-hyo-026', '26m³')
    v.num('hg-hyo-026', fee(26))
  }
  { // hg-hyo-027: 7月 18m³、8月は7月より 1,860円高い → 8月の使用量（整数 m³ を総当たり）
    const july = 18
    const diff = 1860
    mustInclude('hg-hyo-027', `${july}m³`, '1,860円')
    const hits: number[] = []
    for (let u = 1; u <= 100; u++) if (fee(u) - fee(july) === diff) hits.push(u)
    if (hits.length !== 1) throw new Error(`hg-hyo-027: 条件を満たす使用量が ${hits.length} 通り`)
    v.num('hg-hyo-027', hits[0])
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r2-02: 弁当の価格（表1）と販売個数（表2）。列は 金・土・日
  const kinds = ['のり弁当', '唐揚げ弁当', '焼き魚弁当', '幕の内弁当']
  const price = [400, 500, 600, 750]
  const cnt = [
    [90, 100, 90],
    [60, 90, 70],
    [20, 50, 30],
    [50, 90, 60],
  ]
  checkTables('hg-hyo-028', [kinds.map((k, i) => [k, price[i]]), kinds.map((k, i) => [k, ...cnt[i]])])
  const total = cnt.map(sum) // 種類別の3日間の個数
  const sales = total.map((n, i) => n * price[i]) // 種類別の3日間の売上金額
  const [KARA, MAKU] = [1, 3]
  const [FRI, SAT, SUN] = [0, 1, 2]

  { // hg-hyo-028: 土曜日の幕の内弁当の売上金額
    v.num('hg-hyo-028', price[MAKU] * cnt[MAKU][SAT])
  }
  { // hg-hyo-029: 3日間の売上金額が最多の種類（個数最多の種類とは別であること＝罠が成り立つことも確かめる）
    if (argmax(total) === argmax(sales)) throw new Error('hg-hyo-029: 個数最多と売上最多が同じ種類になっている')
    if (sales.filter((s) => s === Math.max(...sales)).length !== 1) throw new Error('hg-hyo-029: 売上最多が同額で並んでいる')
    v.text('hg-hyo-029', kinds[argmax(sales)])
  }
  { // hg-hyo-030: 1個あたりの平均価格（加重平均）。誤答の「1日分だけ」「単純平均」と一致しないことも確かめる
    const avg = sum(sales) / sum(total)
    const dayAvg = [FRI, SAT, SUN].map((d) => sum(cnt.map((r, i) => r[d] * price[i])) / sum(cnt.map((r) => r[d])))
    if (dayAvg.includes(avg) || sum(price) / price.length === avg) throw new Error('hg-hyo-030: 誤答の計算と正答が一致する')
    v.num('hg-hyo-030', avg)
  }
  { // hg-hyo-031: 3日間の売上金額の合計に占める唐揚げ弁当の割合（約◯%）
    approx('hg-hyo-031', (sales[KARA] / sum(sales)) * 100, 2)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r2-03: 制服の選択制アンケート（人）。列は 賛成・反対・どちらともいえない
  const grades = ['1年生', '2年生', '3年生']
  const t = [
    [130, 26, 44],
    [108, 36, 36],
    [62, 38, 60],
  ]
  const n = t.map(sum)
  const col = [0, 1, 2].map((j) => sum(t.map((r) => r[j])))
  checkTable('hg-hyo-032', [...grades.map((g, i) => [g, ...t[i], n[i]]), ['合計', ...col, sum(n)]])
  const [YES, NO] = [0, 1]
  const [G1, G2, G3] = [0, 1, 2]

  { // hg-hyo-032: 2年生のうち賛成の割合（%）
    v.num('hg-hyo-032', (t[G2][YES] / n[G2]) * 100)
  }
  { // hg-hyo-033: 全学年で 賛成 ÷ 反対
    v.num('hg-hyo-033', col[YES] / col[NO])
  }
  { // hg-hyo-034: ア・イ・ウの正誤
    const rate = t.map((r, i) => r[YES] / n[i])
    const a = argmax(rate) === G1 && rate.filter((x) => x === Math.max(...rate)).length === 1
    const b = t[G3][NO] / col[NO] >= 0.4
    const c = col[YES] / (col[YES] + col[NO]) > 0.7
    v.text('hg-hyo-034', comboLabel([a, b, c]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r2-04: 観光施設の2024年の入場者数（千人）と、2025年の前年比の増減（%）
  const fac = ['水族館', '動物園', '科学館', '植物園']
  const y24 = [320, 450, 180, 150]
  const rate = [15, -8, 25, 10]
  const fmt = (r: number) => (r >= 0 ? `${r}%増` : `${-r}%減`)
  checkTable('hg-hyo-035', fac.map((f, i) => [f, y24[i], fmt(rate[i])]))
  const y25 = y24.map((x, i) => (x * (100 + rate[i])) / 100)
  const [AQUA, ZOO, SCI] = [0, 1, 2]

  { // hg-hyo-035: 2025年の水族館
    v.num('hg-hyo-035', y25[AQUA])
  }
  { // hg-hyo-036: 4施設合計の増加率（約◯%）。小数第1位まで表示するので許容差 0.05、他の選択肢とは 0.3 以上離す
    approx('hg-hyo-036', (sum(y25) / sum(y24) - 1) * 100, 0.3, 0.05)
  }
  { // hg-hyo-037: ア 2025年の最多は動物園 / イ 前年より減ったのは1施設だけ
    const a = argmax(y25) === ZOO && y25.filter((x) => x === Math.max(...y25)).length === 1
    const b = y25.filter((x, i) => x < y24[i]).length === 1
    v.text('hg-hyo-037', pairLabel([a, b]))
  }
  { // hg-hyo-038: 2026年の科学館を2024年の1.5倍にするには、2025年から何%増やすか
    const target = y24[SCI] * 1.5
    mustInclude('hg-hyo-038', '1.5倍')
    v.num('hg-hyo-038', (target / y25[SCI] - 1) * 100)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r2-05: 直売所の品目別販売額の指数（前年 = 100）。列は 2022・2023・2024年
  const items = ['野菜', '果物', '加工品']
  const base = [800, 500, 200] // 2021年の販売額（万円）
  const idx = [
    [110, 95, 100],
    [90, 120, 105],
    [120, 110, 125],
  ]
  checkTable('hg-hyo-039', items.map((x, i) => [x, ...idx[i]]))
  items.forEach((x, i) => mustInclude('hg-hyo-039', `${x}が${base[i]}万円`))
  // val[品目][0..3] = 2021〜2024年の販売額（前年の値に 指数/100 をかけていく）
  const val = base.map((b, i) => idx[i].reduce((acc, k) => [...acc, (acc[acc.length - 1] * k) / 100], [b]))
  const [VEG, FRUIT, PROC] = [0, 1, 2]
  const [Y21, Y22, Y23, Y24] = [0, 1, 2, 3]

  { // hg-hyo-039: 2022年の野菜
    v.num('hg-hyo-039', val[VEG][Y22])
  }
  { // hg-hyo-040: ア 2023年の果物は2021年の1.2倍以上 / イ 2024年の野菜は2022年と等しい
    const a = val[FRUIT][Y23] >= val[FRUIT][Y21] * 1.2
    const b = Math.abs(val[VEG][Y24] - val[VEG][Y22]) < 1e-9
    v.text('hg-hyo-040', pairLabel([a, b]))
  }
  { // hg-hyo-041: 2021→2024年の加工品の増加率（%）
    v.num('hg-hyo-041', (val[PROC][Y24] / val[PROC][Y21] - 1) * 100)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r2-06: カフェ4店舗。空欄 ア=大学前店の売上高、イ=大学前店の費用、ウ=公園店の利益率
  const shops = ['駅前店', '大学前店', '公園店', '港店']
  const given: { sales: number | string; cost: number | string; profit: number; rate: number | string }[] = [
    { sales: 1200, cost: 1056, profit: 144, rate: 12 },
    { sales: 'ア', cost: 'イ', profit: 80, rate: 16 },
    { sales: 360, cost: 288, profit: 72, rate: 'ウ' },
    { sales: 700, cost: 630, profit: 70, rate: 10 },
  ]
  checkTable('hg-hyo-042', shops.map((s, i) => [s, given[i].sales, given[i].cost, given[i].profit, given[i].rate]))
  // 空欄を、利益 = 売上高 − 費用、利益率 = 利益 ÷ 売上高 × 100 から埋める
  const S: number[] = []
  const C: number[] = []
  const R: number[] = []
  const P = given.map((g) => g.profit)
  given.forEach((g, i) => {
    if (typeof g.sales === 'number' && typeof g.cost === 'number') {
      S[i] = g.sales
      C[i] = g.cost
      if (S[i] - C[i] !== P[i]) throw new Error(`hyo-r2-06: ${shops[i]} の 売上高 − 費用 が利益と一致しない`)
      R[i] = (P[i] * 100) / S[i]
      if (typeof g.rate === 'number' && R[i] !== g.rate) throw new Error(`hyo-r2-06: ${shops[i]} の利益率が表と一致しない`)
    } else {
      R[i] = g.rate as number
      S[i] = (P[i] * 100) / R[i]
      C[i] = S[i] - P[i]
    }
  })
  const [UNIV, PARK, PORT] = [1, 2, 3]

  { // hg-hyo-042: ウ（公園店の利益率）
    v.num('hg-hyo-042', R[PARK])
  }
  { // hg-hyo-043: ア（大学前店の売上高）
    v.num('hg-hyo-043', S[UNIV])
  }
  { // hg-hyo-044: 港店の費用 ÷ 大学前店の費用
    v.num('hg-hyo-044', C[PORT] / C[UNIV])
  }
  { // hg-hyo-045: 確実にいえるもの
    const costShare = C.map((c, i) => c / S[i])
    judge('hg-hyo-045', {
      '利益が最も大きい店舗は、利益率も4店舗の中で最も高い。': argmax(P) === argmax(R),
      '費用が売上高に占める割合が最も大きいのは、駅前店である。': argmax(costShare) === 0,
      '大学前店の費用は、公園店の費用の1.5倍以上である。': C[UNIV] >= 1.5 * C[PARK],
      '利益率が15%以上の店舗は、3つある。': R.filter((r) => r >= 15).length === 3,
      '4店舗を合わせた利益率は、4店舗の利益率を単純に平均した値より低い。': (sum(P) / sum(S)) * 100 < sum(R) / R.length,
    })
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r2-07: レンタカー料金（円）。列は 6時間まで・12時間まで・24時間まで・24時間を超えた1時間ごと
  const cars = ['軽自動車', 'コンパクトカー', 'ミニバン']
  const t = [
    [4000, 5200, 6400, 500],
    [5000, 6500, 8000, 1000],
    [8000, 10400, 12800, 1500],
  ]
  checkTable('hg-hyo-046', cars.map((c, i) => [c, ...t[i]]))
  const DROP = 3300
  mustInclude('hg-hyo-046', `${DROP.toLocaleString('en-US')}円を加える`)
  /** 車種 car を hours 時間借りた料金（drop: 乗り捨て） */
  const fee = (car: number, hours: number, drop: boolean) => {
    const [h6, h12, h24, over] = t[car]
    const base = hours <= 6 ? h6 : hours <= 12 ? h12 : hours <= 24 ? h24 : h24 + over * Math.ceil(hours - 24)
    return base + (drop ? DROP : 0)
  }
  const [KEI, COMPACT, MINIVAN] = [0, 1, 2]

  { // hg-hyo-046: コンパクトカーの12時間までは6時間までの何%増しか
    v.num('hg-hyo-046', (t[COMPACT][1] / t[COMPACT][0] - 1) * 100)
  }
  { // hg-hyo-047: ミニバン29時間・乗り捨てあり
    mustInclude('hg-hyo-047', '29時間')
    v.num('hg-hyo-047', fee(MINIVAN, 29, true))
  }
  { // hg-hyo-048: ア・イ・ウの正誤（乗り捨てなし）
    const a = fee(KEI, 30, false) > 1.5 * fee(KEI, 24, false)
    const b = t.every((r) => r[1] * 10 === r[0] * 13)
    const c = fee(MINIVAN, 24, false) > 2 * fee(KEI, 24, false)
    v.text('hg-hyo-048', comboLabel([a, b, c]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-01: 社用車4台の走行距離（km）とガソリンの使用量（L）
  const cars = ['車A', '車B', '車C', '車D']
  const dist = [900, 1200, 850, 800]
  const fuel = [60, 100, 50, 40]
  checkTable('hg-hyo-049', cars.map((c, i) => [c, dist[i], fuel[i]]))
  const eff = dist.map((d, i) => d / fuel[i]) // 燃費（km/L）
  const [CAR_B, CAR_C] = [1, 2]

  { // hg-hyo-049: 車Cの燃費
    v.num('hg-hyo-049', eff[CAR_C])
  }
  { // hg-hyo-050: 燃費が最も良い車（走行距離最大の車とは別であること＝罠が成り立つことも確かめる）
    if (argmax(eff) === argmax(dist)) throw new Error('hg-hyo-050: 走行距離最大の車と燃費最良の車が同じ')
    if (eff.filter((e) => e === Math.max(...eff)).length !== 1) throw new Error('hg-hyo-050: 燃費最良が並んでいる')
    v.text('hg-hyo-050', cars[argmax(eff)])
  }
  { // hg-hyo-051: 1L あたり165円のとき、車Bのガソリン代
    const price = 165
    mustInclude('hg-hyo-051', `1Lあたり${price}円`)
    v.num('hg-hyo-051', fuel[CAR_B] * price)
  }
  { // hg-hyo-052: 4台を合わせた燃費 = 走行距離の合計 ÷ 使用量の合計。単純平均（誤答）と一致しないこと
    const total = sum(dist) / sum(fuel)
    const simple = sum(eff) / eff.length
    if (simple === total) throw new Error('hg-hyo-052: 単純平均と正答が一致する')
    if (!v.get('hg-hyo-052').choices.includes(`${simple}km/L`)) throw new Error('hg-hyo-052: 誤答に単純平均がない')
    v.num('hg-hyo-052', total)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-02: 家庭学習の時間の度数分布（人）
  const classes = ['0分以上30分未満', '30分以上60分未満', '60分以上90分未満', '90分以上120分未満', '120分以上180分未満']
  const lo = [0, 30, 60, 90, 120]
  const hi = [30, 60, 90, 120, 180]
  const cnt = [16, 68, 84, 48, 24]
  const N = sum(cnt)
  checkTable('hg-hyo-053', [...classes.map((c, i) => [c, cnt[i]]), ['合計', N]])
  mustInclude('hg-hyo-053', `全校生徒${N}人`)
  /** 下端が t 分以上の階級の人数の合計 */
  const atLeast = (t: number) => sum(cnt.filter((_, i) => lo[i] >= t))
  /** 上端が t 分以下の階級の人数の合計（＝ t 分未満） */
  const below = (t: number) => sum(cnt.filter((_, i) => hi[i] <= t))

  { // hg-hyo-053: 90分以上の割合（%）
    v.num('hg-hyo-053', (atLeast(90) / N) * 100)
  }
  { // hg-hyo-054: 階級値（真ん中の値）による平均。最多階級の階級値・階級値の単純平均（誤答）と一致しないこと
    const mid = lo.map((l, i) => (l + hi[i]) / 2)
    mustInclude('hg-hyo-054', `0分以上30分未満なら${mid[0]}分`, `120分以上180分未満なら${mid[4]}分`)
    const mean = sum(mid.map((m, i) => m * cnt[i])) / N
    if (mean === mid[argmax(cnt)]) throw new Error('hg-hyo-054: 最多階級の階級値と平均が一致する')
    if (mean === sum(mid) / mid.length) throw new Error('hg-hyo-054: 階級値の単純平均と平均が一致する')
    v.num('hg-hyo-054', mean)
  }
  { // hg-hyo-055: ア 60分未満が全体の1/3より多い / イ 長いほうから70番目は60〜90分の階級 / ウ 60〜90分は120分以上の3倍より多い
    const a = below(60) > N / 3
    // 長いほうから人数を累積して、70番目が入る階級を探す
    let acc = 0
    let cls = -1
    for (let i = cnt.length - 1; i >= 0; i--) {
      acc += cnt[i]
      if (acc >= 70) { cls = i; break }
    }
    const b = cls === 2
    const c = cnt[2] > 3 * cnt[4]
    v.text('hg-hyo-055', comboLabel([a, b, c]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-03: 4つの島の面積（km²）と人口（人）
  const islands = ['甲島', '乙島', '丙島', '丁島']
  const area = [12, 40, 25, 60]
  const pop15 = [3125, 8000, 4400, 9600]
  const pop25 = [3000, 7200, 5500, 9000]
  checkTable('hg-hyo-056', islands.map((s, i) => [s, area[i], pop15[i], pop25[i]]))
  const dens25 = pop25.map((p, i) => p / area[i])
  const [OTSU, HEI, TEI] = [1, 2, 3]

  { // hg-hyo-056: 2025年の丙島の人口密度
    v.num('hg-hyo-056', dens25[HEI])
  }
  { // hg-hyo-057: 2025年の人口密度が最も高い島（人口最多の島とは別であること）
    if (argmax(dens25) === argmax(pop25)) throw new Error('hg-hyo-057: 人口最多と人口密度最高が同じ島')
    if (dens25.filter((d) => d === Math.max(...dens25)).length !== 1) throw new Error('hg-hyo-057: 人口密度最高が並んでいる')
    v.text('hg-hyo-057', islands[argmax(dens25)])
  }
  { // hg-hyo-058: 乙島の2015→2025年の減少率（%）
    v.num('hg-hyo-058', ((pop15[OTSU] - pop25[OTSU]) / pop15[OTSU]) * 100)
  }
  { // hg-hyo-059: 乙島と丁島を合わせた2025年の人口密度。単純平均（誤答）と一致しないこと
    const pair = [OTSU, TEI]
    const d = sum(pair.map((i) => pop25[i])) / sum(pair.map((i) => area[i]))
    const simple = sum(pair.map((i) => dens25[i])) / pair.length
    if (simple === d) throw new Error('hg-hyo-059: 単純平均と正答が一致する')
    if (!v.get('hg-hyo-059').choices.includes(`${simple}人`)) throw new Error('hg-hyo-059: 誤答に単純平均がない')
    v.num('hg-hyo-059', d)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-04: 詰め替え用液体洗剤4商品の内容量（mL）と価格（円）
  const items = ['商品W', '商品X', '商品Y', '商品Z']
  const vol = [400, 1500, 750, 900]
  const price = [420, 1275, 600, 630]
  checkTable('hg-hyo-060', items.map((x, i) => [x, vol[i], price[i]]))
  const per100 = price.map((p, i) => (p / vol[i]) * 100) // 100mLあたりの価格
  const [W, Y, Z] = [0, 2, 3]

  { // hg-hyo-060: 商品Yの100mLあたりの価格
    v.num('hg-hyo-060', per100[Y])
  }
  { // hg-hyo-061: 100mLあたり最安の商品（価格最安・容量最大の商品とは別であること）
    if (argmin(per100) === argmin(price) || argmin(per100) === argmax(vol)) throw new Error('hg-hyo-061: 罠が成り立たない')
    if (per100.filter((p) => p === Math.min(...per100)).length !== 1) throw new Error('hg-hyo-061: 最安が並んでいる')
    v.text('hg-hyo-061', items[argmin(per100)])
  }
  { // hg-hyo-062: 100mLあたりの価格で、商品W ÷ 商品Z
    v.num('hg-hyo-062', per100[W] / per100[Z])
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-05: 市民会館の利用料金（円）。列は 午前・午後・夜間
  const rooms = ['小会議室', '大会議室', 'ホール']
  const t = [
    [1200, 1600, 1800],
    [3600, 4800, 5400],
    [10000, 14000, 18000],
  ]
  checkTable('hg-hyo-063', rooms.map((r, i) => [r, ...t[i]]))
  const SURCHARGE = 1.2 // 土日祝は2割増し（冷暖房は対象外）
  const AC = [500, 500, 2000] // 冷暖房の1区分あたりの加算額
  mustInclude('hg-hyo-063', '2割増し', '1区分につき500円（ホールは2,000円）', '冷暖房の料金は2割増しの対象にしない')
  const [SMALL, LARGE, HALL] = [0, 1, 2]
  const [AM, PM, NIGHT] = [0, 1, 2]
  /** 部屋 room を区分 slots で借りた料金（holiday: 土日祝、ac: 冷暖房あり） */
  const fee = (room: number, slots: number[], holiday: boolean, ac: boolean) =>
    sum(slots.map((s) => t[room][s] * (holiday ? SURCHARGE : 1) + (ac ? AC[room] : 0)))

  { // hg-hyo-063: 大会議室の夜間 ÷ 午前
    v.num('hg-hyo-063', t[LARGE][NIGHT] / t[LARGE][AM])
  }
  { // hg-hyo-064: 日曜日・大会議室・午後と夜間・冷暖房あり
    v.num('hg-hyo-064', fee(LARGE, [PM, NIGHT], true, true))
  }
  { // hg-hyo-065: 土曜日・ホール・午後・冷暖房なしを120人で均等に負担
    const people = 120
    mustInclude('hg-hyo-065', `参加者${people}人`)
    v.num('hg-hyo-065', fee(HALL, [PM], true, false) / people)
  }
  { // hg-hyo-066: 確実にいえるもの
    judge('hg-hyo-066', {
      '冷暖房を使わない場合、土曜日に小会議室を午前に借りる料金は、平日に小会議室を午後に借りる料金より高い。':
        fee(SMALL, [AM], true, false) > fee(SMALL, [PM], false, false),
      '冷暖房を使って日曜日にホールを夜間に借りる料金は、冷暖房を使って平日にホールを夜間に借りる料金のちょうど1.2倍である。':
        Math.abs(fee(HALL, [NIGHT], true, true) - 1.2 * fee(HALL, [NIGHT], false, true)) < 1e-9,
      'どの部屋も、夜間の料金は午前の料金の1.5倍である。': t.every((r) => r[NIGHT] === 1.5 * r[AM]),
      '冷暖房を使って平日に借りる場合、どの区分でも、大会議室の料金は小会議室の料金の3倍である。':
        [AM, PM, NIGHT].every((s) => fee(LARGE, [s], false, true) === 3 * fee(SMALL, [s], false, true)),
      '冷暖房を使って平日に大会議室を午前・午後・夜間の3区分続けて借りる料金は、冷暖房を使って日曜日にホールを午前だけ借りる料金より高い。':
        fee(LARGE, [AM, PM, NIGHT], false, true) > fee(HALL, [AM], true, true),
    })
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-06: 4品目の2021年の価格（円）と、2021年 = 100 の指数（2023年・2025年）
  const items = ['米5kg', '牛乳1L', '卵10個', '食パン1斤']
  const base = [2000, 200, 280, 160]
  const idx23 = [105, 110, 125, 115]
  const idx25 = [180, 120, 110, 125]
  checkTable('hg-hyo-067', items.map((x, i) => [x, base[i], idx23[i], idx25[i]]))
  const p23 = base.map((b, i) => (b * idx23[i]) / 100)
  const p25 = base.map((b, i) => (b * idx25[i]) / 100)
  const [RICE, MILK, EGG, BREAD] = [0, 1, 2, 3]

  { // hg-hyo-067: 2025年の牛乳の価格
    v.num('hg-hyo-067', p25[MILK])
  }
  { // hg-hyo-068: 卵の2023→2025年の下落率（%）
    v.num('hg-hyo-068', ((p23[EGG] - p25[EGG]) / p23[EGG]) * 100)
  }
  { // hg-hyo-069: ア 2025年の米は食パンの18倍 / イ 2023年の卵は2025年の牛乳より100円以上高い
    const a = Math.abs(p25[RICE] - 18 * p25[BREAD]) < 1e-9
    const b = p23[EGG] - p25[MILK] >= 100
    v.text('hg-hyo-069', pairLabel([a, b]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-07: X国の相手先別の輸出額の構成比（%）。輸出総額は2015年6,000億円・2025年8,000億円
  const dest = ['A国', 'B国', 'C国', 'D国', 'その他']
  const s15 = [35, 20, 15, 10, 20]
  const s25 = [30, 25, 10, 15, 20]
  checkTable('hg-hyo-070', [...dest.map((d, i) => [d, s15[i], s25[i]]), ['合計', sum(s15), sum(s25)]])
  const [T15, T25] = [6000, 8000]
  mustInclude('hg-hyo-070', '2015年が6,000億円', '2025年が8,000億円')
  const v15 = s15.map((s) => (T15 * s) / 100)
  const v25 = s25.map((s) => (T25 * s) / 100)
  const [A, B, C, D, OTHER] = [0, 1, 2, 3, 4]

  { // hg-hyo-070: 2025年のD国向け
    v.num('hg-hyo-070', v25[D])
  }
  { // hg-hyo-071: 確実にいえるもの
    judge('hg-hyo-071', {
      'A国向けの輸出額は、2015年より2025年のほうが少ない。': v25[A] < v15[A],
      'その他向けの輸出額は、2015年と2025年で同じである。': v25[OTHER] === v15[OTHER],
      'B国向けの輸出額は、2025年は2015年の1.25倍である。': v25[B] === 1.25 * v15[B],
      'C国向けの輸出額は、2015年から2025年にかけて3分の2に減った。': Math.abs(v25[C] - (v15[C] * 2) / 3) < 1e-9,
      'D国向けの輸出額は、2025年は2015年の2倍である。': v25[D] === 2 * v15[D],
    })
  }
  { // hg-hyo-072: 2026年 A国15%減・C/D/その他は同額・総額5%増 → B国の増加率（%）
    mustInclude('hg-hyo-072', 'A国向けの輸出額が2025年より15%減り', 'C国・D国・その他向けの輸出額は2025年と同じ', '輸出総額は2025年より5%増えた')
    const v26 = v25.slice()
    v26[A] = v25[A] * (1 - 0.15)
    const total26 = T25 * 1.05
    v26[B] = total26 - sum(v26.filter((_, i) => i !== B))
    v.num('hg-hyo-072', (v26[B] / v25[B] - 1) * 100, 1e-9)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-08: 4つのホテルの客室数（室）・客室稼働率（%）・1室あたりの平均宿泊人数（人）
  const hotels = ['ホテルA', 'ホテルB', 'ホテルC', 'ホテルD']
  const rooms = [160, 200, 80, 60]
  const rate = [75, 80, 70, 90]
  const per = [2.2, 1.5, 3.0, 2.0]
  checkTable('hg-hyo-073', hotels.map((h, i) => [h, rooms[i], rate[i], per[i].toFixed(1)]))
  const used = rooms.map((r, i) => (r * rate[i]) / 100)
  const guests = used.map((u, i) => u * per[i])
  const [A, B, C, D] = [0, 1, 2, 3]

  { // hg-hyo-073: ホテルBの宿泊に使われた客室の数
    v.num('hg-hyo-073', used[B])
  }
  { // hg-hyo-074: 宿泊者数が最も多いホテル（並びが無いこと）
    if (guests.filter((g) => Math.abs(g - Math.max(...guests)) < 1e-9).length !== 1) throw new Error('hg-hyo-074: 最多が並んでいる')
    v.text('hg-hyo-074', hotels[argmax(guests)])
  }
  { // hg-hyo-075: 4ホテル全体の1室あたりの平均宿泊人数 = 宿泊者数の合計 ÷ 宿泊に使われた客室の合計
    v.num('hg-hyo-075', sum(guests) / sum(used))
  }
  { // hg-hyo-076: 翌週はC以外が同じで全体の稼働率80% → Cの稼働率（%）
    mustInclude('hg-hyo-076', 'ホテルC以外の3つのホテルの宿泊に使われた客室の数がこの日と同じ', '4つのホテルを合わせた客室稼働率は80%')
    const nextUsed = (sum(rooms) * 80) / 100
    const nextC = nextUsed - sum(used.filter((_, i) => i !== C))
    if (nextC < 0 || nextC > rooms[C]) throw new Error('hg-hyo-076: ホテルCの客室数を超える')
    v.num('hg-hyo-076', (nextC / rooms[C]) * 100)
    void A; void D
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-09: 5つの商品の100gあたりのエネルギー（kcal）・たんぱく質（g）・脂質（g）
  const items = ['鶏むね肉のハム', '豆腐ハンバーグ', 'さばの塩焼き', '卵焼き', '玄米おにぎり']
  const kcal = [120, 160, 250, 150, 160]
  const protein = [24, 12, 20, 9, 4]
  const fat = [2, 9, 18, 10, 1]
  checkTable('hg-hyo-077', items.map((x, i) => [x, kcal[i], protein[i], fat[i]]))
  const [HAM, TOFU, SABA, EGG, RICE] = [0, 1, 2, 3, 4]
  /** 商品 i を g グラム分とったときの量（col は100gあたりの列） */
  const amt = (col: number[], i: number, g: number) => (col[i] * g) / 100
  /** エネルギー100kcalあたりのたんぱく質 */
  const per100kcal = (i: number) => (protein[i] / kcal[i]) * 100

  { // hg-hyo-077: 豆腐ハンバーグ150gのたんぱく質
    mustInclude('hg-hyo-077', '豆腐ハンバーグ150g')
    v.num('hg-hyo-077', amt(protein, TOFU, 150))
  }
  { // hg-hyo-078: さばの塩焼きの100kcalあたりのたんぱく質
    v.num('hg-hyo-078', per100kcal(SABA))
  }
  { // hg-hyo-079: ハム50gのたんぱく質 ÷ おにぎり120gのたんぱく質
    mustInclude('hg-hyo-079', '鶏むね肉のハム50g', '玄米おにぎり1個（120g）')
    v.num('hg-hyo-079', amt(protein, HAM, 50) / amt(protein, RICE, 120))
  }
  { // hg-hyo-080: ア 100kcalあたりのたんぱく質 さば > 豆腐 / イ 卵焼き200gの脂質 > さば100g / ウ さば70gのkcal > 豆腐120g
    mustInclude('hg-hyo-080', '卵焼き200g', 'さばの塩焼き100g', 'さばの塩焼き1切れ（70g）', '豆腐ハンバーグ1個（120g）')
    const a = per100kcal(SABA) > per100kcal(TOFU)
    const b = amt(fat, EGG, 200) > amt(fat, SABA, 100)
    const c = amt(kcal, SABA, 70) > amt(kcal, TOFU, 120)
    v.text('hg-hyo-080', comboLabel([a, b, c]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-10: 駐車場の料金（円）。列は 平日・土日祝
  const t = [
    [400, 600], // 最初の1時間
    [150, 200], // 1時間を超えた分（30分ごと）
    [1500, 2000], // 最大料金
  ]
  checkTable('hg-hyo-081', [['最初の1時間', ...t[0]], ['1時間を超えた分（30分ごと）', ...t[1]], ['最大料金', ...t[2]]])
  mustInclude('hg-hyo-081', '30分に満たない端数も30分として数える', '1時間に満たない場合も、最初の1時間の料金がかかる', '最大料金を超えるときは、最大料金を支払う')
  const [WEEKDAY, HOLIDAY] = [0, 1]
  /** min 分駐車したときの料金（d: 平日 / 土日祝） */
  const fee = (min: number, d: number) => Math.min(t[2][d], t[0][d] + Math.ceil(Math.max(0, min - 60) / 30) * t[1][d])
  const minutes = Array.from({ length: 24 * 60 }, (_, i) => i + 1)

  { // hg-hyo-081: 平日 2時間50分
    mustInclude('hg-hyo-081', '平日にこの駐車場に2時間50分駐車した')
    v.num('hg-hyo-081', fee(2 * 60 + 50, WEEKDAY))
  }
  { // hg-hyo-082: 平日 9:40 → 13:15
    mustInclude('hg-hyo-082', '平日の午前9時40分', '午後1時15分')
    v.num('hg-hyo-082', fee(13 * 60 + 15 - (9 * 60 + 40), WEEKDAY))
  }
  { // hg-hyo-083: 確実にいえるもの
    judge('hg-hyo-083', {
      '平日に8時間駐車した料金と、平日に10時間駐車した料金は同じである。': fee(8 * 60, WEEKDAY) === fee(10 * 60, WEEKDAY),
      '平日に3時間駐車した料金は、日曜日に2時間駐車した料金より高い。': fee(3 * 60, WEEKDAY) > fee(2 * 60, HOLIDAY),
      '土曜日・日曜日・祝日の料金は、どの駐車時間でも平日の料金の1.5倍である。':
        minutes.every((m) => fee(m, HOLIDAY) === 1.5 * fee(m, WEEKDAY)),
      '平日に1時間10分駐車した料金は、平日に1時間駐車した料金の2倍である。': fee(70, WEEKDAY) === 2 * fee(60, WEEKDAY),
      '土曜日・日曜日・祝日に料金が最大料金になるのは、駐車時間が6時間を超えた場合だけである。':
        minutes.every((m) => (fee(m, HOLIDAY) === t[2][HOLIDAY]) === m > 6 * 60),
    })
  }
  { // hg-hyo-084: 日曜日に1,400円 → 駐車時間の範囲（1分きざみで総当たり）
    mustInclude('hg-hyo-084', '日曜日', '料金は1,400円')
    const hit = minutes.filter((m) => fee(m, HOLIDAY) === 1400)
    const lo = Math.min(...hit) - 1 // 「lo 分を超え」
    const hi = Math.max(...hit) // 「hi 分以下」
    if (hit.length !== hi - lo) throw new Error('hg-hyo-084: 1,400円になる時間が1つの範囲になっていない')
    const toMin = (h: string, m?: string) => Number(h) * 60 + Number(m ?? 0)
    v.match('hg-hyo-084', (c) => {
      const r = c.match(/^(\d+)時間(?:(\d+)分)?を超え(\d+)時間(?:(\d+)分)?以下$/)
      if (!r) throw new Error(`hg-hyo-084: 選択肢「${c}」が読めない`)
      return toMin(r[1], r[2]) === lo && toMin(r[3], r[4]) === hi
    }, `${lo}分を超え${hi}分以下`)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-11: 家庭ごみの種類別の量（t）。列は 2020年度・2025年度
  const kinds = ['燃やすごみ', '燃やさないごみ', '資源ごみ', '粗大ごみ']
  const y20 = [56000, 8000, 12000, 4000]
  const y25 = [48000, 6000, 16500, 4500]
  checkTable('hg-hyo-085', [...kinds.map((k, i) => [k, y20[i], y25[i]]), ['合計', sum(y20), sum(y25)]])
  const [BURN, NONBURN, RECYCLE, BULKY] = [0, 1, 2, 3]
  const share = (ys: number[], i: number) => (ys[i] / sum(ys)) * 100

  { // hg-hyo-085: 燃やさないごみの減少率（%）
    v.num('hg-hyo-085', ((y20[NONBURN] - y25[NONBURN]) / y20[NONBURN]) * 100)
  }
  { // hg-hyo-086: 合計に占める資源ごみの割合の差（ポイント）
    v.num('hg-hyo-086', share(y25, RECYCLE) - share(y20, RECYCLE))
  }
  { // hg-hyo-087: ア 燃やすごみ 2025 > 2020の85% / イ 資源+粗大 35%以上増 / ウ 燃やさないごみの割合が3/4
    const a = y25[BURN] > y20[BURN] * 0.85
    const b = y25[RECYCLE] + y25[BULKY] >= (y20[RECYCLE] + y20[BULKY]) * 1.35
    const c = Math.abs(share(y25, NONBURN) - share(y20, NONBURN) * 0.75) < 1e-9
    v.text('hg-hyo-087', comboLabel([a, b, c]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-12: 学部別の志願者数・受験者数・合格者数（人）。実質倍率 = 受験者数 ÷ 合格者数
  const fac = ['文学部', '経済学部', '理工学部', '看護学部']
  const apply = [2400, 3500, 4800, 1000]
  const exam = [1800, 3000, 4200, 900]
  const pass = [400, 750, 1400, 150]
  checkTable('hg-hyo-088', fac.map((f, i) => [f, apply[i], exam[i], pass[i]]))
  mustInclude('hg-hyo-088', '実質倍率は、受験者数を合格者数で割った値')
  const [LIT, ECO, SCI, NUR] = [0, 1, 2, 3]
  const ratio = exam.map((e, i) => e / pass[i])

  { // hg-hyo-088: 経済学部の実質倍率
    v.num('hg-hyo-088', ratio[ECO])
  }
  { // hg-hyo-089: 文学部の志願者のうち受験しなかった人の割合（%）
    v.num('hg-hyo-089', ((apply[LIT] - exam[LIT]) / apply[LIT]) * 100)
  }
  { // hg-hyo-090: 確実にいえるもの
    const examRate = exam.map((e, i) => e / apply[i])
    const passRate = pass.map((p, i) => p / exam[i])
    judge('hg-hyo-090', {
      '4つの学部を合わせた実質倍率は、4倍を超える。': sum(exam) / sum(pass) > 4,
      '志願者数に占める受験者数の割合が最も高いのは、経済学部である。': argmax(examRate) === ECO,
      '受験者数に占める合格者数の割合が最も低いのは、文学部である。': argmin(passRate) === LIT,
      '経済学部の不合格者数（受験者数から合格者数を引いた数）は、理工学部の不合格者数より多い。':
        exam[ECO] - pass[ECO] > exam[SCI] - pass[SCI],
      '理工学部の合格者数は、4つの学部の合格者数の合計の半分を超える。': pass[SCI] > sum(pass) / 2,
    })
    void NUR
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-13: 1m²あたりの家賃の平均の指数（A市 = 100）。A市は単身向け2,400円・家族向け1,800円
  const cities = ['A市', 'B市', 'C市', 'D市', 'E市']
  const single = [100, 80, 120, 75, 90]
  const family = [100, 90, 110, 80, 105]
  checkTable('hg-hyo-091', cities.map((c, i) => [c, single[i], family[i]]))
  mustInclude('hg-hyo-091', '単身向け住宅が2,400円、家族向け住宅が1,800円')
  const [baseS, baseF] = [2400, 1800]
  const yenS = single.map((x) => (baseS * x) / 100)
  const yenF = family.map((x) => (baseF * x) / 100)
  const [A, B, C, D, E] = [0, 1, 2, 3, 4]

  { // hg-hyo-091: C市の単身向けの家賃
    v.num('hg-hyo-091', yenS[C])
  }
  { // hg-hyo-092: 単身向けで C市はB市より何%高いか（金額から）
    v.num('hg-hyo-092', ((yenS[C] - yenS[B]) / yenS[B]) * 100)
  }
  { // hg-hyo-093: ア E市 家族 < 単身 / イ D市単身 < B市家族 / ウ 単身で C市 − D市 > 1,000円
    const a = yenF[E] < yenS[E]
    const b = yenS[D] < yenF[B]
    const c = yenS[C] - yenS[D] > 1000
    v.text('hg-hyo-093', comboLabel([a, b, c]))
    void A
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-14: 作物別の作付面積（a）と10aあたりの収量（kg）
  const crops = ['じゃがいも', 'たまねぎ', 'にんじん', 'キャベツ']
  const area = [50, 40, 30, 80]
  const per10a = [3000, 5000, 3000, 4500]
  checkTable('hg-hyo-094', crops.map((c, i) => [c, area[i], per10a[i]]))
  const [POTATO, ONION, CARROT, CABBAGE] = [0, 1, 2, 3]
  const yieldOf = (ar: number[]) => ar.map((a, i) => (a / 10) * per10a[i])

  { // hg-hyo-094: たまねぎの収量
    v.num('hg-hyo-094', yieldOf(area)[ONION])
  }
  { // hg-hyo-095: 4作物を合わせた10aあたりの収量 = 収量の合計 ÷ (面積の合計 ÷ 10)
    v.num('hg-hyo-095', sum(yieldOf(area)) / (sum(area) / 10))
  }
  { // hg-hyo-096: キャベツ x a → じゃがいもへ。合計が3,000kg減 → 今年のじゃがいもの面積（1aきざみで総当たり）
    mustInclude('hg-hyo-096', 'キャベツの作付面積を減らし、減らした分だけじゃがいもの作付面積を増やした', '昨年より3,000kg少なくなった')
    const last = sum(yieldOf(area))
    const sols: number[] = []
    for (let x = 0; x <= area[CABBAGE]; x++) {
      const ar = area.slice()
      ar[CABBAGE] -= x
      ar[POTATO] += x
      if (Math.abs(sum(yieldOf(ar)) - (last - 3000)) < 1e-9) sols.push(ar[POTATO])
    }
    if (sols.length !== 1) throw new Error(`hg-hyo-096: 解が1つでない（${sols}）`)
    v.num('hg-hyo-096', sols[0])
    void CARROT
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-15: 携帯電話の料金プラン（基本料・含まれるデータ量・超過分の1GBごとの料金）。通話料は30秒ごとに20円
  const plans = ['ライト', 'スタンダード', 'ラージ']
  const base = [1080, 2480, 4980]
  const incl = [3, 20, 50]
  const over = [500, 300, 200]
  checkTable('hg-hyo-097', plans.map((p, i) => [p, base[i], incl[i], over[i]]))
  mustInclude('hg-hyo-097', '1GBに満たない端数も1GBとして数える', '30秒ごとに20円', '30秒に満たない端数も30秒として数える')
  const CALL = 20
  const [LITE, STD, LARGE] = [0, 1, 2]
  /** データ使用量 tenths（0.1GB単位の整数）と通話秒数 sec のときの料金 */
  const fee = (p: number, tenths: number, sec = 0) =>
    base[p] + Math.ceil(Math.max(0, tenths - incl[p] * 10) / 10) * over[p] + Math.ceil(sec / 30) * CALL
  const usage = Array.from({ length: 1001 }, (_, i) => i) // 0.0GB〜100.0GB

  { // hg-hyo-097: ライト 5.4GB・通話なし
    mustInclude('hg-hyo-097', 'ライトプランで、ある月にデータを5.4GB使い、通話はしなかった')
    v.num('hg-hyo-097', fee(LITE, 54))
  }
  { // hg-hyo-098: スタンダード 22GB・通話なし → 料金 ÷ 22
    mustInclude('hg-hyo-098', 'スタンダードプランで、ある月にデータをちょうど22GB使い')
    v.num('hg-hyo-098', fee(STD, 220) / 22)
  }
  { // hg-hyo-099: ラージ 53.2GB・通話12分40秒
    mustInclude('hg-hyo-099', 'ラージプランで、ある月にデータを53.2GB使い、通話時間の合計は12分40秒')
    v.num('hg-hyo-099', fee(LARGE, 532, 12 * 60 + 40))
  }
  { // hg-hyo-100: ア 10GB で STD < LITE / イ どの使用量でも STD ≦ LARGE / ウ 5.5GB で LITE > STD（通話なし）
    const a = fee(STD, 100) < fee(LITE, 100)
    const b = usage.every((u) => fee(STD, u) <= fee(LARGE, u))
    const c = fee(LITE, 55) > fee(STD, 55)
    v.text('hg-hyo-100', comboLabel([a, b, c]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-16: 従業員数と雇用形態別の構成比（%）。列は 正社員・契約社員・パート・アルバイト
  const years = ['2015年', '2020年', '2025年']
  const total = [1200, 1500, 1600]
  const share = [
    [40, 15, 45],
    [36, 14, 50],
    [35, 10, 55],
  ]
  if (!share.every((r) => sum(r) === 100)) throw new Error('hyo-r3-16: 構成比の合計が100%でない')
  checkTable('hg-hyo-101', years.map((y, i) => [y, total[i], ...share[i]]))
  const cnt = share.map((r, i) => r.map((s) => (total[i] * s) / 100))
  const [Y15, Y20, Y25] = [0, 1, 2]
  const [REG, CON, PART] = [0, 1, 2]

  { // hg-hyo-101: 2020年のパート・アルバイトの人数
    v.num('hg-hyo-101', cnt[Y20][PART])
  }
  { // hg-hyo-102: 正社員の人数の2015→2025年の変化（%）。「◯%増えた／減った」と符号つきで照合
    const rate = ((cnt[Y25][REG] - cnt[Y15][REG]) / cnt[Y15][REG]) * 100
    const q = v.get('hg-hyo-102')
    v.match('hg-hyo-102', (c) => {
      const n = parseNumber(c)
      if (n === null) return false
      const signed = c.includes('減った') ? -n : n
      return c === q.choices[q.answer] ? Math.abs(signed - rate) <= 0.5 : Math.abs(signed - rate) < 2
    }, `${rate.toFixed(2)}%`)
  }
  { // hg-hyo-103: 増えた従業員のうちパート・アルバイトの増加分が占める割合（%）
    v.num('hg-hyo-103', ((cnt[Y25][PART] - cnt[Y15][PART]) / (total[Y25] - total[Y15])) * 100)
  }
  { // hg-hyo-104: 確実にいえるもの
    judge('hg-hyo-104', {
      '2025年の契約社員の人数は、2015年の契約社員の人数より少ない。': cnt[Y25][CON] < cnt[Y15][CON],
      '正社員の人数は、2015年から2020年にかけて減っている。': cnt[Y20][REG] < cnt[Y15][REG],
      '正社員の人数に対するパート・アルバイトの人数の比は、2020年のほうが2025年より大きい。':
        cnt[Y20][PART] / cnt[Y20][REG] > cnt[Y25][PART] / cnt[Y25][REG],
      '2015年から2025年にかけての人数の増加率は、パート・アルバイトのほうが従業員全体より低い。':
        cnt[Y25][PART] / cnt[Y15][PART] < total[Y25] / total[Y15],
      'パート・アルバイトの人数の増え方は、2020年から2025年にかけてのほうが、2015年から2020年にかけてより大きい。':
        cnt[Y25][PART] - cnt[Y20][PART] > cnt[Y20][PART] - cnt[Y15][PART],
    })
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-17: 製造ラインの稼働時間（時間）・生産数（個）・不良品の数（個）
  const lines = ['第1ライン', '第2ライン', '第3ライン', '第4ライン']
  const hours = [12, 8, 10, 6]
  const prod = [6000, 2400, 4000, 3600]
  const bad = [60, 96, 60, 72]
  checkTable('hg-hyo-105', lines.map((l, i) => [l, hours[i], prod[i], bad[i]]))
  const badRate = bad.map((b, i) => b / prod[i])
  const [L1, L2, L3, L4] = [0, 1, 2, 3]

  { // hg-hyo-105: 第4ラインの1時間あたりの生産数
    v.num('hg-hyo-105', prod[L4] / hours[L4])
  }
  { // hg-hyo-106: 第2ラインの不良品率 ÷ 第1ラインの不良品率
    v.num('hg-hyo-106', badRate[L2] / badRate[L1])
  }
  { // hg-hyo-107: 4ライン全体の不良品率（%）= 不良品の合計 ÷ 生産数の合計
    v.num('hg-hyo-107', (sum(bad) / sum(prod)) * 100)
  }
  { // hg-hyo-108: 第2ラインで良品2,880個 → 生産数（1個きざみで総当たり：良品 = 生産数 × (1 − 不良品率)）
    mustInclude('hg-hyo-108', '良品（不良品でない製品）をちょうど2,880個')
    const sols: number[] = []
    for (let n = 1; n <= 10000; n++) if (Math.abs(n * (1 - badRate[L2]) - 2880) < 1e-9) sols.push(n)
    if (sols.length !== 1) throw new Error(`hg-hyo-108: 生産数が1つに決まらない（${sols}）`)
    v.num('hg-hyo-108', sols[0])
    void L3
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-18: 家庭の2020年の1か月の支出（円）と、2025年の物価の指数（2020年 = 100）
  const items = ['食料', '住居', '光熱・水道', '交通・通信', '教養娯楽']
  const spend = [80000, 70000, 20000, 30000, 40000]
  const idx = [115, 101, 130, 95, 105]
  checkTable('hg-hyo-109', items.map((x, i) => [x, spend[i], idx[i]]))
  mustInclude('hg-hyo-109', '2025年も2020年と同じ量のものやサービスを買う')
  const spend25 = spend.map((s, i) => (s * idx[i]) / 100)
  const inc = spend25.map((s, i) => s - spend[i])
  const [FOOD, HOUSE, UTIL, TRANS, LEISURE] = [0, 1, 2, 3, 4]

  { // hg-hyo-109: 2025年の光熱・水道の支出
    v.num('hg-hyo-109', spend25[UTIL])
  }
  { // hg-hyo-110: 増えた金額が最も大きい費目（並びが無いこと）
    if (inc.filter((x) => Math.abs(x - Math.max(...inc)) < 1e-9).length !== 1) throw new Error('hg-hyo-110: 最大が並んでいる')
    v.text('hg-hyo-110', items[argmax(inc)])
    void FOOD; void HOUSE; void TRANS; void LEISURE
  }
  { // hg-hyo-111: 支出の合計の増加率（%）
    v.num('hg-hyo-111', ((sum(spend25) - sum(spend)) / sum(spend)) * 100)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-19: 架空の国の人口（万人）とGDP（億ドル）
  const countries = ['P国', 'Q国', 'R国', 'S国', 'T国']
  const pop = [2000, 500, 8000, 1200, 300]
  const gdp = [9000, 3000, 24000, 6600, 2400]
  checkTable('hg-hyo-112', countries.map((c, i) => [c, pop[i], gdp[i]]))
  /** 1人あたりGDP（ドル）= 億ドル × 1億 ÷ (万人 × 1万) */
  const perCap = gdp.map((g, i) => (g * 1e8) / (pop[i] * 1e4))
  const [P, Q, R, S] = [0, 1, 2, 3]

  { // hg-hyo-112: S国の1人あたりGDP（ドル）
    v.num('hg-hyo-112', perCap[S])
  }
  { // hg-hyo-113: 1人あたりGDPが2番目に高い国（並びが無いこと）
    const order = countries.map((_, i) => i).sort((a, b) => perCap[b] - perCap[a])
    if (new Set(perCap).size !== perCap.length) throw new Error('hg-hyo-113: 1人あたりGDPが並んでいる')
    v.text('hg-hyo-113', countries[order[1]])
  }
  { // hg-hyo-114: R国の1人あたりGDP ÷ (P国とQ国を合わせた地域の1人あたりGDP)
    const pq = ((gdp[P] + gdp[Q]) * 1e8) / ((pop[P] + pop[Q]) * 1e4)
    v.num('hg-hyo-114', perCap[R] / pq)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-20: スポーツクラブの会員数（人）・1か月の会費（円）・1人あたりの平均利用回数（回）
  const kinds = ['全日会員', '平日昼間会員', '夜間会員', '週末会員', '学生会員']
  const members = [600, 250, 400, 150, 300]
  const fee = [9000, 6000, 7500, 5000, 4500]
  const visits = [12, 10, 8, 5, 9]
  checkTable('hg-hyo-115', kinds.map((k, i) => [k, members[i], fee[i], visits[i]]))
  mustInclude('hg-hyo-115', '会費収入は「会員数 × 1か月の会費」', '利用1回あたりの会費は「1か月の会費 ÷ 1人あたりの平均利用回数」')
  const income = members.map((m, i) => m * fee[i])
  const totalVisits = members.map((m, i) => m * visits[i])
  const perVisit = fee.map((f, i) => f / visits[i])
  const [ALL, DAY, NIGHT, WEEKEND, STUDENT] = [0, 1, 2, 3, 4]

  { // hg-hyo-115: 会費収入の合計に占める学生会員の割合（%）
    v.num('hg-hyo-115', (income[STUDENT] / sum(income)) * 100)
  }
  { // hg-hyo-116: 学生会員の利用1回あたりの会費
    v.num('hg-hyo-116', perVisit[STUDENT])
  }
  { // hg-hyo-117: 確実にいえるもの
    judge('hg-hyo-117', {
      '利用1回あたりの会費が最も高いのは、夜間会員である。': argmax(perVisit) === NIGHT,
      '1か月の利用回数の合計は、夜間会員のほうが学生会員より少ない。': totalVisits[NIGHT] < totalVisits[STUDENT],
      '全日会員の会費収入は、ほかの4種類の会員の会費収入の合計より多い。': income[ALL] > sum(income) - income[ALL],
      '週末会員の1か月の利用回数の合計は、平日昼間会員の1か月の利用回数の合計の3分の1より多い。':
        totalVisits[WEEKEND] > totalVisits[DAY] / 3,
      '全会員の1か月の会費収入の合計を、全会員の1か月の利用回数の合計で割った値は、750円より小さい。':
        sum(income) / sum(totalVisits) < 750,
    })
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r3-21: 映画館のスクリーン別の座席数（席）・1週間の上映回数（回）・入場者数（人）
  const screens = ['スクリーン1', 'スクリーン2', 'スクリーン3', 'スクリーン4', 'スクリーン5']
  const seats = [250, 200, 150, 80, 60]
  const shows = [28, 30, 28, 35, 30]
  const visitors = [5600, 3300, 2520, 1960, 1620]
  checkTable('hg-hyo-118', screens.map((s, i) => [s, seats[i], shows[i], visitors[i]]))
  mustInclude('hg-hyo-118', '座席の利用率は、入場者数を「座席数 × 上映回数」で割った値', '1週間（7日間）')
  const util = visitors.map((x, i) => x / (seats[i] * shows[i]))
  const [S1, , S3] = [0, 1, 2]

  { // hg-hyo-118: スクリーン3の上映1回あたりの入場者数
    v.num('hg-hyo-118', visitors[S3] / shows[S3])
  }
  { // hg-hyo-119: 座席の利用率が最も高いスクリーン（並びが無いこと）
    if (util.filter((u) => Math.abs(u - Math.max(...util)) < 1e-9).length !== 1) throw new Error('hg-hyo-119: 最大が並んでいる')
    v.text('hg-hyo-119', screens[argmax(util)])
  }
  { // hg-hyo-120: スクリーン1だけ15%減 → 合計の減少率（%）
    mustInclude('hg-hyo-120', 'スクリーン1の入場者数がこの週より15%減り', 'ほかの4つのスクリーンの入場者数はこの週と同じ')
    const next = visitors.slice()
    next[S1] = visitors[S1] * (1 - 0.15)
    v.num('hg-hyo-120', ((sum(visitors) - sum(next)) / sum(visitors)) * 100)
  }
}

v.done()
