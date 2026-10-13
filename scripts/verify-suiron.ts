/**
 * 推論（hg-suiron）の検算。
 * 各問題の条件を満たすパターンを permutations / product / 範囲のループで総当たりし、
 *   全解で真 → 正しい／全解で偽 → 誤り／それ以外 → どちらともいえない
 * と判定してから、その判定結果に対応する選択肢を導いて照合する（答えの選択肢を直書きしない）。
 */
import { verify, permutations, product } from './verify-lib.ts'

const v = verify('higengo', 'suiron')

type Judge = '正しい' | '誤り' | 'どちらともいえない'

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)

/** 全解で真 → 正しい、全解で偽 → 誤り、それ以外 → どちらともいえない */
function judge<T>(sols: T[], pred: (s: T) => boolean): Judge {
  if (sols.length === 0) throw new Error('条件を満たす解が1つもない')
  const n = sols.filter(pred).length
  if (n === sols.length) return '正しい'
  if (n === 0) return '誤り'
  return 'どちらともいえない'
}

/** ア・イの判定から「アは正しいが、イはどちらともいえない」などの選択肢の文言を作る */
function grid(a: Judge, b: Judge): string {
  if (a === b) return `アもイも${a}`
  const head = a === '正しい' ? 'アは正しいが' : a === '誤り' ? 'アは誤りだが' : 'アはどちらともいえないが'
  return `${head}、イは${b}`
}

/** 「前提が正しければ結論は必ず…」型の推論が正しいか（前提を満たすすべての場合で結論が成り立つか） */
function implies<T>(domain: T[], premise: (x: T) => boolean, conclusion: (x: T) => boolean): boolean {
  const xs = domain.filter(premise)
  if (xs.length === 0) throw new Error('前提を満たす場合が1つもない')
  return xs.every(conclusion)
}

/** ア・イ・ウのうち正しい推論の組から選択肢の文言を作る */
function which(flags: [boolean, boolean, boolean]): string {
  const sel = ['ア', 'イ', 'ウ'].filter((_, i) => flags[i])
  if (sel.length === 0) return 'ア、イ、ウのいずれも正しくない'
  if (sel.length === 1) return `${sel[0]}だけ`
  if (sel.length === 2) return `${sel[0]}と${sel[1]}の両方`
  return 'アとイとウのすべて'
}

/** 検算側で判定式を用意した選択肢が、問題の選択肢と過不足なく一致するか */
function sameChoices(id: string, labels: string[]): boolean {
  const cs = v.get(id).choices.map((c) => c.trim())
  return cs.length === labels.length && labels.every((l) => cs.includes(l))
}

/** 「確実にいえるのはどれか」: 選択肢ごとの判定式を与え、全解で真になる選択肢を正答とする */
function certain<T>(id: string, sols: T[], opts: Record<string, (s: T) => boolean>) {
  const labels = Object.keys(opts)
  if (!sameChoices(id, labels)) return v.match(id, () => false, '検算の選択肢が問題の選択肢と一致しない')
  const ok = labels.filter((k) => judge(sols, opts[k]) === '正しい')
  v.match(id, (c) => ok.includes(c.trim()), `確実にいえる: ${ok.join(' / ') || 'なし'}`)
}

/** 全解で値が1つに決まるとき、その値で選択肢を照合する */
function unique<T>(id: string, sols: T[], f: (s: T) => string) {
  const vals = [...new Set(sols.map(f))]
  if (vals.length !== 1) return v.match(id, () => false, `値が1つに決まらない: ${vals.join(' / ')}`)
  v.text(id, vals[0])
}

const at = (order: string[], x: string) => order.indexOf(x) // 0 始まりの位置

{ // hg-suiron-001: 到着順（S→P→R、QはRのすぐ後、Tは最後ではない）
  const sols = permutations(['P', 'Q', 'R', 'S', 'T']).filter((o) =>
    at(o, 'S') < at(o, 'P') && at(o, 'P') < at(o, 'R') && at(o, 'Q') === at(o, 'R') + 1 && at(o, 'T') !== 4)
  v.text('hg-suiron-001', grid(
    judge(sols, (o) => at(o, 'Q') === 4),
    judge(sols, (o) => at(o, 'T') < at(o, 'P')),
  ))
}

{ // hg-suiron-002: 横一列5席（o[i] は i+1 番の席の人）
  const sols = permutations(['A', 'B', 'C', 'D', 'E']).filter((o) => {
    const seat = (x: string) => at(o, x) + 1
    return seat('C') === 3 && seat('E') === 5 && Math.abs(seat('B') - seat('D')) === 1 && seat('A') > seat('B')
  })
  v.text('hg-suiron-002', grid(
    judge(sols, (o) => at(o, 'B') + 1 === 1),
    judge(sols, (o) => Math.abs(at(o, 'A') - at(o, 'E')) === 1),
  ))
}

{ // hg-suiron-003: 赤・白・青の玉 合計8個
  const sols = product([range(0, 8), range(0, 8), range(0, 8)]).filter(([r, w, b]) =>
    r + w + b === 8 && r >= 1 && w >= 1 && b >= 1 && w > r && b > w)
  v.text('hg-suiron-003', grid(
    judge(sols, ([r]) => r === 1),
    judge(sols, ([r, w, b]) => r + w > b),
  ))
}

