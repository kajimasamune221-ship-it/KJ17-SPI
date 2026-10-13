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

v.done()
