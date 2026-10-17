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

{ // hg-suiron-026: バラ・ユリ・カスミソウ 合わせて11本
  const n = range(0, 11)
  const sols = product([n, n, n]).filter(([rose, lily, k]) =>
    rose + lily + k === 11 && rose >= 1 && lily >= 1 && k >= 1 && rose === 2 * lily && k < rose)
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


// ===== hg-suiron-049〜072（第3回の追加分） =====

/** 平面上の点 [東への距離, 北への距離] */
type Pt = [number, number]
/** from から見た to の方角。北東などは「ちょうど45度」のときだけ（本文の定義どおり）。それ以外の斜めは「その他」 */
function dir(from: Pt, to: Pt): string {
  const dx = to[0] - from[0]
  const dy = to[1] - from[1]
  if (dx === 0 && dy === 0) return '同じ'
  if (dx === 0) return dy > 0 ? '真北' : '真南'
  if (dy === 0) return dx > 0 ? '真東' : '真西'
  if (Math.abs(dx) === Math.abs(dy)) return (dy > 0 ? '北' : '南') + (dx > 0 ? '東' : '西')
  return 'その他'
}
/** 碁盤の目の道のり（東西の差＋南北の差） */
const md = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])
/** 直線距離 */
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])
const grid2 = (lo: number, hi: number) => product([range(lo, hi), range(lo, hi)]) as Pt[]

{ // hg-suiron-049: 6人の発表順（BはDの2つ前、FはBのすぐ後、Eは最初でも最後でもない、Cは最後）
  const sols = permutations(['A', 'B', 'C', 'D', 'E', 'F']).filter((o) =>
    at(o, 'D') === at(o, 'B') + 2 && at(o, 'F') === at(o, 'B') + 1
    && at(o, 'E') !== 0 && at(o, 'E') !== 5 && at(o, 'C') === 5)
  v.text('hg-suiron-049', grid(
    judge(sols, (o) => at(o, 'E') === 2),
    judge(sols, (o) => at(o, 'A') < at(o, 'E')),
  ))
}

{ // hg-suiron-050: 5つの町の方角（距離は未知。格子点で総当たり）
  const pts = grid2(-8, 8)
  const P: Pt = [0, 0]
  const sols: Record<'P' | 'Q' | 'R' | 'S' | 'T', Pt>[] = []
  for (const Q of pts.filter((q) => dir(P, q) === '真東')) {
    for (const R of pts.filter((r) => dir(Q, r) === '真北' && dir(P, r) === '北東')) {
      for (const S of pts.filter((s) => dir(P, s) === '真北' && dir(R, s) === '真西')) {
        for (const T of pts.filter((t) => dir(Q, t) === '真東')) sols.push({ P, Q, R, S, T })
      }
    }
  }
  certain('hg-suiron-050', sols, {
    'QはSの真南にある': (s) => dir(s.S, s.Q) === '真南',
    'TはRから見て南東にある': (s) => dir(s.R, s.T) === '南東',
    'SはQから見て北西にある': (s) => dir(s.Q, s.S) === '北西',
    'RはTの真北にある': (s) => dir(s.T, s.R) === '真北',
    'TはPから見て北東にある': (s) => dir(s.P, s.T) === '北東',
  })
}

{ // hg-suiron-051: 四角形の性質 [4つの角がすべて直角, 4辺がすべて等しい]（正方形・長方形・ひし形・その他の四角形）
  const domain: [boolean, boolean][] = [[true, true], [true, false], [false, true], [false, false]]
  const X = ([right, equal]: [boolean, boolean]) => right && equal // 正方形
  const Y = ([right]: [boolean, boolean]) => right
  const Z = ([, equal]: [boolean, boolean]) => equal
  v.text('hg-suiron-051', which([
    implies(domain, Y, X),
    implies(domain, Z, Y),
    implies(domain, (q) => !X(q), (q) => !Y(q)),
  ]))
}

{ // hg-suiron-052: ダーツ10本・1点/3点/5点・合計30点・どれも1本以上（[x, y, z] は各的の本数）
  const n = range(1, 10)
  const sols = product([n, n, n]).filter(([x, y, z]) => x + y + z === 10 && x + 3 * y + 5 * z === 30)
  v.text('hg-suiron-052', grid(
    judge(sols, ([, , z]) => z >= 3),
    judge(sols, ([x, , z]) => x === z),
  ))
}

{ // hg-suiron-053: 3教科の平均70点、英語＝国語と数学の平均、数学＝国語＋12点
  const pt = range(0, 100)
  const sols = product([pt, pt, pt]).filter(([k, m, e]) => k + m + e === 70 * 3 && e * 2 === k + m && m === k + 12)
  unique('hg-suiron-053', sols, ([, m]) => `${m}点`)
}

{ // hg-suiron-054: 水槽の比 P:Q＝3:2、Q:R＝4:5（水の量を整数で総当たり）
  const w = range(1, 60)
  const sols = product([w, w, w]).filter(([p, q, r]) => p * 2 === q * 3 && q * 5 === r * 4)
  const ok = (f: (s: number[]) => boolean) => judge(sols, f) === '正しい'
  v.text('hg-suiron-054', which([
    ok(([p, , r]) => p * 5 === r * 6), // P:R＝6:5
    ok(([, q, r]) => r * 100 === q * 125), // RはQの1.25倍
    ok(([p, q, r]) => p * 100 === (p + q + r) * 40), // Pは合計の40%
  ]))
}

{ // hg-suiron-055: プレゼント交換（g[i] は people[i] が受け取ったプレゼントを持ってきた人）
  const people = ['P', 'Q', 'R', 'S']
  const sols = permutations(people).filter((g) =>
    g.every((x, i) => x !== people[i]) && g[0] === 'Q' && g[2] !== 'P')
  certain('hg-suiron-055', sols, {
    'Qは、Pが持ってきたプレゼントを受け取った': (g) => g[1] === 'P',
    'Rは、Sが持ってきたプレゼントを受け取った': (g) => g[2] === 'S',
    'Sは、Rが持ってきたプレゼントを受け取った': (g) => g[3] === 'R',
    'Pが持ってきたプレゼントは、Sが受け取った': (g) => g[3] === 'P',
    '2人でプレゼントを交換し合った組がある': (g) => people.some((x, i) => g[people.indexOf(g[i])] === x),
  })
}

// hg-suiron-056〜058: 碁盤の目の町（1目もり＝100m、駅を原点。施設はすべて異なる交差点）
const town = (() => {
  const pts = grid2(-8, 8)
  const st: Pt = [0, 0]
  const out: { st: Pt; lib: Pt; hos: Pt; post: Pt; bank: Pt; park: Pt }[] = []
  for (const lib of pts.filter((p) => dir(st, p) === '真北' && md(st, p) === 2)) {
    for (const hos of pts.filter((p) => dir(st, p) === '真東' && md(st, p) === 3)) {
      for (const post of pts.filter((p) => dir(hos, p) === '真北' && dir(lib, p) === '真東')) {
        for (const bank of pts.filter((p) => md(st, p) === 4 && md(lib, p) === 4)) {
          for (const park of pts.filter((p) => md(lib, p) === 3 && md(bank, p) === 3)) {
            const all = [st, lib, hos, post, bank, park]
            if (new Set(all.map((p) => p.join(','))).size !== all.length) continue
            out.push({ st, lib, hos, post, bank, park })
          }
        }
      }
    }
  }
  return out
})()

{ // hg-suiron-056
  certain('hg-suiron-056', town, {
    '郵便局は図書館の真東300mのところにある': (t) => dir(t.lib, t.post) === '真東' && md(t.lib, t.post) === 3,
    '銀行は病院の真北にある': (t) => dir(t.hos, t.bank) === '真北',
    '図書館から病院までの道のりは300mである': (t) => md(t.lib, t.hos) === 3,
    '公園は図書館より南にある': (t) => t.park[1] < t.lib[1],
    '公園は銀行より東にある': (t) => t.park[0] > t.bank[0],
  })
}

{ // hg-suiron-057
  v.text('hg-suiron-057', grid(
    judge(town, (t) => dir(t.st, t.post) === '北東'),
    judge(town, (t) => md(t.bank, t.post) === md(t.bank, t.hos)),
  ))
}

{ // hg-suiron-058: さらに 公園は郵便局から道のりで200m
  certain('hg-suiron-058', town.filter((t) => md(t.post, t.park) === 2), {
    '銀行は駅より西にある': (t) => t.bank[0] < t.st[0],
    '公園は図書館の真東にある': (t) => dir(t.lib, t.park) === '真東',
    '公園から病院までの道のりは300mである': (t) => md(t.park, t.hos) === 3,
    '公園は銀行から見て北西にある': (t) => dir(t.bank, t.park) === '北西',
    '公園は郵便局から見て北西にある': (t) => dir(t.post, t.park) === '北西',
  })
}

{ // hg-suiron-059: 長テーブル（o[i] は席 i の人。0〜2＝窓側の左・中・右、3〜5＝その正面の廊下側）
  const sideOf = (i: number) => (i < 3 ? '窓' : '廊')
  const colOf = (i: number) => i % 3
  const sols = permutations(['A', 'B', 'C', 'D', 'E', 'F']).map((o) => {
    const p = (x: string) => o.indexOf(x)
    const front = (x: string, y: string) => colOf(p(x)) === colOf(p(y)) && sideOf(p(x)) !== sideOf(p(y))
    const adj = (x: string, y: string) => sideOf(p(x)) === sideOf(p(y)) && Math.abs(colOf(p(x)) - colOf(p(y))) === 1
    const diag = (x: string, y: string) => sideOf(p(x)) !== sideOf(p(y)) && Math.abs(colOf(p(x)) - colOf(p(y))) === 1
    return { o, p, front, adj, diag, side: (x: string) => sideOf(p(x)), col: (x: string) => colOf(p(x)) }
  }).filter((s) => s.front('A', 'B') && s.p('C') === 1 && s.adj('D', 'E') && s.col('E') !== 1)
  certain('hg-suiron-059', sols, {
    'Cの正面にはDが座った': (s) => s.front('C', 'D'),
    'Aは窓側の席に座った': (s) => s.side('A') === '窓',
    'Eの斜め向かいにはAが座った': (s) => s.diag('E', 'A'),
    'BはDの隣に座った': (s) => s.adj('B', 'D'),
    'Fの正面にはBが座った': (s) => s.front('F', 'B'),
  })
}

{ // hg-suiron-060: 金曜日の日付の和が80（月の日数 L、1日の曜日 w：0＝日曜〜6＝土曜）
  const sols: { L: number; w: number }[] = []
  for (const L of range(28, 31)) for (const w of range(0, 6)) {
    const fridays = range(1, L).filter((d) => (w + d - 1) % 7 === 5)
    if (fridays.reduce((a, b) => a + b, 0) === 80) sols.push({ L, w })
  }
  v.text('hg-suiron-060', grid(
    judge(sols, (s) => s.w === 4),
    judge(sols, (s) => s.L === 31),
  ))
}

{ // hg-suiron-061: 福引の1等（本当のことを言っているのは1人だけ）
  const statements = (w: string) => {
    const S = w !== 'R'
    return [
      w === 'Q' || w === 'S', // P「QかSのどちらかだ」
      w === 'P', // Q「Pだ」
      w !== 'R', // R「私は当てていない」
      S, // S「Rではない」
      !S, // T「Sの言っていることはうそだ」
    ]
  }
  const sols = ['P', 'Q', 'R', 'S', 'T'].filter((w) => statements(w).filter(Boolean).length === 1)
  unique('hg-suiron-061', sols, (w) => w)
}

{ // hg-suiron-062: 公園の遊具（1m単位の格子点で総当たり。ブランコを原点）
  const pts = grid2(-100, 100)
  const swing: Pt = [0, 0]
  const sols: { slide: Pt; sand: Pt; bar: Pt }[] = []
  for (const slide of pts.filter((p) => dir(swing, p) === '真東' && dist(swing, p) === 40)) {
    for (const sand of pts.filter((p) => dir(slide, p) === '真北' && dist(slide, p) === 30)) {
      for (const bar of pts.filter((p) => dir(sand, p) === '真西' && dist(sand, p) <= 50)) sols.push({ slide, sand, bar })
    }
  }
  v.text('hg-suiron-062', grid(
    judge(sols, (s) => dist(swing, s.sand) === 70),
    judge(sols, (s) => dir(swing, s.bar) === '北東'),
  ))
}

{ // hg-suiron-063: 研修の参加者（40人以上50人未満）
  v.text('hg-suiron-063', sufficiency(range(40, 49),
    (N) => N % 9 === 5,
    (N) => N % 4 === 1 && N % 5 === 1,
    (N) => String(N)))
}

{ // hg-suiron-064: 5人の平均年齢38歳 → 1人が抜けて22歳が加わり平均が4歳下がる（L は異動した人の年齢）
  const n = 5
  const before = 38
  const newcomer = 22
  const sols = range(18, 80).filter((L) => before * n - L + newcomer === (before - 4) * n)
  v.text('hg-suiron-064', grid(
    judge(sols, (L) => L - newcomer === 4),
    judge(sols, (L) => L < before),
  ))
}

{ // hg-suiron-065: 5両編成の電車（[A, B, C, D, E, F] の乗った車両。1が先頭）
  const car = range(1, 5)
  const sols = product([car, car, car, car, car, car]).filter(([A, B, C, D, E, F]) => {
    const all = [A, B, C, D, E, F]
    const cnt = (k: number) => all.filter((x) => x === k).length
    return B === A - 2 && C === D && cnt(C) === 2 && E > F && cnt(1) === 1 && cnt(5) === 0
  })
  v.text('hg-suiron-065', grid(
    judge(sols, ([, , , , , F]) => F === 1),
    judge(sols, (s) => range(1, 4).some((k) => !s.includes(k))),
  ))
}

// hg-suiron-066〜068: シード付き6チームのトーナメント（試合は [チーム, チーム, 勝者]）
const t6 = (() => {
  const all: {
    wins: (x: string) => number
    played: (x: string) => number
    met: (x: string, y: string) => boolean
    finalist: (x: string) => boolean
    champ: string
  }[] = []
  for (const r1a of ['C', 'D']) for (const r1b of ['E', 'F']) for (const s1 of ['A', r1a]) for (const s2 of ['B', r1b]) {
    for (const champ of [s1, s2]) {
      const matches: [string, string, string][] = [
        ['C', 'D', r1a], ['E', 'F', r1b], ['A', r1a, s1], ['B', r1b, s2], [s1, s2, champ],
      ]
      all.push({
        wins: (x) => matches.filter(([, , w]) => w === x).length,
        played: (x) => matches.filter(([a, b]) => a === x || b === x).length,
        met: (x, y) => matches.some(([a, b]) => (a === x && b === y) || (a === y && b === x)),
        finalist: (x) => x === s1 || x === s2,
        champ,
      })
    }
  }
  return all.filter((t) => t.wins('A') === 0 && t.played('C') >= 2 && t.wins('E') > t.wins('D'))
})()

{ // hg-suiron-066
  v.text('hg-suiron-066', grid(
    judge(t6, (t) => t.wins('C') === 1),
    judge(t6, (t) => t.wins('F') > t.wins('A')),
  ))
}

{ // hg-suiron-067: さらに Bの勝ち数＝Cの勝ち数 → 優勝チーム
  unique('hg-suiron-067', t6.filter((t) => t.wins('B') === t.wins('C')), (t) => t.champ)
}

{ // hg-suiron-068: 1つ加わるだけで全試合の勝敗が1通りに決まる情報
  decisive('hg-suiron-068', t6, {
    'Cは優勝した': (t) => t.champ === 'C',
    'Eが勝った試合は2試合だった': (t) => t.wins('E') === 2,
    'BとCは対戦した': (t) => t.met('B', 'C'),
    'Cが勝った試合は2試合だった': (t) => t.wins('C') === 2,
    'Eは決勝に進んだ': (t) => t.finalist('E'),
  })
}