{ // hg-suiron-004: 来客数の発言
  const domain = range(0, 1000)
  const X = (n: number) => n > 50
  const Y = (n: number) => n === 60
  const Z = (n: number) => n >= 55 && n <= 70
  v.text('hg-suiron-004', which([implies(domain, X, Z), implies(domain, Y, X), implies(domain, Z, X)]))
}

{ // hg-suiron-005: 身長（o は背の高い順）
  const sols = permutations(['A', 'B', 'C', 'D', 'E']).filter((o) => {
    const taller = (x: string, y: string) => at(o, x) < at(o, y)
    return taller('A', 'B') && taller('A', 'C') && taller('D', 'C') && taller('E', 'D')
  })
  certain('hg-suiron-005', sols, {
    '最も背が高いのはEである': (o) => o[0] === 'E',
    '最も背が低いのはCである': (o) => o[4] === 'C',
    'EはCより背が高い': (o) => at(o, 'E') < at(o, 'C'),
    'AはDより背が高い': (o) => at(o, 'A') < at(o, 'D'),
    'Bは背の高いほうから3番目である': (o) => o[2] === 'B',
  })
}

{ // hg-suiron-006: 荷物の重さ（o は重い順）
  const sols = permutations(['P', 'Q', 'R', 'S']).filter((o) => {
    const heavier = (x: string, y: string) => at(o, x) < at(o, y)
    return heavier('P', 'Q') && heavier('Q', 'R') && heavier('S', 'R')
  })
  v.text('hg-suiron-006', grid(
    judge(sols, (o) => o[0] === 'P'),
    judge(sols, (o) => o[3] === 'S'),
  ))
}

{ // hg-suiron-007: 3階建ての寮（各階に西・東）
  const rooms = product<number | string>([[1, 2, 3], ['西', '東']]).map(([f, s]) => ({ floor: f as number, side: s as string }))
  const sols = permutations(['A', 'B', 'C', 'D', 'E', 'F']).filter((o) => {
    const r = (x: string) => rooms[at(o, x)]
    return r('A').floor === r('B').floor
      && r('D').floor === r('C').floor + 1 && r('D').side === r('C').side
      && r('E').floor === 3
      && r('F').side === '西'
  })
  v.text('hg-suiron-007', grid(
    judge(sols, (o) => rooms[at(o, 'D')].floor === 2),
    judge(sols, (o) => rooms[at(o, 'A')].side === '西'),
  ))
}

{ // hg-suiron-008: アメ合計10個、X＝Y＋2、Zは最も少ない
  const sols = product([range(0, 10), range(0, 10), range(0, 10)]).filter(([x, y, z]) =>
    x + y + z === 10 && x >= 1 && y >= 1 && z >= 1 && x === y + 2 && z < x && z < y)
  unique('hg-suiron-008', sols, ([, y]) => `${y}個`)
}

{ // hg-suiron-009: 5人の得点差（0〜100点の整数を総当たり。条件を満たさない枝は打ち切る）
  type S = Record<'P' | 'Q' | 'R' | 'S' | 'T', number>
  const sols: S[] = []
  const pts = range(0, 100)
  for (const P of pts) for (const Q of pts) {
    if (P - Q !== 6) continue
    for (const R of pts) {
      if (Q - R !== 2) continue
      for (const S of pts) {
        if (Math.abs(S - R) !== 5) continue
        for (const T of pts) {
          if (P - T !== 4) continue
          if (new Set([P, Q, R, S, T]).size !== 5) continue // 同点なし
          sols.push({ P, Q, R, S, T })
        }
      }
    }
  }
  const rank = (s: S, x: keyof S) => 1 + (Object.values(s) as number[]).filter((p) => p > s[x]).length
  v.text('hg-suiron-009', grid(
    judge(sols, (s) => rank(s, 'T') === 2),
    judge(sols, (s) => s.Q > s.S),
  ))
}

{ // hg-suiron-010: プリン100円・クッキー60円・アメ40円 合わせて10個で640円
  const sols = product([range(0, 10), range(0, 10), range(0, 10)]).filter(([a, b, c]) =>
    a + b + c === 10 && 100 * a + 60 * b + 40 * c === 640 && a >= 1 && b >= 1 && c >= 1)
  v.text('hg-suiron-010', grid(
    judge(sols, ([, , c]) => c === 3),
    judge(sols, ([, b]) => b === 3),
  ))
}

{ // hg-suiron-011: 40人クラスの男女の発言（m は男子の人数）
  const domain = range(0, 40)
  const X = (m: number) => m >= 20
  const Y = (m: number) => 40 - m > m
  const Z = (m: number) => 40 - m >= 25
  v.text('hg-suiron-011', which([
    implies(domain, X, (m) => !Y(m)),
    implies(domain, Y, Z),
    implies(domain, Z, (m) => !X(m)),
  ]))
}

