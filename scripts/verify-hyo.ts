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

v.done()