{ // hg-suiron-069: 4つの重り（重さはすべて異なる。1〜20の整数で総当たり）
  const sols: { P: number; Q: number; R: number; S: number }[] = []
  for (const [P, Q, R, S] of product([range(1, 20), range(1, 20), range(1, 20), range(1, 20)])) {
    if (new Set([P, Q, R, S]).size !== 4) continue
    if (P + Q > R + S && P + R < Q + S && P + S > Q + R && P > R + S) sols.push({ P, Q, R, S })
  }
  const order = (s: (typeof sols)[number]) => (['P', 'Q', 'R', 'S'] as const).slice().sort((x, y) => s[y] - s[x])
  certain('hg-suiron-069', sols, {
    '最も重いのはPである': (s) => order(s)[0] === 'P',
    'QはSより重い': (s) => s.Q > s.S,
    'SはRより軽い': (s) => s.S < s.R,
    'Sは2番目に重い': (s) => order(s)[1] === 'S',
    '最も軽いのはRである': (s) => order(s)[3] === 'R',
  })
}

{ // hg-suiron-070: 30票の選挙（どの候補者も1票以上・すべて異なる・P＝2Q・Sが最少・|P−R|≦2）
  const sols: { P: number; Q: number; R: number; S: number }[] = []
  for (const P of range(1, 30)) for (const Q of range(1, 30)) for (const R of range(1, 30)) {
    const S = 30 - P - Q - R
    if (S < 1) continue
    if (new Set([P, Q, R, S]).size !== 4) continue
    if (P === 2 * Q && S < Math.min(P, Q, R) && Math.abs(P - R) <= 2) sols.push({ P, Q, R, S })
  }
  const rank = (s: (typeof sols)[number], x: 'P' | 'Q' | 'R' | 'S') =>
    1 + (['P', 'Q', 'R', 'S'] as const).filter((y) => s[y] > s[x]).length
  certain('hg-suiron-070', sols, {
    '最も多く得票したのはPである': (s) => rank(s, 'P') === 1,
    'Rの得票数は11票以上だった': (s) => s.R >= 11,
    'Qの得票数は、4人の中で3番目に多かった': (s) => rank(s, 'Q') === 3,
    'Sの得票数は3票以下だった': (s) => s.S <= 3,
    'PとRの得票数の合計は22票以上だった': (s) => s.P + s.R >= 22,
  })
}

{ // hg-suiron-071: 金庫の3けたの暗証番号
  const sols = range(100, 999).map((n) => ({ n, a: Math.floor(n / 100), b: Math.floor(n / 10) % 10, c: n % 10 }))
    .filter(({ n, a, b, c }) => new Set([a, b, c]).size === 3
      && b === 2 * a && c % 2 === 1 && c > b && n % 3 === 0 && a + b + c >= 15)
  certain('hg-suiron-071', sols, {
    '百の位の数字は3である': (s) => s.a === 3,
    '3つの位の数字の和は18である': (s) => s.a + s.b + s.c === 18,
    '暗証番号は400より大きい': (s) => s.n > 400,
    '十の位の数字は6である': (s) => s.b === 6,
    '一の位の数字は9である': (s) => s.c === 9,
  })
}

{ // hg-suiron-072: 東西の一本道の5軒（Pを0、東を＋とする。50m単位で総当たり）
  const pos = range(-40, 40).map((k) => k * 50)
  const sols: Record<'P' | 'Q' | 'R' | 'S' | 'T', number>[] = []
  const P = 0
  for (const Q of pos.filter((q) => q - P === 300)) { // QはPの東300m
    for (const R of pos.filter((r) => r - P === Q - r)) { // RはPとQのちょうど中間
      for (const S of pos.filter((s) => Math.abs(s - R) === 500)) {
        for (const T of pos.filter((t) => Math.abs(t - S) === 200 && t < Q)) {
          if (S < Math.min(P, Q, R, T)) sols.push({ P, Q, R, S, T }) // 最も西はS
        }
      }
    }
  }
  unique('hg-suiron-072', sols, (s) => `${Math.abs(s.Q - s.S)}m`)
}

// ===== hg-suiron-073〜120（3倍化の追加分） =====

{ // hg-suiron-073: 起きた順（o は先に起きた順）
  const sols = permutations(['P', 'Q', 'R', 'S', 'T']).filter((o) =>
    at(o, 'Q') < at(o, 'R') // QはRより先
    && at(o, 'Q') < at(o, 'T') && at(o, 'T') < at(o, 'S') // TはQより後、Sより先
    && at(o, 'P') === at(o, 'T') + 1 // PはTのすぐ後
    && at(o, 'R') !== 4) // Rは最後ではない
  v.text('hg-suiron-073', grid(
    judge(sols, (o) => at(o, 'P') < at(o, 'R')),
    judge(sols, (o) => at(o, 'R') > at(o, 'S')),
  ))
}

{ // hg-suiron-074: 上下2段・左右3列のロッカー（o[i] は i 番目のロッカーの人。i＝0〜2 が上の段の左・中・右、3〜5 が下の段）
  const sols = permutations(['A', 'B', 'C', 'D', 'E', 'F']).map((o) => {
    const row = (x: string) => Math.floor(at(o, x) / 3) // 0＝上の段、1＝下の段
    const col = (x: string) => at(o, x) % 3 // 0＝左端、1＝真ん中、2＝右端
    return { row, col }
  }).filter(({ row, col }) =>
    row('A') === 0 && row('B') === 1 && col('A') === col('B') // Aのすぐ下がB
    && row('C') === 0 && col('C') === 2 // Cは上の段の右端
    && row('D') === row('E') && Math.abs(col('D') - col('E')) === 1) // DとEは同じ段で隣り合う
  certain('hg-suiron-074', sols, {
    'Dのロッカーは下の段の真ん中にある': (s) => s.row('D') === 1 && s.col('D') === 1,
    'Fのロッカーのすぐ下は、Eのロッカーである': (s) => s.row('F') === 0 && s.row('E') === 1 && s.col('F') === s.col('E'),
    'Bのロッカーは下の段の右端にある': (s) => s.row('B') === 1 && s.col('B') === 2,
    'CとEのロッカーは同じ列にある': (s) => s.col('C') === s.col('E'),
    'Aのロッカーは上の段の左端にある': (s) => s.row('A') === 0 && s.col('A') === 0,
  })
}

{ // hg-suiron-075: フリースロー x 本（1点）・2点 y 本・3点 z 本。合わせて12本で25点、どれも1本以上、y＞z
  const n = range(1, 12)
  const sols = product([n, n, n]).filter(([x, y, z]) => x + y + z === 12 && x + 2 * y + 3 * z === 25 && y > z)
  v.text('hg-suiron-075', grid(
    judge(sols, ([, , z]) => z >= 5),
    judge(sols, ([x, , z]) => x === z - 1),
  ))
}

{ // hg-suiron-076: 誕生月の発言（m は誕生月）
  const domain = range(1, 12)
  const X = (m: number) => m >= 3 && m <= 5
  const Y = (m: number) => m === 4
  const Z = (m: number) => m >= 1 && m <= 6
  v.text('hg-suiron-076', which([implies(domain, Z, X), implies(domain, Y, Z), implies(domain, X, Z)]))
}

{ // hg-suiron-077: 5人のテスト（0〜100点の整数・同点なし。条件に合わない枝は打ち切る）
  type S = Record<'P' | 'Q' | 'R' | 'S' | 'T', number>
  const sols: S[] = []
  const pts = range(0, 100)
  for (const P of pts) {
    if (P !== 85) continue // 最高のPは85点
    for (const T of pts) {
      if (P - T !== 30) continue // PとTの差は30点
      for (const Q of pts) for (const R of pts) {
        if (Q + R !== 72 * 2) continue // QとRの平均は72点
        for (const S of pts) {
          if (P + Q + R + S + T !== 70 * 5) continue // 5人の平均は70点
          const all = [P, Q, R, S, T]
          if (new Set(all).size !== 5) continue // 同点なし
          if (!all.every((x) => x <= P) || !all.every((x) => x >= T)) continue // 最高はP、最低はT
          sols.push({ P, Q, R, S, T })
        }
      }
    }
  }
  const rank = (s: S, x: keyof S) => 1 + (Object.values(s) as number[]).filter((p) => p > s[x]).length
  v.text('hg-suiron-077', grid(
    judge(sols, (s) => s.S * 5 < s.P + s.Q + s.R + s.S + s.T),
    judge(sols, (s) => rank(s, 'S') === 4),
  ))
}

{ // hg-suiron-078: Pの定価 p＝Qの定価 q×1.5、Pは2割引・Qは1割引（q は2の倍数の円を総当たり。金額×100で整数比較）
  const sols = range(1, 1000).map((k) => ({ q: 2 * k, p: 3 * k })) // p＝1.5q
  const saleP = (s: { p: number }) => s.p * 80 // 売値×100
  const saleQ = (s: { q: number }) => s.q * 90
  const always = (f: (s: { p: number; q: number }) => boolean) => judge(sols, f) === '正しい'
  v.text('hg-suiron-078', which([
    always((s) => saleP(s) > saleQ(s)), // ア
    always((s) => saleP(s) * 10 === s.q * 100 * 12), // イ: Pの売値＝Qの定価×1.2
    always((s) => (saleP(s) + saleQ(s)) === (s.p + s.q) * (100 - 16)), // ウ: 定価の合計の16%引き
  ]))
}

// 総当たり戦（引き分けあり）を総当たりする。r(x, y) は x から見た y との結果
function leagueWithDraws(teams: string[]) {
  const games: [string, string][] = []
  for (let i = 0; i < teams.length; i++) for (let j = i + 1; j < teams.length; j++) games.push([teams[i], teams[j]])
  return product(games.map(() => ['○', '×', '△'])).map((res) => {
    const r = (x: string, y: string) => {
      const k = games.findIndex(([a, b]) => a === x && b === y)
      if (k >= 0) return res[k]
      const back = res[games.findIndex(([a, b]) => a === y && b === x)]
      return back === '○' ? '×' : back === '×' ? '○' : '△'
    }
    const count = (x: string, m: string) => teams.filter((y) => y !== x && r(x, y) === m).length
    const draws = games.filter((_, k) => res[k] === '△').length
    return { r, wins: (x: string) => count(x, '○'), losses: (x: string) => count(x, '×'), draws }
  })
}

{ // hg-suiron-079: 4人のチェスの総当たり戦
  const T = ['W', 'X', 'Y', 'Z']
  const sols = leagueWithDraws(T).filter((l) =>
    l.wins('W') === 2 && l.losses('W') === 1 // Wは2勝1敗
    && l.r('X', 'W') === '○' // XはWに勝った
    && l.draws === 1 // 引き分けは1試合だけ
    && l.wins('Y') === l.wins('Z')
    && T.every((x) => l.wins(x) < 3)) // 全勝した人はいない
  v.text('hg-suiron-079', grid(
    judge(sols, (l) => l.wins('X') >= 2),
    judge(sols, (l) => l.r('Y', 'Z') === '△'),
  ))
}

{ // hg-suiron-080: 4人の職業と出身地
  const people = ['P', 'Q', 'R', 'S']
  const sols: { job: (x: string) => string; town: (x: string) => string; who: (j: string) => string }[] = []
  for (const jobs of permutations(['医師', '教師', '記者', '建築家'])) for (const towns of permutations(['札幌', '金沢', '神戸', '熊本'])) {
    const job = (x: string) => jobs[people.indexOf(x)]
    const town = (x: string) => towns[people.indexOf(x)]
    const who = (j: string) => people[jobs.indexOf(j)]
    if (job('P') === '医師' || town('P') === '金沢') continue
    if (town(who('教師')) !== '神戸') continue
    if (job('Q') !== '記者' || town('Q') === '札幌') continue
    if (town('R') !== '熊本') continue
    if (job('S') === '医師') continue
    sols.push({ job, town, who })
  }
  const fromTown = (s: (typeof sols)[number], t: string) => people.find((x) => s.town(x) === t)!
  certain('hg-suiron-080', sols, {
    'Pは教師である': (s) => s.job('P') === '教師',
    '記者は神戸出身である': (s) => s.town(s.who('記者')) === '神戸',
    '医師は熊本出身である': (s) => s.town(s.who('医師')) === '熊本',
    'Sは札幌出身である': (s) => s.town('S') === '札幌',
    '金沢出身の人は教師である': (s) => s.job(fromTown(s, '金沢')) === '教師',
  })
}

{ // hg-suiron-081: 2けたの整数N（位を入れかえた数がNより27大きい・3の倍数でない・偶数）
  const sols = range(10, 99).map((N) => ({ N, a: Math.floor(N / 10), b: N % 10 }))
    .filter(({ N, a, b }) => b >= 1 && (10 * b + a) - N === 27 && N % 3 !== 0 && N % 2 === 0)
  v.text('hg-suiron-081', grid(
    judge(sols, (s) => s.a % 2 === 0),
    judge(sols, (s) => s.b - s.a >= 4),
  ))
}

{ // hg-suiron-082: 大人 a 人（1,500円）・子ども c 人（900円）、どちらも1人以上
  const domain = product([range(1, 30), range(1, 30)])
  v.text('hg-suiron-082', sufficiency(domain,
    ([a, c]) => a + c === 5,
    ([a, c]) => 1500 * a + 900 * c === 6300,
    ([a]) => String(a)))
}

{ // hg-suiron-083: 島の施設（灯台を原点、1km単位の格子点で総当たり。45度の方向と3:4:5の距離なので位置は整数になる）
  const pts = grid2(-12, 12)
  const L: Pt = [0, 0]
  const sols: { port: Pt; shrine: Pt; farm: Pt; deck: Pt }[] = []
  for (const port of pts.filter((p) => dir(L, p) === '真南' && dist(L, p) === 3)) {
    for (const shrine of pts.filter((p) => dir(port, p) === '真東' && dir(L, p) === '南東')) {
      for (const farm of pts.filter((p) => ['真北', '真南'].includes(dir(shrine, p)) && dist(port, p) === 5)) {
        for (const deck of pts.filter((p) => dir(farm, p) === '真西' && dist(farm, p) === 2)) sols.push({ port, shrine, farm, deck })
      }
    }
  }
  v.text('hg-suiron-083', grid(
    judge(sols, (s) => dir(L, s.deck) === '北東'),
    judge(sols, (s) => dist(s.farm, s.shrine) === 4),
  ))
}

{ // hg-suiron-084: 1〜9の異なる3つの数（積30・P＞Q・Rは偶数）
  const d = range(1, 9)
  const sols = product([d, d, d]).filter(([p, q, r]) =>
    new Set([p, q, r]).size === 3 && p * q * r === 30 && p > q && r % 2 === 0)
  unique('hg-suiron-084', sols, ([p]) => String(p))
}

{ // hg-suiron-085: バス停の6人（o は前から順）
  const sols = permutations(['A', 'B', 'C', 'D', 'E', 'F']).filter((o) =>
    Math.abs(at(o, 'A') - at(o, 'B')) === 3 // AとBの間に2人
    && at(o, 'C') < at(o, 'D') && Math.abs(at(o, 'C') - at(o, 'D')) !== 1 // CはDより前で、隣り合わない
    && at(o, 'E') === 2 // Eは前から3番目
    && at(o, 'F') > at(o, 'A')) // FはAより後ろ
  certain('hg-suiron-085', sols, {
    'Cは前から1番目か2番目に並んでいた': (o) => at(o, 'C') <= 1,
    'Fは最後尾に並んでいた': (o) => at(o, 'F') === 5,
    'AはBより前に並んでいた': (o) => at(o, 'A') < at(o, 'B'),
    'BとEは隣り合って並んでいた': (o) => Math.abs(at(o, 'B') - at(o, 'E')) === 1,
    'FはEより前に並んでいた': (o) => at(o, 'F') < at(o, 'E'),
  })
}

// hg-suiron-086〜088: 商店街の7つの店（o は西から順）
const shops = permutations(['花屋', 'パン屋', '書店', '薬局', 'カフェ', '八百屋', '文具店']).filter((o) =>
  at(o, 'パン屋') === at(o, '花屋') + 1 // パン屋は花屋のすぐ東隣
  && at(o, '書店') === 3 // 書店は西から4番目
  && Math.abs(at(o, 'カフェ') - at(o, '薬局')) === 3 // 間にちょうど2つの店
  && at(o, '八百屋') < at(o, '文具店'))