// hg-suiron-012/013: 円卓6席（o[i] は席 i の人。席 0〜5 が円周上に並ぶ）
const circle = (() => {
  const seat = (o: string[], x: string) => at(o, x)
  const d = (o: string[], x: string, y: string) => (seat(o, x) - seat(o, y) + 6) % 6
  const adj = (o: string[], x: string, y: string) => d(o, x, y) === 1 || d(o, x, y) === 5
  const opp = (o: string[], x: string, y: string) => d(o, x, y) === 3
  const sols = permutations(['A', 'B', 'C', 'D', 'E', 'F']).filter((o) =>
    adj(o, 'A', 'B') && opp(o, 'C', 'A') && !adj(o, 'D', 'E') && adj(o, 'F', 'C'))
  return { sols, adj, opp }
})()

{ // hg-suiron-012
  const { sols, adj, opp } = circle
  v.text('hg-suiron-012', grid(
    judge(sols, (o) => adj(o, 'A', 'F')),
    judge(sols, (o) => opp(o, 'E', 'D')),
  ))
}

{ // hg-suiron-013: さらに D は B の隣 → E の両隣
  const { sols, adj } = circle
  const more = sols.filter((o) => adj(o, 'D', 'B'))
  unique('hg-suiron-013', more, (o) => {
    const e = at(o, 'E')
    return [o[(e + 1) % 6], o[(e + 5) % 6]].sort().join('と')
  })
}

{ // hg-suiron-014: 1〜9のカード3枚（合計15、P＞Q＞R、Rは偶数）
  const sols = product([range(1, 9), range(1, 9), range(1, 9)]).filter(([p, q, r]) =>
    new Set([p, q, r]).size === 3 && p + q + r === 15 && p > q && q > r && r % 2 === 0)
  certain('hg-suiron-014', sols, {
    'Rのカードは2である': ([, , r]) => r === 2,
    'Qのカードは4以上6以下である': ([, q]) => q >= 4 && q <= 6,
    'Pのカードは7以上である': ([p]) => p >= 7,
    'PとQのカードの差は2以上である': ([p, q]) => p - q >= 2,
    'Qのカードは5である': ([, q]) => q === 5,
  })
}

// hg-suiron-015/016: 5チームの総当たり戦（10試合の勝敗をすべて総当たり）
const league = (() => {
  const teams = ['P', 'Q', 'R', 'S', 'T']
  const games: [string, string][] = []
  for (let i = 0; i < teams.length; i++) for (let j = i + 1; j < teams.length; j++) games.push([teams[i], teams[j]])
  type L = { beat: (x: string, y: string) => boolean; wins: (x: string) => number }
  const all: L[] = product(games.map(() => [0, 1])).map((res) => {
    const winner = new Map<string, string>()
    games.forEach(([a, b], k) => winner.set(`${a}${b}`, res[k] === 0 ? a : b))
    const beat = (x: string, y: string) => (winner.get(`${x}${y}`) ?? winner.get(`${y}${x}`)) === x
    const wins = (x: string) => teams.filter((y) => y !== x && beat(x, y)).length
    return { beat, wins }
  })
  const sols = all.filter((l) =>
    new Set(teams.map(l.wins)).size === 5
    && l.wins('P') === 3 // 4試合なので3勝1敗
    && l.beat('Q', 'P')
    && l.beat('S', 'T'))
  return sols
})()

{ // hg-suiron-015
  v.text('hg-suiron-015', grid(
    judge(league, (l) => l.beat('R', 'Q')),
    judge(league, (l) => l.wins('T') > l.wins('S')),
  ))
}

{ // hg-suiron-016: さらに T は R に勝った → T の勝ち数
  unique('hg-suiron-016', league.filter((l) => l.beat('T', 'R')), (l) => `${l.wins('T')}勝`)
}

{ // hg-suiron-017: 10点満点・平均6点・A＝B＋2・Cが最も低い
  const sols = product([range(0, 10), range(0, 10), range(0, 10)]).filter(([a, b, c]) =>
    a + b + c === 6 * 3 && a === b + 2 && c < a && c < b)
  v.text('hg-suiron-017', grid(
    judge(sols, ([a]) => a >= 8),
    judge(sols, ([a, , c]) => a - c >= 4),
  ))
}

{ // hg-suiron-018: 5階建てのビル（o[i] は i+1 階の会社）
  const fl = (o: string[], x: string) => at(o, x) + 1
  const sols = permutations(['P', 'Q', 'R', 'S', 'T']).filter((o) =>
    fl(o, 'P') > fl(o, 'Q') && Math.abs(fl(o, 'R') - fl(o, 'S')) === 3 && fl(o, 'T') % 2 === 0)
  certain('hg-suiron-018', sols, {
    'Pは5階にある': (o) => fl(o, 'P') === 5,
    'Qは奇数の階にある': (o) => fl(o, 'Q') % 2 === 1,
    'Tは2階にある': (o) => fl(o, 'T') === 2,
    'QはPのすぐ下の階にある': (o) => fl(o, 'Q') === fl(o, 'P') - 1,
    'RはSより下の階にある': (o) => fl(o, 'R') < fl(o, 'S'),
  })
}

// hg-suiron-019/020: 6人の徒競走（o は上位から）
const race = permutations(['P', 'Q', 'R', 'S', 'T', 'U']).filter((o) => {
  const rk = (x: string) => at(o, x) + 1
  return rk('R') - rk('P') === 2 && rk('S') < rk('Q') && rk('T') === 3 && rk('U') > rk('P')
})
const rk = (o: string[], x: string) => at(o, x) + 1

