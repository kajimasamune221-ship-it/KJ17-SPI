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
  { // hg-hyo-102: パート・アルバイトの人数の2015→2020年の増加率（%）。正答は四捨五入で一致・誤答は2ポイント以上離れていること
    mustInclude('hg-hyo-102', 'パート・アルバイトの人数は、2015年から2020年にかけて約何%増えたか')
    const rise = ((cnt[Y20][PART] - cnt[Y15][PART]) / cnt[Y15][PART]) * 100
    if (rise <= 0) throw new Error('hg-hyo-102: パート・アルバイトの人数が増えていない')
    approx('hg-hyo-102', rise, 2)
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

// ---------------------------------------------------------------------------
{ // hyo-r4-01: タクシーの運賃（円）。初乗り1.5kmまで600円、1.5kmを超えた距離の300mごと（端数も1区切り）に100円、迎車300円、深夜は初乗り＋加算を2割増し
  checkTable('hg-hyo-121', [
    ['初乗り運賃', '乗車してから1.5kmまで', 600],
    ['加算運賃', '1.5kmを超えた距離の300mごと', 100],
    ['迎車料金', '乗る場所までタクシーを呼んだとき（1回）', 300],
  ])
  mustInclude('hg-hyo-121', '300mに満たない端数も300mとして数える', '午後10時から翌日の午前5時までに乗車したときは、初乗り運賃と加算運賃の合計を2割増し', '迎車料金は割増しにしない')
  const [BASE, BASE_M, STEP, STEP_M, PICKUP] = [600, 1500, 100, 300, 300]
  /** 走った距離（km）・深夜（割増し）か・呼んだか → 運賃の合計（円） */
  const fare = (km: number, night: boolean, called: boolean) => {
    const over = Math.max(0, Math.round(km * 1000) - BASE_M)
    const meter = BASE + STEP * Math.ceil(over / STEP_M)
    return (night ? (meter * 12) / 10 : meter) + (called ? PICKUP : 0)
  }
  const grid = Array.from({ length: 200 }, (_, i) => (i + 1) / 10) // 0.1km〜20.0km

  { // hg-hyo-121: 昼間・乗り場から 3.9km
    mustInclude('hg-hyo-121', '午後2時に駅のタクシー乗り場から乗車し、3.9km走って')
    v.num('hg-hyo-121', fare(3.9, false, false))
  }
  { // hg-hyo-122: 深夜（午後11時）・呼んで 5.0km
    mustInclude('hg-hyo-122', '午後11時に自宅までタクシーを呼んで乗車し、5.0km走って')
    v.num('hg-hyo-122', fare(5.0, true, true))
  }
  { // hg-hyo-123: 昼間・乗り場から乗って 2,000円 → 考えられる距離（選択肢の距離で運賃を計算し直す）
    mustInclude('hg-hyo-123', '午後3時に駅のタクシー乗り場から乗車したところ、運賃は2,000円')
    v.match('hg-hyo-123', (c) => fare(parseNumber(c)!, false, false) === 2000, '運賃が2,000円になる距離')
  }
  { // hg-hyo-124: 確実にいえるもの
    judge('hg-hyo-124', {
      '昼間に乗り場から乗ったとき、1.6km走った運賃と1.8km走った運賃は同じである。':
        fare(1.6, false, false) === fare(1.8, false, false),
      '昼間に乗り場から乗ったとき、3.0km走った運賃は、1.5km走った運賃のちょうど2倍である。':
        fare(3.0, false, false) === 2 * fare(1.5, false, false),
      'タクシーを呼んで乗ったときの運賃の合計は、深夜に乗ると、同じ距離を昼間に乗ったときのちょうど1.2倍になる。':
        grid.every((d) => fare(d, true, true) * 10 === fare(d, false, true) * 12),
      '昼間に乗り場から乗って運賃が1,000円になるのは、走った距離が2.7kmを超え3.0km以下のときである。':
        grid.every((d) => (fare(d, false, false) === 1000) === (d > 2.7 + 1e-9 && d <= 3.0 + 1e-9)),
      '深夜に乗り場から乗って2.4km走った運賃は、昼間にタクシーを呼んで乗って2.4km走った運賃の合計より高い。':
        fare(2.4, true, false) > fare(2.4, false, true),
    })
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r4-02: 市民マラソンの部門別の出走者数（人）・完走率（%）・出走者に占める女性の割合（%）
  const divs = ['フルマラソン', 'ハーフマラソン', '10km', '5km']
  const runners = [3000, 4000, 2000, 1000]
  const finishRate = [82, 93, 96, 99]
  const womenRate = [20, 36, 45, 55]
  checkTable('hg-hyo-125', divs.map((d, i) => [d, runners[i], finishRate[i], womenRate[i]]))
  mustInclude('hg-hyo-125', '完走率は、出走者に占める完走者', '1人1部門だけ')
  const fin = runners.map((r, i) => (r * finishRate[i]) / 100)
  const dnf = runners.map((r, i) => r - fin[i])
  const women = runners.map((r, i) => (r * womenRate[i]) / 100)
  const [FULL, HALF] = [0, 1]

  { // hg-hyo-125: ハーフで完走できなかった人
    v.num('hg-hyo-125', dnf[HALF])
  }
  { // hg-hyo-126: 4部門を合わせた完走率（%）
    v.num('hg-hyo-126', (sum(fin) / sum(runners)) * 100)
  }
  { // hg-hyo-127: 女性の出走者数 ハーフ ÷ フル
    v.num('hg-hyo-127', women[HALF] / women[FULL])
  }
  { // hg-hyo-128: ア・イ・ウ
    if (fin.filter((x) => x === Math.max(...fin)).length !== 1) throw new Error('hg-hyo-128: 完走者の最大が並んでいる')
    v.text('hg-hyo-128', comboLabel([
      argmax(fin) === HALF,
      sum(women) / sum(runners) > 0.35,
      dnf[FULL] > sum(dnf) - dnf[FULL],
    ]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r4-03: 漁港の魚種別の水揚げ量（t）と水揚げ金額（百万円）
  const fish = ['さば', 'いわし', 'かつお', 'ぶり', 'いか']
  const tons = [1200, 2400, 800, 600, 400]
  const money = [150, 120, 320, 330, 280]
  checkTable('hg-hyo-129', fish.map((f, i) => [f, tons[i], money[i]]))
  mustInclude('hg-hyo-129', '1kgあたりの単価は、水揚げ金額を水揚げ量で割った値', '1t = 1,000kg')
  /** 1kgあたりの単価（円） */
  const price = money.map((m, i) => (m * 1e6) / (tons[i] * 1000))
  const [SABA, , KATSUO, BURI, IKA] = [0, 1, 2, 3, 4]

  { // hg-hyo-129: かつおの1kgあたりの単価
    v.num('hg-hyo-129', price[KATSUO])
  }
  { // hg-hyo-130: 単価が2番目に高い魚種（並びが無いこと）
    if (new Set(price).size !== price.length) throw new Error('hg-hyo-130: 単価が並んでいる')
    const order = fish.map((_, i) => i).sort((a, b) => price[b] - price[a])
    v.text('hg-hyo-130', fish[order[1]])
  }
  { // hg-hyo-131: 単価400円以上（400円を含む）の魚種の金額が合計に占める割合（%）
    mustInclude('hg-hyo-131', '400円以上')
    const sel = sum(money.filter((_, i) => price[i] >= 400))
    v.num('hg-hyo-131', (sel / sum(money)) * 100)
  }
  { // hg-hyo-132: 確実にいえるもの
    const ikaNew = tons[IKA] * 1.5 * 1000 * (price[IKA] * 0.8) // 円
    judge('hg-hyo-132', {
      '水揚げ量の合計に占めるいわしの割合は、50%を超える。': tons[1] / sum(tons) > 0.5,
      'かつおといかの水揚げ金額を合わせると、水揚げ金額の合計の半分を超える。': money[KATSUO] + money[IKA] > sum(money) / 2,
      '5つの魚種を合わせた1kgあたりの単価は、250円より高い。': (sum(money) * 1e6) / (sum(tons) * 1000) > 250,
      'ぶりの1kgあたりの単価は、さばの1kgあたりの単価の5倍より高い。': price[BURI] > price[SABA] * 5,
      'いかの水揚げ量が表の1.5倍になり、1kgあたりの単価が表より2割下がると、いかの水揚げ金額は330百万円を超える。':
        ikaNew > 330 * 1e6,
    })
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r4-04: 5つの市の1世帯あたりの年間購入額の指数（全国平均 = 100）。列は コーヒー・緑茶・紅茶
  const cities = ['A市', 'B市', 'C市', 'D市', 'E市']
  const idx = [[130, 85, 100], [95, 150, 75], [105, 70, 135], [80, 115, 90], [110, 95, 125]]
  const national = [6000, 4000, 2000] // 円
  checkTable('hg-hyo-133', cities.map((c, i) => [c, ...idx[i]]))
  mustInclude('hg-hyo-133', '全国平均を100とした指数', 'コーヒーが6,000円、緑茶が4,000円、紅茶が2,000円')
  const yen = idx.map((r) => r.map((x, j) => (national[j] * x) / 100))
  const [A, B, C, D] = [0, 1, 2, 3]
  const [COFFEE, , TEA] = [0, 1, 2]

  { // hg-hyo-133: D市のコーヒーの購入額
    v.num('hg-hyo-133', yen[D][COFFEE])
  }
  { // hg-hyo-134: 紅茶の購入額で C市はD市より何%多いか
    v.num('hg-hyo-134', ((yen[C][TEA] - yen[D][TEA]) / yen[D][TEA]) * 100)
  }
  { // hg-hyo-135: A市の3品目の合計は全国平均の合計より何%多いか
    v.num('hg-hyo-135', ((sum(yen[A]) - sum(national)) / sum(national)) * 100)
  }
  { // hg-hyo-136: B市のコーヒー ÷ 紅茶
    v.num('hg-hyo-136', yen[B][COFFEE] / yen[B][TEA])
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r4-05: 美術館の入館料（円）。列は 一般・大学生・高校生、行は 個人・団体・年間パスポート
  const rows = { 個人: [1600, 1000, 600], 団体: [1300, 800, 400], 年間パスポート: [5000, 3500, 2000] }
  checkTable('hg-hyo-137', Object.entries(rows).map(([k, r]) => [k, ...r]))
  mustInclude('hg-hyo-137', '中学生以下は無料', '中学生以下を除いた人数が20人以上のときに、その全員に適用する')
  /** 一般・大学生・高校生・中学生の人数 → 入館料の合計（中学生以下は無料。団体の人数は中学生以下を除いて数える） */
  const total = (g: number, u: number, h: number, _junior: number) => {
    const row = g + u + h >= 20 ? rows.団体 : rows.個人
    return row[0] * g + row[1] * u + row[2] * h
  }

  { // hg-hyo-137: 一般2・大学生1・高校生2・中学生1
    mustInclude('hg-hyo-137', '一般2人、大学生1人、高校生2人、中学生1人')
    v.num('hg-hyo-137', total(2, 1, 2, 1))
  }
  { // hg-hyo-138: 一般14・大学生3・高校生2・中学生3
    mustInclude('hg-hyo-138', '一般14人、大学生3人、高校生2人、中学生3人')
    v.num('hg-hyo-138', total(14, 3, 2, 3))
  }
  { // hg-hyo-139: 一般と大学生だけの20人で23,000円 → 大学生の人数（総当たりで1通りに決まること）
    mustInclude('hg-hyo-139', '一般と大学生だけの20人', '23,000円')
    const sols = Array.from({ length: 21 }, (_, u) => u).filter((u) => total(20 - u, u, 0, 0) === 23000)
    if (sols.length !== 1) throw new Error(`hg-hyo-139: 解が1つでない ${JSON.stringify(sols)}`)
    v.num('hg-hyo-139', sols[0])
  }
  { // hg-hyo-140: 一般の年間パスポートで8回入館 → 1回あたり
    mustInclude('hg-hyo-140', '一般の人が年間パスポートを買い、1年間に8回入館した', '購入した日から1年間、何回でも入館できる')
    v.num('hg-hyo-140', rows.年間パスポート[0] / 8)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r4-06: 4つのダムの有効貯水容量（万m³）と、6月1日・7月1日の貯水率（%）
  const dams = ['Aダム', 'Bダム', 'Cダム', 'Dダム']
  const cap = [2500, 1500, 1000, 5000]
  const jun = [80, 40, 90, 60]
  const jul = [68, 70, 85, 75]
  checkTable('hg-hyo-141', dams.map((d, i) => [d, cap[i], jun[i], jul[i]]))
  mustInclude('hg-hyo-141', '貯水率は有効貯水容量に対する貯水量')
  const volJun = cap.map((c, i) => (c * jun[i]) / 100)
  const volJul = cap.map((c, i) => (c * jul[i]) / 100)
  const diff = volJul.map((x, i) => x - volJun[i])
  const [A, B] = [0, 1]

  { // hg-hyo-141: 7月1日のAダムの貯水量
    v.num('hg-hyo-141', volJul[A])
  }
  { // hg-hyo-142: Bダムの貯水量の増加率（%）
    v.num('hg-hyo-142', ((volJul[B] - volJun[B]) / volJun[B]) * 100)
  }
  { // hg-hyo-143: 4つを合わせた貯水率の上がり幅（ポイント）
    v.num('hg-hyo-143', (sum(volJul) / sum(cap)) * 100 - (sum(volJun) / sum(cap)) * 100)
  }
  { // hg-hyo-144: 貯水量が最も多く増えたダム（並びが無いこと）
    if (diff.filter((x) => x === Math.max(...diff)).length !== 1) throw new Error('hg-hyo-144: 最大が並んでいる')
    v.text('hg-hyo-144', dams[argmax(diff)])
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r4-07: 4つの支店の今期の売上目標（百万円）・今期の達成率（%）・前期の売上実績（百万円）
  const branches = ['青葉支店', '桜台支店', '緑町支店', '港南支店']
  const target = [400, 250, 600, 400]
  const rate = [105, 88, 90, 104]
  const prev = [375, 176, 480, 390]
  checkTable('hg-hyo-145', branches.map((b, i) => [b, target[i], rate[i], prev[i]]))
  mustInclude('hg-hyo-145', '達成率は、売上目標に対する売上実績の割合')
  const actual = target.map((t, i) => (t * rate[i]) / 100)
  const growth = actual.map((a, i) => (a - prev[i]) / prev[i])
  const [AOBA, , MIDORI, KONAN] = [0, 1, 2, 3]

  { // hg-hyo-145: 港南支店の今期の売上実績
    v.num('hg-hyo-145', actual[KONAN])
  }
  { // hg-hyo-146: 青葉支店の売上実績の前期からの増加率（%）
    v.num('hg-hyo-146', growth[AOBA] * 100)
  }
  { // hg-hyo-147: 目標は今期と同じ・緑町以外の実績は今期と同じ → 合計の達成率100%に必要な緑町の増加率（%）
    mustInclude('hg-hyo-147', '売上目標を今期と同じ', '緑町支店以外の3つの支店の売上実績は今期と同じ', 'ちょうど100%')
    const need = sum(target) - (sum(actual) - actual[MIDORI])
    v.num('hg-hyo-147', ((need - actual[MIDORI]) / actual[MIDORI]) * 100)
  }
  { // hg-hyo-148: 増加率が最も大きい支店（並びが無いこと）
    if (growth.filter((g) => Math.abs(g - Math.max(...growth)) < 1e-12).length !== 1) throw new Error('hg-hyo-148: 最大が並んでいる')
    v.text('hg-hyo-148', branches[argmax(growth)])
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r4-08: 4クラスの数学のテストの受験者数（人）・平均点（点）・80点以上の人数（人）
  const classes = ['1組', '2組', '3組', '4組']
  const n = [30, 35, 25, 30]
  const avg = [68, 64, 76, 70]
  const high = [9, 7, 10, 8]
  checkTable('hg-hyo-149', classes.map((c, i) => [c, n[i], avg[i], high[i]]))
  const total = n.map((x, i) => x * avg[i])
  const highRate = high.map((h, i) => h / n[i])
  const [, C2, C3] = [0, 1, 2]

  { // hg-hyo-149: 3組の80点以上の割合（%）
    v.num('hg-hyo-149', highRate[C3] * 100)
  }
  { // hg-hyo-150: 1年生全体の平均点
    v.num('hg-hyo-150', sum(total) / sum(n))
  }
  { // hg-hyo-151: 2組に1人加えて平均64.5点 → その生徒の点数
    mustInclude('hg-hyo-151', '2組の生徒1人', '2組の平均点は64.5点')
    v.num('hg-hyo-151', 64.5 * (n[C2] + 1) - total[C2])
  }
  { // hg-hyo-152: ア・イ・ウ
    const second = (xs: number[]) => {
      const order = xs.map((_, i) => i).sort((a, b) => xs[b] - xs[a])
      if (xs[order[1]] === xs[order[0]] || xs[order[1]] === xs[order[2]]) throw new Error('hg-hyo-152: 2番目が並んでいる')
      return order[1]
    }
    if (new Set(total).size !== total.length) throw new Error('hg-hyo-152: 合計点が並んでいる')
    v.text('hg-hyo-152', comboLabel([
      sum(high) / sum(n) < 0.3,
      argmax(total) === C3,
      second(highRate) === second(avg),
    ]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r4-09: 4つの駅の1日平均の乗車人員（人）。列は 2015年の定期・定期外、2025年の定期・定期外
  const stations = ['中央駅', '東駅', '西駅', '港駅']
  const t15 = [24000, 9000, 6000, 3000]
  const f15 = [16000, 3000, 2000, 5000]
  const t25 = [21000, 9900, 4800, 2400]
  const f25 = [19000, 4500, 2400, 6000]
  checkTable('hg-hyo-153', stations.map((s, i) => [s, t15[i], f15[i], t25[i], f25[i]]))
  const all15 = t15.map((t, i) => t + f15[i])
  const all25 = t25.map((t, i) => t + f25[i])
  const [CENTER, EAST, WEST, PORT] = [0, 1, 2, 3]

  { // hg-hyo-153: 東駅の定期外の増加率（%）
    v.num('hg-hyo-153', ((f25[EAST] - f15[EAST]) / f15[EAST]) * 100)
  }
  { // hg-hyo-154: 中央駅の定期外の割合の上がり幅（ポイント）
    v.num('hg-hyo-154', (f25[CENTER] / all25[CENTER]) * 100 - (f15[CENTER] / all15[CENTER]) * 100)
  }
  { // hg-hyo-155: 2025年の港駅 定期外 ÷ 定期
    v.num('hg-hyo-155', f25[PORT] / t25[PORT])
  }
  { // hg-hyo-156: 確実にいえるもの
    const dec = (a: number, b: number) => (a - b) / a
    judge('hg-hyo-156', {
      '4つの駅を合わせた定期外の乗車人員は、2015年から2025年にかけて25%以上増えた。': sum(f25) >= sum(f15) * 1.25,
      '2025年の東駅の乗車人員（定期と定期外の合計）は、2015年の1.25倍である。': all25[EAST] === all15[EAST] * 1.25,
      '4つの駅を合わせた乗車人員に占める中央駅の割合は、2015年と2025年で変わらない。':
        all15[CENTER] / sum(all15) === all25[CENTER] / sum(all25),
      '定期の乗車人員の減少率は、西駅のほうが中央駅より小さい。': dec(t15[WEST], t25[WEST]) < dec(t15[CENTER], t25[CENTER]),
      '西駅の乗車人員（定期と定期外の合計）は、2015年から2025年にかけて10%減った。':
        Math.abs(dec(all15[WEST], all25[WEST]) - 0.1) < 1e-12,
    })
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r4-10: 両替の値段（外貨1単位あたりの円）。列は 円を外貨に替えるとき・外貨を円に替えるとき
  const currencies = ['米ドル', 'ユーロ', '英ポンド', 'スイスフラン', '豪ドル']
  const buy = [152, 165, 196, 182, 102]
  const sell = [146, 157, 184, 172, 94]
  checkTable('hg-hyo-157', currencies.map((c, i) => [c, buy[i], sell[i]]))
  mustInclude('hg-hyo-157', '外貨1単位を受け取るのに払う円の額', '外貨1単位を渡して受け取る円の額', '手数料は表の値段に含まれていて、ほかにはかからない')
  const spread = buy.map((b, i) => b - sell[i])
  const loss = buy.map((b, i) => (b - sell[i]) / b)
  const [USD, EUR, GBP, CHF, AUD] = [0, 1, 2, 3, 4]

  { // hg-hyo-157: 300米ドルを受け取るのに払う円
    mustInclude('hg-hyo-157', 'ちょうど300米ドル')
    v.num('hg-hyo-157', buy[USD] * 300)
  }
  { // hg-hyo-158: 19,600円 → 英ポンド → すぐ円に戻す。最初より何%少ないか（約）
    mustInclude('hg-hyo-158', '19,600円を英ポンドに替え')
    const pounds = Math.floor(19600 / buy[GBP])
    if (pounds * buy[GBP] !== 19600) throw new Error('hg-hyo-158: 19,600円がちょうど英ポンドに替わらない')
    approx('hg-hyo-158', ((19600 - pounds * sell[GBP]) / 19600) * 100, 0.3, 0.05)
  }
  { // hg-hyo-159: 替えてすぐ戻したときに減る割合が最も大きい通貨（並びが無いこと）
    if (loss.filter((x) => Math.abs(x - Math.max(...loss)) < 1e-12).length !== 1) throw new Error('hg-hyo-159: 最大が並んでいる')
    v.text('hg-hyo-159', currencies[argmax(loss)])
  }
  { // hg-hyo-160: 確実にいえるもの
    if (spread.filter((x) => x === Math.min(...spread)).length !== 1) throw new Error('hg-hyo-160: 差の最小が並んでいる')
    judge('hg-hyo-160', {
      '20,000円を豪ドルに替えると、200豪ドル以上を受け取れる。ただし、1豪ドル未満の端数は両替できないものとする。':
        Math.floor(20000 / buy[AUD]) >= 200,
      '円を外貨に替えるときの値段と、外貨を円に替えるときの値段の差が最も小さい通貨は、ユーロである。': argmin(spread) === EUR,
      '米ドルを円に替えるときの値段は、円を米ドルに替えるときの値段より4%以上安い。': (buy[USD] - sell[USD]) / buy[USD] >= 0.04,
      '100スイスフランを買い、すぐに全額を円に戻すと、手元の円は1,000円より多く減る。': 100 * buy[CHF] - 100 * sell[CHF] > 1000,
      '英ポンドを円に替えるときの値段は、米ドルを円に替えるときの値段の1.25倍より高い。': sell[GBP] > sell[USD] * 1.25,
    })
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r4-11: 県の2025年の観光客数（万人）・1人あたりの観光消費額（円）・観光客数の指数（2019年 = 100）
  const kinds = ['県内・日帰り', '県内・宿泊', '県外・日帰り', '県外・宿泊']
  const visitors = [300, 40, 150, 50]
  const per = [4000, 15000, 6000, 27000]
  const index = [125, 80, 75, 125]
  checkTable('hg-hyo-161', kinds.map((k, i) => [k, visitors[i], per[i], index[i]]))
  mustInclude('hg-hyo-161', '2019年の観光客数を100としたときの2025年の観光客数', '観光消費額は「観光客数 × 1人あたりの観光消費額」')
  const spend = visitors.map((x, i) => x * 1e4 * per[i]) // 円
  const v2019 = visitors.map((x, i) => x / (index[i] / 100))
  const [IN_DAY, IN_STAY, OUT_DAY, OUT_STAY] = [0, 1, 2, 3]

  { // hg-hyo-161: 観光客数の合計に占める県外（日帰り＋宿泊）の割合（約%）
    approx('hg-hyo-161', ((visitors[OUT_DAY] + visitors[OUT_STAY]) / sum(visitors)) * 100, 3)
  }
  { // hg-hyo-162: 全体の1人あたりの観光消費額
    v.num('hg-hyo-162', sum(spend) / (sum(visitors) * 1e4))
  }
  { // hg-hyo-163: 観光消費額 県内・宿泊 ÷ 県内・日帰り
    v.num('hg-hyo-163', spend[IN_STAY] / spend[IN_DAY])
  }
  { // hg-hyo-164: 2019年から2025年への観光客数の合計の増加率（約%）
    approx('hg-hyo-164', ((sum(visitors) - sum(v2019)) / sum(v2019)) * 100, 0.5, 0.05)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r4-12: 冷蔵庫4機種の定格内容積（L）・価格（円）・年間消費電力量（kWh）。電気料金は1kWhあたり30円
  const models = ['冷蔵庫P', '冷蔵庫Q', '冷蔵庫R', '冷蔵庫S']
  const vol = [400, 450, 500, 600]
  const price = [128000, 162000, 175000, 228000]
  const kwh = [300, 270, 320, 360]
  checkTable('hg-hyo-165', models.map((m, i) => [m, vol[i], price[i], kwh[i]]))
  mustInclude('hg-hyo-165', '1kWhあたり30円', '「価格 + 1年間の電気代 × 10」')
  const elec = kwh.map((k) => k * 30)
  const cost10 = price.map((p, i) => p + elec[i] * 10)
  const pricePerL = price.map((p, i) => p / vol[i])
  const cost10PerL = cost10.map((c, i) => c / vol[i])
  const onlyMin = (xs: number[], name: string) => {
    if (xs.filter((x) => Math.abs(x - Math.min(...xs)) < 1e-9).length !== 1) throw new Error(`hyo-r4-12: ${name} の最小が並んでいる`)
    return argmin(xs)
  }
  const [P, Q, R, S] = [0, 1, 2, 3]

  { // hg-hyo-165: 冷蔵庫Rの1Lあたりの価格
    v.num('hg-hyo-165', pricePerL[R])
  }
  { // hg-hyo-166: 冷蔵庫Sの10年間の費用の1Lあたり
    v.num('hg-hyo-166', cost10PerL[S])
  }
  { // hg-hyo-167: ア・イ・ウ
    v.text('hg-hyo-167', comboLabel([
      onlyMin(pricePerL, '1Lあたりの価格') === P,
      onlyMin(elec, '電気代') === P,
      elec[S] - elec[Q] > 2500,
    ]))
  }
  { // hg-hyo-168: ア・イ・ウ
    v.text('hg-hyo-168', comboLabel([
      onlyMin(cost10PerL, '10年間の費用の1Lあたり') === P,
      onlyMin(cost10, '10年間の費用') === P,
      price[R] * 0.9 + elec[R] * 10 > cost10[Q],
    ]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r5-01: シェアサイクルの料金プラン（円）。延長は30分を超えた分を15分ごとに切り上げて数える
  checkTable('hg-hyo-169', [
    ['1回プラン', 'なし', 150, 100],
    ['1日プラン', 1200, 0, 0],
    ['月額プラン', 2000, 0, 80],
  ])
  mustInclude('hg-hyo-169', '15分に満たない端数も15分として数える', '利用の回数にかかわらず1回だけ払う', '何回、何分利用しても')
  type Plan = 'once' | 'day' | 'month'
  const base: Record<Plan, number> = { once: 0, day: 1200, month: 2000 }
  const ride: Record<Plan, number> = { once: 150, day: 0, month: 0 }
  const ext: Record<Plan, number> = { once: 100, day: 0, month: 80 }
  const units = (min: number) => Math.max(0, Math.ceil((min - 30) / 15))
  /** 1回の利用の料金（基本料金を除く） */
  const fee = (p: Plan, min: number) => ride[p] + ext[p] * units(min)

  { // hg-hyo-169: 1回プランで50分
    v.num('hg-hyo-169', fee('once', 50))
  }
  { // hg-hyo-170: 1回プランで25分・45分・70分の3回
    v.num('hg-hyo-170', sum([25, 45, 70].map((m) => fee('once', m))))
  }
  { // hg-hyo-171: 1回40分の利用だけのとき、月額プランのほうが安くなる最小の回数
    let n = 1
    while (!(base.month + n * fee('month', 40) < n * fee('once', 40))) n++
    v.num('hg-hyo-171', n)
  }
  { // hg-hyo-172: ア・イ・ウ
    mustInclude('hg-hyo-172', '1回に60分利用', '1回に30分利用した料金の2倍より高い', '1回45分の利用を5回', '1回20分の利用を15回')
    v.text('hg-hyo-172', comboLabel([
      fee('once', 60) > 2 * fee('once', 30),
      base.day < 5 * fee('once', 45),
      base.month + 15 * fee('month', 20) < 15 * fee('once', 20),
    ]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r5-02: 倉庫の4商品の在庫（箱）。空欄 ア=商品Aの月末の在庫数、イ=商品Bの入庫数
  const names = ['商品A', '商品B', '商品C', '商品D']
  const open = [400, 250, 600, 150]
  const given = {
    inn: [300, 'イ', 200, 450] as (number | string)[],
    out: [380, 330, 320, 300],
    close: ['ア', 160, 480, 300] as (number | string)[],
  }
  checkTable('hg-hyo-173', names.map((n, i) => [n, open[i], given.inn[i], given.out[i], given.close[i]]))
  mustInclude('hg-hyo-173', '「月初の在庫数 ＋ 入庫数 − 出庫数」')
  // 空欄を「月末 = 月初 + 入庫 − 出庫」から埋める
  const inn = given.inn.map((x, i) => (typeof x === 'number' ? x : (given.close[i] as number) - open[i] + given.out[i]))
  const close = given.close.map((x, i) => (typeof x === 'number' ? x : open[i] + inn[i] - given.out[i]))
  names.forEach((n, i) => {
    if (open[i] + inn[i] - given.out[i] !== close[i]) throw new Error(`hyo-r5-02: ${n} の在庫の式が合わない`)
  })
  const out = given.out
  const [A, B] = [0, 1]

  { // hg-hyo-173: 商品Aの月末の在庫数の、月初に対する減少率
    v.num('hg-hyo-173', ((open[A] - close[A]) / open[A]) * 100)
  }
  { // hg-hyo-174: 出庫率 = 出庫数 ÷ (月初 + 入庫) が最大の商品
    const rate = names.map((_, i) => out[i] / (open[i] + inn[i]))
    if (rate.filter((r) => r === Math.max(...rate)).length !== 1) throw new Error('hg-hyo-174: 最大が並んでいる')
    v.text('hg-hyo-174', names[argmax(rate)])
  }
  { // hg-hyo-175: 4商品合計の在庫の増減率
    const r = ((sum(close) - sum(open)) * 100) / sum(open)
    v.text('hg-hyo-175', `${Math.abs(r)}%${r < 0 ? '減った' : '増えた'}`)
  }
  { // hg-hyo-176: 翌月の商品Bの入庫数
    const open2 = close[B]
    const out2 = (out[B] * 12) / 10
    const close2 = out2 / 2
    const inn2 = close2 + out2 - open2
    if (open2 + inn2 - out2 !== close2) throw new Error('hg-hyo-176: 式が合わない')
    v.num('hg-hyo-176', inn2)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r5-03: 休日の過ごし方（複数回答）。1行目は回答者数、2行目からは選んだ人の割合（%）
  const n = [200, 300, 500] // 20代・40代・60代
  const items = ['買い物', '動画・テレビを見る', '運動・スポーツ', '旅行・外出']
  const pct = [
    [60, 45, 26],
    [80, 62, 48],
    [30, 22, 36],
    [45, 30, 24],
  ]
  checkTable('hg-hyo-177', [['回答者数（人）', ...n], ...items.map((it, i) => [it, ...pct[i]])])
  mustInclude('hg-hyo-177', 'あてはまる項目をいくつでも選べる（複数回答）')
  const cnt = pct.map((r) => r.map((p, j) => (n[j] * p) / 100))
  const [SHOP, VIDEO, SPORT, TRAVEL] = [0, 1, 2, 3]
  const [Y20, Y40, Y60] = [0, 1, 2]

  { // hg-hyo-177: 40代で「運動・スポーツ」を選ばなかった人
    v.num('hg-hyo-177', (n[Y40] * (100 - pct[SPORT][Y40])) / 100)
  }
  { // hg-hyo-178: 「旅行・外出」を選んだ人のうち60代の割合
    v.num('hg-hyo-178', (cnt[TRAVEL][Y60] / sum(cnt[TRAVEL])) * 100)
  }
  { // hg-hyo-179: 「運動・スポーツ」60代 ÷ 20代
    v.num('hg-hyo-179', cnt[SPORT][Y60] / cnt[SPORT][Y20])
  }
  { // hg-hyo-180: 確実にいえるもの（重なりが表から決まらない記述は「確実にはいえない」= false）
    // 2つの項目を選んだ割合 a・b から: 少なくとも一方を選んだ割合は max(a, b) 以上 min(100, a + b) 以下、両方を選んだ割合は max(0, a + b − 100) 以上
    const everyoneEither = (a: number, b: number) => Math.max(a, b) >= 100 // 全員がどちらかを選んだと確実にいえるか
    const someoneBoth = (a: number, b: number) => a + b - 100 > 0 // 両方を選んだ人がいると確実にいえるか
    const onlyMax = (xs: number[]) => {
      if (xs.filter((x) => x === Math.max(...xs)).length !== 1) throw new Error('hg-hyo-180: 最大が並んでいる')
      return argmax(xs)
    }
    judge('hg-hyo-180', {
      '「運動・スポーツ」を選んだ人数は、40代のほうが20代より多い。': cnt[SPORT][Y40] > cnt[SPORT][Y20],
      '3つの年代を合わせた回答者のうち、「動画・テレビを見る」を選んだ人の割合は60%以上である。': sum(cnt[VIDEO]) / sum(n) >= 0.6,
      '20代の回答者は全員、「買い物」と「旅行・外出」の少なくとも一方を選んでいる。': everyoneEither(pct[SHOP][Y20], pct[TRAVEL][Y20]),
      '60代の回答者の中に、「運動・スポーツ」と「旅行・外出」の両方を選んだ人がいる。': someoneBoth(pct[SPORT][Y60], pct[TRAVEL][Y60]),
      '「買い物」を選んだ人数が最も多い年代は、20代である。': onlyMax(cnt[SHOP]) === Y20,
    })
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r5-04: 5社の売上高の指数（それぞれの年度のA社 = 100）。A社の売上高は2024年度800億円・2025年度900億円
  const names = ['A社', 'B社', 'C社', 'D社', 'E社']
  const i24 = [100, 150, 75, 45, 30]
  const i25 = [100, 140, 88, 56, 32]
  checkTable('hg-hyo-181', names.map((n, i) => [n, i24[i], i25[i]]))
  mustInclude('hg-hyo-181', 'それぞれの年度のA社の売上高を100とした指数', '2024年度が800億円、2025年度が900億円')
  const baseA = [800, 900]
  const s24 = i24.map((x) => (baseA[0] * x) / 100)
  const s25 = i25.map((x) => (baseA[1] * x) / 100)
  const growth = names.map((_, i) => ((s25[i] - s24[i]) * 100) / s24[i]) // %
  const [B, C] = [1, 2]

  { // hg-hyo-181: 2025年度のC社の売上高
    v.num('hg-hyo-181', s25[C])
  }
  { // hg-hyo-182: B社の売上高の増減
    const r = growth[B]
    v.text('hg-hyo-182', `${Math.abs(r)}%${r < 0 ? '減った' : '増えた'}`)
  }
  { // hg-hyo-183: 増加率が最大の会社
    if (growth.filter((g) => g === Math.max(...growth)).length !== 1) throw new Error('hg-hyo-183: 最大が並んでいる')
    v.text('hg-hyo-183', names[argmax(growth)])
  }
  { // hg-hyo-184: 5社合計の売上高の増加率
    v.num('hg-hyo-184', ((sum(s25) - sum(s24)) * 100) / sum(s24))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r5-05: 専門学校の卒業生の進路（人）。就職率 = 就職者 ÷ 就職希望者
  const depts = ['情報処理科', '建築科', '調理科', '医療事務科']
  const grad = [240, 80, 60, 120]
  const hope = [200, 50, 50, 100]
  const job = [170, 48, 47, 95]
  const adv = [24, 20, 3, 6]
  checkTable('hg-hyo-185', depts.map((d, i) => [d, grad[i], hope[i], job[i], adv[i]]))
  mustInclude('hg-hyo-185', '就職率は、就職希望者に占める就職者の割合', '進学者は就職を希望しなかった卒業生のうち')
  depts.forEach((d, i) => {
    if (!(job[i] <= hope[i] && adv[i] <= grad[i] - hope[i])) throw new Error(`hyo-r5-05: ${d} の人数が矛盾している`)
  })
  const [INFO, ARCH, COOK, MED] = [0, 1, 2, 3]
  const onlyMax = (xs: number[], name: string) => {
    if (xs.filter((x) => x === Math.max(...xs)).length !== 1) throw new Error(`hyo-r5-05: ${name} の最大が並んでいる`)
    return argmax(xs)
  }

  { // hg-hyo-185: 建築科の卒業生に占める進学者の割合
    v.num('hg-hyo-185', (adv[ARCH] / grad[ARCH]) * 100)
  }
  { // hg-hyo-186: 就職が決まらなかった人数 情報処理科 ÷ 医療事務科
    v.num('hg-hyo-186', (hope[INFO] - job[INFO]) / (hope[MED] - job[MED]))
  }
  { // hg-hyo-187: 4学科を合わせた就職率
    v.num('hg-hyo-187', (sum(job) / sum(hope)) * 100)
  }
  { // hg-hyo-188: ア・イ・ウ
    mustInclude('hg-hyo-188', '就職を希望しなかった卒業生のうち、進学者は半数に満たない')
    const rate = depts.map((_, i) => job[i] / hope[i])
    const jobOfGrad = depts.map((_, i) => job[i] / grad[i])
    v.text('hg-hyo-188', comboLabel([
      onlyMax(rate, '就職率') === ARCH,
      onlyMax(jobOfGrad, '卒業生に占める就職者の割合') === COOK,
      // ウ: 就職を希望しなかった卒業生（卒業生 − 就職希望者）のうち、進学者は半数に満たない
      sum(adv) / sum(grad.map((g, i) => g - hope[i])) < 0.5,
    ]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r5-06: 通販サイトの月別の注文件数・注文1件あたりの平均購入額（円）。4月・6月は30日、5月・7月は31日
  const months = ['4月', '5月', '6月', '7月']
  const orders = [6000, 6820, 7200, 9300]
  const avg = [4500, 4000, 5000, 4800]
  checkTable('hg-hyo-189', months.map((m, i) => [m, orders[i], avg[i]]))
  mustInclude('hg-hyo-189', '4月と6月は30日間、5月と7月は31日間', '「注文件数 × 注文1件あたりの平均購入額」')
  const days = [30, 31, 30, 31]
  const sales = orders.map((o, i) => o * avg[i]) // 円
  const [APR, , JUN, JUL] = [0, 1, 2, 3]

  { // hg-hyo-189: 4月の売上高（万円）
    v.num('hg-hyo-189', sales[APR] / 10000)
  }
  { // hg-hyo-190: 7月の1日あたりの売上高（万円）
    v.num('hg-hyo-190', sales[JUL] / days[JUL] / 10000)
  }
  { // hg-hyo-191: 6月から7月への売上高の増加率
    v.num('hg-hyo-191', ((sales[JUL] - sales[JUN]) * 100) / sales[JUN])
  }
  { // hg-hyo-192: 8月の平均購入額（件数20%減・売上高4%減）
    const orders8 = (orders[JUL] * 80) / 100
    const sales8 = (sales[JUL] * 96) / 100
    v.num('hg-hyo-192', sales8 / orders8)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r5-07: 鉄道の運賃。表1 = A駅からの営業キロ（km）、表2 = 大人の運賃（円）。子どもは半額で10円未満切り上げ
  const stations = ['A駅', 'B駅', 'C駅', 'D駅', 'E駅', 'F駅']
  const km10 = [0, 28, 51, 98, 140, 225] // 0.1km 単位（小数の誤差を避ける）
  const bands = [ // [上限（0.1km 単位、その距離を含む）, 運賃]
    [30, 150],
    [70, 210],
    [120, 290],
    [180, 370],
    [250, 450],
  ]
  checkTables('hg-hyo-193', [
    stations.map((s, i) => [s, (km10[i] / 10).toFixed(1)]),
    [['3kmまで', 150], ['3kmを超え7kmまで', 210], ['7kmを超え12kmまで', 290], ['12kmを超え18kmまで', 370], ['18kmを超え25kmまで', 450]],
  ])
  mustInclude('hg-hyo-193', '2つの駅のA駅からの営業キロの差', '半額とし、10円未満の端数は切り上げる', 'その距離ちょうどを含む')
  const st = (name: string) => stations.indexOf(name)
  const dist = (a: string, b: string) => Math.abs(km10[st(b)] - km10[st(a)])
  const adult = (a: string, b: string) => {
    const d = dist(a, b)
    const band = bands.find(([up]) => d <= up)
    if (!band) throw new Error(`hyo-r5-07: ${a}〜${b} が表2の範囲外`)
    return band[1]
  }
  const child = (a: string, b: string) => Math.ceil(adult(a, b) / 2 / 10) * 10

  { // hg-hyo-193: C駅→E駅の大人の運賃
    v.num('hg-hyo-193', adult('C駅', 'E駅'))
  }
  { // hg-hyo-194: A駅→F駅の大人の運賃の1kmあたり
    v.num('hg-hyo-194', adult('A駅', 'F駅') / (dist('A駅', 'F駅') / 10))
  }
  { // hg-hyo-195: 大人2人・子ども3人で B駅→F駅
    v.num('hg-hyo-195', adult('B駅', 'F駅') * 2 + child('B駅', 'F駅') * 3)
  }
  { // hg-hyo-196: 確実にいえるもの
    judge('hg-hyo-196', {
      'A駅からD駅までの大人の運賃は、B駅からE駅までの大人の運賃と同じである。': adult('A駅', 'D駅') === adult('B駅', 'E駅'),
      'B駅からD駅までの大人の運賃は290円である。': adult('B駅', 'D駅') === 290,
      'A駅からE駅まで乗車するより、途中のC駅でいったん改札を出て、A駅からC駅、C駅からE駅と2回に分けて乗車したほうが、大人の運賃の合計は安い。':
        adult('A駅', 'C駅') + adult('C駅', 'E駅') < adult('A駅', 'E駅'),
      'D駅からF駅までの大人の運賃は、D駅からE駅までの大人の運賃の2倍より高い。': adult('D駅', 'F駅') > 2 * adult('D駅', 'E駅'),
      'C駅からF駅までの子どもの運賃は180円である。': child('C駅', 'F駅') === 180,
    })
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r5-08: Y国の電源別の発電量（億kWh）。再生可能エネルギー = 水力・太陽光・風力
  const src = ['火力', '原子力', '水力', '太陽光', '風力']
  const y15 = [5500, 1300, 800, 300, 100]
  const y25 = [6000, 1000, 900, 1200, 900]
  checkTable('hg-hyo-197', [...src.map((s, i) => [s, y15[i], y25[i]]), ['合計', sum(y15), sum(y25)]])
  mustInclude('hg-hyo-197', '水力・太陽光・風力をまとめて再生可能エネルギー')
  const [FIRE, NUKE, , SUN] = [0, 1, 2, 3]
  const RE = [2, 3, 4]
  const re15 = sum(RE.map((i) => y15[i]))
  const re25 = sum(RE.map((i) => y25[i]))

  { // hg-hyo-197: 2025年の合計に占める太陽光の割合
    v.num('hg-hyo-197', (y25[SUN] * 100) / sum(y25))
  }
  { // hg-hyo-198: 再生可能エネルギーの合計の増加率
    v.num('hg-hyo-198', ((re25 - re15) * 100) / re15)
  }
  { // hg-hyo-199: 太陽光の割合 2025年 ÷ 2015年
    v.num('hg-hyo-199', (y25[SUN] / sum(y25)) / (y15[SUN] / sum(y15)))
  }
  { // hg-hyo-200: ア・イ・ウ
    mustInclude('hg-hyo-200', '発電量の増加率が最も大きいのは、太陽光', '20%以上減った')
    const rate = src.map((_, i) => (y25[i] - y15[i]) / y15[i])
    if (rate.filter((x) => x === Math.max(...rate)).length !== 1) throw new Error('hg-hyo-200: 増加率の最大が並んでいる')
    v.text('hg-hyo-200', comboLabel([
      argmax(rate) === SUN,
      y25[FIRE] / sum(y25) > y15[FIRE] / sum(y15),
      (y15[NUKE] - y25[NUKE]) / y15[NUKE] >= 0.2,
    ]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r5-09: 4つの研修の満足度（5段階）の人数
  const names = ['表計算ソフト研修', 'ビジネスマナー研修', 'プレゼンテーション研修', '安全衛生研修']
  const cnt = [ // 評価5, 4, 3, 2, 1
    [12, 5, 5, 2, 1],
    [8, 20, 9, 2, 1],
    [4, 8, 5, 2, 1],
    [8, 32, 7, 3, 0],
  ]
  const n = cnt.map((r) => sum(r))
  checkTable('hg-hyo-201', names.map((x, i) => [x, ...cnt[i], n[i]]))
  mustInclude('hg-hyo-201', '答えた段階の数字をそのまま点数として求める', '1つだけ答えてもらった')
  const points = cnt.map((r) => r[0] * 5 + r[1] * 4 + r[2] * 3 + r[3] * 2 + r[4] * 1)
  const avg = points.map((p, i) => p / n[i])
  const onlyArg = (xs: number[], f: 'max' | 'min', name: string) => {
    const t = f === 'max' ? Math.max(...xs) : Math.min(...xs)
    if (xs.filter((x) => Math.abs(x - t) < 1e-9).length !== 1) throw new Error(`hyo-r5-09: ${name} が並んでいる`)
    return xs.findIndex((x) => Math.abs(x - t) < 1e-9)
  }
  const [SHEET, MANNER, PRES, SAFE] = [0, 1, 2, 3]

  { // hg-hyo-201: ビジネスマナー研修の評価4以上の割合
    v.num('hg-hyo-201', ((cnt[MANNER][0] + cnt[MANNER][1]) * 100) / n[MANNER])
  }
  { // hg-hyo-202: プレゼンテーション研修の満足度の平均
    v.num('hg-hyo-202', avg[PRES])
  }
  { // hg-hyo-203: 満足度の平均が最も高い研修
    v.text('hg-hyo-203', names[onlyArg(avg, 'max', '平均の最大')])
  }
  { // hg-hyo-204: 確実にいえるもの
    const five = cnt.map((r) => r[0])
    const third = cnt.map((r) => r[2])
    const low = cnt.map((r) => r[3] + r[4])
    judge('hg-hyo-204', {
      '4つの研修を合わせると、評価5と答えた人は受講者全体の4分の1以上である。': sum(five) * 4 >= sum(n),
      '安全衛生研修の満足度の平均は、ビジネスマナー研修の満足度の平均より0.2点以上高い。': avg[SAFE] - avg[MANNER] >= 0.2 - 1e-9,
      '評価3と答えた人数が最も多い研修は、満足度の平均が最も低い研修でもある。':
        onlyArg(third, 'max', '評価3の人数') === onlyArg(avg, 'min', '平均の最小'),
      '評価5と答えた人の割合が最も高い研修は、ビジネスマナー研修である。': onlyArg(five.map((x, i) => x / n[i]), 'max', '評価5の割合') === MANNER,
      '評価2以下（評価2または評価1）と答えた人の割合が最も高い研修は、プレゼンテーション研修である。':
        onlyArg(low.map((x, i) => x / n[i]), 'max', '評価2以下の割合') === PRES,
    })
    void SHEET
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r5-10: 4都市の8月の降水量（mm）・降水量の平年比（平年値 = 100）・日照時間（時間）。8月は31日
  const cities = ['P市', 'Q市', 'R市', 'S市']
  const rain = [150, 180, 96, 168]
  const ratio = [75, 120, 60, 140]
  const sun = [155, 186, 248, 217]
  checkTable('hg-hyo-205', cities.map((c, i) => [c, rain[i], ratio[i], sun[i]]))
  mustInclude('hg-hyo-205', '平年値（過去30年間の平均）を100としたときの', '8月は31日間')
  const days = 31
  const normal = rain.map((r, i) => (r * 100) / ratio[i])
  const [P, , R, S] = [0, 1, 2, 3]

  { // hg-hyo-205: S市の1日あたりの日照時間
    v.num('hg-hyo-205', sun[S] / days)
  }
  { // hg-hyo-206: R市の平年値
    v.num('hg-hyo-206', normal[R])
  }
  { // hg-hyo-207: 平年値が最大の都市
    if (normal.filter((x) => x === Math.max(...normal)).length !== 1) throw new Error('hg-hyo-207: 最大が並んでいる')
    v.text('hg-hyo-207', cities[argmax(normal)])
    void P
  }
  { // hg-hyo-208: 降水量の合計 ÷ 平年値の合計（約%）
    approx('hg-hyo-208', (sum(rain) / sum(normal)) * 100, 3)
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r5-11: 4つの小学校の児童数・学級数・教員数・児童1人あたりの蔵書数（冊）
  const schools = ['東小学校', '西小学校', '南小学校', '北小学校']
  const kids = [600, 420, 160, 720]
  const classes = [20, 12, 8, 24]
  const teachers = [30, 20, 12, 36]
  const perKid = [16, 12.5, 15, 20]
  checkTable('hg-hyo-209', schools.map((s, i) => [s, kids[i], classes[i], teachers[i], perKid[i]]))
  const books = kids.map((k, i) => k * perKid[i])
  const onlyArg = (xs: number[], f: 'max' | 'min', name: string) => {
    const t = f === 'max' ? Math.max(...xs) : Math.min(...xs)
    if (xs.filter((x) => x === t).length !== 1) throw new Error(`hyo-r5-11: ${name} が並んでいる`)
    return xs.indexOf(t)
  }
  const [, WEST, SOUTH, NORTH] = [0, 1, 2, 3]

  { // hg-hyo-209: 北小学校の教員1人あたりの児童数
    v.num('hg-hyo-209', kids[NORTH] / teachers[NORTH])
  }
  { // hg-hyo-210: 4校の蔵書数の合計
    v.num('hg-hyo-210', sum(books))
  }
  { // hg-hyo-211: 蔵書数 北 ÷ 南
    v.num('hg-hyo-211', books[NORTH] / books[SOUTH])
  }
  { // hg-hyo-212: ア・イ・ウ
    v.text('hg-hyo-212', comboLabel([
      onlyArg(kids.map((k, i) => k / classes[i]), 'max', '1学級あたりの児童数の最大') === WEST,
      onlyArg(books, 'min', '蔵書数の最小') === WEST,
      sum(books) / sum(kids) > sum(perKid) / perKid.length,
    ]))
  }
}

// ---------------------------------------------------------------------------
{ // hyo-r5-12: 衣料品店の2025年4〜7月の客数・客単価（円）・売上高の前年同月比（2024年の同じ月 = 100）
  const months = ['4月', '5月', '6月', '7月']
  const guests = [2500, 2000, 2400, 3000]
  const unit = [4800, 5000, 4500, 6000]
  const yoy = [150, 80, 90, 125]
  checkTable('hg-hyo-213', months.map((m, i) => [m, guests[i], unit[i], yoy[i]]))
  mustInclude('hg-hyo-213', '2024年の同じ月の売上高を100としたときの', '「客数 × 客単価」')
  const s25 = guests.map((g, i) => g * unit[i]) // 円
  const s24 = s25.map((s, i) => (s * 100) / yoy[i])
  const [, MAY, JUN, JUL] = [0, 1, 2, 3]

  { // hg-hyo-213: 2025年6月の売上高（万円）
    v.num('hg-hyo-213', s25[JUN] / 10000)
  }
  { // hg-hyo-214: 2024年5月の売上高（万円）
    v.num('hg-hyo-214', s24[MAY] / 10000)
  }
  { // hg-hyo-215: 2024年7月の客単価（客数は2025年7月より500人少ない）
    v.num('hg-hyo-215', s24[JUL] / (guests[JUL] - 500))
  }
  { // hg-hyo-216: 確実にいえるもの
    const fell = months.filter((_, i) => i > 0 && s25[i] < s25[i - 1])
    const onlyMax = (xs: number[], name: string) => {
      if (xs.filter((x) => x === Math.max(...xs)).length !== 1) throw new Error(`hg-hyo-216: ${name} の最大が並んでいる`)
      return argmax(xs)
    }
    judge('hg-hyo-216', {
      '2024年6月の売上高は、2024年5月の売上高より少ない。': s24[JUN] < s24[MAY],
      '2025年の4か月のうち、売上高が前の月より減ったのは、前年同月比が100を下回った5月と6月である。':
        JSON.stringify(fell) === JSON.stringify(['5月', '6月']),
      '2024年の4か月のうち、売上高が最も多いのは5月である。': onlyMax(s24, '2024年の売上高') === MAY,
      '客数が最も多い月は、売上高の前年同月比も最も高い。': onlyMax(guests, '客数') === onlyMax(yoy, '前年同月比'),
      '2024年4月から7月までの売上高の合計は、2025年の同じ4か月の売上高の合計より多い。': sum(s24) > sum(s25),
    })
  }
}

v.done()