const nextTo = (o: string[], x: string, y: string) => Math.abs(at(o, x) - at(o, y)) === 1

{ // hg-suiron-086
  v.text('hg-suiron-086', grid(
    judge(shops, (o) => nextTo(o, 'パン屋', '書店')),
    judge(shops, (o) => at(o, '文具店') === at(o, '八百屋') + 1),
  ))
}

{ // hg-suiron-087: さらに カフェは花屋より東 → 東の端の店
  unique('hg-suiron-087', shops.filter((o) => at(o, 'カフェ') > at(o, '花屋')), (o) => o[6])
}

{ // hg-suiron-088: 1つ加わるだけで並び方が1通りに決まる情報
  decisive('hg-suiron-088', shops, {
    'カフェは書店の隣にある': (o) => nextTo(o, 'カフェ', '書店'),
    '八百屋は西の端にある': (o) => at(o, '八百屋') === 0,
    '薬局は西から6番目にある': (o) => at(o, '薬局') === 5,
    'カフェは八百屋の隣にある': (o) => nextTo(o, 'カフェ', '八百屋'),
    '文具店は書店の隣にある': (o) => nextTo(o, '文具店', '書店'),
  })
}

{ // hg-suiron-089: 4人掛け a 卓・6人掛け b 卓（どちらも1卓以上、空席なしで46人、合計9卓以下）
  const n = range(1, 46)
  const sols = product([n, n]).filter(([a, b]) => 4 * a + 6 * b === 46 && a + b <= 9)
  v.text('hg-suiron-089', grid(
    judge(sols, ([a, b]) => a + b === 9),
    judge(sols, ([, b]) => b >= 5),
  ))
}

{ // hg-suiron-090: 遅刻した2人（うそは1人だけ）
  const names = ['P', 'Q', 'R', 'S', 'T']
  const sols: string[][] = []
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) {
    const late = [names[i], names[j]]
    const L = (x: string) => late.includes(x)
    const said = [
      L('Q'), // P「Qは遅刻した」
      !L('Q'), // Q「私は遅刻していない」
      L('P') || L('S'), // R「PとSのうち、少なくとも1人は遅刻した」
      !L('T'), // S「Tは遅刻していない」
      L('R'), // T「Rは遅刻した」
    ]
    if (said.filter((t) => !t).length === 1) sols.push([...late, names[said.indexOf(false)]]) // [遅刻, 遅刻, うそをついた人]
  }
  certain('hg-suiron-090', sols, {
    'Pは遅刻した': (s) => s.slice(0, 2).includes('P'),
    'Qは遅刻した': (s) => s.slice(0, 2).includes('Q'),
    'うそをついたのはQである': (s) => s[2] === 'Q',
    'Sは遅刻していない': (s) => !s.slice(0, 2).includes('S'),
    'Rは遅刻した': (s) => s.slice(0, 2).includes('R'),
  })
}

{ // hg-suiron-091: 10点満点の小テスト4回（整数）
  const pt = range(0, 10)
  const sols = product([pt, pt, pt, pt]).filter(([a, b, c, d]) =>
    a + b + c + d === 7.5 * 4 // 4回の平均7.5点
    && a + b + c === 7 * 3 // 1〜3回目の平均7点
    && b === a + 2
    && [b, c, d].every((x) => x > a)) // 最も低いのは1回目だけ
  v.text('hg-suiron-091', grid(
    judge(sols, ([, , c, d]) => c > d),
    judge(sols, ([, b]) => b >= 8),
  ))
}

{ // hg-suiron-092: P:Q＝5:3、PがQに600円渡すと等しい（P・Qは10円単位で総当たり）
  const yen = range(1, 1000).map((k) => k * 10)
  const sols = product([yen, yen]).filter(([p, q]) => p * 3 === q * 5 && p - 600 === q + 600)
  unique('hg-suiron-092', sols, ([p]) => `${p.toLocaleString('en-US')}円`)
}

{ // hg-suiron-093: 5チームの総当たり戦（引き分けなし）
  const T = ['A', 'B', 'C', 'D', 'E']
  const sols = leagueWithDraws(T).filter((l) =>
    l.draws === 0
    && l.wins('A') === 3 && l.losses('A') === 1
    && l.r('B', 'A') === '○' && l.r('B', 'C') === '×'
    && l.wins('C') === 2 && l.losses('C') === 2
    && l.wins('D') === l.wins('E'))
  certain('hg-suiron-093', sols, {
    'Bは3勝1敗だった': (l) => l.wins('B') === 3 && l.losses('B') === 1,
    'CはDとEのうち、一方だけに勝った': (l) => [l.r('C', 'D'), l.r('C', 'E')].filter((x) => x === '○').length === 1,
    'DはEに勝った': (l) => l.r('D', 'E') === '○',
    '2勝のチームは1チームだけだった': (l) => T.filter((x) => l.wins(x) === 2).length === 1,
    '全勝したチームがあった': (l) => T.some((x) => l.wins(x) === 4),
  })
}

{ // hg-suiron-094: 公園の5本の木（Pを原点、1目もりの格子点で総当たり）
  const pts = grid2(-10, 10)
  const P: Pt = [0, 0]
  const sols: Record<'P' | 'Q' | 'R' | 'S' | 'T', Pt>[] = []
  for (const Q of pts.filter((q) => dir(P, q) === '真北')) {
    for (const R of pts.filter((r) => dir(P, r) === '真東')) {
      for (const S of pts.filter((s) => dir(Q, s) === '真東' && dir(R, s) === '真北')) {
        for (const T of pts.filter((t) => dir(P, t) === '北東' && dir(S, t) === '真西')) sols.push({ P, Q, R, S, T })
      }
    }
  }
  certain('hg-suiron-094', sols, {
    'TはRから見て北西にある': (s) => dir(s.R, s.T) === '北西',
    'SはPから見て北東にある': (s) => dir(s.P, s.S) === '北東',
    'PとRの距離は、PとQの距離より長い': (s) => dist(s.P, s.R) > dist(s.P, s.Q),
    'Tは、QとSのちょうど中間にある': (s) => s.T[0] * 2 === s.Q[0] + s.S[0] && s.T[1] * 2 === s.Q[1] + s.S[1],
    'QはTから見て南西にある': (s) => dir(s.T, s.Q) === '南西',
  })
}

{ // hg-suiron-095: 男子 m 人・女子 f 人（m の1/3と f の1/4が自転車、自転車は10人、m＞f、どちらも1人以上）
  const n = range(1, 60)
  const sols = product([n, n]).filter(([m, f]) =>
    m % 3 === 0 && f % 4 === 0 && m / 3 + f / 4 === 10 && m > f)
  v.text('hg-suiron-095', grid(
    judge(sols, ([m, f]) => m + f >= 35),
    judge(sols, ([m]) => m / 3 >= 6),
  ))
}

{ // hg-suiron-096: 5人のジュース（o[i] は P・Q・R・S・T が選んだもの）
  const sols = permutations(['りんご', 'みかん', 'ぶどう', 'もも', 'いちご']).filter(([p, q, r, s]) =>
    q === 'ぶどう'
    && p !== 'りんご' && p !== 'みかん'
    && ![p, q, r].includes('いちご')
    && s !== 'りんご' && s !== 'いちご')
  unique('hg-suiron-096', sols, ([, , r]) => r)
}

{ // hg-suiron-097: 歩数（o は多い順）
  const sols = permutations(['P', 'Q', 'R', 'S', 'T']).filter((o) =>
    at(o, 'P') < at(o, 'Q') && at(o, 'S') > at(o, 'Q') && at(o, 'R') < at(o, 'T') && at(o, 'T') < at(o, 'Q'))
  v.text('hg-suiron-097', grid(
    judge(sols, (o) => at(o, 'P') === 1),
    judge(sols, (o) => at(o, 'Q') === 2),
  ))
}

{ // hg-suiron-098: 横1列6区画の駐車場（o[i] は左から i+1 番目。'空' は空き区画）
  const seen = new Set<string>()
  const sols = permutations(['A', 'B', 'C', 'D', '空', '空']).filter((o) => {
    const key = o.join(',')
    if (seen.has(key)) return false // 空き区画どうしの入れかえは同じ止まり方
    seen.add(key)
    const b = at(o, 'B')
    const c = at(o, 'C')
    const d = at(o, 'D')
    return at(o, 'A') === 0 // Aは左端
      && Math.abs(b - c) === 2 && o[(b + c) / 2] === '空' // BとCの間に1区画、そこは空き
      && d < 5 && o[d + 1] === '空' // Dのすぐ右は空き
  })
  certain('hg-suiron-098', sols, {
    '右端の区画は空いている': (o) => o[5] === '空',
    'Dは左から2番目の区画に止まっている': (o) => at(o, 'D') === 1,
    'BはCより左に止まっている': (o) => at(o, 'B') < at(o, 'C'),
    'BとCは隣り合って止まっている': (o) => Math.abs(at(o, 'B') - at(o, 'C')) === 1,
    '左から3番目の区画は空いている': (o) => o[2] === '空',
  })
}

{ // hg-suiron-099: 30人のサークル（[1年男子, 1年女子, 2年男子, 2年女子] を総当たり）
  const n = range(0, 30)
  const sols = product([n, n, n, n]).filter(([a, b, c, d]) =>
    a + b + c + d === 30
    && (a + b) - (c + d) === 4 // 1年生は2年生より4人多い
    && a + c === 18 // 男子は18人
    && d > b // 2年女子は1年女子より多い
    && b >= 1 && c >= 1)
  v.text('hg-suiron-099', grid(
    judge(sols, ([, , c]) => c >= 7),
    judge(sols, ([, b]) => b >= 6),
  ))
}

{ // hg-suiron-100: 玉の個数（1個以上）の発言
  const domain = range(1, 1000)
  const X = (n: number) => n % 6 === 0
  const Y = (n: number) => n % 2 === 0
  const Z = (n: number) => n % 3 === 0
  v.text('hg-suiron-100', which([
    implies(domain, Y, Z),
    implies(domain, Z, X),
    implies(domain, (n) => !X(n), (n) => !Y(n)),
  ]))
}

{ // hg-suiron-101: 4人の身長（整数cm・すべて異なる。条件に合わない枝は打ち切る）
  const cm = range(100, 220)
  const sols: Record<'P' | 'Q' | 'R' | 'S', number>[] = []
  for (const P of cm) {
    if (P >= 180) continue
    for (const Q of cm) {
      if (P + Q !== 170 * 2) continue
      for (const S of cm) {
        const R = S + 6 // RはSより6cm高い
        if (P + Q + R + S !== 165 * 4) continue
        if (new Set([P, Q, R, S]).size !== 4) continue
        if (!(P > Q && P > R && P > S)) continue // 最も高いのはP
        sols.push({ P, Q, R, S })
      }
    }
  }
  const rank = (s: Record<'P' | 'Q' | 'R' | 'S', number>, x: 'P' | 'Q' | 'R' | 'S') =>
    1 + (Object.values(s) as number[]).filter((h) => h > s[x]).length
  certain('hg-suiron-101', sols, {
    'Qは4人の中で2番目に背が高い': (s) => rank(s, 'Q') === 2,
    'Sは4人の中で最も背が低い': (s) => rank(s, 'S') === 4,
    'Rの身長は164cm以上である': (s) => s.R >= 164,
    'Pの身長は175cm以上である': (s) => s.P >= 175,
    'QとRの身長の差は5cm以上である': (s) => Math.abs(s.Q - s.R) >= 5,
  })
}

{ // hg-suiron-102: 値段15%上げ・個数20%減（値段 p 円・個数 n 個を総当たり。金額×10000で整数比較）
  const sols = product([range(1, 200).map((k) => k * 5), range(1, 200).map((k) => k * 5)]).map(([p, n]) => ({ p, n }))
  const before = (s: { p: number; n: number }) => s.p * s.n * 10000
  const after = (s: { p: number; n: number }) => s.p * (100 + 15) * s.n * (100 - 20) // 値段×個数×10000
  const always = (f: (s: { p: number; n: number }) => boolean) => judge(sols, f) === '正しい'
  v.text('hg-suiron-102', which([
    always((s) => after(s) * 100 === before(s) * (100 - 5)), // ア: 5%少ない
    always((s) => after(s) * 100 === before(s) * (100 - 8)), // イ: 8%少ない
    always((s) => s.n * (100 - 20) * (100 + 25) === s.n * 100 * 100), // ウ: 値上げ後の個数を25%増やすと元の個数
  ]))
}

{ // hg-suiron-103: 4チームのリーグ戦（勝ち2点・引き分け1点・負け0点）
  const T = ['A', 'B', 'C', 'D']
  const pts = (l: ReturnType<typeof leagueWithDraws>[number], x: string) => 2 * l.wins(x) + (3 - l.wins(x) - l.losses(x))
  const sols = leagueWithDraws(T).filter((l) =>
    pts(l, 'A') === 5 && l.losses('B') === 0 && pts(l, 'C') === 3 && l.draws === 2)
  unique('hg-suiron-103', sols, (l) => `${pts(l, 'B')}点`)
}

{ // hg-suiron-104: 4人の生まれた季節（o[i] は P・Q・R・S の季節）
  const sols = permutations(['春', '夏', '秋', '冬']).filter(([p, , r, s]) =>
    p !== '夏' && p !== '冬' && r !== '秋' && r !== '冬' && s !== '冬')
  certain('hg-suiron-104', sols, {
    'Qは冬に生まれた': ([, q]) => q === '冬',
    'Pは春に生まれた': ([p]) => p === '春',
    'Rは夏に生まれた': ([, , r]) => r === '夏',
    'Sは秋に生まれた': ([, , , s]) => s === '秋',
    '春に生まれたのはSである': ([, , , s]) => s === '春',
  })
}

{ // hg-suiron-105: 連続する4つの正の整数（n は最も小さい数）
  const sols = range(1, 100).map((n) => [n, n + 1, n + 2, n + 3]).filter((xs) => {
    const sum = xs.reduce((a, b) => a + b, 0)
    return sum >= 50 && sum < 60 && xs.filter((x) => x % 5 === 0).length === 1
  })
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
  v.text('hg-suiron-105', grid(
    judge(sols, (xs) => sum(xs) % 4 === 0),
    judge(sols, (xs) => sum(xs) >= 54),
  ))
}

{ // hg-suiron-106: 5人の得点の順（o は高い順）。Pの順位が決まるか
  const domain = permutations(['P', 'Q', 'R', 'S', 'T']).filter((o) =>
    at(o, 'Q') < at(o, 'P') && at(o, 'R') > at(o, 'P') && at(o, 'S') > at(o, 'R'))
  v.text('hg-suiron-106', sufficiency(domain,
    (o) => at(o, 'T') < at(o, 'Q'),
    (o) => at(o, 'T') < at(o, 'R'),
    (o) => String(at(o, 'P') + 1)))
}

{ // hg-suiron-107: 5つの建物（郵便局を原点、格子点で総当たり）
  const pts = grid2(-8, 8)
  const post: Pt = [0, 0]
  const sols: { bank: Pt; school: Pt; station: Pt; park: Pt }[] = []
  for (const school of pts.filter((p) => dir(post, p) === '真東')) {
    for (const bank of pts.filter((p) => dir(post, p) === '北東' && dir(school, p) === '真北')) {
      for (const station of pts.filter((p) => dir(post, p) === '南東' && dir(school, p) === '真南')) {
        for (const park of pts.filter((p) => dir(bank, p) === '真西' && dir(post, p) === '真北')) sols.push({ bank, school, station, park })
      }
    }
  }
  v.text('hg-suiron-107', grid(
    judge(sols, (s) => dir(s.park, s.station) === '南東'),
    judge(sols, (s) => dist(post, s.bank) === dist(post, s.school)),
  ))
}