{ // hg-suiron-019
  certain('hg-suiron-019', race, {
    'Sは1位だった': (o) => rk(o, 'S') === 1,
    'Pは2位だった': (o) => rk(o, 'P') === 2,
    'Uは5位だった': (o) => rk(o, 'U') === 5,
    'Qは4位以下だった': (o) => rk(o, 'Q') >= 4,
    'Rは4位だった': (o) => rk(o, 'R') === 4,
  })
}

{ // hg-suiron-020: 1つ加えるだけで順位が1通りに決まる情報
  const id = 'hg-suiron-020'
  const info: Record<string, (o: string[]) => boolean> = {
    'Pは2位だった': (o) => rk(o, 'P') === 2,
    'Uは5位だった': (o) => rk(o, 'U') === 5,
    'Sは1位だった': (o) => rk(o, 'S') === 1,
    'Qは5位だった': (o) => rk(o, 'Q') === 5,
    'Rは4位だった': (o) => rk(o, 'R') === 4,
  }
  if (!sameChoices(id, Object.keys(info))) v.match(id, () => false, '検算の選択肢が問題の選択肢と一致しない')
  else {
    const ok = Object.keys(info).filter((k) => race.filter(info[k]).length === 1)
    v.match(id, (c) => ok.includes(c.trim()), `1通りに決まる: ${ok.join(' / ') || 'なし'}`)
  }
}

{ // hg-suiron-021: 500・100・50・10円玉 合わせて16枚で1,720円、各1枚以上
  const n = range(1, 16)
  const sols = product([n, n, n, n]).filter(([a, b, c, d]) =>
    a + b + c + d === 16 && 500 * a + 100 * b + 50 * c + 10 * d === 1720)
  v.text('hg-suiron-021', grid(
    judge(sols, ([a]) => a >= 3),
    judge(sols, ([, b]) => b >= 2),
  ))
}

{ // hg-suiron-022: 1人だけうそをついている（o は上位から）
  const names = ['P', 'Q', 'R', 'S', 'T']
  const sols: { o: string[]; liar: string }[] = []
  for (const o of permutations(names)) {
    const r = (x: string) => at(o, x) + 1
    const said = [
      r('Q') > r('P'), // P「Qは私より下位だった」
      r('Q') === 2, // Q「私は2位だった」
      r('T') === r('R') + 1, // R「私はTのすぐ前でゴールした」
      r('S') === 4, // S「私は4位だった」
      r('S') < r('T'), // T「Sは私より上位だった」
    ]
    if (said.filter((t) => !t).length === 1) sols.push({ o, liar: names[said.indexOf(false)] })
  }
  certain('hg-suiron-022', sols, {
    'うそをついたのはRである': (s) => s.liar === 'R',
    'Sは3位だった': (s) => rk(s.o, 'S') === 3,
    'うそをついたのはQである': (s) => s.liar === 'Q',
    'RはSより上位だった': (s) => rk(s.o, 'R') < rk(s.o, 'S'),
    'Tは最下位だった': (s) => rk(s.o, 'T') === 5,
  })
}

{ // hg-suiron-023: 2けたの整数N（7で割ると3余る・偶数・各位の和が10以上）
  const sols = range(10, 99).filter((N) => N % 7 === 3 && N % 2 === 0 && Math.floor(N / 10) + (N % 10) >= 10)
  v.text('hg-suiron-023', grid(
    judge(sols, (N) => N % 3 === 0),
    judge(sols, (N) => N % 4 === 2),
  ))
}

{ // hg-suiron-024: りんご a 個・みかん b 個の発言（どちらも1個以上）
  const domain = product([range(1, 100), range(1, 100)])
  const X = ([a, b]: number[]) => a + b >= 30
  const Y = ([a, b]: number[]) => a > b
  const Z = ([a]: number[]) => a >= 16
  v.text('hg-suiron-024', which([
    implies(domain, X, (x) => Y(x) || Z(x)),
    implies(domain, Z, X),
    implies(domain, (x) => X(x) && Y(x), Z),
  ]))
}

// ===== 第2回の追加（hg-suiron-025〜048） =====

/** 情報の過不足: 「アだけ」「イだけ」「両方」で知りたい値が1つに決まるかを総当たりで調べ、選択肢の文言を作る */
function sufficiency<T>(domain: T[], a: (x: T) => boolean, b: (x: T) => boolean, target: (x: T) => string): string {
  const decided = (xs: T[]) => {
    if (xs.length === 0) throw new Error('情報を満たす場合が1つもない')
    return new Set(xs.map(target)).size === 1
  }
  const A = decided(domain.filter(a))
  const B = decided(domain.filter(b))
  const AB = decided(domain.filter((x) => a(x) && b(x)))
  if (A && B) return 'アだけでも、イだけでも分かる'
  if (A) return 'アだけで分かるが、イだけでは分からない'
  if (B) return 'イだけで分かるが、アだけでは分からない'
  if (AB) return 'アとイの両方で分かるが、片方だけでは分からない'
  return 'アとイの両方があっても分からない'
}

/** 「1つ加わるだけで1通りに決まる情報」: 各情報で残る解がちょうど1つになるものを正答とする */
function decisive<T>(id: string, sols: T[], info: Record<string, (s: T) => boolean>) {
  if (!sameChoices(id, Object.keys(info))) return v.match(id, () => false, '検算の選択肢が問題の選択肢と一致しない')
  const ok = Object.keys(info).filter((k) => sols.filter(info[k]).length === 1)
  v.match(id, (c) => ok.includes(c.trim()), `1通りに決まる: ${ok.join(' / ') || 'なし'}`)
}

{ // hg-suiron-025: ボウリング2ゲームの順位（g1[x]・g2[x] は各ゲームの順位）
  const names = ['P', 'Q', 'R', 'S']
  type G = Record<string, number>
  const toRank = (o: string[]): G => Object.fromEntries(o.map((x, i) => [x, i + 1]))
  const sols: { g1: G; g2: G }[] = []
  for (const o1 of permutations(names)) for (const o2 of permutations(names)) {
    const g1 = toRank(o1)
    const g2 = toRank(o2)
    if (g1.P !== 1 || g2.P !== g1.P + 2) continue // Pは1ゲーム目1位、2ゲーム目に2つ下げた
    if (names.filter((x) => g1[x] === g2[x]).length !== 1) continue // 順位が変わらなかったのは1人だけ
    if (!(g2.S < g1.S)) continue // Sは順位を上げた
    if (!(g1.Q < g1.S)) continue // 1ゲーム目はQがSより上位
    sols.push({ g1, g2 })
  }
  certain('hg-suiron-025', sols, {
    '2ゲーム目に1位だったのはSである': (s) => s.g2.S === 1,
    'Qは1ゲーム目に2位だった': (s) => s.g1.Q === 2,
    '1ゲーム目と2ゲーム目で順位が変わらなかったのはRである': (s) => s.g1.R === s.g2.R,
    'Rは、2ゲーム目の順位が1ゲーム目より上がらなかった': (s) => !(s.g2.R < s.g1.R),
    'Sは1ゲーム目に4位だった': (s) => s.g1.S === 4,
  })
}

{ // hg-suiron-026: バラ・ユリ・カスミソウ 合わせて12本
  const n = range(0, 12)
  const sols = product([n, n, n]).filter(([rose, lily, k]) =>
    rose + lily + k === 12 && rose >= 1 && lily >= 1 && k >= 1 && rose === 2 * lily && k < rose)
  unique('hg-suiron-026', sols, ([, lily]) => `${lily}本`)
}

{ // hg-suiron-027: 4人の読書冊数（平均7冊、P＝Q＋3、R＝P、S＝Q−2）
  const sols: number[][] = []
  for (const p of range(0, 50)) for (const q of range(0, 50)) {
    if (p !== q + 3) continue
    for (const r of range(0, 50)) {
      if (r !== p) continue
      for (const s of range(0, 50)) {
        if (s !== q - 2) continue
        if ((p + q + r + s) !== 7 * 4) continue
        sols.push([p, q, r, s])
      }
    }
  }
  unique('hg-suiron-027', sols, ([, , , s]) => `${s}冊`)
}

{ // hg-suiron-028: 1組 a 人（平均72点）・2組 b 人（平均60点）、a＞b、どちらも40人以下
  const sols = product([range(1, 40), range(1, 40)]).filter(([a, b]) => a > b)
  // 全体の平均 (72a＋60b)÷(a＋b) との比較は、両辺に (a＋b) をかけて整数で行う
  v.text('hg-suiron-028', grid(
    judge(sols, ([a, b]) => 72 * a + 60 * b >= 68 * (a + b)),
    judge(sols, ([a, b]) => 72 * a + 60 * b <= 66 * (a + b)),
  ))
}

{ // hg-suiron-029: 月〜土の最高気温（整数）。金曜日を f として、ほかの日は f〜f＋10 を総当たり
  // （f より低い日は「金曜日だけが最も低い」に、f＋6 より高い日は「差が6℃」に反するので、この範囲で漏れはない）
  const sols: number[][] = [] // [月, 火, 水, 木, 金, 土]
  for (let fri = -10; fri <= 40; fri++) {
    const w = range(fri, fri + 10)
    for (const mon of w) for (const tue of w) for (const wed of w) for (const thu of w) for (const sat of w) {
      if (mon + tue + wed + thu + fri + sat !== 20 * 6) continue // 平均20℃
      const t = [mon, tue, wed, thu, fri, sat]
      if (!t.every((x, i) => i === 2 || x < wed)) continue // 最も高いのは水曜日だけ
      if (!t.every((x, i) => i === 4 || x > fri)) continue // 最も低いのは金曜日だけ
      if (wed - fri !== 6) continue
      if (mon !== sat + 4) continue
      sols.push(t)
    }
  }
  certain('hg-suiron-029', sols, {
    '火曜日の最高気温は20℃だった': (t) => t[1] === 20,
    '木曜日の最高気温は火曜日より高かった': (t) => t[3] > t[1],
    '土曜日の最高気温は19℃だった': (t) => t[5] === 19,
    '月曜日の最高気温は21℃だった': (t) => t[0] === 21,
    '水曜日の最高気温は23℃だった': (t) => t[2] === 23,
  })
}