{ // hg-suiron-108: 4月29日が金曜日の年の、7月の最初の日曜日（2000〜2099年で、4月29日が金曜日の年をすべて調べる）
  const days: string[] = []
  for (let y = 2000; y <= 2099; y++) {
    if (new Date(Date.UTC(y, 3, 29)).getUTCDay() !== 5) continue // 4月29日が金曜日
    const first = range(1, 7).find((d) => new Date(Date.UTC(y, 6, d)).getUTCDay() === 0)!
    days.push(`7月${first}日`)
  }
  unique('hg-suiron-108', days, (d) => d)
}

{ // hg-suiron-109: 水泳の6人（o は上位から）
  const sols = permutations(['A', 'B', 'C', 'D', 'E', 'F']).filter((o) =>
    at(o, 'B') - at(o, 'A') === 3 // AはBより上位で、間に2人
    && at(o, 'D') === at(o, 'C') + 1 // DはCのすぐ下
    && at(o, 'E') < at(o, 'C') // EはCより上位
    && at(o, 'F') !== 0 && at(o, 'F') !== 5) // Fは1位でも6位でもない
  v.text('hg-suiron-109', grid(
    judge(sols, (o) => at(o, 'C') <= 2),
    judge(sols, (o) => at(o, 'B') === 4),
  ))
}

{ // hg-suiron-110: 20枚のカードを3人で分ける（どの人も1枚以上・P＞Q＞R・P−R≦5）
  const n = range(1, 20)
  const sols = product([n, n, n]).filter(([p, q, r]) => p + q + r === 20 && p > q && q > r && p - r <= 5)
  certain('hg-suiron-110', sols, {
    'Rは4枚以上もらった': ([, , r]) => r >= 4,
    'Pは9枚もらった': ([p]) => p === 9,
    'Qは7枚もらった': ([, q]) => q === 7,
    'QとRの枚数の差は2枚以上である': ([, q, r]) => q - r >= 2,
    'Pは10枚以上もらった': ([p]) => p >= 10,
  })
}

{ // hg-suiron-111: 動物園の大人 a 人・子ども c 人（どちらも1人以上）の発言
  const domain = product([range(1, 300), range(1, 300)])
  const X = ([a, c]: number[]) => a + c >= 100
  const Y = ([a, c]: number[]) => a >= 2 * c
  const Z = ([, c]: number[]) => c <= 40
  v.text('hg-suiron-111', which([
    implies(domain, (x) => X(x) && Y(x), Z),
    implies(domain, (x) => Y(x) && Z(x), X),
    implies(domain, (x) => X(x) && !Z(x), Y),
  ]))
}

{ // hg-suiron-112: 5人の握力（整数kgで総当たり。P＋Q と R＋S の組を作ってから T を決める）
  const kg = range(1, 80)
  const sols: number[] = []
  for (const P of kg) for (const Q of kg) {
    if (P + Q !== 38 * 2) continue
    for (const R of kg) for (const S of kg) {
      if (R + S !== 27 * 2) continue
      for (const T of kg) if (P + Q + R + S + T === 32 * 5) sols.push(T)
    }
  }
  unique('hg-suiron-112', sols, (T) => `${T}kg`)
}

{ // hg-suiron-113: 男性 m 人・女性 w 人（合格者が整数になる人数で総当たり）
  const sols = product([range(1, 300), range(1, 300)]).filter(([m, w]) =>
    (m * 40) % 100 === 0 && (w * 60) % 100 === 0 // 合格者の人数は整数
    && (m * 40 + w * 60) === (m + w) * 48) // 全体の合格率48%（人数×100で比べる）
  v.text('hg-suiron-113', grid(
    judge(sols, ([m, w]) => m === 2 * w),
    judge(sols, ([m, w]) => w * (100 - 60) > m * (100 - 40)), // 不合格者（×100）
  ))
}

{ // hg-suiron-114: 4人のトーナメント（1回戦 A対B・C対D、決勝、3位決定戦）
  const sols: { wins: (x: string) => number; losses: (x: string) => number; champ: string; finalist: (x: string) => boolean }[] = []
  for (const w1 of ['A', 'B']) for (const w2 of ['C', 'D']) {
    const l1 = w1 === 'A' ? 'B' : 'A'
    const l2 = w2 === 'C' ? 'D' : 'C'
    for (const champ of [w1, w2]) for (const third of [l1, l2]) {
      const winners = [w1, w2, champ, third] // 4試合の勝者（全員が2試合する）
      const wins = (x: string) => winners.filter((y) => y === x).length
      sols.push({ wins, losses: (x) => 2 - wins(x), champ, finalist: (x) => x === w1 || x === w2 })
    }
  }
  const ok = sols.filter((t) => t.wins('A') === 1 && t.losses('A') === 1 && t.finalist('C'))
  v.text('hg-suiron-114', grid(
    judge(ok, (t) => t.champ === 'C'),
    judge(ok, (t) => t.champ === 'A'),
  ))
}

// hg-suiron-115〜117: 6人を受付・会場・片付けに2人ずつ（r[i] は A〜F の係）
const roles = product(['A', 'B', 'C', 'D', 'E', 'F'].map(() => ['受付', '会場', '片付け'])).filter((r) =>
  ['受付', '会場', '片付け'].every((k) => r.filter((x) => x === k).length === 2))
const team = roles.filter(([A, B, C, D, E]) => A !== B && C === '受付' && D === E)
const roleOf = (r: string[], x: string) => r['ABCDEF'.indexOf(x)]

{ // hg-suiron-115
  v.text('hg-suiron-115', grid(
    judge(team, (r) => roleOf(r, 'F') === '受付'),
    judge(team, (r) => [roleOf(r, 'A'), roleOf(r, 'B')].filter((x) => x === '受付').length === 1),
  ))
}

{ // hg-suiron-116: さらに Fは片付け係 → 会場係の2人
  unique('hg-suiron-116', team.filter((r) => roleOf(r, 'F') === '片付け'), (r) =>
    'ABCDEF'.split('').filter((x) => roleOf(r, x) === '会場').join('と'))
}

{ // hg-suiron-117: 1つ加わるだけで6人の係が1通りに決まる情報
  decisive('hg-suiron-117', team, {
    'Aは受付係だった': (r) => roleOf(r, 'A') === '受付',
    'Fは会場係だった': (r) => roleOf(r, 'F') === '会場',
    'DとFは違う係だった': (r) => roleOf(r, 'D') !== roleOf(r, 'F'),
    'Eは片付け係だった': (r) => roleOf(r, 'E') === '片付け',
    'Bは会場係だった': (r) => roleOf(r, 'B') === '会場',
  })
}

{ // hg-suiron-118: a＜b、最大公約数6・最小公倍数72
  const gcd2 = (x: number, y: number): number => (y === 0 ? x : gcd2(y, x % y))
  const sols = product([range(1, 200), range(1, 200)]).filter(([a, b]) =>
    a < b && gcd2(a, b) === 6 && (a * b) / gcd2(a, b) === 72)
  certain('hg-suiron-118', sols, {
    'aは6である': ([a]) => a === 6,
    'bは24以上である': ([, b]) => b >= 24,
    'aとbの差は6である': ([a, b]) => b - a === 6,
    'bはaの3倍である': ([a, b]) => b === 3 * a,
    'aとbの和は100以上である': ([a, b]) => a + b >= 100,
  })
}

{ // hg-suiron-119: 湖のほとりの5つの施設（案内所を原点、50m単位の格子点で総当たり。どの2つも別の場所）
  const pts = grid2(-20, 20)
  const A: Pt = [0, 0] // 案内所
  /** p が a と b を結ぶ線分の途中（両端を除く）にあるか */
  const between = (a: Pt, b: Pt, p: Pt) => {
    const cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
    const dot = (p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])
    const len2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2
    return cross === 0 && dot > 0 && dot < len2
  }
  const sols: { shop: Pt; boat: Pt; park: Pt; rest: Pt }[] = []
  for (const shop of pts.filter((p) => dir(A, p) === '真南' && dist(A, p) === 8)) { // 売店は案内所の真南400m
    for (const boat of pts.filter((p) => dir(shop, p) === '真東')) {
      for (const park of pts.filter((p) => dir(A, p) === '真東' && dir(boat, p) === '真北')) {
        for (const rest of pts.filter((p) => dir(A, p) === '南東' && between(park, boat, p))) {
          const all = [A, shop, boat, park, rest].map((p) => p.join(','))
          if (new Set(all).size === 5) sols.push({ shop, boat, park, rest })
        }
      }
    }
  }
  v.text('hg-suiron-119', grid(
    judge(sols, (s) => dir(A, s.boat) === '南東'),
    judge(sols, (s) => dir(s.shop, s.rest) === '北東'),
  ))
}

{ // hg-suiron-120: りんご r 個・みかん 18−r 個（どちらも1個以上）
  const domain = range(1, 17)
  v.text('hg-suiron-120', sufficiency(domain,
    (r) => 18 - r === 2 * r,
    (r) => 18 - r < 3 * r,
    (r) => String(r)))
}

// ===== hg-suiron-121〜168（3倍化の追加分・2回目） =====

{ // hg-suiron-121: ケーキの値段（o は高い順）
  const sols = permutations(['P', 'Q', 'R', 'S', 'T']).filter((o) =>
    at(o, 'P') < at(o, 'R') // PはRより高い
    && at(o, 'S') < at(o, 'P') && at(o, 'T') < at(o, 'S') // SはPより高く、Tより安い
    && at(o, 'S') < at(o, 'Q')) // QはSより安い
  v.text('hg-suiron-121', grid(
    judge(sols, (o) => at(o, 'Q') === 2),
    judge(sols, (o) => at(o, 'P') === 1),
  ))
}

{ // hg-suiron-122: ワゴン車の6席（i＝0〜5 の席は [列, 側]。列 0＝前・1＝中・2＝後、側 0＝左・1＝右。前列の右が運転席）
  const seats: [number, number][] = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]]
  const sols = permutations(['A', 'B', 'C', 'D', 'E', 'F']).map((o) => (x: string) => seats[at(o, x)]).filter((s) =>
    s('D')[0] === 0 && s('D')[1] === 1 // 運転したのはD
    && s('F')[1] === s('A')[1] && s('F')[0] === s('A')[0] + 1 // Aのすぐ後ろがF
    && s('B')[0] === s('C')[0]) // BとCは同じ列
  const behind = (s: (x: string) => [number, number], x: string, y: string) => s(y)[1] === s(x)[1] && s(y)[0] === s(x)[0] + 1
  certain('hg-suiron-122', sols, {
    'Aは前列の左側に座った': (s) => s('A')[0] === 0 && s('A')[1] === 0,
    'Eは中列の左側に座った': (s) => s('E')[0] === 1 && s('E')[1] === 0,
    'Bは後列の右側に座った': (s) => s('B')[0] === 2 && s('B')[1] === 1,
    'Fのすぐ後ろの席には、Cが座った': (s) => behind(s, 'F', 'C'),
    'Eのすぐ前の席には、Aが座った': (s) => behind(s, 'A', 'E'),
  })
}

{ // hg-suiron-123: 釣った魚 合計14匹（3人とも1匹以上、P＝2Q、Q＜R＜P）
  const n = range(1, 14)
  const sols = product([n, n, n]).filter(([p, q, r]) => p + q + r === 14 && p === 2 * q && q < r && r < p)
  unique('hg-suiron-123', sols, ([, , r]) => `${r}匹`)
}

{ // hg-suiron-124: 倍数の発言（N は正の整数）
  const domain = range(1, 1000)
  const X = (n: number) => n % 12 === 0
  const Y = (n: number) => n % 4 === 0
  const Z = (n: number) => n % 6 === 0
  v.text('hg-suiron-124', which([
    implies(domain, X, Y),
    implies(domain, Y, Z),
    implies(domain, (n) => Y(n) && Z(n), X),
  ]))
}

{ // hg-suiron-125: ボランティアの時間（1時間以上の整数。P＝10 が最長でほかは10未満）
  const n = range(1, 9)
  const sols = product([n, n, n, n]).map(([q, r, s, t]) => ({ P: 10, Q: q, R: r, S: s, T: t })).filter((x) => {
    const all = [x.P, x.Q, x.R, x.S, x.T]
    const sorted = [...all].sort((a, b) => a - b)
    return all.reduce((a, b) => a + b, 0) === 6 * 5 // 平均6時間
      && sorted[2] === 5 // 真ん中は5時間
      && x.Q === 2 * x.R && x.T > x.S
  })
  const rankLong = (x: Record<string, number>, k: string) => 1 + Object.values(x).filter((h) => h > x[k]).length
  v.text('hg-suiron-125', grid(
    judge(sols, (x) => rankLong(x, 'T') === 2),
    judge(sols, (x) => new Set(Object.values(x)).size < 5),
  ))
}

{ // hg-suiron-126: 先月の食品 f・日用品 d（今月は 1.2f と 0.8d で、比が 60:40）。金額は10倍して整数で比べる
  const sols = product([range(1, 300), range(1, 300)]).filter(([f, d]) => (12 * f) * 40 === (8 * d) * 60)
  v.text('hg-suiron-126', grid(
    judge(sols, ([f, d]) => 12 * f + 8 * d > 10 * (f + d)),
    judge(sols, ([f, d]) => f === d),
  ))
}

// hg-suiron-127〜129: 5チームの総当たり戦（勝ち3点・引き分け1点・負け0点）。引き分けありの全3^10通りを調べる
const r4league = (() => {
  const T = ['P', 'Q', 'R', 'S', 'T']
  return leagueWithDraws(T).map((l) => {
    const pts = (x: string) => 3 * l.wins(x) + (4 - l.wins(x) - l.losses(x))
    return { ...l, pts, T }
  }).filter((l) =>
    l.draws === 1 // 引き分けは1試合だけ
    && l.pts('P') === 10 && l.pts('Q') === 7
    && l.r('T', 'Q') === '○'
    && l.pts('R') > l.pts('S'))
})()

{ // hg-suiron-127
  v.text('hg-suiron-127', grid(
    judge(r4league, (l) => l.pts('R') > l.pts('Q')),
    judge(r4league, (l) => l.T.some((x) => l.pts(x) === 0)),
  ))
}

{ // hg-suiron-128: さらに S は T に勝った → T の勝ち点
  unique('hg-suiron-128', r4league.filter((l) => l.r('S', 'T') === '○'), (l) => `${l.pts('T')}点`)
}

{ // hg-suiron-129: 1つ加わるだけで全試合の結果が1通りに決まる情報
  const rank = (l: (typeof r4league)[number], x: string) => 1 + l.T.filter((y) => l.pts(y) > l.pts(x)).length
  decisive('hg-suiron-129', r4league, {
    'RはTに勝った': (l) => l.r('R', 'T') === '○',
    'Rは2勝した': (l) => l.wins('R') === 2,
    'Sの勝ち点は0点だった': (l) => l.pts('S') === 0,
    'Tは3勝した': (l) => l.wins('T') === 3,
    'Qの勝ち点は、5チームの中で2番目に多かった': (l) => rank(l, 'Q') === 2,
  })
}

{ // hg-suiron-130: 4人×4種目、1人2種目・各種目2人（m[人][種目] が true なら習っている。種目 0＝テニス・1＝水泳・2＝卓球・3＝ゴルフ）
  const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]
  const sols = product([pairs, pairs, pairs, pairs]).filter((m) =>
    [0, 1, 2, 3].every((s) => m.filter((p) => p.includes(s)).length === 2) // どの種目も2人
    && m[0].join() === '0,1' // Aはテニスと水泳
    && !m[2].some((s) => m[3].includes(s)) // CとDが2人とも習っている種目はない
    && m[3].includes(3)) // Dはゴルフ
  v.text('hg-suiron-130', grid(
    judge(sols, (m) => m[1].includes(1)),
    judge(sols, (m) => m[1].some((s) => m[3].includes(s))),
  ))
}

{ // hg-suiron-131: 異なる素数 P＞Q＞R、和は20
  const primes = range(2, 20).filter((n) => range(2, n - 1).every((d) => n % d !== 0))
  const sols = product([primes, primes, primes]).filter(([p, q, r]) => p > q && q > r && p + q + r === 20)
  certain('hg-suiron-131', sols, {
    'Pが選んだ数は11である': ([p]) => p === 11,
    'Qが選んだ数は5である': ([, q]) => q === 5,
    'PとQが選んだ数の差は6以上である': ([p, q]) => p - q >= 6,
    '3つの数の積は150より大きい': ([p, q, r]) => p * q * r > 150,
    'Rが選んだ数は2である': ([, , r]) => r === 2,
  })
}

{ // hg-suiron-132: 正直者とうそつき（H[x] が true なら正直者。発言の真偽が役と一致する割り当てを総当たり）
  const names = ['P', 'Q', 'R', 'S', 'T']
  const sols = product(names.map(() => [true, false])).map((b) => Object.fromEntries(names.map((x, i) => [x, b[i]]))).filter((H) => {
    const liars = names.filter((x) => !H[x]).length
    const said: Record<string, boolean> = {
      P: !H.Q, // Qはうそつきだ
      Q: !H.R || !H.S, // RとSのうち、少なくとも1人はうそつきだ
      R: H.T, // Tは正直者だ
      S: liars === 2, // うそつきは、ちょうど2人だ
      T: H.P && H.S, // PとSは、2人とも正直者だ
    }
    return names.every((x) => said[x] === H[x])
  })
  unique('hg-suiron-132', sols, (H) => {
    const honest = names.filter((x) => H[x])
    return honest.length === 1 ? `${honest[0]}だけ` : honest.length === 2 ? honest.join('と') : honest.join('、')
  })
}

{ // hg-suiron-133: 面接の順番（o は受けた順）
  const sols = permutations(['A', 'B', 'C', 'D', 'E', 'F']).filter((o) =>
    at(o, 'B') === 3 // Bは4番目
    && at(o, 'E') < at(o, 'A') && at(o, 'A') < at(o, 'B') // AはBより前で、Eより後
    && Math.abs(at(o, 'C') - at(o, 'D')) === 1) // CとDは続けて
  v.text('hg-suiron-133', grid(
    judge(sols, (o) => at(o, 'C') === 2),
    judge(sols, (o) => at(o, 'F') > at(o, 'B')),
  ))
}

{ // hg-suiron-134: 駅を原点に [東, 北]（m）。Qは東へ300m のあと北か南へ400m
  const park: Pt = [300, 400]
  const sols = ([[300, 400], [300, -400]] as Pt[]).filter((lib) => lib.join() !== park.join()) // 公園と図書館は別の場所
  const station: Pt = [0, 0]
  certain('hg-suiron-134', sols, {
    '図書館は、公園の真南にある': (lib) => dir(park, lib) === '真南',
    '公園は、駅から見て北東にある': () => dir(station, park) === '北東',
    '駅から公園までの直線距離は700mである': () => dist(station, park) === 700,
    '図書館は、駅の真南にある': (lib) => dir(station, lib) === '真南',
    '公園と図書館の距離は400mである': (lib) => dist(park, lib) === 400,
  })
}

{ // hg-suiron-135: 15問、正解 +5点・不正解 −2点・答えなし 0点で、得点26点（c 正解・w 不正解・u 答えなし）
  const n = range(0, 15)
  const sols = product([n, n, n]).filter(([c, w, u]) => c + w + u === 15 && 5 * c - 2 * w === 26)
  v.text('hg-suiron-135', grid(
    judge(sols, ([, , u]) => u > 0),
    judge(sols, ([c, w]) => c < w),
  ))
}

{ // hg-suiron-136: 100点満点・整数。平均70、P以外の平均66、Q以外の平均72、R＞S
  const sols: number[][] = []
  for (const p of range(0, 100)) for (const q of range(0, 100)) for (const r of range(0, 100)) {
    const s = 70 * 4 - p - q - r // 4人の合計は 70×4 点
    if (s < 0 || s > 100) continue
    if (q + r + s === 66 * 3 && p + r + s === 72 * 3 && r > s) sols.push([p, q, r, s])
  }
  v.text('hg-suiron-136', grid(
    judge(sols, ([p, q, r, s]) => (r + s) / 2 > (p + q + r + s) / 4),
    judge(sols, ([, q, r]) => r > q),
  ))
}

{ // hg-suiron-137: 本のページ数 T（各日のページ数は整数）。1日目 2/5、2日目 残りの1/3、3日目 残りの120ページ
  const sols = range(1, 3000).filter((t) => (2 * t) % 5 === 0 && (t - (2 * t) / 5) % 3 === 0).map((t) => {
    const d1 = (2 * t) / 5
    const d2 = (t - d1) / 3
    return { t, d1, d2, d3: t - d1 - d2 }
  }).filter((x) => x.d3 === 120)
  const always = (f: (x: (typeof sols)[number]) => boolean) => judge(sols, f) === '正しい'
  v.text('hg-suiron-137', which([
    always((x) => x.t === 450),
    always((x) => x.d2 === 60),
    always((x) => x.d1 === x.d3),
  ]))
}

// hg-suiron-138・139: 正方形のテーブル（席 s＝0〜7。辺は s÷2 の商〈0北・1東・2南・3西〉、辺の中の位置は s%2。正面は向かい側の辺の同じ位置）
const r4square = (() => {
  const side = (s: number) => Math.floor(s / 2)
  const face = (s: number) => ((side(s) + 2) % 4) * 2 + (s % 2)
  return permutations(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']).map((o) => {
    const seat = (x: string) => at(o, x)
    const sideOf = (x: string) => side(seat(x))
    const faceOf = (x: string) => o[face(seat(x))]
    return { sideOf, faceOf }
  }).filter(({ sideOf, faceOf }) =>
    sideOf('A') === sideOf('B') // AとBは同じ辺
    && faceOf('A') === 'C' // Aの正面はC
    && sideOf('D') === sideOf('E') // DとEは同じ辺
    && faceOf('F') === 'D') // Fの正面はD
})()

{ // hg-suiron-138
  v.text('hg-suiron-138', grid(
    judge(r4square, (s) => s.sideOf('C') === s.sideOf('F')),
    judge(r4square, (s) => s.faceOf('B') === 'G'),
  ))
}

{ // hg-suiron-139: 情報を加えたとき、8人の正面の人（正面の組）が1通りに決まるか
  type Sq = (typeof r4square)[number]
  const pairs = (s: Sq) => ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((x) => [x, s.faceOf(x)].sort().join('')).sort().join(' ')
  const info: Record<string, (s: Sq) => boolean> = {
    'Gの正面には、BかEが座った': (s) => ['B', 'E'].includes(s.faceOf('G')),
    'GとHは、同じ辺に座っていない': (s) => s.sideOf('G') !== s.sideOf('H'),
    'Eの正面にはHが座った': (s) => s.faceOf('E') === 'H',
    'Fと同じ辺に座ったのは、GかHのどちらかである': (s) => ['G', 'H'].some((x) => s.sideOf(x) === s.sideOf('F')),
    'Hの正面には、Dは座っていない': (s) => s.faceOf('H') !== 'D',
  }
  if (!sameChoices('hg-suiron-139', Object.keys(info))) v.match('hg-suiron-139', () => false, '検算の選択肢が問題の選択肢と一致しない')
  else {
    const ok = Object.keys(info).filter((k) => new Set(r4square.filter(info[k]).map(pairs)).size === 1)
    v.match('hg-suiron-139', (c) => ok.includes(c.trim()), `正面の組が1通りに決まる: ${ok.join(' / ') || 'なし'}`)
  }
}

{ // hg-suiron-140: 101〜104号室（左から）。room[i] は i 番目の部屋の人、pet[i] はその部屋のペット
  const sols = product([permutations(['A', 'B', 'C', 'D']), permutations(['犬', '猫', '小鳥', '金魚'])]).map(([room, pet]) => {
    const r = (x: string) => room.indexOf(x)
    const petOf = (x: string) => pet[r(x)]
    return { room, pet, r, petOf }
  }).filter((s) =>
    s.pet.indexOf('犬') === s.r('B') + 1 // 犬の人はBのすぐ右隣
    && s.petOf('C') === '猫' && s.r('C') !== 0 && s.r('C') !== 3 // Cは猫で、両端ではない
    && s.r('D') !== 3) // Dは104号室ではない
  certain('hg-suiron-140', sols, {
    'Dは犬を飼っている': (s) => s.petOf('D') === '犬',
    '金魚を飼っている人は、101号室に住んでいる': (s) => s.pet[0] === '金魚',
    'Bは102号室に住んでいる': (s) => s.r('B') === 1,
    'Aは104号室に住んでいる': (s) => s.r('A') === 3,
    'Cのすぐ右隣の部屋には、小鳥を飼っている人が住んでいる': (s) => s.pet[s.r('C') + 1] === '小鳥',
  })
}

{ // hg-suiron-141: 1〜8のカードを2枚ずつ（Pの和7・Qの積12・Rの差5）
  const sols: number[][][] = []
  const cards = range(1, 8)
  const pairsOf = (xs: number[]) => xs.flatMap((a, i) => xs.slice(i + 1).map((b) => [a, b]))
  for (const p of pairsOf(cards)) {
    const r1 = cards.filter((c) => !p.includes(c))
    for (const q of pairsOf(r1)) {
      const r2 = r1.filter((c) => !q.includes(c))
      for (const r of pairsOf(r2)) {
        const s = r2.filter((c) => !r.includes(c))
        if (p[0] + p[1] === 7 && q[0] * q[1] === 12 && Math.abs(r[0] - r[1]) === 5) sols.push([p, q, r, s])
      }
    }
  }
  v.text('hg-suiron-141', grid(
    judge(sols, ([, q]) => q.includes(6)),
    judge(sols, ([, , r]) => r[0] + r[1] === 8),
  ))
}

{ // hg-suiron-142: 荷物の重さ（0.25kg 刻みで 0〜15kg を調べる。境目の 4・4.5・5・6・7・8kg をふくむ）
  const domain = range(0, 60).map((k) => k / 4)
  const X = (w: number) => w >= 5
  const Y = (w: number) => w >= 4 && w < 6
  const Z = (w: number) => w > 5 && w <= 7
  v.text('hg-suiron-142', which([
    implies(domain, X, Z),
    implies(domain, Y, (w) => X(w) || Z(w)),
    implies(domain, (w) => Y(w) && Z(w), X),
  ]))
}

{ // hg-suiron-143: 5人の卓球の総当たり（引き分けなし）。全員2勝2敗、AはBとCに勝ち、BはCに勝った
  const sols = leagueWithDraws(['A', 'B', 'C', 'D', 'E']).filter((l) =>
    l.draws === 0
    && ['A', 'B', 'C', 'D', 'E'].every((x) => l.wins(x) === 2 && l.losses(x) === 2)
    && l.r('A', 'B') === '○' && l.r('A', 'C') === '○' && l.r('B', 'C') === '○')
  v.text('hg-suiron-143', grid(
    judge(sols, (l) => l.r('D', 'B') === '○' && l.r('E', 'B') === '○'),
    judge(sols, (l) => l.r('D', 'E') === '○'),
  ))
}

{ // hg-suiron-144: 管理棟 P を原点に [東, 北]（m）。炊事場 Q・シャワー室 S・バンガロー R・たき火広場 T。
  // PS＝d（d＞PQ＝240、20m 刻みで 2,000m まで調べる）。R は Q の真東かつ S の真北、T は P から北東・S から北西（T は 10m 刻みの格子点）
  const sols: { Q: Pt; R: Pt; T: Pt }[] = []
  const Q: Pt = [0, 240] // 炊事場は管理棟の真北240m
  const ptsR = grid2(0, 200).map(([x, y]) => [x * 10, y * 10] as Pt)
  const ptsT = grid2(0, 100).map(([x, y]) => [x * 10, y * 10] as Pt)
  for (const d of range(1, 100).map((k) => k * 20)) {
    if (!(d > dist([0, 0], Q))) continue // 管理棟とシャワー室の距離は、管理棟と炊事場の距離より長い
    const S: Pt = [d, 0] // シャワー室は管理棟の真東
    for (const R of ptsR) {
      if (!(dir(Q, R) === '真東' && dir(S, R) === '真北')) continue // バンガローは炊事場の真東・シャワー室の真北
      for (const T of ptsT) {
        if (dir([0, 0], T) === '北東' && dir(S, T) === '北西') sols.push({ Q, R, T })
      }
    }
  }
  v.text('hg-suiron-144', grid(
    judge(sols, (s) => dir(s.Q, s.T) === '南東'),
    judge(sols, (s) => dist(s.Q, s.T) === dist(s.R, s.T)),
  ))
}

{ // hg-suiron-145: アルバイトの時間（o は長い順）
  const sols = permutations(['P', 'Q', 'R', 'S', 'T']).filter((o) =>
    at(o, 'Q') < at(o, 'P') // QはPより長い
    && at(o, 'S') < at(o, 'R') && at(o, 'R') < at(o, 'T') // RはTより長く、Sより短い
    && at(o, 'P') === 2) // Pは3番目
  v.text('hg-suiron-145', grid(
    judge(sols, (o) => at(o, 'T') === 3),
    judge(sols, (o) => at(o, 'S') > at(o, 'P')),
  ))
}

{ // hg-suiron-146: 4人用の席（席 0＝進行方向・窓側、1＝進行方向・通路側、2＝逆向き・窓側、3＝逆向き・通路側。正面は 0↔2、1↔3）
  const bench = (s: number) => Math.floor(s / 2) // 0＝進行方向を向いた座席、1＝逆向き
  const isWindow = (s: number) => s % 2 === 0
  const face = (s: number) => (s + 2) % 4
  const sols = permutations(['P', 'Q', 'R', 'S']).filter((o) =>
    isWindow(at(o, 'P')) // Pは窓側
    && bench(at(o, 'Q')) === bench(at(o, 'P')) // QはPと同じ座席の隣
    && bench(at(o, 'R')) === 0) // Rは進行方向を向いた座席
  v.text('hg-suiron-146', grid(
    judge(sols, (o) => o[face(at(o, 'R'))] === 'P'),
    judge(sols, (o) => bench(at(o, 'P')) === 0),
  ))
}

{ // hg-suiron-147: 3kg の箱 x 箱・5kg の箱 y 箱（どちらも1箱以上）で合計41kg
  const n = range(1, 41)
  const sols = product([n, n]).filter(([x, y]) => 3 * x + 5 * y === 41)
  v.text('hg-suiron-147', grid(
    judge(sols, ([x]) => x >= 7),
    judge(sols, ([, y]) => y >= 8),
  ))
}

{ // hg-suiron-148: 福袋の中身（タオル・マグカップ・手ぬぐい・そのほかの品物の、空でない組合せをすべて調べる）
  const items = ['タオル', 'マグカップ', '手ぬぐい', 'そのほか']
  const domain = product(items.map(() => [true, false])).filter((b) => b.some((x) => x))
    .map((b) => new Set(items.filter((_, i) => b[i])))
  const X = (s: Set<string>) => s.has('タオル')
  const Y = (s: Set<string>) => s.has('タオル') && s.has('マグカップ')
  const Z = (s: Set<string>) => s.has('マグカップ') || s.has('手ぬぐい')
  v.text('hg-suiron-148', which([
    implies(domain, Y, X),
    implies(domain, Y, Z),
    implies(domain, (s) => !X(s), (s) => !Y(s)),
  ]))
}

{ // hg-suiron-149: 年齢（整数）。P＝Q＋4、R＝P−6、|S−R|＝3、合計115歳
  const sols: number[][] = []
  for (const q of range(0, 115)) for (const s of range(0, 115)) {
    const p = q + 4 // PはQより4歳年上
    const r = p - 6 // RはPより6歳年下
    if (r >= 0 && Math.abs(s - r) === 3 && p + q + r + s === 115) sols.push([p, q, r, s])
  }
  v.text('hg-suiron-149', grid(
    judge(sols, ([, , r, s]) => s < r),
    judge(sols, ([p, , , s]) => Math.abs(p - s) === 3),
  ))
}