{ // hg-suiron-030: 3市の人口（Y市を総当たりし、X＝Y×125/100、Z＝X×4/5 が整数になるものを使う）
  const sols: { X: number; Y: number; Z: number }[] = []
  for (const Y of range(1, 2000)) {
    if ((Y * 125) % 100 !== 0) continue
    const X = (Y * 125) / 100
    if ((X * 4) % 5 !== 0) continue
    sols.push({ X, Y, Z: (X * 4) / 5 })
  }
  certain('hg-suiron-030', sols, {
    'Z市の人口は、Y市の人口より5%多い': (s) => s.Z * 100 === s.Y * 105,
    'Y市とZ市の人口は等しい': (s) => s.Y === s.Z,
    'Z市の人口は、X市の人口より25%少ない': (s) => s.Z * 100 === s.X * 75,
    'X市の人口は、Z市の人口の4/5である': (s) => s.X * 5 === s.Z * 4,
    'Y市の人口は、X市の人口より25%少ない': (s) => s.Y * 100 === s.X * 75,
  })
}

{ // hg-suiron-031: 8%の食塩水200g と c%（4≦c＜8）の食塩水300g をすべて混ぜる。c は 0.01% 刻みで総当たり
  // 濃度は「0.01%」単位の整数 k（c＝k/100）で表し、食塩の量×10000 ＝ 重さ×k を整数で扱う
  const salt = (weight: number, k: number) => weight * k // 食塩の量（g）×10000
  const sols = range(400, 799).map((kq) => ({ s: salt(200, 800) + salt(300, kq), w: 200 + 300 }))
  // 混ぜた濃度（%）＝ s/10000 ÷ w × 100。T%以上 ⇔ s×100 ≧ T×w×10000（T は 0.1% 単位で比べる）
  const atLeast = (x: { s: number; w: number }, tenths: number) => x.s * 100 * 10 >= tenths * x.w * 10000
  v.text('hg-suiron-031', grid(
    judge(sols, (x) => atLeast(x, 80)),
    judge(sols, (x) => atLeast(x, 56)),
  ))
}

{ // hg-suiron-032: 入館者 N 人（大人60%・子ども40%、招待券は大人の25%・子どもの50%）。人数が整数になる N を総当たり
  const sols: { N: number; adult: number; invA: number; invC: number }[] = []
  for (const N of range(1, 2000)) {
    if ((N * 60) % 100 || (N * 40) % 100) continue
    const adult = (N * 60) / 100
    const child = (N * 40) / 100
    if ((adult * 25) % 100 || (child * 50) % 100) continue
    sols.push({ N, adult, invA: (adult * 25) / 100, invC: (child * 50) / 100 })
  }
  const always = (p: (s: (typeof sols)[number]) => boolean) => judge(sols, p) === '正しい'
  v.text('hg-suiron-032', which([
    always((s) => (s.invA + s.invC) * 10 >= s.N * 4), // ア: 招待券は全体の4割以上
    always((s) => s.invC * 2 >= s.invA + s.invC), // イ: 招待券の半数以上が子ども
    always((s) => (s.adult - s.invA) * 100 === s.N * 45), // ウ: 招待券なしの大人は全体の45%
  ]))
}

{ // hg-suiron-033: 2年前の売上 p（P店）＞ q（Q店）を総当たり。今年の売上×10000 で整数比較する
  const sols = product([range(1, 300), range(1, 300)]).filter(([p, q]) => p > q)
  const nowP = (p: number) => p * (100 + 10) * (100 + 10) // 10%増を2年
  const nowQ = (q: number) => q * (100 + 20) * (100 + 0) // 20%増のあと横ばい
  v.text('hg-suiron-033', grid(
    judge(sols, ([p, q]) => nowQ(q) > nowP(p)),
    judge(sols, ([p, q]) => (nowP(p) + nowQ(q)) * 10 === (p + q) * 10000 * 12),
  ))
}

{ // hg-suiron-034: 部員 N 人（3/8が1年生、1年生の2/3が女子、30〜50人、2年生以上は25人より多い）
  const sols = range(1, 200).filter((N) => {
    if ((N * 3) % 8 !== 0) return false
    const first = (N * 3) / 8
    if ((first * 2) % 3 !== 0) return false
    return N >= 30 && N <= 50 && N - first > 25
  })
  unique('hg-suiron-034', sols, (N) => `${N}人`)
}