{ // hg-suiron-150: 昨年の販売本数 L（本数はすべて整数になる L を調べる）。今年は 1.2L、通販の割合は 30%→25%
  const sols = range(1, 2000).filter((l) => (l * 3) % 10 === 0 && (l * 12) % 10 === 0 && (l * 12 * 25) % 1000 === 0).map((l) => {
    const now = (l * 12) / 10
    const mailLast = (l * 3) / 10
    const mailNow = (now * 25) / 100
    return { mailLast, mailNow, otherLast: l - mailLast, otherNow: now - mailNow }
  })
  v.text('hg-suiron-150', grid(
    judge(sols, (s) => s.mailNow < s.mailLast),
    judge(sols, (s) => s.otherNow * 10 === s.otherLast * 12),
  ))
}

// hg-suiron-151・152: Tシャツの色と飲み物（c[i]・d[i] は P・Q・R・S の色と飲み物）
const r4cafe = product([permutations(['赤', '青', '黄', '緑']), permutations(['コーヒー', '紅茶', '緑茶', 'ジュース'])]).filter(([c, d]) =>
  d[c.indexOf('赤')] === 'コーヒー' // 赤の人はコーヒー
  && c[0] === '青' && d[0] !== 'ジュース' // Pは青で、ジュースではない
  && d[1] === '緑茶' // Qは緑茶
  && c[2] !== '黄') // Rは黄ではない

{ // hg-suiron-151
  v.text('hg-suiron-151', grid(
    judge(r4cafe, ([c, d]) => d[c.indexOf('黄')] === 'コーヒー'),
    judge(r4cafe, ([c]) => c[3] === '赤'),
  ))
}

{ // hg-suiron-152: さらに黄の人は緑茶ではない → Qの色
  unique('hg-suiron-152', r4cafe.filter(([c, d]) => d[c.indexOf('黄')] !== '緑茶'), ([c]) => c[1])
}

{ // hg-suiron-153: 3人の年齢（整数）。合計36、P＞Q＞R。ア P＝R＋12、イ Q＝2R
  const n = range(0, 36)
  const domain = product([n, n, n]).filter(([p, q, r]) => p + q + r === 36 && p > q && q > r)
  v.text('hg-suiron-153', sufficiency(domain,
    ([p, , r]) => p === r + 12,
    ([, q, r]) => q === 2 * r,
    ([, , r]) => String(r)))
}

{ // hg-suiron-154: 家を原点に [東, 北]（m）。向きは 0＝北・1＝東・2＝南・3＝西（右に曲がると +1）
  const step = (p: Pt, h: number, m: number): Pt => [p[0] + [0, m, 0, -m][h], p[1] + [m, 0, -m, 0][h]]
  const sols: Pt[] = []
  for (const turn2 of [1, -1]) { // 2で右（+1）か左（−1）
    let h = 0
    let p = step([0, 0], h, 200)
    h = (h + turn2 + 4) % 4
    p = step(p, h, 300)
    h = (h + 1) % 4 // 3で右
    p = step(p, h, 500)
    sols.push(p)
  }
  v.text('hg-suiron-154', grid(
    judge(sols, (p) => dir([0, 0], p) === '真北'),
    judge(sols, (p) => dir([0, 0], p) === '南東'),
  ))
}

{ // hg-suiron-155: 2けたの N（6で割ると4余り、8で割ると6余る）
  const sols = range(10, 99).filter((n) => n % 6 === 4 && n % 8 === 6)
  v.text('hg-suiron-155', grid(
    judge(sols, (n) => n % 3 === 0),
    judge(sols, (n) => n % 5 === 0),
  ))
}

{ // hg-suiron-156: P を原点に [東, 北]。Q は北東、R は真東、QR＝PR、S は Q の真西で P から北西（距離は2乗で比べる）
  const d2 = (a: Pt, b: Pt) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
  const P0: Pt = [0, 0]
  const sols: { Q: Pt; R: Pt; S: Pt }[] = []
  const pts = grid2(-30, 30)
  for (const Q of pts.filter((p) => dir(P0, p) === '北東')) {
    for (const R of pts.filter((p) => dir(P0, p) === '真東' && d2(Q, p) === d2(P0, p))) {
      for (const S of pts.filter((p) => dir(Q, p) === '真西' && dir(P0, p) === '北西')) sols.push({ Q, R, S })
    }
  }
  v.text('hg-suiron-156', grid(
    judge(sols, (s) => dir(s.R, s.Q) === '北東'),
    judge(sols, (s) => d2(s.Q, s.S) === 4 * d2(P0, s.R)),
  ))
}

{ // hg-suiron-157: エレベーター（o[i] は i＋2 階で降りた人。下の階ほど先に降りる）
  const fl = (o: string[], x: string) => at(o, x) + 2
  const sols = permutations(['A', 'B', 'C', 'D', 'E', 'F']).filter((o) =>
    6 - (at(o, 'A') + 1) === 4 // Aが降りたとき、まだ4人が残っていた
    && fl(o, 'B') === fl(o, 'C') + 2 // BはCより2つ上の階
    && at(o, 'D') !== 5 // Dは最後ではない
    && fl(o, 'E') % 2 === 0 // Eは偶数の階
    && at(o, 'E') < at(o, 'F')) // EはFより先
  v.text('hg-suiron-157', grid(
    judge(sols, (o) => at(o, 'F') === 5),
    judge(sols, (o) => fl(o, 'C') === 6),
  ))
}

{ // hg-suiron-158: 3階建て・各階に左中右の3部屋（i＝0〜8 の部屋は 階＝1＋⌊i/3⌋、列＝i%3。'空' は空き部屋）
  const fl = (i: number) => 1 + Math.floor(i / 3)
  const col = (i: number) => i % 3
  const room = (f: number, c: number) => (f - 1) * 3 + c
  const sols = permutations(['A', 'B', 'C', 'D', 'E', 'F', '空1', '空2', '空3']).filter((o) => {
    const isEmpty = (i: number) => i >= 0 && i < 9 && o[i].startsWith('空')
    const r = (x: string) => at(o, x)
    const empties = range(0, 8).filter(isEmpty)
    return o.indexOf('空1') < o.indexOf('空2') && o.indexOf('空2') < o.indexOf('空3') // 空き部屋どうしは区別しない
      && [1, 2, 3].every((f) => empties.filter((i) => fl(i) === f).length === 1) // 空き部屋は各階に1つ
      && fl(r('A')) < 3 && isEmpty(r('A') + 3) // Aの真上は空き部屋
      && fl(r('B')) === fl(r('C')) && Math.abs(col(r('B')) - col(r('C'))) === 1 // BとCは同じ階で隣り合う
      && r('D') === room(3, 2) // Dは3階の右
      && fl(r('E')) > 1 && o[r('E') - 3] === 'F' // Eの真下はF
  })
  v.text('hg-suiron-158', grid(
    judge(sols, (o) => !o[room(3, 2) - 3].startsWith('空')),
    judge(sols, (o) => o[room(1, 1)].startsWith('空')),
  ))
}

{ // hg-suiron-159: 袋 P・Q・R の赤玉・白玉（どれも1個以上）。赤は合計10個、白は合計8個
  const sols: number[][] = []
  for (const [pr, qr, rr] of product([range(1, 10), range(1, 10), range(1, 10)])) {
    if (pr + qr + rr !== 10) continue // 赤は合計10個
    for (const [pw, qw, rw] of product([range(1, 8), range(1, 8), range(1, 8)])) {
      if (pw + qw + rw !== 8) continue // 白は合計8個
      if (pr + pw === 7 && pr > pw // Pは7個で赤のほうが多い
        && qw > qr // Qは白のほうが多い
        && rr === pr) sols.push([pr, pw, qr, qw, rr, rw]) // Rの赤はPの赤と同じ
    }
  }
  v.text('hg-suiron-159', grid(
    judge(sols, ([pr]) => pr >= 5),
    judge(sols, ([pr, pw, qr, qw, rr, rw]) => rr + rw > pr + pw && rr + rw > qr + qw),
  ))
}

{ // hg-suiron-160: P店 p 人・Q店 q 人（0〜300人の整数を調べる）
  const n = range(0, 300)
  const domain = product([n, n])
  const X = ([p, q]: number[]) => p > q
  const Y = ([p, q]: number[]) => p + q >= 120
  const Z = ([p]: number[]) => p >= 60
  v.text('hg-suiron-160', which([
    implies(domain, (d) => X(d) && Y(d), Z),
    implies(domain, (d) => Z(d) && !Y(d), X),
    implies(domain, (d) => X(d) && !Z(d), (d) => !Y(d)),
  ]))
}

{ // hg-suiron-161: 通勤時間（1分以上の整数）。3人の平均40分、PとQの平均36分
  const sols: number[][] = []
  for (const p of range(1, 120)) for (const q of range(1, 120)) {
    const r = 40 * 3 - p - q // 3人の合計は 40×3 分
    if (r >= 1 && p + q === 36 * 2) sols.push([p, q, r])
  }
  v.text('hg-suiron-161', grid(
    judge(sols, ([, , r]) => r < 40),
    judge(sols, ([p, q, r]) => r > p && r > q),
  ))
}

{ // hg-suiron-162: 1組 男子3k・女子2k、2組 男子m・女子2m（k、m は正の整数）。合わせると男女が等しい
  const n = range(1, 40)
  const sols = product([n, n]).filter(([k, m]) => 3 * k + m === 2 * k + 2 * m)
  v.text('hg-suiron-162', grid(
    judge(sols, ([k, m]) => 2 * m > 2 * k),
    judge(sols, ([k, m]) => 5 * k === 2 * (3 * m)),
  ))
}

{ // hg-suiron-163: 日曜日にしたこと（o[i] は P・Q・R・S がしたこと）
  const sols = permutations(['映画', '買い物', '釣り', '読書']).filter(([p, q, r]) =>
    p !== '映画' && p !== '釣り' && q === '買い物' && r !== '読書')
  v.text('hg-suiron-163', grid(
    judge(sols, ([, , r]) => r === '買い物'),
    judge(sols, ([p]) => p === '読書'),
  ))
}

{ // hg-suiron-164: 父 f 歳・子 48−f 歳（どちらも0歳以上の整数）
  const domain = range(0, 48)
  v.text('hg-suiron-164', sufficiency(domain,
    (f) => f - (48 - f) === 24,
    (f) => 48 - f >= 6 && f - 6 === 5 * (48 - f - 6),
    (f) => String(f)))
}

{ // hg-suiron-165: 記念写真（o は左から）。PはQのすぐ右、Rは端、SはTより左
  const sols = permutations(['P', 'Q', 'R', 'S', 'T']).filter((o) =>
    at(o, 'P') === at(o, 'Q') + 1 && (at(o, 'R') === 0 || at(o, 'R') === 4) && at(o, 'S') < at(o, 'T'))
  decisive('hg-suiron-165', sols, {
    'Sは左から2番目に並んだ': (o) => at(o, 'S') === 1,
    'Tは真ん中に並んだ': (o) => at(o, 'T') === 2,
    'Qは真ん中に並んだ': (o) => at(o, 'Q') === 2,
    'Tは右端に並んだ': (o) => at(o, 'T') === 4,
    'PとTは隣どうしに並んだ': (o) => Math.abs(at(o, 'P') - at(o, 'T')) === 1,
  })
}

{ // hg-suiron-166: P を原点に [東, 北]（km）。Q は真北2km、R は Q の真東（x km、1〜10km を調べる）、S は R の真南2km
  const P0: Pt = [0, 0]
  const sols = range(1, 10).map((x) => {
    const R: Pt = [x, 2]
    const S: Pt = [R[0], R[1] - 2]
    return { R, S }
  })
  v.text('hg-suiron-166', grid(
    judge(sols, (s) => dir(P0, s.R) === '北東'),
    judge(sols, (s) => dir(P0, s.S) === '南東'),
  ))
}

{ // hg-suiron-167: 赤と青のさいころ（目の和8、積は偶数）
  const sols = product([range(1, 6), range(1, 6)]).filter(([a, b]) => a + b === 8 && (a * b) % 2 === 0)
  v.text('hg-suiron-167', grid(
    judge(sols, ([a, b]) => a % 2 === 1 || b % 2 === 1),
    judge(sols, ([a, b]) => a === b),
  ))
}

{ // hg-suiron-168: 4チームのリーグ戦（引き分けなし）。Aは全勝、BはCに勝ち、Dは1勝
  const T = ['A', 'B', 'C', 'D']
  const sols = leagueWithDraws(T).filter((l) =>
    l.draws === 0 && l.wins('A') === 3 && l.r('B', 'C') === '○' && l.wins('D') === 1)
  v.text('hg-suiron-168', grid(
    judge(sols, (l) => T.some((x) => T.filter((y) => l.wins(y) === l.wins(x)).length === 3)),
    judge(sols, (l) => l.r('D', 'B') === '○' && l.r('D', 'C') === '○'),
  ))
}

// ===== hg-suiron-169〜216（3倍化の追加分・3回目） =====

{ // hg-suiron-169: 山の標高（o は高い順）
  const sols = permutations(['P', 'Q', 'R', 'S', 'T']).filter((o) =>
    at(o, 'Q') < at(o, 'R') // QはRより高い
    && at(o, 'P') < at(o, 'Q') // PはQより高い
    && o[0] !== 'P' // 最も高いのはPではない
    && at(o, 'T') > at(o, 'S')) // TはSより低い
  v.text('hg-suiron-169', grid(
    judge(sols, (o) => at(o, 'S') === 1),
    judge(sols, (o) => at(o, 'T') < at(o, 'R')),
  ))
}

{ // hg-suiron-170: 中央と東西南北の5部屋（座標で持ち、隣り合う＝距離1、東隣＝x が1大きい）
  const pos: Record<string, Pt> = { 北: [0, 1], 西: [-1, 0], 中央: [0, 0], 東: [1, 0], 南: [0, -1] }
  const adj = (a: string, b: string) => md(pos[a], pos[b]) === 1
  const sols = permutations(Object.keys(pos)).map((o) => (x: string) => o['PQRST'.indexOf(x)]).filter((r) =>
    pos[r('Q')][0] === pos[r('P')][0] + 1 && pos[r('Q')][1] === pos[r('P')][1] // QはPの東隣
    && r('R') === '南'
    && !adj(r('S'), r('T')))
  const user = (r: (x: string) => string, room: string) => [...'PQRST'].find((x) => r(x) === room)!
  certain('hg-suiron-170', sols, {
    '北の部屋は、SかTが使っている': (r) => ['S', 'T'].includes(user(r, '北')),
    'Pは中央の部屋を使っている': (r) => r('P') === '中央',
    'Qの部屋は、Rの部屋と隣り合っている': (r) => adj(r('Q'), r('R')),
    'Tは西の部屋を使っている': (r) => r('T') === '西',
    'Sの部屋は、Rの部屋と隣り合っている': (r) => adj(r('S'), r('R')),
  })
}

{ // hg-suiron-171: 栗拾い 合計15個（すべて異なる・1個以上・最多はPで7個・R＜Q＜S）
  const n = range(1, 15)
  const sols = product([n, n, n]).map(([q, r, s]) => ({ P: 7, Q: q, R: r, S: s })).filter((x) => {
    const all = Object.values(x)
    return all.reduce((a, b) => a + b, 0) === 15 && new Set(all).size === 4
      && [x.Q, x.R, x.S].every((k) => k < x.P) && x.R < x.Q && x.Q < x.S
  })
  v.text('hg-suiron-171', grid(
    judge(sols, (x) => x.S === 5),
    judge(sols, (x) => x.R === 1),
  ))
}

{ // hg-suiron-172: 定休日の曜日の発言
  const days = ['月', '火', '水', '木', '金', '土', '日']
  const X = (d: string) => d === '土' || d === '日'
  const Y = (d: string) => d !== '日'
  const Z = (d: string) => d === '土'
  v.text('hg-suiron-172', which([
    implies(days, (d) => X(d) && Y(d), Z),
    implies(days, Y, X),
    implies(days, Z, X),
  ]))
}

{ // hg-suiron-173: 4回の平均68点、5回の平均70点以上 → 5回目の最低点（0〜100点の整数）
  const ok = range(0, 100).filter((x) => (68 * 4 + x) >= 70 * 5)
  v.text('hg-suiron-173', `${Math.min(...ok)}点`)
}

{ // hg-suiron-174: 勝ち抜き戦（1試合目 P対Q、以後 R・S・T が直前の勝者に挑戦）。4試合の勝敗を総当たり
  const sols = product([0, 1, 2, 3].map(() => [0, 1])).map((res) => {
    const wins: Record<string, number> = { P: 0, Q: 0, R: 0, S: 0, T: 0 }
    let cur = 'P'
    const winners: string[] = []
    ;['Q', 'R', 'S', 'T'].forEach((c, k) => {
      const w = res[k] === 0 ? cur : c
      wins[w]++
      winners.push(w)
      cur = w
    })
    return { wins, champ: cur, winners }
  }).filter((x) => x.wins[x.champ] === 2 && x.wins.Q >= 1)
  v.text('hg-suiron-174', grid(
    judge(sols, (x) => x.wins.Q === 2),
    judge(sols, (x) => x.wins.P === 1),
  ))
}

{ // hg-suiron-175: 4人のペットと年齢
  const people = ['P', 'Q', 'R', 'S']
  const sols: { an: (x: string) => string; age: (x: string) => number; ageOf: (a: string) => number }[] = []
  for (const ans of permutations(['犬', '猫', 'うさぎ', 'インコ'])) for (const ages of permutations([1, 2, 3, 4])) {
    const an = (x: string) => ans[people.indexOf(x)]
    const age = (x: string) => ages[people.indexOf(x)]
    const ageOf = (a: string) => ages[ans.indexOf(a)]
    if (an('S') !== 'インコ' || an('P') === '猫' || ageOf('犬') !== 3 || age('Q') !== age('R') + 2) continue
    sols.push({ an, age, ageOf })
  }
  certain('hg-suiron-175', sols, {
    'Pは犬を飼っている': (s) => s.an('P') === '犬',
    'Rが飼っている動物は2歳以下である': (s) => s.age('R') <= 2,
    '猫を飼っているのはRである': (s) => s.an('R') === '猫',
    'インコは4歳である': (s) => s.ageOf('インコ') === 4,
    'うさぎは2歳である': (s) => s.ageOf('うさぎ') === 2,
  })
}

{ // hg-suiron-176: 面積24㎡の長方形（縦・横は整数m）
  const domain = range(1, 24).filter((h) => 24 % h === 0).map((h) => [h, 24 / h])
  v.text('hg-suiron-176', sufficiency(domain,
    ([h, w]) => 2 * (h + w) === 20,
    ([h, w]) => h === w - 2,
    ([h]) => `${h}`))
}

{ // hg-suiron-177: フリースロー（P 20本中70%、Q は20本より多く打ち60%。成功本数は整数）
  const pMade = 20 * 70 / 100
  const sols = range(21, 300).filter((n) => (n * 60) % 100 === 0).map((n) => ({ n, qMade: n * 60 / 100 }))
  v.text('hg-suiron-177', grid(
    judge(sols, (x) => pMade > x.qMade),
    judge(sols, (x) => (pMade + x.qMade) * 100 < 65 * (20 + x.n)),
  ))
}

{ // hg-suiron-178: 1〜12のカードから3枚（積72・和が奇数）
  const n = range(1, 12)
  const sols = product([n, n, n]).filter(([a, b, c]) => a < b && b < c && a * b * c === 72 && (a + b + c) % 2 === 1)
  certain('hg-suiron-178', sols, {
    '12のカードが含まれている': (t) => t.includes(12),
    '3枚の数の和は15以上である': (t) => t[0] + t[1] + t[2] >= 15,
    '3枚のうち、ちょうど2枚は偶数である': (t) => t.filter((x) => x % 2 === 0).length === 2,
    '最も小さい数は2以下である': (t) => t[0] <= 2,
    '3の倍数のカードが2枚以上ある': (t) => t.filter((x) => x % 3 === 0).length >= 2,
  })
}

{ // hg-suiron-179: 4人の向き（0北・1東・2南・3西。右に90度で +1）
  const D = ['北', '東', '南', '西']
  const right = (d: number) => (d + 1) % 4
  const left = (d: number) => (d + 3) % 4
  const opp = (d: number) => (d + 2) % 4
  const sols = permutations([0, 1, 2, 3]).map(([p, q, r, s]) => ({ P: p, Q: q, R: r, S: s })).filter((x) =>
    right(x.P) === x.Q && left(x.R) === opp(x.S) && D[x.Q] !== '東' && D[x.S] !== '北')
  certain('hg-suiron-179', sols, {
    'Pは南を向いている': (x) => D[x.P] === '南',
    'Qは北を向いている': (x) => D[x.Q] === '北',
    'Rは西を向いている': (x) => D[x.R] === '西',
    'Sは東を向いている': (x) => D[x.S] === '東',
    'RはPと反対の方角を向いている': (x) => x.R === opp(x.P),
  })
}

{ // hg-suiron-180: 駅伝の追い抜き（中継所は P,Q,R,S,T の順。f はゴールの順位の並び）
  const mid = ['P', 'Q', 'R', 'S', 'T']
  const passed = (f: string[], x: string) => mid.filter((y) => at(mid, y) < at(mid, x) && at(f, y) > at(f, x)).length
  const passedBy = (f: string[], x: string) => mid.filter((y) => at(mid, y) > at(mid, x) && at(f, y) < at(f, x)).length
  const sols = permutations(mid).filter((f) => passedBy(f, 'P') === 2 && passed(f, 'S') === 1 && passed(f, 'T') === 3)
  v.text('hg-suiron-180', grid(
    judge(sols, (f) => f[0] === 'T'),
    judge(sols, (f) => passedBy(f, 'S') === 0),
  ))
}

{ // hg-suiron-181: 飛行機の1列6席（A・B・C｜通路｜D・E・F）
  const seats = ['A', 'B', 'C', 'D', 'E', 'F']
  const sideOf = (s: string) => (at(seats, s) < 3 ? 0 : 1)
  const nextTo = (a: string, b: string) => sideOf(a) === sideOf(b) && Math.abs(at(seats, a) - at(seats, b)) === 1
  const sols = permutations(seats).map((o) => (x: string) => o['PQRSTU'.indexOf(x)]).filter((s) =>
    ['A', 'F'].includes(s('P')) && nextTo(s('Q'), s('R')) && ['C', 'D'].includes(s('S')) && sideOf(s('T')) !== sideOf(s('U')))
  v.text('hg-suiron-181', grid(
    judge(sols, (s) => sideOf(s('S')) !== sideOf(s('P'))),
    judge(sols, (s) => nextTo(s('T'), s('S'))),
  ))
}

// hg-suiron-182〜184: 東西に並んだ4軒（i＝0 が西の端）の人・屋根・通勤手段
const r5house = (() => {
  const out: { who: string[]; roof: string[]; way: string[] }[] = []
  for (const who of permutations(['P', 'Q', 'R', 'S'])) for (const roof of permutations(['赤', '青', '緑', '茶'])) for (const way of permutations(['電車', 'バス', '自転車', '徒歩'])) {
    if (at(who, 'P') !== 1) continue // Pは西から2番目
    if (at(roof, '赤') !== at(roof, '青') + 1) continue // 赤は青のすぐ東隣
    if (at(way, '自転車') !== 3) continue // 自転車の人は東の端
    if (roof[at(way, '徒歩')] !== '赤') continue // 徒歩の人の家は赤い屋根
    if (way[at(who, 'Q')] !== '電車' || roof[at(who, 'Q')] === '緑') continue // Qは電車で、屋根は緑ではない
    if (Math.abs(at(who, 'R') - at(roof, '緑')) !== 1) continue // Rの家は緑の家と隣り合う
    out.push({ who, roof, way })
  }
  return out
})()
const roofOf = (h: { who: string[]; roof: string[] }, x: string) => h.roof[at(h.who, x)]
const wayOf = (h: { who: string[]; way: string[] }, x: string) => h.way[at(h.who, x)]

{ // hg-suiron-182
  v.text('hg-suiron-182', grid(
    judge(r5house, (h) => roofOf(h, 'R') === '青'),
    judge(r5house, (h) => h.who[at(h.roof, '緑')] === 'R'),
  ))
}

{ // hg-suiron-183: さらに、バスの人の家は茶色の屋根
  unique('hg-suiron-183', r5house.filter((h) => h.roof[at(h.way, 'バス')] === '茶'), (h) => roofOf(h, 'P'))
}

{ // hg-suiron-184: 1つ加わるだけで1通りに決まる情報
  decisive('hg-suiron-184', r5house, {
    'Pは徒歩で通勤している': (h) => wayOf(h, 'P') === '徒歩',
    'Qの家の屋根は青い': (h) => roofOf(h, 'Q') === '青',
    'Rの家は西から3番目にある': (h) => at(h.who, 'R') === 2,
    'Sの家の屋根は緑である': (h) => roofOf(h, 'S') === '緑',
    'Rは自転車で通勤している': (h) => wayOf(h, 'R') === '自転車',
  })
}

{ // hg-suiron-185: 当選確実（40票、開票済み P15・Q11・R6）。Pが残りから x 票取ったとき、残りの分け方すべてで P が単独1位か
  const rest = 40 - (15 + 11 + 6)
  const safe = (x: number) => range(0, rest - x).every((q) => {
    const r = rest - x - q
    return 15 + x > 11 + q && 15 + x > 6 + r
  })
  const xs = range(0, rest).filter(safe)
  v.text('hg-suiron-185', `${Math.min(...xs)}票`)
}

{ // hg-suiron-186: 花瓶を割った1人（うそはちょうど2人）
  const people = ['P', 'Q', 'R', 'S', 'T']
  const truth = (c: string) => {
    const t: Record<string, boolean> = {}
    t.P = c === 'Q' || c === 'R'
    t.Q = c !== 'S'
    t.R = t.P // Pの言っていることは本当だ
    t.S = c === 'T'
    t.T = c !== 'T' && c !== 'Q'
    return t
  }
  const cands = people.filter((c) => Object.values(truth(c)).filter((b) => !b).length === 2)
  unique('hg-suiron-186', cands, (c) => people.filter((x) => !truth(c)[x]).join('と'))
}

{ // hg-suiron-187: 腕時計のずれ（正しい時刻からの進みを分で。q は Q のずれ）
  const sols = range(-30, 30).map((q) => ({ P: q + 4, Q: q, R: q + 4 - 6, S: 3 })).filter((x) => Math.abs(x.Q - x.S) === 1)
  v.text('hg-suiron-187', grid(
    judge(sols, (x) => Object.values(x).some((d) => d < 0)),
    judge(sols, (x) => Math.max(...Object.values(x)) - Math.min(...Object.values(x)) === 8),
  ))
}

{ // hg-suiron-188: 3チームの総当たり戦の得点（P対Q a-b、P対R c-d、Q対R e-f）
  const g = range(0, 10)
  const sols = product([g, g, g, g, g, g]).filter(([a, b, c, d, e, f]) =>
    a + c === 4 && b + d === 1 // P：得点4・失点1
    && b + e === 2 && a + f === 3 // Q：得点2・失点3
    && d + f === 1) // R：得点1
  v.text('hg-suiron-188', grid(
    judge(sols, ([, , c, d]) => c === d),
    judge(sols, ([a, b, , , e, f]) => a > b && f > e),
  ))
}

{ // hg-suiron-189: 偶数・奇数（1〜20枚で総当たり）
  const n = range(1, 20)
  const sols = product([n, n, n]).filter(([p, q, r]) => (p + q) % 2 === 1 && (q + r) % 2 === 0 && (q * r) % 2 === 1)
  v.text('hg-suiron-189', grid(
    judge(sols, ([p, , r]) => (p + r) % 2 === 0),
    judge(sols, ([p, q, r]) => (p * q * r) % 2 === 0),
  ))
}

{ // hg-suiron-190: 18,000円を働いた時間の比で分ける
  const p = 5
  const q = p - 1
  const r = q - 1
  v.num('hg-suiron-190', 18000 * p / (p + q + r))
}

{ // hg-suiron-191: レポートの提出順（o は提出の早い順）
  const no = (o: string[], x: string) => at(o, x) + 1
  const sols = permutations(['P', 'Q', 'R', 'S', 'T', 'U']).filter((o) =>
    no(o, 'P') === 3 && Math.abs(no(o, 'Q') - no(o, 'R')) === 3 && no(o, 'S') === no(o, 'U') + 1 && no(o, 'T') !== 6)
  certain('hg-suiron-191', sols, {
    'Tは2番目に提出した': (o) => no(o, 'T') === 2,
    'Qは1番目に提出した': (o) => no(o, 'Q') === 1,
    'Rは4番目に提出した': (o) => no(o, 'R') === 4,
    'UはTより先に提出した': (o) => no(o, 'U') < no(o, 'T'),
    'SはQより先に提出した': (o) => no(o, 'S') < no(o, 'Q'),
  })
}

{ // hg-suiron-192: 4つの町（P を原点、東を x・北を y にとる km 単位の座標）
  const P: Pt = [0, 0]
  const Q: Pt = [0, 12]
  const sols = product([[-5, 5], [-5, 5]]).map(([rx, sx]) => ({ R: [rx, 12] as Pt, S: [sx, 0] as Pt }))
    .filter((x) => dist(x.R, x.S) === 12)
  const sq = (a: Pt[]) => { // 4点を順に結んだ形が正方形か（4辺が等しく、対角線も等しい）
    const s = [0, 1, 2, 3].map((i) => dist(a[i], a[(i + 1) % 4]))
    return s.every((d) => Math.abs(d - s[0]) < 1e-9) && Math.abs(dist(a[0], a[2]) - dist(a[1], a[3])) < 1e-9
  }
  certain('hg-suiron-192', sols, {
    'QとSの距離は13kmである': (x) => Math.abs(dist(Q, x.S) - 13) < 1e-9,
    'Rは、Qの真東にある': (x) => x.R[1] === Q[1] && x.R[0] > Q[0],
    'Sは、Pの真西にある': (x) => x.S[1] === P[1] && x.S[0] < P[0],
    'PとRの距離は17kmである': (x) => Math.abs(dist(P, x.R) - 17) < 1e-9,
    '4つの町を順に結ぶと、正方形になる': (x) => sq([P, Q, x.R, x.S]),
  })
}

// hg-suiron-193・194: 2グループ（A：P・Q・R、B：S・T・U）の総当たり戦のあと、同じ順位どうしで1試合ずつ
const r5cup = (() => {
  const A = ['P', 'Q', 'R']
  const B = ['S', 'T', 'U']
  const out: { a: string[]; b: string[]; wins: Record<string, number>; beat: (x: string, y: string) => boolean; final: string[] }[] = []
  // グループ内の勝ち数がすべて異なる → 1位が2位・3位に、2位が3位に勝つ並び（a・b は1位から）
  for (const a of permutations(A)) for (const b of permutations(B)) for (const res of product([0, 1, 2].map(() => [0, 1]))) {
    const won = new Set<string>()
    const wins: Record<string, number> = {}
    for (const x of [...A, ...B]) wins[x] = 0
    for (const g of [a, b]) for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { wins[g[i]]++; won.add(`${g[i]}>${g[j]}`) }
    const final: string[] = []
    for (let k = 0; k < 3; k++) { // k＝0 決勝戦、1 3位決定戦、2 5位決定戦
      const [w, l] = res[k] === 0 ? [a[k], b[k]] : [b[k], a[k]]
      wins[w]++
      won.add(`${w}>${l}`)
      final.push(w)
    }
    out.push({ a, b, wins, beat: (x, y) => won.has(`${x}>${y}`), final })
  }
  return out.filter((s) => s.wins.T === 3 && s.beat('S', 'U') && s.wins.R === s.wins.U)
})()

{ // hg-suiron-193
  v.text('hg-suiron-193', grid(
    judge(r5cup, (s) => s.wins.S === 2),
    judge(r5cup, (s) => s.a[0] === 'P'), // 決勝戦に出るのはAグループ1位
  ))
}