{ // hg-suiron-035: 4チームのリーグ戦（勝ち3点・引き分け1点・負け0点）。6試合の結果（0:前のチームの勝ち 1:引き分け 2:後のチームの勝ち）を総当たり
  const teams = ['P', 'Q', 'R', 'S']
  const games: [string, string][] = []
  for (let i = 0; i < teams.length; i++) for (let j = i + 1; j < teams.length; j++) games.push([teams[i], teams[j]])
  const sols = product(games.map(() => [0, 1, 2])).map((res) => {
    const k = (x: string, y: string) => games.findIndex(([a, b]) => (a === x && b === y) || (a === y && b === x))
    const outcome = (x: string, y: string): '勝' | '分' | '負' => {
      const r = res[k(x, y)]
      if (r === 1) return '分'
      return games[k(x, y)][r === 0 ? 0 : 1] === x ? '勝' : '負'
    }
    const pts = (x: string) => teams.filter((y) => y !== x).reduce((s, y) => s + { 勝: 3, 分: 1, 負: 0 }[outcome(x, y)], 0)
    const draws = games.filter((_, i) => res[i] === 1)
    return { outcome, pts, draws }
  }).filter((l) =>
    teams.every((y) => y === 'P' || l.outcome('P', y) === '勝')
    && l.draws.length === 1 && l.draws[0].includes('Q') && l.draws[0].includes('R')
    && l.pts('S') === 3)
  const more = (l: (typeof sols)[number], x: string) => teams.filter((y) => l.pts(y) > l.pts(x)).length
  certain('hg-suiron-035', sols, {
    'Sの勝ち点は4チームの中で3番目に多い': (l) => more(l, 'S') === 2 && teams.every((y) => y === 'S' || l.pts(y) !== l.pts('S')),
    'Qの勝ち点は4点である': (l) => l.pts('Q') === 4,
    'Rは勝ち点が最も少ない': (l) => teams.every((y) => y === 'R' || l.pts(y) > l.pts('R')),
    'SはQに勝った': (l) => l.outcome('S', 'Q') === '勝',
    '勝ち点が同じチームがある': (l) => new Set(teams.map(l.pts)).size < teams.length,
  })
}

// hg-suiron-036/037: 8人のトーナメント（1回戦4試合・準決勝2試合・決勝の勝者を総当たり）
const tourney = (() => {
  const sols: { played: (x: string) => number; wins: (x: string) => number; met: (x: string, y: string) => boolean; finalist: (x: string) => boolean; champ: string }[] = []
  for (const [w1, w2, w3, w4] of product([['A', 'B'], ['C', 'D'], ['E', 'F'], ['G', 'H']])) {
    for (const s1 of [w1, w2]) for (const s2 of [w3, w4]) for (const champ of [s1, s2]) {
      const matches: [string, string, string][] = [
        ['A', 'B', w1], ['C', 'D', w2], ['E', 'F', w3], ['G', 'H', w4], [w1, w2, s1], [w3, w4, s2], [s1, s2, champ],
      ]
      sols.push({
        played: (x) => matches.filter(([a, b]) => a === x || b === x).length,
        wins: (x) => matches.filter(([, , w]) => w === x).length,
        met: (x, y) => matches.some(([a, b]) => (a === x && b === y) || (a === y && b === x)),
        finalist: (x) => x === s1 || x === s2,
        champ,
      })
    }
  }
  return sols.filter((t) => t.played('C') === 1 && t.finalist('E') && !t.met('A', 'D'))
})()

{ // hg-suiron-036
  v.text('hg-suiron-036', grid(
    judge(tourney, (t) => t.played('A') === 2),
    judge(tourney, (t) => t.finalist('B')),
  ))
}

{ // hg-suiron-037: さらに Dの勝ち数 ＞ Eの勝ち数 → 優勝者
  unique('hg-suiron-037', tourney.filter((t) => t.wins('D') > t.wins('E')), (t) => t.champ)
}

// hg-suiron-038〜040: 出張（o[d] は d 曜日に出張した人、c[d] はその行き先。d＝0〜3 が月〜木）
const trip = (() => {
  const all: { o: string[]; c: string[]; day: (x: string) => number; city: (x: string) => string; cityDay: (y: string) => number }[] = []
  for (const o of permutations(['P', 'Q', 'R', 'S'])) for (const c of permutations(['札幌', '仙台', '名古屋', '福岡'])) {
    all.push({ o, c, day: (x) => o.indexOf(x), city: (x) => c[o.indexOf(x)], cityDay: (y) => c.indexOf(y) })
  }
  return all.filter((t) =>
    t.day('Q') === 3 // Qは木曜日
    && t.cityDay('名古屋') === 1 // 名古屋は火曜日
    && t.day('P') < t.cityDay('仙台') // Pは仙台の人より前の日
    && t.day('R') === t.cityDay('福岡') + 1) // Rは福岡の人の次の日
})()

{ // hg-suiron-038
  v.text('hg-suiron-038', grid(
    judge(trip, (t) => t.city('R') === '名古屋'),
    judge(trip, (t) => ['P', 'S'].includes(t.o[t.cityDay('福岡')])),
  ))
}

{ // hg-suiron-039: さらに 仙台は木曜日
  certain('hg-suiron-039', trip.filter((t) => t.cityDay('仙台') === 3), {
    'Pは月曜日に出張した': (t) => t.day('P') === 0,
    'Sは札幌へ出張した': (t) => t.city('S') === '札幌',
    '水曜日に出張した人は札幌へ行った': (t) => t.c[2] === '札幌',
    'Qは札幌へ出張した': (t) => t.city('Q') === '札幌',
    'Sは水曜日に出張した': (t) => t.day('S') === 2,
  })
}

{ // hg-suiron-040: 1つ加わるだけで全員の曜日と行き先が1通りに決まる情報
  decisive('hg-suiron-040', trip, {
    'Rは火曜日に出張した': (t) => t.day('R') === 1,
    'Qは仙台へ出張した': (t) => t.city('Q') === '仙台',
    'Pは月曜日に出張した': (t) => t.day('P') === 0,
    'Sは仙台へ出張した': (t) => t.city('S') === '仙台',
    '札幌へ出張したのは水曜日だった': (t) => t.cityDay('札幌') === 2,
  })
}