{ // hg-suiron-194: さらに、PとSの勝ち数が同じ
  unique('hg-suiron-194', r5cup.filter((s) => s.wins.P === s.wins.S), (s) => `${s.wins.Q}勝`)
}

{ // hg-suiron-195: ある月の2回目の水曜日（月の日数28〜31日、1日の曜日 0日〜6土 をすべて調べる）
  const dow = ['日', '月', '火', '水', '木', '金', '土']
  const domain = product([range(28, 31), range(0, 6)]).map(([len, first]) => ({ len, first }))
  const day = (m: { first: number }, d: number) => dow[(m.first + d - 1) % 7]
  v.text('hg-suiron-195', sufficiency(domain,
    (m) => day(m, 1) === '金',
    (m) => m.len === 30 && day(m, 30) === '土',
    (m) => `${range(1, m.len).filter((d) => day(m, d) === '水')[1]}`))
}

{ // hg-suiron-196: 3クラス×4種目（各種目の順位の並べ方 3!＝6 通りを4種目分）
  const E = ['綱引き', '玉入れ', 'リレー', '大縄跳び']
  const pts = (rank: number) => 4 - rank // 1位3点・2位2点・3位1点
  const sols = product(E.map(() => permutations([1, 2, 3]))).filter((rs) => { // rs[e] は [1組の順位, 2組, 3組]
    const total = (c: number) => rs.reduce((t, r) => t + pts(r[c]), 0)
    const firstOf1 = E.filter((_, e) => rs[e][0] === 1)
    return total(0) === 10 && total(1) === 8 && total(2) === 6
      && firstOf1.length === 2 && firstOf1.includes('綱引き') && firstOf1.includes('玉入れ')
      && rs.filter((r) => r[1] === 3).length === 1
  })
  v.text('hg-suiron-196', grid(
    judge(sols, (rs) => rs.every((r) => r[2] !== 1)),
    judge(sols, (rs) => rs[at(E, '綱引き')][1] === 2),
  ))
}

{ // hg-suiron-197: 正直者とうそつき（true＝正直者）
  const sols = product([0, 1, 2, 3].map(() => [true, false])).map(([P, Q, R, S]) => ({ P, Q, R, S })).filter((h) => {
    const liars = Object.values(h).filter((x) => !x).length
    return h.P === (!h.Q && !h.S) && h.Q === h.R && h.R === (liars % 2 === 1) && h.S === !h.P
  })
  unique('hg-suiron-197', sols, (h) => {
    const ls = ['P', 'Q', 'R', 'S'].filter((x) => !h[x as 'P'])
    return ls.length === 1 ? `${ls[0]}だけ` : ls.join('と')
  })
}

{ // hg-suiron-198: 審査員5人（0〜10点の整数）。上下を1つずつ除いた3人の平均が得点
  const n = range(0, 10)
  const sols = product([n, n, n, n, n]).map((s) => [...s].sort((a, b) => a - b)).filter((s) =>
    s.reduce((a, b) => a + b, 0) === 41 && (s[1] + s[2] + s[3]) === 8 * 3)
  v.text('hg-suiron-198', grid(
    judge(sols, (s) => s[0] <= 6),
    judge(sols, (s) => s.includes(9)),
  ))
}

{ // hg-suiron-199: 円形8席（席番号 0〜7、正面は4つ離れた席）
  const sols = permutations(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']).map((o) => (x: string) => at(o, x)).filter((s) => {
    const opp = (x: string, y: string) => (s(x) - s(y) + 8) % 8 === 4
    const adj = (x: string, y: string) => [1, 7].includes((s(x) - s(y) + 8) % 8)
    return opp('A', 'B') && adj('F', 'A') && adj('G', 'B') && adj('C', 'D') && adj('C', 'E') && !adj('H', 'A')
  })
  const opp = (s: (x: string) => number, x: string, y: string) => (s(x) - s(y) + 8) % 8 === 4
  const adj = (s: (x: string) => number, x: string, y: string) => [1, 7].includes((s(x) - s(y) + 8) % 8)
  v.text('hg-suiron-199', grid(
    judge(sols, (s) => adj(s, 'G', 'A')),
    judge(sols, (s) => opp(s, 'H', 'C')),
  ))
}

{ // hg-suiron-200: 人口密度（Q市の面積・人口をいろいろな値にして比べる）
  const sols = product([range(1, 20), range(1, 20)]).map(([area, pop]) => ({
    Q: pop / area, P: (pop * 1.5) / (area * 2), R: (pop / 2) / (area * 3 / 4),
  }))
  v.text('hg-suiron-200', grid(
    judge(sols, (d) => d.Q > d.P && d.Q > d.R),
    judge(sols, (d) => d.R > d.P),
  ))
}

{ // hg-suiron-201: 12分おきと18分おき（午前7時を0分として、1日の分で調べる）
  const both = range(1, 17 * 60).filter((t) => t % 12 === 0 && t % 18 === 0)
  v.text('hg-suiron-201', grid(
    judge([both], (b) => b[0] === 30),
    judge([both], (b) => b.includes(5 * 60)),
  ))
}

{ // hg-suiron-202: レジの前の1列（列の人数 n と、P・Q・R の前からの番号を総当たり）
  const sols = range(1, 30).flatMap((n) => product([range(1, n), range(1, n), range(1, n)])
    .map(([p, q, r]) => ({ n, p, q, r })))
    .filter((x) => new Set([x.p, x.q, x.r]).size === 3
      && x.p === 4 // Pは前から4番目
      && x.n - x.q + 1 === 3 // Qは後ろから3番目
      && Math.abs(x.p - x.q) - 1 === 2 // PとQの間に2人
      && x.r > x.p) // RはPより後ろ
  const back = (x: { n: number }, k: number) => x.n - k + 1 // 前から k 番目は、後ろから何番目か
  certain('hg-suiron-202', sols, {
    '列に並んでいるのは9人である': (x) => x.n === 9,
    'Rは、Qより前にいる': (x) => x.r < x.q,
    'Qは、前から6番目にいる': (x) => x.q === 6,
    'Pは、後ろから5番目にいる': (x) => back(x, x.p) === 5,
    'Rは、後ろから2番目にいる': (x) => back(x, x.r) === 2,
  })
}

{ // hg-suiron-203: 交差点の4つの角（座標 東＝x、北＝y）
  const corner: Record<string, Pt> = { 北東: [1, 1], 北西: [-1, 1], 南東: [1, -1], 南西: [-1, -1] }
  const sols = permutations(Object.keys(corner)).map((o) => (x: string) => corner[o[['銀行', '郵便局', 'コンビニ', '薬局'].indexOf(x)]]).filter((c) => {
    const northOf = (a: Pt, b: Pt) => a[0] === b[0] && a[1] > b[1]
    const eastOf = (a: Pt, b: Pt) => a[1] === b[1] && a[0] > b[0]
    return northOf(c('銀行'), c('郵便局')) && !eastOf(c('コンビニ'), c('銀行')) && c('薬局') !== corner['南東']
  })
  certain('hg-suiron-203', sols, {
    '銀行は、北東の角にある': (c) => c('銀行') === corner['北東'],
    'コンビニは、西側の角にある': (c) => c('コンビニ')[0] < 0,
    '薬局は、北側の角にある': (c) => c('薬局')[1] > 0,
    'コンビニは、薬局の真西にある': (c) => c('コンビニ')[1] === c('薬局')[1] && c('コンビニ')[0] < c('薬局')[0],
    '郵便局は、南側の角にある': (c) => c('郵便局')[1] < 0,
  })
}

{ // hg-suiron-204: 本棚の5冊（o は左から）
  const sols = permutations(['国語', '数学', '英語', '理科', '社会']).filter((o) =>
    at(o, '数学') === 2 && at(o, '英語') === at(o, '数学') + 1 && Math.abs(at(o, '国語') - at(o, '理科')) !== 1 && o[0] !== '社会')
  v.text('hg-suiron-204', grid(
    judge(sols, (o) => at(o, '国語') === 1),
    judge(sols, (o) => at(o, '社会') > at(o, '数学')),
  ))
}

// hg-suiron-205・206: 4つの水槽の金魚（どれも2匹以上）
const r5fish = product([range(2, 30), range(2, 30), range(2, 30), range(2, 30)]).filter(([p, q, r, s]) =>
  p + q === 11 && q + r === 9 && r + s === 12 && p > s)

{ // hg-suiron-205
  v.text('hg-suiron-205', grid(
    judge(r5fish, (x) => x.reduce((a, b) => a + b, 0) === 23),
    judge(r5fish, ([, , r]) => r === 7),
  ))
}

{ // hg-suiron-206: さらに、同じ数の水槽が2つある
  unique('hg-suiron-206', r5fish.filter((x) => new Set(x).size === 3), ([, , , s]) => `${s}匹`)
}

{ // hg-suiron-207: 登校した時刻（Pを0分。同時に登校した人はいない）
  // 時刻を分単位で考えても、30秒単位で考えても同じ判定になることも確かめる（分より細かい時刻を前提にしない）
  const P = 0
  const Q = P - 6 // Pより6分早い
  const R = P + 2 // Pより2分遅い
  const order = (x: Record<string, number>) => Object.keys(x).sort((a, b) => x[a] - x[b])
  const judgeBy = (step: number) => {
    const t = range(-60, 60).map((k) => k * step)
    const sols = product([t, t]).map(([s, tt]) => ({ P, Q, R, S: s, T: tt })).filter((x) =>
      Math.abs(x.S - x.Q) === 3 && x.S < x.T && x.T < x.P && new Set(Object.values(x)).size === 5)
    return grid(
      judge(sols, (x) => at(order(x), 'T') === 2),
      judge(sols, (x) => x.Q < x.S),
    )
  }
  const g = judgeBy(1)
  if (g !== judgeBy(0.5)) v.match('hg-suiron-207', () => false, `分単位（${g}）と30秒単位（${judgeBy(0.5)}）で判定が変わる`)
  else v.text('hg-suiron-207', g)
}

{ // hg-suiron-208: 4人がけの円卓2つ（席 0〜3 が一方、4〜7 がもう一方。同じ円卓で番号の差が2なら正面、1か3なら隣）
  const tab = (i: number) => Math.floor(i / 4)
  const opp = (i: number, j: number) => tab(i) === tab(j) && (i - j + 4) % 4 === 2
  const nb = (i: number, j: number) => tab(i) === tab(j) && [1, 3].includes((i - j + 4) % 4)
  const sols = permutations(range(0, 7)).map((o) => (x: string) => o['PQRSTUVW'.indexOf(x)]).filter((s) =>
    opp(s('P'), s('Q')) && nb(s('R'), s('S')) && tab(s('T')) === tab(s('U')) && tab(s('V')) !== tab(s('P')))
  v.text('hg-suiron-208', grid(
    judge(sols, (s) => tab(s('T')) === tab(s('R'))),
    judge(sols, (s) => opp(s('V'), s('R'))),
  ))
}

{ // hg-suiron-209: 平均72点で記録、Pを15点低く記録していた
  v.num('hg-suiron-209', (72 * 5 + 15) / 5)
}

{ // hg-suiron-210: 社員200人の30%が自転車、そのうち40%が女性
  const bike = 200 * 30 / 100
  const women = bike * 40 / 100
  const men = bike - women
  v.text('hg-suiron-210', grid(
    judge([0], () => men === 36),
    judge([0], () => men === women * 1.5),
  ))
}

{ // hg-suiron-211: 6試合で勝ち点10（勝ち3・引き分け1・負け0）
  const sols = product([range(0, 6), range(0, 6), range(0, 6)]).filter(([w, d, l]) => w + d + l === 6 && 3 * w + d === 10)
  v.text('hg-suiron-211', grid(
    judge(sols, ([w, d]) => w > d),
    judge(sols, ([, , l]) => l > 0),
  ))
}

{ // hg-suiron-212: 4人×4冊の読んだ・読まないを 2^16 通り総当たり
  const people = ['P', 'Q', 'R', 'S']
  const books = ['W', 'X', 'Y', 'Z']
  const sols = product(range(0, 15).map(() => [0, 1])).map((b) => (p: string, k: string) => b[at(people, p) * 4 + at(books, k)] === 1).filter((r) =>
    people.map((p) => books.filter((k) => r(p, k)).length).join() === '3,2,1,2'
    && books.map((k) => people.filter((p) => r(p, k)).length).join() === '3,1,2,2'
    && r('Q', 'X') // Xを読んだのはQ（Xは1人なのでQだけ）
    && books.every((k) => !(r('R', k) && r('S', k))))
  v.text('hg-suiron-212', grid(
    judge(sols, (r) => r('Q', 'Y')),
    judge(sols, (r) => r('S', 'W')),
  ))
}

{ // hg-suiron-213: あめ（4個ずつで13個余る。6個ずつだと最後の1人は1〜5個）
  const sols = range(2, 100).filter((n) => {
    const candy = 4 * n + 13
    const last = candy - 6 * (n - 1)
    return last >= 1 && last <= 5
  })
  v.text('hg-suiron-213', grid(
    judge(sols, (n) => n === 8),
    judge(sols, (n) => (4 * n + 13) % 2 === 1),
  ))
}

{ // hg-suiron-214: お弁当のおかず（から揚げ・卵焼き・ウインナーの入る・入らない。1種類以上）
  const domain = product([[true, false], [true, false], [true, false]]).filter((x) => x.some(Boolean))
  const X = ([k, t]: boolean[]) => k || t
  const Y = ([k]: boolean[]) => k
  const Z = ([, t]: boolean[]) => !t
  v.text('hg-suiron-214', which([
    implies(domain, Y, X),
    implies(domain, (x) => X(x) && Z(x), Y),
    implies(domain, (x) => !Z(x), X),
  ]))
}

{ // hg-suiron-215: 掃除当番（o は月〜金の順の人）
  const sols = permutations(['P', 'Q', 'R', 'S', 'T']).filter((o) =>
    o[2] === 'P' && at(o, 'Q') < at(o, 'R') && Math.abs(at(o, 'S') - at(o, 'T')) !== 1 && o[0] !== 'S')
  decisive('hg-suiron-215', sols, {
    'Tは、月曜日に当番をした': (o) => o[0] === 'T',
    'Qは、火曜日に当番をした': (o) => o[1] === 'Q',
    'Sは、火曜日に当番をした': (o) => o[1] === 'S',
    'Rは、金曜日に当番をした': (o) => o[4] === 'R',
    'Sは、木曜日に当番をした': (o) => o[3] === 'S',
    'Tは、Rより後の曜日に当番をした': (o) => at(o, 'T') > at(o, 'R'),
  })
}

{ // hg-suiron-216: 右が北になるように置いた地図（地図の向き → 実際の方角。座標は 東＝x、北＝y）
  // ふつうの置き方（上が北）での、地図の向きが指す方角。地図を回すと、4つの向きが同じだけ回る
  const usual: Record<string, Pt> = { 上: [0, 1], 右: [1, 0], 下: [0, -1], 左: [-1, 0] }
  const turnLeft = (p: Pt): Pt => [-p[1], p[0]] // 左に90度回す
  const turnK = (p: Pt, k: number) => range(1, k).reduce((a) => turnLeft(a), p)
  const k = range(0, 3).find((i) => { const r = turnK(usual['右'], i); return r[0] === 0 && r[1] === 1 })! // 「右」が北を向く回し方
  const mapDir = Object.fromEntries(Object.entries(usual).map(([side, p]) => [side, turnK(p, k)])) as Record<string, Pt>
  const school: Pt = [0, 0]
  const sols = range(1, 5).map((d) => ({
    station: [school[0] + mapDir['上'][0] * d, school[1] + mapDir['上'][1] * d] as Pt, // 駅は学校の真上
    park: [school[0] + mapDir['左'][0] * d, school[1] + mapDir['左'][1] * d] as Pt, // 公園は学校の真左（同じ距離）
  }))
  v.text('hg-suiron-216', grid(
    judge(sols, (x) => dir(school, x.station) === '真東'),
    judge(sols, (x) => dir(x.station, x.park) === '北西'),
  ))
}

v.done()