{ // hg-suiron-041: 3人の習い事（楽器と曜日）
  const people = ['X', 'Y', 'Z']
  const sols: { ins: (x: string) => string; dy: (x: string) => string }[] = []
  for (const ins of permutations(['ピアノ', 'ギター', 'バイオリン'])) for (const dy of permutations(['月', '水', '金'])) {
    const I = (x: string) => ins[people.indexOf(x)]
    const D = (x: string) => dy[people.indexOf(x)]
    const who = (i: string) => people[ins.indexOf(i)]
    if (I('X') === 'ギター') continue
    if (D(who('ピアノ')) !== '水') continue
    if (D('Z') !== '金' || I('Z') === 'バイオリン') continue
    sols.push({ ins: I, dy: D })
  }
  const whoPlays = (s: (typeof sols)[number], i: string) => people.find((x) => s.ins(x) === i)!
  certain('hg-suiron-041', sols, {
    'Xはピアノを習っている': (s) => s.ins('X') === 'ピアノ',
    'Zはギターを習っている': (s) => s.ins('Z') === 'ギター',
    'Yは月曜日に習いに行く': (s) => s.dy('Y') === '月',
    'バイオリンを習っている人は金曜日に習いに行く': (s) => s.dy(whoPlays(s, 'バイオリン')) === '金',
    'Xは水曜日に習いに行く': (s) => s.dy('X') === '水',
  })
}

{ // hg-suiron-042: 5人の注文（同じメニュー可）
  const menu = ['カレー', 'うどん', '定食']
  const sols = product([menu, menu, menu, menu, menu]).filter(([A, B, C, D, E]) => {
    const o = [A, B, C, D, E]
    return o.filter((x) => x === 'カレー').length === 2
      && o.filter((x) => x === 'うどん').length === 1
      && A === B && C !== 'うどん' && D !== E
  })
  v.text('hg-suiron-042', grid(
    judge(sols, ([, , C]) => C === '定食'),
    judge(sols, ([, , , , E]) => E === 'うどん'),
  ))
}

{ // hg-suiron-043: 4人の委員の担当（o[i] は P・Q・R・S の担当）
  const sols = permutations(['図書', '放送', '美化', '保健']).filter(([p, q, r, s]) =>
    p !== '図書' && p !== '放送' && (q === '放送' || r === '放送') && s !== '図書')
  v.num('hg-suiron-043', sols.length)
}

{ // hg-suiron-044: 3個のさいころ（すべて異なる・和11・最大は最小の3倍）
  const d = range(1, 6)
  const sols = product([d, d, d]).filter((t) =>
    new Set(t).size === 3 && t[0] + t[1] + t[2] === 11 && Math.max(...t) === 3 * Math.min(...t))
  const prods = [...new Set(sols.map((t) => t[0] * t[1] * t[2]))]
  if (prods.length !== 1) v.match('hg-suiron-044', () => false, `積が1つに決まらない: ${prods.join(' / ')}`)
  else v.num('hg-suiron-044', prods[0])
}

{ // hg-suiron-045: 60以下の正の整数N（約数がちょうど6個・3の倍数・偶数）
  const divisors = (n: number) => range(1, n).filter((d) => n % d === 0).length
  const sols = range(1, 60).filter((N) => divisors(N) === 6 && N % 3 === 0 && N % 2 === 0)
  v.text('hg-suiron-045', grid(
    judge(sols, (N) => N > 20),
    judge(sols, (N) => N % 5 === 0),
  ))
}

{ // hg-suiron-046: 駐車場の車の色（1〜4台、白・黒・赤の並びを総当たり）
  const colors = ['白', '黒', '赤']
  const domain: string[][] = []
  for (const n of range(1, 4)) domain.push(...product(Array.from({ length: n }, () => colors)))
  const X = (cars: string[]) => cars.includes('白')
  const Y = (cars: string[]) => cars.every((c) => c === '白')
  const Z = (cars: string[]) => !cars.includes('黒')
  v.text('hg-suiron-046', which([implies(domain, Y, X), implies(domain, Y, Z), implies(domain, Z, Y)]))
}

{ // hg-suiron-047: 4人の通学時間（o は長い順）。最も長い人が決まるか
  const domain = permutations(['P', 'Q', 'R', 'S'])
  v.text('hg-suiron-047', sufficiency(domain,
    (o) => at(o, 'P') < at(o, 'Q'),
    (o) => at(o, 'R') < at(o, 'S'),
    (o) => o[0]))
}

{ // hg-suiron-048: ボールペン x 円・ノート y 円（10円単位・0円でない）。ノートの値段が決まるか
  const yen = range(1, 100).map((k) => k * 10)
  const domain = product([yen, yen])
  v.text('hg-suiron-048', sufficiency(domain,
    ([x, y]) => 2 * x + 3 * y === 720,
    ([x, y]) => 3 * x + 2 * y === 680,
    ([, y]) => String(y)))
}

v.done()
