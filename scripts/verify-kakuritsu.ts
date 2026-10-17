/**
 * 確率（higengo/kakuritsu）の検算。
 * 各問題で「同様に確からしい根元事象の総当たり列挙」と「公式（確率の積・和・余事象）」の両方を
 * 問題文の条件から求め、両者が一致したときだけ、その分数を選択肢と突き合わせる。
 * 1試合に勝つ確率が 2/3 のような場合は、勝ち2つ・負け1つの「同様に確からしい3通り」として列挙する。
 */
import { verify, C, P, product, permutations, gcd } from './verify-lib.ts'

const v = verify('higengo', 'kakuritsu')

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const D = range(1, 6) // さいころの目

/** items から k 個を選ぶ組合せをすべて列挙する */
function combinations<T>(items: T[], k: number): T[][] {
  if (k === 0) return [[]]
  if (items.length < k) return []
  const [head, ...rest] = items
  return [...combinations(rest, k - 1).map((c) => [head, ...c]), ...combinations(rest, k)]
}

/** 同じものを使わずに k 個を順に取り出す並びをすべて列挙する（戻さない取り出し） */
function draws<T>(items: T[], k: number): T[][] {
  const positions: number[][] = Array.from({ length: k }, () => range(0, items.length - 1))
  return product(positions)
    .filter((idx) => new Set(idx).size === k)
    .map((idx) => idx.map((i) => items[i]))
}

// ---- 分数の計算（公式側） ----
type F = [number, number]
const f = (n: number, d = 1): F => { const g = gcd(n, d) || 1; return [n / g, d / g] }
const mul = (...xs: F[]): F => xs.reduce((a, b) => f(a[0] * b[0], a[1] * b[1]), f(1))
const add = (...xs: F[]): F => xs.reduce((a, b) => f(a[0] * b[1] + b[0] * a[1], a[1] * b[1]), f(0))
const sub = (a: F, b: F): F => f(a[0] * b[1] - b[0] * a[1], a[1] * b[1])
const comp = (a: F): F => sub(f(1), a) // 余事象

/** 総当たり（有利な数 / 全体の数）と公式の分数が一致したときだけ選択肢と照合する */
function check(id: string, favorable: number, total: number, formula: F) {
  const [a, b] = f(favorable, total)
  if (a !== formula[0] || b !== formula[1]) {
    v.match(id, () => false, `総当たり ${a}/${b} と公式 ${formula[0]}/${formula[1]} が不一致`)
    return
  }
  v.frac(id, favorable, total)
}

{ // hg-kakuritsu-001: 大小2個のさいころ、目の和が9
  const all = product([D, D])
  const fav = all.filter(([a, b]) => a + b === 9).length
  check('hg-kakuritsu-001', fav, all.length, f(13 - 9, 36))
}

{ // hg-kakuritsu-002: 15本中当たり4本、同時に2本引いて2本とも当たり
  const tickets = range(1, 15).map((i) => i <= 4)
  const all = combinations(tickets, 2)
  const fav = all.filter((c) => c.every((x) => x)).length
  check('hg-kakuritsu-002', fav, all.length, f(C(4, 2), C(15, 2)))
}

{ // hg-kakuritsu-003: さいころを3回、少なくとも1回は偶数
  const all = product([D, D, D])
  const fav = all.filter((xs) => xs.some((x) => x % 2 === 0)).length
  check('hg-kakuritsu-003', fav, all.length, comp(mul(f(3, 6), f(3, 6), f(3, 6))))
}

{ // hg-kakuritsu-004: 赤5白3、戻して2回、2回とも赤
  const balls = [...Array(5).fill('赤'), ...Array(3).fill('白')]
  const all = product([balls, balls])
  const fav = all.filter(([a, b]) => a === '赤' && b === '赤').length
  check('hg-kakuritsu-004', fav, all.length, mul(f(5, 8), f(5, 8)))
}

{ // hg-kakuritsu-005: 赤2白4、同時に2枚、赤と白が1枚ずつ
  const cards = [...Array(2).fill('赤'), ...Array(4).fill('白')]
  const all = combinations(cards, 2)
  const fav = all.filter(([a, b]) => a !== b).length
  check('hg-kakuritsu-005', fav, all.length, f(C(2, 1) * C(4, 1), C(6, 2)))
}

{ // hg-kakuritsu-006: 大小2個のさいころ、目の積が奇数
  const all = product([D, D])
  const fav = all.filter(([a, b]) => (a * b) % 2 === 1).length
  check('hg-kakuritsu-006', fav, all.length, mul(f(3, 6), f(3, 6)))
}

{ // hg-kakuritsu-007: 3枚の硬貨、ちょうど2枚が表
  const coin = ['表', '裏']
  const all = product([coin, coin, coin])
  const fav = all.filter((xs) => xs.filter((x) => x === '表').length === 2).length
  check('hg-kakuritsu-007', fav, all.length, f(C(3, 2), 2 ** 3))
}

{ // hg-kakuritsu-008: 1〜20 のカード、4の倍数または6の倍数
  const all = range(1, 20)
  const fav = all.filter((x) => x % 4 === 0 || x % 6 === 0).length
  const m = (k: number) => Math.floor(20 / k)
  check('hg-kakuritsu-008', fav, all.length, f(m(4) + m(6) - m(12), 20))
}

{ // hg-kakuritsu-009: 3個のさいころ、目の和が6
  const all = product([D, D, D])
  const fav = all.filter((xs) => xs[0] + xs[1] + xs[2] === 6).length
  // {1,1,4} が3通り、{1,2,3} が 3! 通り、{2,2,2} が1通り
  check('hg-kakuritsu-009', fav, all.length, f(3 + P(3, 3) + 1, 6 ** 3))
}

{ // hg-kakuritsu-010: 10本中当たり3本、A→B の順に戻さず引き、Bが当たる
  const tickets = range(1, 10).map((i) => i <= 3)
  const all = draws(tickets, 2)
  const fav = all.filter(([, b]) => b).length
  check('hg-kakuritsu-010', fav, all.length, add(mul(f(3, 10), f(2, 9)), mul(f(7, 10), f(3, 9))))
}

{ // hg-kakuritsu-011: 12本中当たり4本、同時に2本、少なくとも1本当たり
  const tickets = range(1, 12).map((i) => i <= 4)
  const all = combinations(tickets, 2)
  const fav = all.filter((c) => c.some((x) => x)).length
  check('hg-kakuritsu-011', fav, all.length, comp(f(C(8, 2), C(12, 2))))
}

{ // hg-kakuritsu-012: 先に2勝で優勝、Aの勝率 2/3、Aが優勝
  // 1試合を「A勝ち2通り・B勝ち1通り」の同様に確からしい3通りとし、3試合分を列挙（決着後の試合は結果に影響しない）
  const game = ['A', 'A', 'B']
  const all = product([game, game, game])
  const winner = (seq: string[]) => {
    let a = 0, b = 0
    for (const g of seq) {
      if (g === 'A') a++
      else b++
      if (a === 2) return 'A'
      if (b === 2) return 'B'
    }
    return '-'
  }
  const fav = all.filter((s) => winner(s) === 'A').length
  const p = f(2, 3), q = f(1, 3)
  check('hg-kakuritsu-012', fav, all.length, add(mul(p, p), mul(f(C(2, 1)), p, q, p)))
}

{ // hg-kakuritsu-013: 赤4白3青2、同時に2個、同じ色
  const balls = [...Array(4).fill('赤'), ...Array(3).fill('白'), ...Array(2).fill('青')]
  const all = combinations(balls, 2)
  const fav = all.filter(([a, b]) => a === b).length
  check('hg-kakuritsu-013', fav, all.length, f(C(4, 2) + C(3, 2) + C(2, 2), C(9, 2)))
}

{ // hg-kakuritsu-014: 大小2個のさいころ、少なくとも一方が5以上
  const all = product([D, D])
  const fav = all.filter(([a, b]) => a >= 5 || b >= 5).length
  check('hg-kakuritsu-014', fav, all.length, comp(mul(f(4, 6), f(4, 6))))
}

{ // hg-kakuritsu-015: 5本中1本当たり、戻して3回、ちょうど1回当たり
  const tickets = range(1, 5).map((i) => i === 1)
  const all = product([tickets, tickets, tickets])
  const fav = all.filter((xs) => xs.filter((x) => x).length === 1).length
  check('hg-kakuritsu-015', fav, all.length, mul(f(C(3, 1)), f(1, 5), f(4, 5), f(4, 5)))
}

{ // hg-kakuritsu-016: 1〜9 のカードから同時に2枚、和が偶数
  const all = combinations(range(1, 9), 2)
  const fav = all.filter(([a, b]) => (a + b) % 2 === 0).length
  check('hg-kakuritsu-016', fav, all.length, f(C(5, 2) + C(4, 2), C(9, 2)))
}

{ // hg-kakuritsu-017: Pに勝つ確率 3/5、Qに勝つ確率 1/4、少なくとも1勝
  const vsP = ['勝', '勝', '勝', '負', '負']
  const vsQ = ['勝', '負', '負', '負']
  const all = product([vsP, vsQ])
  const fav = all.filter((xs) => xs.includes('勝')).length
  check('hg-kakuritsu-017', fav, all.length, comp(mul(comp(f(3, 5)), comp(f(1, 4)))))
}

{ // hg-kakuritsu-018: 3人で1回じゃんけん、あいこ
  const hands = ['グー', 'チョキ', 'パー']
  const all = product([hands, hands, hands])
  const fav = all.filter((xs) => {
    const kinds = new Set(xs).size
    return kinds === 1 || kinds === 3
  }).length
  check('hg-kakuritsu-018', fav, all.length, f(3 + P(3, 3), 3 ** 3))
}

{ // hg-kakuritsu-019: 3個のさいころ、最大の目が5
  const all = product([D, D, D])
  const fav = all.filter((xs) => Math.max(...xs) === 5).length
  check('hg-kakuritsu-019', fav, all.length, f(5 ** 3 - 4 ** 3, 6 ** 3))
}

{ // hg-kakuritsu-020: 10本中当たり2本、A→B→C の順に戻さず引き、Cで初めて当たり
  const tickets = range(1, 10).map((i) => i <= 2)
  const all = draws(tickets, 3)
  const fav = all.filter(([a, b, c]) => !a && !b && c).length
  check('hg-kakuritsu-020', fav, all.length, mul(f(8, 10), f(7, 9), f(2, 8)))
}

{ // hg-kakuritsu-021: 正解する確率 A 2/3・B 3/4・C 2/5、ちょうど2人が正解
  const A = ['○', '○', '×']
  const B = ['○', '○', '○', '×']
  const Cc = ['○', '○', '×', '×', '×']
  const all = product([A, B, Cc])
  const fav = all.filter((xs) => xs.filter((x) => x === '○').length === 2).length
  const pa = f(2, 3), pb = f(3, 4), pc = f(2, 5)
  const formula = add(
    mul(pa, pb, comp(pc)),
    mul(pa, comp(pb), pc),
    mul(comp(pa), pb, pc),
  )
  check('hg-kakuritsu-021', fav, all.length, formula)
}

{ // hg-kakuritsu-022: 赤3白4青5、同時に3個、色がすべて異なる
  const balls = [...Array(3).fill('赤'), ...Array(4).fill('白'), ...Array(5).fill('青')]
  const all = combinations(balls, 3)
  const fav = all.filter((c) => new Set(c).size === 3).length
  check('hg-kakuritsu-022', fav, all.length, f(3 * 4 * 5, C(12, 3)))
}

{ // hg-kakuritsu-023: 正五角形の頂点Aから、さいころの目の数だけ進むことを2回、Aにいる
  const all = product([D, D])
  const fav = all.filter(([a, b]) => (0 + a + b) % 5 === 0).length
  // 和が5（4通り）または10（3通り）
  const ways = (s: number) => (s <= 7 ? s - 1 : 13 - s)
  check('hg-kakuritsu-023', fav, all.length, f(ways(5) + ways(10), 36))
}

{ // hg-kakuritsu-024: 先に3勝で優勝、Aの勝率 2/3、ちょうど4試合目でAの優勝が決まる
  // 1試合を「A勝ち2通り・B勝ち1通り」とし、5試合分を列挙（決着後の試合は結果に影響しない）
  const game = ['A', 'A', 'B']
  const all = product([game, game, game, game, game])
  const decided = (seq: string[]) => {
    let a = 0, b = 0
    for (let i = 0; i < seq.length; i++) {
      if (seq[i] === 'A') a++
      else b++
      if (a === 3) return { winner: 'A', game: i + 1 }
      if (b === 3) return { winner: 'B', game: i + 1 }
    }
    return { winner: '-', game: 0 }
  }
  const fav = all.filter((s) => {
    const d = decided(s)
    return d.winner === 'A' && d.game === 4
  }).length
  const p = f(2, 3), q = f(1, 3)
  check('hg-kakuritsu-024', fav, all.length, mul(f(C(3, 1)), p, p, q, p))
}

// ---- 第2回の追加分（025〜048） ----
const pow = (x: F, k: number): F => mul(...Array.from({ length: k }, () => x))
const isPrime = (n: number) => n >= 2 && range(2, Math.floor(Math.sqrt(n))).every((d) => n % d !== 0)

{ // hg-kakuritsu-025: 白と黒の2個のさいころ、大きい方 − 小さい方 の差がちょうど2
  const all = product([D, D])
  const d = 2
  const fav = all.filter(([w, b]) => Math.abs(w - b) === d).length
  // 差が d（≥1）になる出方は 2 × (6 − d) 通り
  check('hg-kakuritsu-025', fav, all.length, f(2 * (6 - d), 6 * 6))
}

{ // hg-kakuritsu-026: 3個のさいころ、3個とも異なる目
  const all = product([D, D, D])
  const fav = all.filter((xs) => new Set(xs).size === 3).length
  check('hg-kakuritsu-026', fav, all.length, f(P(6, 3), 6 ** 3))
}

{ // hg-kakuritsu-027: 赤1〜4・青1〜4 の8枚から同時に2枚、数字が同じ
  const cards = ['赤', '青'].flatMap((color) => range(1, 4).map((n) => ({ color, n })))
  const all = combinations(cards, 2)
  const fav = all.filter(([x, y]) => x.n === y.n).length
  // 数字ごとに赤・青の2枚から2枚を選ぶ組が1つずつ
  check('hg-kakuritsu-027', fav, all.length, f(4 * C(2, 2), C(8, 2)))
}

{ // hg-kakuritsu-028: Pの故障 1/10、Qの故障 1/15、両方正常で動く
  const partP = range(1, 10).map((i) => i > 1) // true = 正常（10通り中1通りが故障）
  const partQ = range(1, 15).map((i) => i > 1)
  const all = product<boolean>([partP, partQ])
  const fav = all.filter(([p, q]) => p && q).length
  check('hg-kakuritsu-028', fav, all.length, mul(comp(f(1, 10)), comp(f(1, 15))))
}

{ // hg-kakuritsu-029: 1〜48 の札から1枚、48の約数
  const N = 48
  const all = range(1, N)
  const fav = all.filter((x) => N % x === 0).length
  // 素因数分解から約数の個数を求める
  let m = N
  let count = 1
  for (let p = 2; m > 1; p++) {
    let e = 0
    while (m % p === 0) { m /= p; e++ }
    count *= e + 1
  }
  check('hg-kakuritsu-029', fav, all.length, f(count, N))
}

{ // hg-kakuritsu-030: 5人を1列に並べる、AとBが隣り合う
  const all = permutations(['A', 'B', 'C', 'D', 'E'])
  const fav = all.filter((xs) => Math.abs(xs.indexOf('A') - xs.indexOf('B')) === 1).length
  check('hg-kakuritsu-030', fav, all.length, f(P(4, 4) * 2, P(5, 5)))
}

{ // hg-kakuritsu-031: 男子5人・女子3人から3人、女子がちょうど1人
  const people = [...Array(5).fill('男'), ...Array(3).fill('女')]
  const all = combinations(people, 3)
  const fav = all.filter((c) => c.filter((x) => x === '女').length === 1).length
  check('hg-kakuritsu-031', fav, all.length, f(C(3, 1) * C(5, 2), C(8, 3)))
}

{ // hg-kakuritsu-032: プリン4・ゼリー2、兄→弟の順に戻さず1個ずつ、同じ種類
  const items = [...Array(4).fill('プリン'), ...Array(2).fill('ゼリー')]
  const all = draws(items, 2)
  const fav = all.filter(([a, b]) => a === b).length
  check('hg-kakuritsu-032', fav, all.length, add(mul(f(4, 6), f(3, 5)), mul(f(2, 6), f(1, 5))))
}

{ // hg-kakuritsu-033: A→B→A→B の順に投げ、先に当てた方が勝ち。A 2/5、B 1/2。Bが勝つ
  const throwA = [true, true, false, false, false] // 5通り中2通りが当たり
  const throwB = [true, false]
  const all = product<boolean>([throwA, throwB, throwA, throwB])
  const winner = (seq: boolean[]) => {
    const i = seq.findIndex((hit) => hit)
    return i < 0 ? '-' : i % 2 === 0 ? 'A' : 'B'
  }
  const fav = all.filter((s) => winner(s) === 'B').length
  const pA = f(2, 5), pB = f(1, 2)
  check('hg-kakuritsu-033', fav, all.length, add(mul(comp(pA), pB), mul(comp(pA), comp(pB), comp(pA), pB)))
}

{ // hg-kakuritsu-034: 工場X 60%（不良 1/20）、工場Y 40%（不良 1/10）、不良品である
  const N = 100
  const nX = (N * 60) / 100, nY = (N * 40) / 100
  const parts = [
    ...range(1, nX).map((i) => ({ plant: 'X', bad: i <= nX / 20 })),
    ...range(1, nY).map((i) => ({ plant: 'Y', bad: i <= nY / 10 })),
  ]
  const fav = parts.filter((p) => p.bad).length
  check('hg-kakuritsu-034', fav, parts.length, add(mul(f(60, 100), f(1, 20)), mul(f(40, 100), f(1, 10))))
}

{ // hg-kakuritsu-035: 1・2の目で +2、それ以外で −1。4回後に +2
  const n = 4, target = 2
  const all = product([D, D, D, D])
  const fav = all.filter((xs) => xs.reduce((pos, x) => pos + (x <= 2 ? 2 : -1), 0) === target).length
  const k = (target + n) / 3 // 2k − (n − k) = target
  check('hg-kakuritsu-035', fav, all.length, mul(f(C(n, k)), pow(f(2, 6), k), pow(f(4, 6), n - k)))
}

{ // hg-kakuritsu-036: 1〜6 のカードを戻さず2枚、十の位・一の位として素数
  const all = draws(range(1, 6), 2)
  const fav = all.filter(([t, o]) => isPrime(10 * t + o)).length
  // 別の数え方：エラトステネスのふるいで 2けたの素数を出し、各位が 1〜6 の異なる数字のものを数える
  const sieve = Array(100).fill(true)
  sieve[0] = sieve[1] = false
  for (let i = 2; i * i < 100; i++) if (sieve[i]) for (let j = i * i; j < 100; j += i) sieve[j] = false
  const primes = range(10, 99).filter((x) => sieve[x])
  const ok = primes.filter((x) => {
    const t = Math.floor(x / 10), o = x % 10
    return t >= 1 && t <= 6 && o >= 1 && o <= 6 && t !== o
  }).length
  check('hg-kakuritsu-036', fav, all.length, f(ok, P(6, 2)))
}

{ // hg-kakuritsu-037: 4人で1回じゃんけん、1人だけが勝つ
  // 0 = グー、1 = チョキ、2 = パー。h は (h + 1) % 3 に勝つ
  const hands = [0, 1, 2]
  const all = product([hands, hands, hands, hands])
  const winners = (xs: number[]) => {
    const kinds = [...new Set(xs)]
    if (kinds.length !== 2) return 0 // あいこ
    const [a, b] = kinds
    const w = (a + 1) % 3 === b ? a : b
    return xs.filter((x) => x === w).length
  }
  const fav = all.filter((xs) => winners(xs) === 1).length
  check('hg-kakuritsu-037', fav, all.length, f(C(4, 1) * 3, 3 ** 4))
}

{ // hg-kakuritsu-038: 3人が4種類のランチから選ぶ、少なくとも2人が同じ
  const L = range(1, 4)
  const all = product([L, L, L])
  const fav = all.filter((xs) => new Set(xs).size < 3).length
  check('hg-kakuritsu-038', fav, all.length, comp(f(P(4, 3), 4 ** 3)))
}

{ // hg-kakuritsu-039: 赤4白2。1回目が赤なら戻し、白なら戻さない。2回目が赤
  const bag = [...Array(4).fill('赤'), ...Array(2).fill('白')]
  // 2回目の袋の大きさ（6個または5個）の最小公倍数30にそろえ、同様に確からしい根元事象として数える
  const L = 30
  let fav = 0, total = 0
  bag.forEach((first, i) => {
    const second = first === '赤' ? bag : bag.filter((_, j) => j !== i)
    fav += second.filter((x) => x === '赤').length * (L / second.length)
    total += L
  })
  check('hg-kakuritsu-039', fav, total, add(mul(f(4, 6), f(4, 6)), mul(f(2, 6), f(4, 5))))
}

{ // hg-kakuritsu-040: 表ならさいころ1個（その目）、裏なら2個（目の和）。6点になる
  // 常に2個投げたとみなし、表のときは1個目の目だけを使う（同様に確からしい 2 × 36 通り）
  const all = product<string | number>([['表', '裏'], D, D]) as [string, number, number][]
  const fav = all.filter(([coin, a, b]) => (coin === '表' ? a : a + b) === 6).length
  check('hg-kakuritsu-040', fav, all.length, add(mul(f(1, 2), f(1, 6)), mul(f(1, 2), f(6 - 1, 36))))
}

{ // hg-kakuritsu-041: A勝ち 1/2・B勝ち 1/3・引き分け 1/6 で2試合、Aの勝ち数 > Bの勝ち数
  const game = ['A', 'A', 'A', 'B', 'B', '分']
  const all = product([game, game])
  const fav = all.filter((s) => s.filter((x) => x === 'A').length > s.filter((x) => x === 'B').length).length
  const pA = f(1, 2), pD = f(1, 6)
  check('hg-kakuritsu-041', fav, all.length, add(mul(pA, pA), mul(pA, pD), mul(pD, pA)))
}

{ // hg-kakuritsu-042: 1〜5 の札を1列に並べた5けたの整数が12の倍数
  const all = permutations(range(1, 5))
  const fav = all.filter((xs) => Number(xs.join('')) % 12 === 0).length
  // 公式側：各位の和が3の倍数なら3の倍数は必ず成り立ち、4の倍数は下2けたで決まる
  const digitSum = range(1, 5).reduce((s, x) => s + x, 0)
  const last2 = draws(range(1, 5), 2).filter(([t, o]) => (10 * t + o) % 4 === 0).length
  check('hg-kakuritsu-042', fav, all.length, digitSum % 3 === 0 ? f(last2, P(5, 2)) : f(0, 1))
}

// 組問 kakuritsu-r2-1：晴れ→晴れ 2/3、晴れ→雨 1/3、雨→晴れ 1/2、雨→雨 1/2。月曜日は晴れ
// 1日ごとに「同様に確からしい6通り」の乱数を引き、前日の天気に応じて翌日の天気を決める
const SUNNY_NEXT = { 晴: 4, 雨: 3 } as const // 6通りのうち翌日が晴れになる数（2/3 → 4、1/2 → 3）
const U = range(0, 5)
const weatherPath = (rolls: number[]) => {
  let prev: '晴' | '雨' = '晴'
  return rolls.map((r) => (prev = r < SUNNY_NEXT[prev] ? '晴' : '雨'))
}
const tSS = f(2, 3), tSR = f(1, 3), tRS = f(1, 2)

{ // hg-kakuritsu-043: 火曜日が晴れ、水曜日が雨
  const all = product([U, U])
  const fav = all.filter((r) => weatherPath(r).join('') === '晴雨').length
  check('hg-kakuritsu-043', fav, all.length, mul(tSS, tSR))
}

{ // hg-kakuritsu-044: 水曜日が晴れ
  const all = product([U, U])
  const fav = all.filter((r) => weatherPath(r)[1] === '晴').length
  check('hg-kakuritsu-044', fav, all.length, add(mul(tSS, tSS), mul(tSR, tRS)))
}

{ // hg-kakuritsu-045: 火・水・木のうち雨がちょうど1日
  const all = product([U, U, U])
  const fav = all.filter((r) => weatherPath(r).filter((w) => w === '雨').length === 1).length
  const formula = add(mul(tSR, tRS, tSS), mul(tSS, tSR, tRS), mul(tSS, tSS, tSR))
  check('hg-kakuritsu-045', fav, all.length, formula)
}

// 組問 kakuritsu-r2-2：袋X 赤2白3、袋Y 赤3白1
const bagX = [...Array(2).fill('赤'), ...Array(3).fill('白')]
const bagY = [...Array(3).fill('赤'), ...Array(1).fill('白')]

{ // hg-kakuritsu-046: XとYから1個ずつ、2個とも赤
  const all = product([bagX, bagY])
  const fav = all.filter(([x, y]) => x === '赤' && y === '赤').length
  check('hg-kakuritsu-046', fav, all.length, mul(f(2, 5), f(3, 4)))
}

{ // hg-kakuritsu-047: XとYから1個ずつ、色が異なる
  const all = product([bagX, bagY])
  const fav = all.filter(([x, y]) => x !== y).length
  check('hg-kakuritsu-047', fav, all.length, add(mul(f(2, 5), f(1, 4)), mul(f(3, 5), f(3, 4))))
}

{ // hg-kakuritsu-048: Xから1個をYに移し、Yから1個取り出して赤
  // Xの5通り × 移した後のY（5個）の5通り = 25通りが同様に確からしい
  let fav = 0, total = 0
  for (const moved of bagX) {
    const newY = [...bagY, moved]
    fav += newY.filter((x) => x === '赤').length
    total += newY.length
  }
  check('hg-kakuritsu-048', fav, total, add(mul(f(2, 5), f(4, 5)), mul(f(3, 5), f(3, 5))))
}

// ---- 第3回追加分（hg-kakuritsu-049〜072） ----
const div = (a: F, b: F): F => f(a[0] * b[1], a[1] * b[0])
/** 確率 win/total の事象を「同様に確からしい total 通り（うち win 通りが起こる）」として並べる */
const chance = (win: number, total: number) => range(1, total).map((i) => i <= win)
/** 2個のさいころの和が k になる出方の数 */
const sumWays = (k: number) => (k < 2 || k > 12 ? 0 : k <= 7 ? k - 1 : 13 - k)

{ // hg-kakuritsu-049: 小説4冊・漫画3冊、戻さず2冊、1冊目が漫画で2冊目が小説
  const novel = 4, manga = 3
  const books = [...Array(novel).fill('小'), ...Array(manga).fill('漫')]
  const all = draws(books, 2)
  const fav = all.filter(([a, b]) => a === '漫' && b === '小').length
  check('hg-kakuritsu-049', fav, all.length, mul(f(manga, novel + manga), f(novel, novel + manga - 1)))
}

{ // hg-kakuritsu-050: 発芽 2/3 の種を3粒、少なくとも1粒発芽
  const seed = chance(2, 3)
  const all = product([seed, seed, seed])
  const fav = all.filter((xs) => xs.some((x) => x)).length
  check('hg-kakuritsu-050', fav, all.length, comp(pow(comp(f(2, 3)), 3)))
}

{ // hg-kakuritsu-051: 姉 3/4・弟 2/5、ちょうど1人だけ合格
  const ane = f(3, 4), otouto = f(2, 5)
  const all = product([chance(3, 4), chance(2, 5)])
  const fav = all.filter(([a, b]) => a !== b).length
  check('hg-kakuritsu-051', fav, all.length, add(mul(ane, comp(otouto)), mul(comp(ane), otouto)))
}

{ // hg-kakuritsu-052: 入る確率 1/3 の輪投げを4回、ちょうど2回入る
  const p = f(1, 3), ring = chance(1, 3)
  const all = product([ring, ring, ring, ring])
  const fav = all.filter((xs) => xs.filter((x) => x).length === 2).length
  check('hg-kakuritsu-052', fav, all.length, mul(f(C(4, 2)), pow(p, 2), pow(comp(p), 2)))
}

{ // hg-kakuritsu-053: 大を十の位・小を一の位とする2けたの整数が3の倍数
  const all = product([D, D])
  const fav = all.filter(([a, b]) => (10 * a + b) % 3 === 0).length
  const ways = range(2, 12).filter((s) => s % 3 === 0).reduce((s, k) => s + sumWays(k), 0)
  check('hg-kakuritsu-053', fav, all.length, f(ways, 36))
}

{ // hg-kakuritsu-054: 研修参加者80人の表、開発部かつBコース
  const table = { 営業部: { A: 22, B: 18 }, 開発部: { A: 15, B: 25 } } as const
  const people = Object.entries(table).flatMap(([dept, row]) =>
    Object.entries(row).flatMap(([course, n]) => Array.from({ length: n }, () => ({ dept, course }))))
  const fav = people.filter((x) => x.dept === '開発部' && x.course === 'B').length
  const total = Object.values(table).reduce((s, row) => s + row.A + row.B, 0)
  check('hg-kakuritsu-054', fav, people.length, f(table.開発部.B, total))
}

{ // hg-kakuritsu-055: 男子18人中自転車10人・女子12人中自転車4人、自転車通学とわかっていて女子
  const boys = 18, boyBike = 10, girls = 12, girlBike = 4
  const members = [
    ...range(1, boys).map((i) => ({ girl: false, bike: i <= boyBike })),
    ...range(1, girls).map((i) => ({ girl: true, bike: i <= girlBike })),
  ]
  const cond = members.filter((m) => m.bike)
  const fav = cond.filter((m) => m.girl).length
  check('hg-kakuritsu-055', fav, cond.length, f(girlBike, boyBike + girlBike))
}

{ // hg-kakuritsu-056: 赤・青・黄のさいころ、赤 + 青 = 黄
  const all = product([D, D, D])
  const fav = all.filter(([r, b, y]) => r + b === y).length
  check('hg-kakuritsu-056', fav, all.length, f(D.reduce((s, y) => s + sumWays(y), 0), 6 ** 3))
}

{ // hg-kakuritsu-057: 8人を4人ずつ2台に分ける、AとBが同じ車
  const people = range(1, 8) // 1 = A、2 = B
  const all = combinations(people, 4) // 1台目に乗る4人
  const fav = all.filter((car) => car.includes(1) === car.includes(2)).length
  check('hg-kakuritsu-057', fav, all.length, f(4 - 1, 8 - 1))
}

{ // hg-kakuritsu-058: 赤3白2、取り出した玉を戻して同じ色を1個加え、もう1個取り出す。2回とも同じ色
  const bag = [...Array(3).fill('赤'), ...Array(2).fill('白')]
  let fav = 0, total = 0
  for (const first of bag) {
    const next = [...bag, first]
    total += next.length
    fav += next.filter((x) => x === first).length
  }
  check('hg-kakuritsu-058', fav, total, add(mul(f(3, 5), f(3 + 1, 5 + 1)), mul(f(2, 5), f(2 + 1, 5 + 1))))
}

{ // hg-kakuritsu-059: センサー 4/5 かつ（甲 2/3 または 乙 1/2）
  const sensor = f(4, 5), ko = f(2, 3), otsu = f(1, 2)
  const all = product([chance(4, 5), chance(2, 3), chance(1, 2)])
  const fav = all.filter(([s, a, b]) => s && (a || b)).length
  check('hg-kakuritsu-059', fav, all.length, mul(sensor, comp(mul(comp(ko), comp(otsu)))))
}

{ // hg-kakuritsu-060: 3学年×2人の6人で走順、第1走者とアンカーが同じ学年
  const grade = [1, 1, 2, 2, 3, 3]
  const all = permutations(range(0, 5))
  const fav = all.filter((p) => grade[p[0]] === grade[p[5]]).length
  check('hg-kakuritsu-060', fav, all.length, f(2 - 1, 6 - 1))
}

{ // hg-kakuritsu-061: 和が8とわかっているとき、大の目 > 小の目
  const cond = product([D, D]).filter(([a, b]) => a + b === 8)
  const fav = cond.filter(([a, b]) => a > b).length
  const ties = 8 % 2 === 0 ? 1 : 0 // (4,4)
  check('hg-kakuritsu-061', fav, cond.length, f((sumWays(8) - ties) / 2, sumWays(8)))
}

{ // hg-kakuritsu-062: 1〜8から2枚、少なくとも1枚偶数とわかっていて2枚とも偶数
  const cond = combinations(range(1, 8), 2).filter((c) => c.some((x) => x % 2 === 0))
  const fav = cond.filter((c) => c.every((x) => x % 2 === 0)).length
  check('hg-kakuritsu-062', fav, cond.length, f(C(4, 2), C(8, 2) - C(4, 2)))
}

{ // hg-kakuritsu-063: 年代構成比 30/50/20%、満足の割合 80/60/50%
  const rows = [{ share: 30, sat: 80 }, { share: 50, sat: 60 }, { share: 20, sat: 50 }]
  // 1回目の0〜99で年代を、2回目の0〜99で満足かどうかを決める（10,000通りが同様に確からしい）
  const pct = range(0, 99)
  const ageOf = (r: number) => { let acc = 0; for (const row of rows) { acc += row.share; if (r < acc) return row } return rows[rows.length - 1] }
  const all = product([pct, pct])
  const fav = all.filter(([r1, r2]) => r2 < ageOf(r1).sat).length
  check('hg-kakuritsu-063', fav, all.length, add(...rows.map((row) => mul(f(row.share, 100), f(row.sat, 100)))))
}

{ // hg-kakuritsu-064: 9本中当たり4本、A→Bの順に戻さず。Bが当たりとわかっていてAも当たり
  const tickets = chance(4, 9)
  const cond = draws(tickets, 2).filter(([, b]) => b)
  const fav = cond.filter(([a]) => a).length
  const both = mul(f(4, 9), f(3, 8))
  const bHit = add(both, mul(f(5, 9), f(4, 8)))
  check('hg-kakuritsu-064', fav, cond.length, div(both, bHit))
}

{ // hg-kakuritsu-065: 3個のさいころの目の積が4の倍数
  const all = product([D, D, D])
  const fav = all.filter((xs) => (xs[0] * xs[1] * xs[2]) % 4 === 0).length
  const odd = D.filter((x) => x % 2 === 1).length // 1,3,5
  const twoOnly = D.filter((x) => x % 2 === 0 && x % 4 !== 0).length // 2,6
  const notMultiple = odd ** 3 + 3 * twoOnly * odd ** 2
  check('hg-kakuritsu-065', fav, all.length, comp(f(notMultiple, 6 ** 3)))
}

{ // hg-kakuritsu-066: 先に2連勝で優勝（最大4試合）、A の勝率 1/2。Aが優勝
  const g = ['A', 'B']
  const winner = (s: string[]) => { for (let i = 1; i < s.length; i++) if (s[i] === s[i - 1]) return s[i]; return null }
  const all = product([g, g, g, g]) // 決着後の試合も仮に行ったとして16通りが同様に確からしい
  const fav = all.filter((s) => winner(s) === 'A').length
  const h = f(1, 2)
  check('hg-kakuritsu-066', fav, all.length, add(pow(h, 2), pow(h, 3), pow(h, 4))) // ○○、●○○、○●○○
}

{ // hg-kakuritsu-067: 1〜60で2でも3でも5でも割り切れない
  const N = 60
  const all = range(1, N)
  const fav = all.filter((x) => x % 2 !== 0 && x % 3 !== 0 && x % 5 !== 0).length
  const m = (k: number) => Math.floor(N / k)
  const divisible = m(2) + m(3) + m(5) - m(6) - m(10) - m(15) + m(30)
  check('hg-kakuritsu-067', fav, all.length, f(N - divisible, N))
}

{ // hg-kakuritsu-068: 円卓6席、A・B・Cのどの2人も隣り合わない
  const all = permutations(['A', 'B', 'C', 'D', 'E', 'F']) // 席0〜5に座る人
  const adjacent = (i: number, j: number) => { const d = Math.abs(i - j); return d === 1 || d === 5 }
  const fav = all.filter((s) => {
    const [a, b, c] = ['A', 'B', 'C'].map((x) => s.indexOf(x))
    return !adjacent(a, b) && !adjacent(b, c) && !adjacent(a, c)
  }).length
  // Bが A から2つ目・4つ目の席（各1/5）のとき、Cの座れる席は残り4席中1席。真向かいのときは0席
  check('hg-kakuritsu-068', fav, all.length, add(mul(f(1, 5), f(1, 4)), mul(f(1, 5), f(1, 4)), mul(f(1, 5), f(0, 4))))
}

{ // hg-kakuritsu-069: 1・2の目で白い箱（当2はずれ2）、他は黒い箱（当1はずれ4）。当たりとわかっていて白い箱
  const white = chance(2, 4), black = chance(1, 5)
  // 箱ごとのくじを20通りにそろえる（白は各くじ5通りずつ、黒は各くじ4通りずつ）
  const r20 = range(0, 19)
  const all = product([D, r20]).map(([d, r]) => (d <= 2 ? { box: '白', hit: white[Math.floor(r / 5)] } : { box: '黒', hit: black[Math.floor(r / 4)] }))
  const cond = all.filter((x) => x.hit)
  const fav = cond.filter((x) => x.box === '白').length
  const pw = mul(f(2, 6), f(2, 4)), pb = mul(f(4, 6), f(1, 5))
  check('hg-kakuritsu-069', fav, cond.length, div(pw, add(pw, pb)))
}

// 組問 kakuritsu-r3-1：北高 対 南高（北 2/3）、南高 対 西高（南 2/5）、北高 対 西高（北 3/4）
const kitaMinami = f(2, 3), minamiNishi = f(2, 5), kitaNishi = f(3, 4)
const leagueAll = product([
  chance(2, 3).map((w) => (w ? '北' : '南')),
  chance(2, 5).map((w) => (w ? '南' : '西')),
  chance(3, 4).map((w) => (w ? '北' : '西')),
]) // 3 × 5 × 4 = 60通りが同様に確からしい
const winsOf = (games: string[], school: string) => games.filter((w) => w === school).length

{ // hg-kakuritsu-070: 北高が2勝
  const fav = leagueAll.filter((g) => winsOf(g, '北') === 2).length
  check('hg-kakuritsu-070', fav, leagueAll.length, mul(kitaMinami, kitaNishi))
}

{ // hg-kakuritsu-071: 西高が少なくとも1勝
  const fav = leagueAll.filter((g) => winsOf(g, '西') >= 1).length
  check('hg-kakuritsu-071', fav, leagueAll.length, comp(mul(minamiNishi, kitaNishi)))
}

{ // hg-kakuritsu-072: 3校とも1勝1敗（三すくみ）
  const fav = leagueAll.filter((g) => ['北', '南', '西'].every((s) => winsOf(g, s) === 1)).length
  const cycle1 = mul(kitaMinami, minamiNishi, comp(kitaNishi)) // 北>南、南>西、西>北
  const cycle2 = mul(comp(kitaMinami), comp(minamiNishi), kitaNishi) // 南>北、西>南、北>西
  check('hg-kakuritsu-072', fav, leagueAll.length, add(cycle1, cycle2))
}

// ---- 第4回追加分（hg-kakuritsu-073〜120） ----
/** items を2人ずつの組に分ける分け方をすべて列挙する（組にも組の中にも順番をつけない） */
function pairings<T>(items: T[]): T[][][] {
  if (items.length === 0) return [[]]
  const [head, ...rest] = items
  return rest.flatMap((partner, i) => pairings([...rest.slice(0, i), ...rest.slice(i + 1)]).map((ps) => [[head, partner], ...ps]))
}

{ // hg-kakuritsu-073: 大小2個のさいころ、大の目が小の目の2倍以上
  const all = product([D, D])
  const fav = all.filter(([big, small]) => big >= 2 * small).length
  // 小の目 s ごとに、大の目は 2s〜6 の (6 − 2s + 1) 通り（負なら0通り）
  check('hg-kakuritsu-073', fav, all.length, add(...D.map((s) => f(Math.max(0, 6 - 2 * s + 1), 36))))
}

{ // hg-kakuritsu-074: 青3本・黒5本から同時に3本、3本とも黒
  const pens = [...Array(3).fill('青'), ...Array(5).fill('黒')]
  const all = combinations(pens, 3)
  const fav = all.filter((c) => c.every((x) => x === '黒')).length
  check('hg-kakuritsu-074', fav, all.length, f(C(5, 3), C(8, 3)))
}

{ // hg-kakuritsu-075: 9通中3通に招待券、A→B の順に戻さず選ぶ。Aはなし、Bはあり
  const envelopes = range(1, 9).map((i) => i <= 3)
  const all = draws(envelopes, 2)
  const fav = all.filter(([a, b]) => !a && b).length
  check('hg-kakuritsu-075', fav, all.length, mul(f(6, 9), f(3, 8)))
}

{ // hg-kakuritsu-076: 遅れる確率 1/5 の電車に2本、少なくとも一方が遅れる
  const train = chance(1, 5)
  const all = product([train, train])
  const fav = all.filter((xs) => xs.some((x) => x)).length
  check('hg-kakuritsu-076', fav, all.length, comp(pow(comp(f(1, 5)), 2)))
}

{ // hg-kakuritsu-077: クレーンゲーム 1回目 1/5、2回目 1/4、3回目 1/3（取れたらやめる）、3回以内に取れる
  // 各回の成否を独立に並べ、最初に成功した回で取れたとみなす（2回目の 1/4 は「1回目で取れなかったとき」の確率と一致する）
  const all = product([chance(1, 5), chance(1, 4), chance(1, 3)])
  const fav = all.filter((xs) => xs.some((x) => x)).length
  check('hg-kakuritsu-077', fav, all.length, add(f(1, 5), mul(f(4, 5), f(1, 4)), mul(f(4, 5), f(3, 4), f(1, 3))))
}

{ // hg-kakuritsu-078: ヒット 1/4 の打者が4打席、2本以上
  const bat = chance(1, 4)
  const all = product([bat, bat, bat, bat])
  const fav = all.filter((xs) => xs.filter((x) => x).length >= 2).length
  const p = f(1, 4), q = comp(p)
  check('hg-kakuritsu-078', fav, all.length, comp(add(pow(q, 4), mul(f(C(4, 1)), p, pow(q, 3)))))
}

{ // hg-kakuritsu-079: 0〜3 のカード2枚でつくる2けたの整数（十の位に0は置けない）から1つ、偶数
  const nums = draws([0, 1, 2, 3], 2).filter(([t]) => t !== 0).map(([t, o]) => 10 * t + o)
  const fav = nums.filter((x) => x % 2 === 0).length
  // 一の位0：十の位は1〜3の3通り。一の位2：十の位は0と2以外の2通り。全体は十の位3通り × 一の位3通り
  check('hg-kakuritsu-079', fav, nums.length, f(3 + 2, 3 * 3))
}

{ // hg-kakuritsu-080: 男子3人・女子2人が1列、男女が交互
  const all = permutations(['男1', '男2', '男3', '女1', '女2'])
  const fav = all.filter((s) => s.every((x, i) => i === 0 || x[0] !== s[i - 1][0])).length
  check('hg-kakuritsu-080', fav, all.length, f(P(3, 3) * P(2, 2), P(5, 5)))
}

{ // hg-kakuritsu-081: 少なくとも一方が6とわかったとき、和が10以上
  const all = product([D, D])
  const cond = all.filter(([a, b]) => a === 6 || b === 6)
  const fav = cond.filter(([a, b]) => a + b >= 10).length
  // 6でない方の目が4以上：大が6のとき3通り＋小が6のとき3通り − (6,6)。分母は 36 − 5 × 5
  check('hg-kakuritsu-081', fav, cond.length, f(3 + 3 - 1, 36 - 5 * 5))
}

{ // hg-kakuritsu-082: 3個のさいころ、最大の目 − 最小の目 = 2
  const all = product([D, D, D])
  const fav = all.filter((xs) => Math.max(...xs) - Math.min(...xs) === 2).length
  // 最小 m（1〜4）ごとに、m〜m+2 の目で m と m+2 を両方含む：27 − 8 − 8 + 1
  check('hg-kakuritsu-082', fav, all.length, f(4 * (3 ** 3 - 2 * 2 ** 3 + 1), 6 ** 3))
}

{ // hg-kakuritsu-083: 男子3人・女子3人を2人ずつ3組に分け、どの組も男女
  const all = pairings(['男1', '男2', '男3', '女1', '女2', '女3'])
  const fav = all.filter((ps) => ps.every(([a, b]) => a[0] !== b[0])).length
  check('hg-kakuritsu-083', fav, all.length, mul(f(3, 5), f(2, 3)))
}

{ // hg-kakuritsu-084: 箱P（当2はずれ3）から同時に2本、箱Q（当1はずれ5）から1本、少なくとも1本当たり
  const all = product<boolean[]>([combinations(chance(2, 5), 2), chance(1, 6).map((x) => [x])])
  const fav = all.filter(([p, q]) => [...p, ...q].some((x) => x)).length
  check('hg-kakuritsu-084', fav, all.length, comp(mul(f(C(3, 2), C(5, 2)), f(5, 6))))
}

{ // hg-kakuritsu-085: サーブ 1本目 3/5、（1本目が入らなかったとき）2本目 4/5。ダブルフォルト
  const all = product([chance(3, 5), chance(4, 5)])
  const fav = all.filter(([first, second]) => !first && !second).length
  check('hg-kakuritsu-085', fav, all.length, mul(comp(f(3, 5)), comp(f(4, 5))))
}

{ // hg-kakuritsu-086: 成功率 3/4 のフリースローを3本、ちょうど2本成功
  const shot = chance(3, 4)
  const all = product([shot, shot, shot])
  const fav = all.filter((xs) => xs.filter((x) => x).length === 2).length
  check('hg-kakuritsu-086', fav, all.length, mul(f(C(3, 2)), pow(f(3, 4), 2), f(1, 4)))
}

{ // hg-kakuritsu-087: 1〜30 のカード、素数
  const N = 30
  const all = range(1, N)
  const fav = all.filter(isPrime).length
  // 2・3・5 の倍数（包除原理）を除いた残りは、1 と 7 以上の素数（7 × 7 > 30）。そこに 2・3・5 を足し戻す
  const m = (k: number) => Math.floor(N / k)
  const divisible = m(2) + m(3) + m(5) - m(6) - m(10) - m(15) + m(30)
  check('hg-kakuritsu-087', fav, all.length, f(N - divisible - 1 + 3, N))
}

{ // hg-kakuritsu-088: A〜D の4人が1列、AとBが両端
  const all = permutations(['A', 'B', 'C', 'D'])
  const fav = all.filter((s) => new Set([s[0], s[3]]).size === 2 && [s[0], s[3]].every((x) => x === 'A' || x === 'B')).length
  check('hg-kakuritsu-088', fav, all.length, mul(f(2, 4), f(1, 3)))
}

{ // hg-kakuritsu-089: 大小2個のさいころ、目の積が6の倍数
  const all = product([D, D])
  const fav = all.filter(([a, b]) => (a * b) % 6 === 0).length
  // 余事象：3の倍数でない（2個とも 1・2・4・5）4 × 4、3の倍数だが奇数（2個とも奇数で3を含む）3 × 3 − 2 × 2
  check('hg-kakuritsu-089', fav, all.length, comp(add(f(4 * 4, 36), f(3 * 3 - 2 * 2, 36))))
}

{ // hg-kakuritsu-090: 1〜10 から同時に3枚、最大が8
  const all = combinations(range(1, 10), 3)
  const fav = all.filter((c) => Math.max(...c) === 8).length
  check('hg-kakuritsu-090', fav, all.length, f(C(8, 3) - C(7, 3), C(10, 3)))
}

{ // hg-kakuritsu-091: 8本中当たり2本、A→B→C の順に戻さず引く。ちょうど1人だけ当たり
  const tickets = range(1, 8).map((i) => i <= 2)
  const all = draws(tickets, 3)
  const fav = all.filter((xs) => xs.filter((x) => x).length === 1).length
  const onlyA = mul(f(2, 8), f(6, 7), f(5, 6)), onlyB = mul(f(6, 8), f(2, 7), f(5, 6)), onlyC = mul(f(6, 8), f(5, 7), f(2, 6))
  check('hg-kakuritsu-091', fav, all.length, add(onlyA, onlyB, onlyC))
}

{ // hg-kakuritsu-092: 1年生4人・2年生3人から3人、両学年が少なくとも1人ずつ
  const people = [...Array(4).fill(1), ...Array(3).fill(2)]
  const all = combinations(people, 3)
  const fav = all.filter((c) => c.includes(1) && c.includes(2)).length
  check('hg-kakuritsu-092', fav, all.length, comp(f(C(4, 3) + C(3, 3), C(7, 3))))
}

{ // hg-kakuritsu-093: 社会人60%（初級25%）、学生40%（初級75%）。初級とわかったとき学生
  // 100人に置きかえて1人ずつ並べる
  const students = [
    ...range(1, 60).map((i) => ({ kind: '社会人', beginner: i <= 60 * 0.25 })),
    ...range(1, 40).map((i) => ({ kind: '学生', beginner: i <= 40 * 0.75 })),
  ]
  const cond = students.filter((s) => s.beginner)
  const fav = cond.filter((s) => s.kind === '学生').length
  const pS = mul(f(40, 100), f(75, 100)), pW = mul(f(60, 100), f(25, 100))
  check('hg-kakuritsu-093', fav, cond.length, div(pS, add(pS, pW)))
}

{ // hg-kakuritsu-094: 6個中2個が不良品、1個ずつ検査して2個とも見つけたらやめる。ちょうど4個目で終わる
  const all = permutations(['不1', '不2', '良1', '良2', '良3', '良4']) // 検査する順番（720通り）
  const fav = all.filter((s) => {
    const pos = s.map((x, i) => (x[0] === '不' ? i + 1 : 0)).filter((i) => i > 0)
    return Math.max(...pos) === 4
  }).length
  // 1個目の不良品が1〜3個目のどこか（3通り）× 例「不良・良・良・不良」の確率
  check('hg-kakuritsu-094', fav, all.length, mul(f(C(3, 1)), f(2, 6), f(4, 5), f(3, 4), f(1, 3)))
}

{ // hg-kakuritsu-095: 正方形 ABCD、4以下で時計回り・5以上で反時計回りに1つ。4回後にA
  const all = product([D, D, D, D])
  const fav = all.filter((rolls) => rolls.reduce((pos, d) => (pos + (d <= 4 ? 1 : 3)) % 4, 0) === 0).length
  const cw = f(4, 6), ccw = f(2, 6)
  check('hg-kakuritsu-095', fav, all.length, add(pow(cw, 4), mul(f(C(4, 2)), pow(cw, 2), pow(ccw, 2)), pow(ccw, 4)))
}

{ // hg-kakuritsu-096: 1〜6 から同時に3枚、和が3の倍数
  const all = combinations(range(1, 6), 3)
  const fav = all.filter((c) => (c[0] + c[1] + c[2]) % 3 === 0).length
  // 3で割った余り 0・1・2 のグループ（各2枚）から1枚ずつ
  const group = (r: number) => range(1, 6).filter((x) => x % 3 === r).length
  check('hg-kakuritsu-096', fav, all.length, f(group(0) * group(1) * group(2), C(6, 3)))
}

{ // hg-kakuritsu-097: 大小2個のさいころ、目の和が5の倍数
  const all = product([D, D])
  const fav = all.filter(([a, b]) => (a + b) % 5 === 0).length
  check('hg-kakuritsu-097', fav, all.length, f(sumWays(5) + sumWays(10), 36))
}

{ // hg-kakuritsu-098: ★3枚・無地2枚から戻して2回、2回とも同じ種類
  const cards = [...Array(3).fill('★'), ...Array(2).fill('無')]
  const all = product([cards, cards])
  const fav = all.filter(([a, b]) => a === b).length
  check('hg-kakuritsu-098', fav, all.length, add(pow(f(3, 5), 2), pow(f(2, 5), 2)))
}

{ // hg-kakuritsu-099: 大小2個のさいころ、目の和が10以下
  const all = product([D, D])
  const fav = all.filter(([a, b]) => a + b <= 10).length
  check('hg-kakuritsu-099', fav, all.length, comp(f(sumWays(11) + sumWays(12), 36)))
}

{ // hg-kakuritsu-100: 通学方法の表。自転車とわかったとき1年生
  const table: Record<string, number[]> = { '1年': [18, 42, 40], '2年': [22, 48, 30] } // 徒歩・自転車・電車バス
  const BIKE = 1
  const students = Object.entries(table).flatMap(([grade, counts]) => counts.flatMap((c, way) => Array.from({ length: c }, () => ({ grade, way }))))
  const cond = students.filter((s) => s.way === BIKE)
  const fav = cond.filter((s) => s.grade === '1年').length
  check('hg-kakuritsu-100', fav, cond.length, f(table['1年'][BIKE], table['1年'][BIKE] + table['2年'][BIKE]))
}

{ // hg-kakuritsu-101: バスに乗れる 3/4（乗れたら遅刻 1/10、乗れなければ遅刻 3/5）。遅刻する
  const all = product([chance(3, 4), chance(1, 10), chance(3, 5)])
  const fav = all.filter(([caught, lateIfCaught, lateIfMissed]) => (caught ? lateIfCaught : lateIfMissed)).length
  check('hg-kakuritsu-101', fav, all.length, add(mul(f(3, 4), f(1, 10)), mul(comp(f(3, 4)), f(3, 5))))
}

{ // hg-kakuritsu-102: ○×クイズ5問をでたらめに答え（各 1/2）、4問以上正解
  const answer = [true, false] // 正解・不正解
  const all = product([answer, answer, answer, answer, answer])
  const fav = all.filter((xs) => xs.filter((x) => x).length >= 4).length
  check('hg-kakuritsu-102', fav, all.length, f(C(5, 4) + C(5, 5), 2 ** 5))
}

{ // hg-kakuritsu-103: 1〜6 から同時に2枚、大きい方が小さい方で割り切れる
  const all = combinations(range(1, 6), 2)
  const fav = all.filter(([a, b]) => b % a === 0).length
  // 小さい方 s ごとに、6以下の s の倍数（s 自身を除く）の個数
  const pairs = range(1, 5).reduce((sum, s) => sum + Math.floor(6 / s) - 1, 0)
  check('hg-kakuritsu-103', fav, all.length, f(pairs, C(6, 2)))
}

{ // hg-kakuritsu-104: 4人が3色から1色ずつ（重複可）、3色すべてが選ばれる
  const colors = ['赤', '青', '黄']
  const all = product([colors, colors, colors, colors])
  const fav = all.filter((xs) => new Set(xs).size === 3).length
  // 包除原理：81 − 3 × 2^4 + 3 × 1^4
  check('hg-kakuritsu-104', fav, all.length, f(3 ** 4 - C(3, 1) * 2 ** 4 + C(3, 2) * 1 ** 4, 3 ** 4))
}

{ // hg-kakuritsu-105: 大・中・小のさいころ、大＞中＞小
  const all = product([D, D, D])
  const fav = all.filter(([a, b, c]) => a > b && b > c).length
  check('hg-kakuritsu-105', fav, all.length, f(C(6, 3), 6 ** 3))
}

{ // hg-kakuritsu-106: 筆記 3/5・（筆記合格のとき）面接 2/3。取れなければ翌年もう一度。2年以内に取れる
  const all = product([chance(3, 5), chance(2, 3), chance(3, 5), chance(2, 3)])
  const fav = all.filter(([w1, i1, w2, i2]) => (w1 && i1) || (w2 && i2)).length // 1年目に取れたら2年目の結果は使わない
  const year = mul(f(3, 5), f(2, 3))
  check('hg-kakuritsu-106', fav, all.length, add(year, mul(comp(year), year)))
}

{ // hg-kakuritsu-107: チョコ4・あめ3・ガム2 から同時に4個、3種類すべてを含む
  const sweets = [...Array(4).fill('チ'), ...Array(3).fill('あ'), ...Array(2).fill('ガ')]
  const all = combinations(sweets, 4)
  const fav = all.filter((c) => new Set(c).size === 3).length
  check('hg-kakuritsu-107', fav, all.length, f(C(4, 2) * C(3, 1) * C(2, 1) + C(4, 1) * C(3, 2) * C(2, 1) + C(4, 1) * C(3, 1) * C(2, 2), C(9, 4)))
}

{ // hg-kakuritsu-108: 4人のプレゼント交換、だれも自分のものを受け取らない
  const all = permutations([0, 1, 2, 3]) // i 番目の人が受け取るプレゼント
  const fav = all.filter((s) => s.every((x, i) => x !== i)).length
  // 包除原理：Σ (−1)^k × 4Ck × (4 − k)!
  const derange = range(0, 4).reduce((sum, k) => sum + (-1) ** k * C(4, k) * P(4 - k, 4 - k), 0)
  check('hg-kakuritsu-108', fav, all.length, f(derange, P(4, 4)))
}

{ // hg-kakuritsu-109: Aの入賞 1/4、Bの入賞 1/3。Aは入賞し、Bは入賞しない
  const all = product([chance(1, 4), chance(1, 3)])
  const fav = all.filter(([a, b]) => a && !b).length
  check('hg-kakuritsu-109', fav, all.length, mul(f(1, 4), comp(f(1, 3))))
}

{ // hg-kakuritsu-110: 硬貨を4回、表と裏が交互
  const coin = ['表', '裏']
  const all = product([coin, coin, coin, coin])
  const fav = all.filter((s) => s.every((x, i) => i === 0 || x !== s[i - 1])).length
  check('hg-kakuritsu-110', fav, all.length, pow(f(1, 2), 3)) // 2回目以降の3回が前の回と違う面
}

{ // hg-kakuritsu-111: 1〜15、3の倍数とわかったとき奇数
  const N = 15
  const cond = range(1, N).filter((x) => x % 3 === 0)
  const fav = cond.filter((x) => x % 2 === 1).length
  const m = Math.floor(N / 3) // 3 × 1 〜 3 × m のうち、かける数が奇数のもの
  check('hg-kakuritsu-111', fav, cond.length, f(Math.ceil(m / 2), m))
}

// 組問 kakuritsu-r3-2：福引き。赤1（500円）・青3（100円）・白6（はずれ）、戻さない
const fukubiki = [...Array(1).fill('赤'), ...Array(3).fill('青'), ...Array(6).fill('白')]
const prize: Record<string, number> = { 赤: 500, 青: 100, 白: 0 }

{ // hg-kakuritsu-112: 2人とも白
  const all = draws(fukubiki, 2)
  const fav = all.filter((xs) => xs.every((x) => x === '白')).length
  check('hg-kakuritsu-112', fav, all.length, mul(f(6, 10), f(5, 9)))
}

{ // hg-kakuritsu-113: 3人で少なくとも1人が1等か2等
  const all = draws(fukubiki, 3)
  const fav = all.filter((xs) => xs.some((x) => x !== '白')).length
  check('hg-kakuritsu-113', fav, all.length, comp(mul(f(6, 10), f(5, 9), f(4, 8))))
}

{ // hg-kakuritsu-114: 3人の商品券の合計が600円以上
  const all = draws(fukubiki, 3)
  const fav = all.filter((xs) => xs.reduce((s, x) => s + prize[x], 0) >= 600).length
  // 赤1・青1・白1 と 赤1・青2（組合せで数える）
  check('hg-kakuritsu-114', fav, all.length, f(C(1, 1) * C(3, 1) * C(6, 1) + C(1, 1) * C(3, 2), C(10, 3)))
}

{ // hg-kakuritsu-115: A・Bを含む6人から3人、Aは選ばれBは選ばれない
  const all = combinations(['A', 'B', 'C', 'D', 'E', 'F'], 3)
  const fav = all.filter((c) => c.includes('A') && !c.includes('B')).length
  check('hg-kakuritsu-115', fav, all.length, f(C(4, 2), C(6, 3)))
}

{ // hg-kakuritsu-116: 赤3・青2・黄1、戻して3回、3回とも異なる色
  const balls = [...Array(3).fill('赤'), ...Array(2).fill('青'), ...Array(1).fill('黄')]
  const all = product([balls, balls, balls])
  const fav = all.filter((xs) => new Set(xs).size === 3).length
  check('hg-kakuritsu-116', fav, all.length, mul(f(P(3, 3)), f(3, 6), f(2, 6), f(1, 6)))
}

{ // hg-kakuritsu-117: 1〜9 から同時に3枚、積が偶数
  const all = combinations(range(1, 9), 3)
  const fav = all.filter((c) => (c[0] * c[1] * c[2]) % 2 === 0).length
  check('hg-kakuritsu-117', fav, all.length, comp(mul(f(5, 9), f(4, 8), f(3, 7))))
}

{ // hg-kakuritsu-118: 表で2マス・裏で1マス、5マス目にちょうど止まる
  const coin = [2, 1]
  const all = product([coin, coin, coin, coin, coin]) // 止まったあとも投げたとして32通りが同様に確からしい
  const fav = all.filter((steps) => {
    let pos = 0
    for (const s of steps) { pos += s; if (pos >= 5) return pos === 5 }
    return false
  }).length
  const h = f(1, 2)
  // 表0回（5回投げる）・表1回（4回、並び4C1）・表2回（3回、並び3C1）
  check('hg-kakuritsu-118', fav, all.length, add(pow(h, 5), mul(f(C(4, 1)), pow(h, 4)), mul(f(C(3, 1)), pow(h, 3))))
}

{ // hg-kakuritsu-119: 1〜7 から順に2枚で2けたの整数、4の倍数
  const all = draws(range(1, 7), 2)
  const fav = all.filter(([t, o]) => (10 * t + o) % 4 === 0).length
  // 十の位が奇数なら一の位は2か6、十の位が偶数なら一の位は4か8（0は無い）。同じ数字は使えない
  const digits = range(1, 7)
  const count = digits.reduce((s, t) => s + (t % 2 === 1 ? [2, 6] : [4, 8]).filter((o) => digits.includes(o) && o !== t).length, 0)
  check('hg-kakuritsu-119', fav, all.length, f(count, 7 * 6))
}

{ // hg-kakuritsu-120: 迷惑メール 1/5、迷惑なら警告 9/10、普通でも警告 1/20。警告ありのとき迷惑メール
  const all = product([chance(1, 5), chance(9, 10), chance(1, 20)])
  const cond = all.filter(([spam, warnSpam, warnNormal]) => (spam ? warnSpam : warnNormal))
  const fav = cond.filter(([spam]) => spam).length
  const pS = mul(f(1, 5), f(9, 10)), pN = mul(comp(f(1, 5)), f(1, 20))
  check('hg-kakuritsu-120', fav, cond.length, div(pS, add(pS, pN)))
}

// ---- 第5回追加分（hg-kakuritsu-121〜168） ----
const coin = ['表', '裏']
/** 確率どうしの差など、分数で出した値を比べる問題用：総当たりの分数と公式の分数が一致したときだけ選択肢と照合する */
function checkF(id: string, enumerated: F, formula: F) {
  if (enumerated[0] !== formula[0] || enumerated[1] !== formula[1]) {
    v.match(id, () => false, `総当たり ${enumerated[0]}/${enumerated[1]} と公式 ${formula[0]}/${formula[1]} が不一致`)
    return
  }
  v.frac(id, enumerated[0], enumerated[1])
}

{ // hg-kakuritsu-121: 大小2個のさいころ、目の和が素数
  const all = product([D, D])
  const fav = all.filter(([a, b]) => isPrime(a + b)).length
  const primeSums = range(2, 12).filter(isPrime) // 2・3・5・7・11
  check('hg-kakuritsu-121', fav, all.length, f(primeSums.reduce((s, k) => s + sumWays(k), 0), 36))
}

{ // hg-kakuritsu-122: 月〜日の7日から2日を選ぶ、2日が連続（日曜日と翌週の月曜日は連続としない）
  const days = range(1, 7)
  const all = combinations(days, 2)
  const fav = all.filter(([a, b]) => b - a === 1).length
  check('hg-kakuritsu-122', fav, all.length, f(days.length - 1, C(7, 2)))
}

{ // hg-kakuritsu-123: 4本の鍵のうち1本が合う。合わない鍵はよけて試す。ちょうど3本目で開く
  const orders = permutations([0, 1, 2, 3]) // 試す順番（0 が合う鍵）
  const fav = orders.filter((o) => o.indexOf(0) === 2).length
  check('hg-kakuritsu-123', fav, orders.length, mul(f(3, 4), f(2, 3), f(1, 2)))
}

{ // hg-kakuritsu-124: B・C・Dが参加する確率 1/2・2/3・3/4、少なくとも1人が参加
  const all = product([chance(1, 2), chance(2, 3), chance(3, 4)])
  const fav = all.filter((xs) => xs.some((x) => x)).length
  check('hg-kakuritsu-124', fav, all.length, comp(mul(comp(f(1, 2)), comp(f(2, 3)), comp(f(3, 4)))))
}

{ // hg-kakuritsu-125: 3科目の合格 5/6・3/5・2/3、すべて合格
  const all = product([chance(5, 6), chance(3, 5), chance(2, 3)])
  const fav = all.filter((xs) => xs.every((x) => x)).length
  check('hg-kakuritsu-125', fav, all.length, mul(f(5, 6), f(3, 5), f(2, 3)))
}

{ // hg-kakuritsu-126: 3個のさいころ、小さい順に並べると1ずつ増える3つの整数
  const all = product([D, D, D])
  const fav = all.filter((xs) => {
    const s = [...xs].sort((a, b) => a - b)
    return s[1] === s[0] + 1 && s[2] === s[1] + 1
  }).length
  const sets = 6 - 3 + 1 // いちばん小さい目が1〜4
  check('hg-kakuritsu-126', fav, all.length, f(sets * P(3, 3), 6 ** 3))
}

{ // hg-kakuritsu-127: 白3・赤4の球根から3個、白が赤より多い
  const bulbs = [...Array(3).fill('白'), ...Array(4).fill('赤')]
  const all = combinations(bulbs, 3)
  const count = (c: string[], x: string) => c.filter((y) => y === x).length
  const fav = all.filter((c) => count(c, '白') > count(c, '赤')).length
  check('hg-kakuritsu-127', fav, all.length, f(C(3, 2) * C(4, 1) + C(3, 3), C(7, 3)))
}

{ // hg-kakuritsu-128: 1局で勝つ確率 3/5、3局で2局以上勝つ
  const g = chance(3, 5)
  const all = product([g, g, g])
  const fav = all.filter((xs) => xs.filter((x) => x).length >= 2).length
  const p = f(3, 5)
  check('hg-kakuritsu-128', fav, all.length, add(mul(f(C(3, 2)), pow(p, 2), comp(p)), pow(p, 3)))
}

{ // hg-kakuritsu-129: 1〜10から同時に2枚、差が3の倍数
  const nums = range(1, 10)
  const all = combinations(nums, 2)
  const fav = all.filter(([a, b]) => (b - a) % 3 === 0).length
  // 3で割った余りが同じ数のグループから2枚を選ぶ
  const groups = [0, 1, 2].map((r) => nums.filter((x) => x % 3 === r).length)
  check('hg-kakuritsu-129', fav, all.length, f(groups.reduce((s, k) => s + C(k, 2), 0), C(10, 2)))
}

{ // hg-kakuritsu-130: 60世帯、新聞35・自動車24・どちらでもない15。自動車の世帯から選ぶとき新聞も定期購読
  const total = 60, paper = 35, car = 24, neither = 15
  const both = paper + car - (total - neither)
  const homes: [boolean, boolean][] = [ // [新聞, 自動車]
    ...Array(both).fill([true, true]), ...Array(paper - both).fill([true, false]),
    ...Array(car - both).fill([false, true]), ...Array(neither).fill([false, false]),
  ]
  const ok = both >= 0 && paper - both >= 0 && car - both >= 0 && homes.length === total &&
    homes.filter(([p]) => p).length === paper && homes.filter(([, c]) => c).length === car &&
    homes.filter(([p, c]) => !p && !c).length === neither
  if (!ok) v.match('hg-kakuritsu-130', () => false, '世帯数が問題文の条件と合わない')
  else {
    const cond = homes.filter(([, c]) => c)
    const fav = cond.filter(([p]) => p).length
    check('hg-kakuritsu-130', fav, cond.length, f(both, car))
  }
}

{ // hg-kakuritsu-131: 3個のさいころ、1の目と6の目がどちらも含まれる
  const all = product([D, D, D])
  const fav = all.filter((xs) => xs.includes(1) && xs.includes(6)).length
  check('hg-kakuritsu-131', fav, all.length, f(6 ** 3 - 5 ** 3 - 5 ** 3 + 4 ** 3, 6 ** 3))
}

{ // hg-kakuritsu-132: 硬貨を5回、表が2回以上続けて出るところがある
  const all = product(Array.from({ length: 5 }, () => coin))
  const fav = all.filter((xs) => xs.some((x, i) => i > 0 && x === '表' && xs[i - 1] === '表')).length
  // 余事象：表どうしが隣り合わない。表 k 回なら、裏 5 − k 回のすき間 6 − k か所から k か所を選ぶ
  const none = range(0, 5).reduce((s, k) => s + C(6 - k, k), 0)
  check('hg-kakuritsu-132', fav, all.length, comp(f(none, 2 ** 5)))
}

{ // hg-kakuritsu-133: 1〜100のカード、数字の7を含む
  const nums = range(1, 100)
  const fav = nums.filter((x) => String(x).includes('7')).length
  const ones = (97 - 7) / 10 + 1 // 7、17、…、97
  const tens = 79 - 70 + 1 // 70〜79
  check('hg-kakuritsu-133', fav, nums.length, f(ones + tens - 1, 100)) // 77 を1回引く
}

{ // hg-kakuritsu-134: 5円・10円・50円・100円を投げ、表の合計が55円未満
  const coins = [5, 10, 50, 100]
  const all = product(coins.map((c) => [c, 0])) // 表ならその金額、裏なら0円
  const fav = all.filter((xs) => xs.reduce((s, x) => s + x, 0) < 55).length
  // 100円玉は裏。50円玉も裏なら5円・10円は何でも（2 × 2）、50円玉が表なら5円・10円とも裏の1通り
  check('hg-kakuritsu-134', fav, all.length, f(2 * 2 + 1, 2 ** 4))
}

{ // hg-kakuritsu-135: マラソン大会の表、女性から選んでハーフマラソン
  const table: Record<string, { 男: number; 女: number }> = { '10km': { 男: 60, 女: 90 }, ハーフ: { 男: 70, 女: 30 } }
  const people = Object.entries(table).flatMap(([ev, c]) => [...Array(c.男).fill([ev, '男']), ...Array(c.女).fill([ev, '女'])]) as [string, string][]
  // 表の合計の欄（150・100・130・120・250人）と一致するか
  const ok = people.length === 250 && people.filter(([e]) => e === '10km').length === 150 && people.filter(([e]) => e === 'ハーフ').length === 100 &&
    people.filter(([, s]) => s === '男').length === 130 && people.filter(([, s]) => s === '女').length === 120
  if (!ok) v.match('hg-kakuritsu-135', () => false, '表の合計が合わない')
  else {
    const cond = people.filter(([, s]) => s === '女')
    const fav = cond.filter(([e]) => e === 'ハーフ').length
    check('hg-kakuritsu-135', fav, cond.length, f(table.ハーフ.女, table['10km'].女 + table.ハーフ.女))
  }
}

// 組問 kakuritsu-r4-1：ダーツ。中心50点 1/10・内側20点 3/10・外側10点 1/2・外れ0点 1/10
const darts = [50, 20, 20, 20, 10, 10, 10, 10, 10, 0] // 1本の得点（10通りが同様に確からしい）
const dartP = (pt: number) => f(darts.filter((x) => x === pt).length, darts.length)

{ // hg-kakuritsu-136: 2本とも10点以上
  const all = product([darts, darts])
  const fav = all.filter(([a, b]) => a >= 10 && b >= 10).length
  check('hg-kakuritsu-136', fav, all.length, mul(comp(dartP(0)), comp(dartP(0))))
}

{ // hg-kakuritsu-137: 2本の合計がちょうど20点
  const all = product([darts, darts])
  const fav = all.filter(([a, b]) => a + b === 20).length
  check('hg-kakuritsu-137', fav, all.length, add(mul(dartP(20), dartP(0)), mul(dartP(0), dartP(20)), mul(dartP(10), dartP(10))))
}

{ // hg-kakuritsu-138: 2本の合計が40点以上
  const all = product([darts, darts])
  const fav = all.filter(([a, b]) => a + b >= 40).length
  // 少なくとも1本が中心（1 − 2本とも中心以外）と、内側2本（40点）
  check('hg-kakuritsu-138', fav, all.length, add(comp(mul(comp(dartP(50)), comp(dartP(50)))), mul(dartP(20), dartP(20))))
}

{ // hg-kakuritsu-139: 6本中当たり2本、2回とも当たりの確率の「戻す」と「戻さない」の差
  const tickets = [1, 1, 0, 0, 0, 0]
  const withR = product([tickets, tickets])
  const a = f(withR.filter(([x, y]) => x && y).length, withR.length)
  const noR = draws(tickets, 2)
  const b = f(noR.filter(([x, y]) => x && y).length, noR.length)
  checkF('hg-kakuritsu-139', sub(a, b), sub(mul(f(2, 6), f(2, 6)), mul(f(2, 6), f(1, 5))))
}

{ // hg-kakuritsu-140: P店 2/5・Q店 1/2・R店 2/3 の順に回る。Q店かR店で買う
  const all = product([chance(2, 5), chance(1, 2), chance(2, 3)])
  const fav = all.filter(([p, q, r]) => !p && (q || r)).length
  check('hg-kakuritsu-140', fav, all.length, add(mul(comp(f(2, 5)), f(1, 2)), mul(comp(f(2, 5)), comp(f(1, 2)), f(2, 3))))
}

{ // hg-kakuritsu-141: 6人が1列、AとBの間にちょうど1人
  const all = permutations(['A', 'B', 'C', 'D', 'E', 'F'])
  const fav = all.filter((o) => Math.abs(o.indexOf('A') - o.indexOf('B')) === 2).length
  check('hg-kakuritsu-141', fav, all.length, f((6 - 2) * 2, 6 * 5))
}

{ // hg-kakuritsu-142: 1回 1/3 で出る。少なくとも1回出る確率が 9/10 より大きくなる最少の回数
  let n = 1
  // 1 − (2/3)^n ＞ 9/10 ⇔ 10 × (3^n − 2^n) ＞ 9 × 3^n
  while (!(10 * (3 ** n - 2 ** n) > 9 * 3 ** n)) n++
  // 総当たりでも確かめる：n回の結果（3通りのうち1通りが当たり）をすべて並べる
  const atLeastOne = (k: number) => {
    const all = product(Array.from({ length: k }, () => chance(1, 3)))
    return f(all.filter((xs) => xs.some((x) => x)).length, all.length)
  }
  const gt = (a: F, b: F) => a[0] * b[1] > b[0] * a[1]
  if (!gt(atLeastOne(n), f(9, 10)) || gt(atLeastOne(n - 1), f(9, 10))) v.match('hg-kakuritsu-142', () => false, '総当たりの結果と回数が合わない')
  else v.num('hg-kakuritsu-142', n)
}

{ // hg-kakuritsu-143: 梅・鮭・昆布が3個ずつ、同時に3個、ちょうど2種類
  const items = ['梅', '鮭', '昆布'].flatMap((k) => Array(3).fill(k))
  const all = combinations(items, 3)
  const fav = all.filter((c) => new Set(c).size === 2).length
  check('hg-kakuritsu-143', fav, all.length, f(C(9, 3) - 3 * C(3, 3) - 3 ** 3, C(9, 3)))
}

{ // hg-kakuritsu-144: じゃんけん4回、Aの勝ち数とBの勝ち数が等しい
  const hands = ['グー', 'チョキ', 'パー']
  const beats = (x: string, y: string) => (x === 'グー' && y === 'チョキ') || (x === 'チョキ' && y === 'パー') || (x === 'パー' && y === 'グー')
  const game = product([hands, hands]).map(([a, b]) => (beats(a, b) ? 'A' : beats(b, a) ? 'B' : '分'))
  const all = product([game, game, game, game])
  const fav = all.filter((xs) => xs.filter((x) => x === 'A').length === xs.filter((x) => x === 'B').length).length
  // あいこ4回（1通り）・1勝1敗あいこ2回（4 × 3通り）・2勝2敗（4C2通り）。1つの並びは (1/3)^4
  check('hg-kakuritsu-144', fav, all.length, f(1 + 4 * 3 + C(4, 2), 3 ** 4))
}

{ // hg-kakuritsu-145: 大小2個のさいころ、目の積が12以上
  const all = product([D, D])
  const fav = all.filter(([a, b]) => a * b >= 12).length
  // 大の目 a ごとに、小の目が「12 ÷ a を切り上げた数」以上（6以下）になる数
  const count = D.reduce((s, a) => s + Math.max(0, 6 - Math.ceil(12 / a) + 1), 0)
  check('hg-kakuritsu-145', fav, all.length, f(count, 36))
}

{ // hg-kakuritsu-146: 100円玉2・50円玉3・10円玉1から同時に2枚、合計150円以上
  const purse = [100, 100, 50, 50, 50, 10]
  const all = combinations(purse, 2)
  const fav = all.filter(([a, b]) => a + b >= 150).length
  check('hg-kakuritsu-146', fav, all.length, f(C(2, 2) + 2 * 3, C(6, 2)))
}

{ // hg-kakuritsu-147: 硬貨を6回、表と裏がちょうど3回ずつ
  const all = product(Array.from({ length: 6 }, () => coin))
  const fav = all.filter((xs) => xs.filter((x) => x === '表').length === 3).length
  check('hg-kakuritsu-147', fav, all.length, mul(f(C(6, 3)), pow(f(1, 2), 6)))
}

{ // hg-kakuritsu-148: A 3/5・B 2/3 で的に当たる、2人の結果が同じ
  const all = product([chance(3, 5), chance(2, 3)])
  const fav = all.filter(([a, b]) => a === b).length
  check('hg-kakuritsu-148', fav, all.length, add(mul(f(3, 5), f(2, 3)), mul(comp(f(3, 5)), comp(f(2, 3)))))
}

{ // hg-kakuritsu-149: 目の和だけ進む（ゾロ目は和の2倍）、10マス以上
  const all = product([D, D])
  const move = ([a, b]: number[]) => (a === b ? 2 * (a + b) : a + b)
  const fav = all.filter((xs) => move(xs) >= 10).length
  // ゾロ目でない和10〜12（和が偶数ならゾロ目の1通りを除く）と、4k ≧ 10 のゾロ目
  const normal = range(10, 12).reduce((s, k) => s + sumWays(k) - (k % 2 === 0 ? 1 : 0), 0)
  const doubles = D.filter((k) => 4 * k >= 10).length
  check('hg-kakuritsu-149', fav, all.length, f(normal + doubles, 36))
}

{ // hg-kakuritsu-150: 経験者4・初心者4から4人、2人ずつ
  const people = [...Array(4).fill('経'), ...Array(4).fill('初')]
  const all = combinations(people, 4)
  const fav = all.filter((c) => c.filter((x) => x === '経').length === 2).length
  check('hg-kakuritsu-150', fav, all.length, f(C(4, 2) * C(4, 2), C(8, 4)))
}

{ // hg-kakuritsu-151: 5本中当たり1本、A・B交互に引き先に当たった方の勝ち。Aが勝つ
  const orders = permutations([1, 0, 0, 0, 0]) // 引く順に並べたくじ（1 が当たり。はずれも1本ずつ区別して並べる）
  const fav = orders.filter((o) => o.indexOf(1) % 2 === 0).length // 1・3・5本目（0・2・4番目）はAが引く
  check('hg-kakuritsu-151', fav, orders.length, f(Math.ceil(5 / 2), 5))
}

{ // hg-kakuritsu-152: さいころ2回、2回目が1回目より大きいとき、2回目が6
  const all = product([D, D])
  const cond = all.filter(([x, y]) => y > x)
  const fav = cond.filter(([, y]) => y === 6).length
  check('hg-kakuritsu-152', fav, cond.length, f(6 - 1, C(6, 2)))
}

{ // hg-kakuritsu-153: 1〜10の玉から同時に3個、すべて奇数またはすべて偶数
  const balls = range(1, 10)
  const all = combinations(balls, 3)
  const fav = all.filter((c) => c.every((x) => x % 2 === 1) || c.every((x) => x % 2 === 0)).length
  check('hg-kakuritsu-153', fav, all.length, f(C(5, 3) + C(5, 3), C(10, 3)))
}

{ // hg-kakuritsu-154: 1等1・2等3・はずれ6、戻さずA→B。Aの結果がBより良い
  const tickets = [3, 2, 2, 2, 1, 1, 1, 1, 1, 1] // 3 = 1等、2 = 2等、1 = はずれ（大きいほど良い）
  const all = draws(tickets, 2)
  const fav = all.filter(([a, b]) => a > b).length
  check('hg-kakuritsu-154', fav, all.length, add(mul(f(1, 10), f(9, 9)), mul(f(3, 10), f(6, 9))))
}

{ // hg-kakuritsu-155: 0〜4のカード3枚で3けたの整数（0は百の位に置けない）、3の倍数
  const all = draws([0, 1, 2, 3, 4], 3).filter(([h]) => h !== 0)
  const fav = all.filter(([h, t, o]) => (100 * h + 10 * t + o) % 3 === 0).length
  // 和が3の倍数の組ごとに、0を含めば 3! − 2!（0が百の位の並びを除く）、含まなければ 3! 個
  const sets = combinations([0, 1, 2, 3, 4], 3).filter((s) => (s[0] + s[1] + s[2]) % 3 === 0)
  const count = sets.reduce((s, set) => s + (set.includes(0) ? P(3, 3) - P(2, 2) : P(3, 3)), 0)
  check('hg-kakuritsu-155', fav, all.length, f(count, 4 * 4 * 3))
}

{ // hg-kakuritsu-156: A 2/3・B 3/5 で正解。ちょうど1人が正解とわかったとき、それがB
  const all = product([chance(2, 3), chance(3, 5)])
  const cond = all.filter(([a, b]) => a !== b)
  const fav = cond.filter(([a, b]) => !a && b).length
  const onlyA = mul(f(2, 3), comp(f(3, 5))), onlyB = mul(comp(f(2, 3)), f(3, 5))
  check('hg-kakuritsu-156', fav, cond.length, div(onlyB, add(onlyA, onlyB)))
}

{ // hg-kakuritsu-157: 1回 1/6 で当たり、3本買って少なくとも1回当たり
  const all = product([chance(1, 6), chance(1, 6), chance(1, 6)])
  const fav = all.filter((xs) => xs.some((x) => x)).length
  check('hg-kakuritsu-157', fav, all.length, comp(pow(comp(f(1, 6)), 3)))
}

{ // hg-kakuritsu-158: 1〜40のカード、6で割った余りが2
  const nums = range(1, 40)
  const fav = nums.filter((x) => x % 6 === 2).length
  const last = 40 - ((40 - 2) % 6) // 40以下で余りが2になる最大の数（38）
  check('hg-kakuritsu-158', fav, nums.length, f((last - 2) / 6 + 1, 40))
}

// 組問 kakuritsu-r4-2：トーナメント（1回戦 赤対青・黄対緑、勝者どうしが決勝）
const winP: Record<string, F> = { 赤青: f(2, 3), 黄緑: f(2, 3), 赤黄: f(1, 2), 赤緑: f(3, 4), 青黄: f(1, 3), 青緑: f(1, 2) } // 前のチームが後のチームに勝つ確率
const byP = (p: F) => chance(p[0], p[1])
// 起こりうる6試合の勝敗をすべて並べ（実際に行われない試合の結果は使わないだけ）、同様に確からしい場合として数える
const tournament = product(['赤青', '黄緑', '赤黄', '赤緑', '青黄', '青緑'].map((k) => byP(winP[k]))).map(([rb, yg, ry, rg, by, bg]) => {
  const w1 = rb ? '赤' : '青', w2 = yg ? '黄' : '緑'
  const firstWins = ({ 赤黄: ry, 赤緑: rg, 青黄: by, 青緑: bg } as Record<string, boolean>)[w1 + w2]
  return { w1, w2, champ: firstWins ? w1 : w2 }
})

{ // hg-kakuritsu-159: 決勝が赤と黄
  const fav = tournament.filter((t) => t.w1 === '赤' && t.w2 === '黄').length
  check('hg-kakuritsu-159', fav, tournament.length, mul(winP.赤青, winP.黄緑))
}

{ // hg-kakuritsu-160: 赤が優勝
  const fav = tournament.filter((t) => t.champ === '赤').length
  check('hg-kakuritsu-160', fav, tournament.length, mul(winP.赤青, add(mul(winP.黄緑, winP.赤黄), mul(comp(winP.黄緑), winP.赤緑))))
}

{ // hg-kakuritsu-161: 赤が優勝したとき、決勝の相手が黄
  const cond = tournament.filter((t) => t.champ === '赤')
  const fav = cond.filter((t) => t.w2 === '黄').length
  const viaY = mul(winP.赤青, winP.黄緑, winP.赤黄), viaG = mul(winP.赤青, comp(winP.黄緑), winP.赤緑)
  check('hg-kakuritsu-161', fav, cond.length, div(viaY, add(viaY, viaG)))
}

{ // hg-kakuritsu-162: 赤・青・黄が2個ずつ、同時に3個、同じ色が少なくとも2個
  const marbles = ['赤', '赤', '青', '青', '黄', '黄']
  const all = combinations(marbles, 3)
  const fav = all.filter((c) => new Set(c).size < 3).length
  check('hg-kakuritsu-162', fav, all.length, comp(f(2 ** 3, C(6, 3))))
}

{ // hg-kakuritsu-163: 硬貨を4回、表と裏の回数の差が2以上
  const all = product(Array.from({ length: 4 }, () => coin))
  const fav = all.filter((xs) => {
    const h = xs.filter((x) => x === '表').length
    return Math.abs(h - (4 - h)) >= 2
  }).length
  check('hg-kakuritsu-163', fav, all.length, comp(f(C(4, 2), 2 ** 4))) // 差が0（2回ずつ）以外
}

{ // hg-kakuritsu-164: A定食 1/2・B 1/3・C 1/6、大盛りは 1/5・1/4・1/2
  const menu = [...Array(3).fill('A'), ...Array(2).fill('B'), 'C'] // 6人に3人・2人・1人の割合
  const all = product<string | boolean>([menu, chance(1, 5), chance(1, 4), chance(1, 2)])
  const fav = all.filter(([m, a, b, c]) => (m === 'A' ? a : m === 'B' ? b : c)).length
  check('hg-kakuritsu-164', fav, all.length, add(mul(f(1, 2), f(1, 5)), mul(f(1, 3), f(1, 4)), mul(f(1, 6), f(1, 2))))
}

{ // hg-kakuritsu-165: 4人が1列、Aが左端でなく、かつDが右端でない
  const all = permutations(['A', 'B', 'C', 'D'])
  const fav = all.filter((o) => o[0] !== 'A' && o[3] !== 'D').length
  check('hg-kakuritsu-165', fav, all.length, f(P(4, 4) - (P(3, 3) + P(3, 3) - P(2, 2)), P(4, 4)))
}

{ // hg-kakuritsu-166: 親子3組の6人が1列、どの親子も隣り合う
  const all = permutations(['親1', '子1', '親2', '子2', '親3', '子3'])
  const fav = all.filter((o) => [1, 2, 3].every((k) => Math.abs(o.indexOf(`親${k}`) - o.indexOf(`子${k}`)) === 1)).length
  check('hg-kakuritsu-166', fav, all.length, f(P(3, 3) * 2 ** 3, P(6, 6)))
}

{ // hg-kakuritsu-167: 普通の硬貨と両面表の硬貨から1枚、2回とも表だったとき両面表の硬貨
  // 取り出す硬貨（true＝両面とも表）と、普通の硬貨を投げたときの2回の結果（true＝表）を総当たり
  const all = product([chance(1, 2), chance(1, 2), chance(1, 2)])
  const cond = all.filter(([special, t1, t2]) => special || (t1 && t2))
  const fav = cond.filter(([special]) => special).length
  check('hg-kakuritsu-167', fav, cond.length, div(f(1, 2), add(f(1, 2), mul(f(1, 2), pow(f(1, 2), 2)))))
}

{ // hg-kakuritsu-168: A 1/2・B 1/3 で2回ずつ撃つ。Aの当たった回数がBより多い
  const all = product([chance(1, 2), chance(1, 2), chance(1, 3), chance(1, 3)])
  const fav = all.filter(([a1, a2, b1, b2]) => Number(a1) + Number(a2) > Number(b1) + Number(b2)).length
  // 2回中 0・1・2回当たる確率
  const dist = (p: F) => [mul(comp(p), comp(p)), mul(f(2), p, comp(p)), mul(p, p)]
  const [, a1, a2] = dist(f(1, 2))
  const [b0, b1] = dist(f(1, 3))
  check('hg-kakuritsu-168', fav, all.length, add(mul(a1, b0), mul(a2, add(b0, b1))))
}

// ---- 第5回の追加（hg-kakuritsu-169〜216） ----

{ // hg-kakuritsu-169: 大小2個、小さい方の目（同じ目ならその目）が4
  const all = product([D, D])
  const fav = all.filter(([a, b]) => Math.min(a, b) === 4).length
  check('hg-kakuritsu-169', fav, all.length, f(3 * 3 - 2 * 2, 6 * 6)) // 2つとも4以上 − 2つとも5以上
}

{ // hg-kakuritsu-170: プレーン5枚・チョコチップ4枚から同時に2枚、2枚ともチョコチップ
  const cookies = [...Array(5).fill('プレーン'), ...Array(4).fill('チョコ')]
  const all = combinations(cookies, 2)
  const fav = all.filter((c) => c.every((x) => x === 'チョコ')).length
  check('hg-kakuritsu-170', fav, all.length, f(C(4, 2), C(9, 2)))
}

{ // hg-kakuritsu-171: 10曲中お気に入り3曲を戻さず2曲、1曲目がお気に入りでなく2曲目がお気に入り
  const songs = range(1, 10).map((i) => i <= 3) // true＝お気に入り
  const all = draws(songs, 2)
  const fav = all.filter(([a, b]) => !a && b).length
  check('hg-kakuritsu-171', fav, all.length, mul(f(10 - 3, 10), f(3, 9)))
}

{ // hg-kakuritsu-172: Pの音で起きる 4/5、起きなかったときQの音で起きる 2/3。少なくとも一方で起きる
  // Qの結果はPで起きなかったときだけ使う（Pで起きたときは何でもよい）ので、同様に確からしい組として並べる
  const all = product([chance(4, 5), chance(2, 3)])
  const fav = all.filter(([p, q]) => p || q).length
  check('hg-kakuritsu-172', fav, all.length, comp(mul(comp(f(4, 5)), comp(f(2, 3)))))
}

{ // hg-kakuritsu-173: 当番2枚・白紙3枚を A〜E がこの順に引く（戻さない）。BとDがともに当番
  const all = draws(['当番', '当番', '白紙', '白紙', '白紙'], 5) // 引いた順に A, B, C, D, E
  const fav = all.filter((o) => o[1] === '当番' && o[3] === '当番').length
  check('hg-kakuritsu-173', fav, all.length, mul(f(3, 5), f(2, 4), f(2, 3), f(1, 2)))
}

{ // hg-kakuritsu-174: 前3席・後ろ3席、AとBが左右か前後に隣り合う（ななめは含めない）
  const seats = product([[0, 1], [0, 1, 2]]) // [列, 左からの位置]
  const adj = ([r1, c1]: number[], [r2, c2]: number[]) => (r1 === r2 && Math.abs(c1 - c2) === 1) || (c1 === c2 && r1 !== r2)
  const all = permutations(range(0, 5)) // 6人の席の割り当て（先頭2人を A・B とする）
  const fav = all.filter((o) => adj(seats[o[0]], seats[o[1]])).length
  check('hg-kakuritsu-174', fav, all.length, f(2 + 2 + 3, C(6, 2)))
}

{ // hg-kakuritsu-175: 1・2で+1、3・4で0、5・6で−1。3回後に原点
  const step = (d: number) => (d <= 2 ? 1 : d <= 4 ? 0 : -1)
  const all = product([D, D, D])
  const fav = all.filter((xs) => xs.reduce((s, d) => s + step(d), 0) === 0).length
  check('hg-kakuritsu-175', fav, all.length, f(1 + P(3, 3), 3 ** 3))
}

{ // hg-kakuritsu-176: 1〜6のカードから3枚を並べた3けたの整数が、400より大きい偶数
  const all = draws(range(1, 6), 3)
  const fav = all.filter(([h, t, u]) => { const n = 100 * h + 10 * t + u; return n > 400 && n % 2 === 0 }).length
  check('hg-kakuritsu-176', fav, all.length, f((3 + 2 + 2) * 4, P(6, 3))) // 一の位が2・4・6のときの百の位の数 × 十の位4通り
}

{ // hg-kakuritsu-177: 2つの目の積が偶数だったとき、和が7
  const cond = product([D, D]).filter(([a, b]) => (a * b) % 2 === 0)
  const fav = cond.filter(([a, b]) => a + b === 7).length
  // 和が7の出方（奇数と偶数の組なので、すべて積が偶数）÷ 積が偶数の出方（36 − 2つとも奇数）
  check('hg-kakuritsu-177', fav, cond.length, f(sumWays(7), 6 * 6 - 3 * 3))
}

{ // hg-kakuritsu-178: 5人が1列、AがBともCとも隣り合わない
  const all = permutations(['A', 'B', 'C', 'D', 'E'])
  const fav = all.filter((o) => {
    const i = o.indexOf('A')
    return ![o[i - 1], o[i + 1]].some((x) => x === 'B' || x === 'C')
  }).length
  check('hg-kakuritsu-178', fav, all.length, f(2 * 2 * P(3, 3) + 3 * P(2, 2) * P(2, 2), P(5, 5)))
}

{ // hg-kakuritsu-179: 3個のさいころの目の積が36
  const all = product([D, D, D])
  const fav = all.filter(([a, b, c]) => a * b * c === 36).length
  check('hg-kakuritsu-179', fav, all.length, f(3 + P(3, 3) + 3, 6 ** 3)) // 1・6・6、2・3・6、3・3・4
}

{ // hg-kakuritsu-180: 3回の伝達で、それぞれ 1/5 の確率で色が反対になる。Dに「赤」が伝わる
  const all = product([chance(1, 5), chance(1, 5), chance(1, 5)]) // true＝聞き間違い
  const fav = all.filter((xs) => xs.filter((x) => x).length % 2 === 0).length
  check('hg-kakuritsu-180', fav, all.length, add(pow(f(4, 5), 3), mul(f(C(3, 2)), pow(f(1, 5), 2), f(4, 5))))
}

{ // hg-kakuritsu-181: 6人から委員長・副委員長を順に選ぶ。AとBがどちらも役に就く
  const all = draws(['A', 'B', 'C', 'D', 'E', 'F'], 2) // [委員長, 副委員長]
  const fav = all.filter((o) => o.includes('A') && o.includes('B')).length
  check('hg-kakuritsu-181', fav, all.length, f(1, C(6, 2)))
}

{ // hg-kakuritsu-182: さいころを3回、3の倍数（3・6）がちょうど2回
  const all = product([D, D, D])
  const fav = all.filter((xs) => xs.filter((x) => x % 3 === 0).length === 2).length
  check('hg-kakuritsu-182', fav, all.length, mul(f(C(3, 2)), pow(f(2, 6), 2), f(4, 6)))
}

{ // hg-kakuritsu-183: 10〜99 のカード1枚、一の位の数が十の位の数より大きい
  const all = range(10, 99)
  const fav = all.filter((n) => n % 10 > Math.floor(n / 10)).length
  check('hg-kakuritsu-183', fav, all.length, f(range(1, 9).reduce((s, t) => s + (9 - t), 0), 9 * 10))
}

{ // hg-kakuritsu-184: 勝ち 1/2・分け 1/5・負け 3/10、勝ち点 3・1・0。2試合の合計がちょうど4点
  const game = [...Array(5).fill(3), ...Array(2).fill(1), ...Array(3).fill(0)] // 同様に確からしい10通り
  const all = product([game, game])
  const fav = all.filter(([a, b]) => a + b === 4).length
  check('hg-kakuritsu-184', fav, all.length, mul(f(2), f(1, 2), f(1, 5))) // 1勝1分の順番2通り
}

{ // hg-kakuritsu-185: 3個のさいころ、ちょうど2つだけ同じ目
  const all = product([D, D, D])
  const fav = all.filter((xs) => new Set(xs).size === 2).length
  check('hg-kakuritsu-185', fav, all.length, f(6 * 5 * 3, 6 ** 3))
}

{ // hg-kakuritsu-186: 正六角形の頂点から3つ、二等辺三角形（正三角形を含む）
  // 頂点を 0〜5 とし、2頂点の間の長さは「間にある辺の数」min(d, 6 − d) の 1・2・3 で決まる（それぞれ違う長さ）
  const dist = (i: number, j: number) => Math.min(Math.abs(i - j), 6 - Math.abs(i - j))
  const all = combinations(range(0, 5), 3)
  const fav = all.filter(([a, b, c]) => new Set([dist(a, b), dist(b, c), dist(a, c)]).size < 3).length
  check('hg-kakuritsu-186', fav, all.length, f(6 + 2, C(6, 3))) // となり合う3点6個 + 正三角形2個
}

{ // hg-kakuritsu-187: 1本目 3/4、決めたら2本目 4/5、外したら2本目 1/2。ちょうど1本決める
  // 1本目と「決めたあとの2本目」「外したあとの2本目」を同様に確からしい組として並べ、実際に起こる方だけを使う
  const all = product([chance(3, 4), chance(4, 5), chance(1, 2)])
  const fav = all.filter(([first, afterIn, afterOut]) => Number(first) + Number(first ? afterIn : afterOut) === 1).length
  check('hg-kakuritsu-187', fav, all.length, add(mul(f(3, 4), comp(f(4, 5))), mul(comp(f(3, 4)), f(1, 2))))
}

{ // hg-kakuritsu-188: さいころを3回、「2回目が1回目と同じ」と「3回目が2回目と同じ」の少なくとも一方
  const all = product([D, D, D])
  const fav = all.filter(([a, b, c]) => a === b || b === c).length
  const byComp = comp(f(6 * 5 * 5, 6 ** 3)) // 1 − どちらも起こらない（2回目・3回目がそれぞれ直前と違う目）
  const same = f(1, 6) // 直前の回と同じ目が出る確率
  const byIncl = sub(add(same, same), mul(same, same)) // 足して、両方起こる（3回とも同じ目）を引く
  if (byComp[0] !== byIncl[0] || byComp[1] !== byIncl[1]) v.match('hg-kakuritsu-188', () => false, '余事象と和の法則が不一致')
  else check('hg-kakuritsu-188', fav, all.length, byComp)
}

{ // hg-kakuritsu-189: 先に3勝で優勝、Aが勝つ確率 1/2。5試合目が行われる
  // 4試合目まで並べ（途中で決まったらそこで打ち切り）、4試合を終えてどちらも3勝に届いていない
  const all = product(Array.from({ length: 4 }, () => ['A', 'B']))
  const fav = all.filter((xs) => {
    let a = 0
    let b = 0
    for (const x of xs) {
      if (a === 3 || b === 3) break
      if (x === 'A') a++
      else b++
    }
    return a < 3 && b < 3
  }).length
  check('hg-kakuritsu-189', fav, all.length, f(C(4, 2), 2 ** 4))
}

{ // hg-kakuritsu-190: 8枚中当たり3枚。Aが同時に2枚、Bが残り6枚から同時に2枚。Bが少なくとも1枚当たる
  const tickets = range(1, 8).map((i) => i <= 3) // true＝当たり
  const all = draws(range(0, 7), 4) // 券を順に4枚（前の2枚がA、後の2枚がB）
  const fav = all.filter((o) => tickets[o[2]] || tickets[o[3]]).length
  const cases = [[C(5, 2), C(3, 2)], [3 * 5, C(4, 2)], [C(3, 2), C(5, 2)]] // [Aの引き方, Bが2枚ともはずれる引き方]
  check('hg-kakuritsu-190', fav, all.length, add(...cases.map(([a, bMiss]) => mul(f(a, C(8, 2)), comp(f(bMiss, C(6, 2)))))))
}

{ // hg-kakuritsu-191: 4色の靴下が2枚ずつ、同時に4枚、同じ色の2枚が少なくとも1組そろう
  const socks = ['白', '白', '黒', '黒', '紺', '紺', '灰', '灰']
  const all = combinations(range(0, 7), 4).map((c) => c.map((i) => socks[i]))
  const fav = all.filter((c) => new Set(c).size < 4).length
  check('hg-kakuritsu-191', fav, all.length, comp(f(2 ** 4, C(8, 4))))
}

{ // hg-kakuritsu-192: 学生40%（利用50%）・社会人45%（20%）・シニア15%（40%）。利用者の中から1人選び学生
  const groups = [['学生', 40, 50], ['社会人', 45, 20], ['シニア', 15, 40]] as const // [区分, 全体に占める%, 利用している%]
  // 登録者を100人とみなし、1人ずつ並べる（同様に確からしい）
  const people = groups.flatMap(([g, share, rate]) => range(1, share).map((i) => ({ g, use: i <= (share * rate) / 100 })))
  const users = people.filter((p) => p.use)
  const fav = users.filter((p) => p.g === '学生').length
  const joint = groups.map(([, s, r]) => mul(f(s, 100), f(r, 100)))
  check('hg-kakuritsu-192', fav, users.length, div(joint[0], add(...joint)))
}

{ // hg-kakuritsu-193: 大小2個、2つの目が異なり、和が偶数
  const all = product([D, D])
  const fav = all.filter(([a, b]) => a !== b && (a + b) % 2 === 0).length
  check('hg-kakuritsu-193', fav, all.length, f(3 * 3 + 3 * 3 - 6, 6 * 6)) // 奇数どうし + 偶数どうし − 同じ目
}

{ // hg-kakuritsu-194: 10題中7題を覚えた。3題が出題され、3題とも覚えた問題
  const problems = range(1, 10).map((i) => i <= 7) // true＝覚えた
  const all = combinations(problems, 3)
  const fav = all.filter((c) => c.every((x) => x)).length
  check('hg-kakuritsu-194', fav, all.length, mul(f(7, 10), f(6, 9), f(5, 8)))
}

{ // hg-kakuritsu-195: 6人から2人の当番、AとBの少なくとも一方が選ばれる
  const all = combinations(['A', 'B', 'C', 'D', 'E', 'F'], 2)
  const fav = all.filter((c) => c.includes('A') || c.includes('B')).length
  check('hg-kakuritsu-195', fav, all.length, comp(f(C(4, 2), C(6, 2))))
}

{ // hg-kakuritsu-196: 料理教室の表。40代以上の生徒から1人、和食コース
  const table = { 和食: [8, 14, 18], 洋食: [22, 26, 12] } // 20代・30代・40代以上（人）
  const people = Object.entries(table).flatMap(([course, ns]) => ns.flatMap((n, age) => range(1, n).map(() => ({ course, age }))))
  const totalOk = people.length === 100 && [30, 40, 30].every((t, age) => people.filter((p) => p.age === age).length === t)
  const cond = people.filter((p) => p.age === 2)
  const fav = cond.filter((p) => p.course === '和食').length
  if (!totalOk) v.match('hg-kakuritsu-196', () => false, '表の合計が合わない')
  else check('hg-kakuritsu-196', fav, cond.length, f(table.和食[2], 30))
}

{ // hg-kakuritsu-197: 大小2個、2つの目の和が積より大きい
  const all = product([D, D])
  const fav = all.filter(([a, b]) => a + b > a * b).length
  check('hg-kakuritsu-197', fav, all.length, f(6 * 6 - 5 * 5, 6 * 6)) // 少なくとも一方が1（2つとも2以上なら積 ≧ 和）
}

{ // hg-kakuritsu-198: 赤玉4個と白玉 n 個、同時に2個とも赤の確率が 2/15 → n を求める
  const ns = range(1, 50).filter((n) => {
    const [a, b] = f(C(4, 2), C(4 + n, 2))
    return a === 2 && b === 15
  })
  // 解が1つだけのとき、その n で実際に取り出し方を総当たりして 2/15 になることも確かめる
  const n = ns[0]
  const balls = [...Array(4).fill('赤'), ...Array(n ?? 0).fill('白')]
  const all = combinations(balls, 2)
  const [a, b] = f(all.filter((c) => c.every((x) => x === '赤')).length, all.length)
  if (ns.length === 1 && a === 2 && b === 15) v.num('hg-kakuritsu-198', n)
  else v.match('hg-kakuritsu-198', () => false, `解が ${ns.length} 個`)
}

{ // hg-kakuritsu-199: 6人の発表順、B→A→C の順（間にほかの人がいてもよい）
  const all = permutations(['A', 'B', 'C', 'D', 'E', 'F'])
  const fav = all.filter((o) => o.indexOf('B') < o.indexOf('A') && o.indexOf('A') < o.indexOf('C')).length
  check('hg-kakuritsu-199', fav, all.length, f(C(6, 3) * P(3, 3), P(6, 6)))
}

{ // hg-kakuritsu-200: 1個ごとに 1/4 で当たりシール、3個買って2枚以上
  const all = product([chance(1, 4), chance(1, 4), chance(1, 4)])
  const fav = all.filter((xs) => xs.filter((x) => x).length >= 2).length
  check('hg-kakuritsu-200', fav, all.length, add(mul(f(C(3, 2)), pow(f(1, 4), 2), f(3, 4)), pow(f(1, 4), 3)))
}

{ // hg-kakuritsu-201: 2人ともグー 1/2・チョキ 1/4・パー 1/4 で出す。Aが勝つ
  const hand = ['グー', 'グー', 'チョキ', 'パー'] // 同様に確からしい4通り
  const beats: Record<string, string> = { グー: 'チョキ', チョキ: 'パー', パー: 'グー' }
  const all = product([hand, hand])
  const fav = all.filter(([a, b]) => beats[a] === b).length
  check('hg-kakuritsu-201', fav, all.length, add(mul(f(1, 2), f(1, 4)), mul(f(1, 4), f(1, 4)), mul(f(1, 4), f(1, 2))))
}

{ // hg-kakuritsu-202: 横1列8区画に3台が1台ずつ空き区画を無作為に選ぶ。どの2台も隣り合わない
  const all = draws(range(1, 8), 3) // 止めた区画（来た順）
  const fav = all.filter((o) => {
    const s = [...o].sort((x, y) => x - y)
    return s[1] - s[0] >= 2 && s[2] - s[1] >= 2
  }).length
  check('hg-kakuritsu-202', fav, all.length, f(C(8, 3) - (6 + 2 * 5 + 5 * 4), C(8, 3)))
}

{ // hg-kakuritsu-203: 1点ごとにAが取る確率 2/3。2点差で勝ち、4点目までに決まらなければ引き分け。Aが勝つ
  const pt = chance(2, 3) // true＝Aが取る
  const all = product([pt, pt, pt, pt]) // 途中で決まっても4点分まで並べ、決まった時点の結果を使う
  const fav = all.filter((xs) => {
    let d = 0
    for (const x of xs) {
      d += x ? 1 : -1
      if (Math.abs(d) === 2) return d === 2
    }
    return false
  }).length
  const AA = mul(f(2, 3), f(2, 3))
  const tie = mul(f(2), f(2, 3), f(1, 3))
  check('hg-kakuritsu-203', fav, all.length, add(AA, mul(tie, AA)))
}

{ // hg-kakuritsu-204: 1〜50 のカード、約数の個数が奇数
  const all = range(1, 50)
  const fav = all.filter((n) => range(1, n).filter((d) => n % d === 0).length % 2 === 1).length
  check('hg-kakuritsu-204', fav, all.length, f(range(1, 7).length, 50)) // 平方数 1×1 〜 7×7
}

{ // hg-kakuritsu-205: アイス12本中当たり3本、兄・弟の順に1本ずつ（戻さない）。2人とも当たりでない
  const ice = range(1, 12).map((i) => i <= 3) // true＝当たり
  const all = draws(ice, 2)
  const fav = all.filter(([a, b]) => !a && !b).length
  check('hg-kakuritsu-205', fav, all.length, mul(f(12 - 3, 12), f(12 - 3 - 1, 11)))
}

{ // hg-kakuritsu-206: 000〜999 の番号、3けたの数字がすべて異なる
  const all = range(0, 999)
  const fav = all.filter((n) => new Set(String(n).padStart(3, '0')).size === 3).length
  check('hg-kakuritsu-206', fav, all.length, f(P(10, 3), 10 ** 3))
}

{ // hg-kakuritsu-207: 先に2勝で優勝、Aが勝つ確率 3/5。2試合目で優勝が決まる（どちらかの2連勝）
  const g = chance(3, 5) // true＝Aの勝ち
  const all = product([g, g])
  const fav = all.filter(([a, b]) => a === b).length
  check('hg-kakuritsu-207', fav, all.length, comp(mul(f(2), f(3, 5), f(2, 5)))) // 1 − 1勝1敗
}

// hg-kakuritsu-208〜210（組問）：1が2面・2が3面・3が1面の特製さいころ
const tokuten = [1, 1, 2, 2, 2, 3]
const pt = (k: number) => f(tokuten.filter((x) => x === k).length, 6)

{ // hg-kakuritsu-208: 2回投げて、合計がちょうど4点
  const all = product([tokuten, tokuten])
  const fav = all.filter(([a, b]) => a + b === 4).length
  check('hg-kakuritsu-208', fav, all.length, add(mul(pt(1), pt(3)), mul(pt(2), pt(2)), mul(pt(3), pt(1))))
}

{ // hg-kakuritsu-209: 2回投げて、2回目の得点が1回目より高い
  const all = product([tokuten, tokuten])
  const fav = all.filter(([a, b]) => b > a).length
  const same = add(...[1, 2, 3].map((k) => mul(pt(k), pt(k))))
  check('hg-kakuritsu-209', fav, all.length, div(comp(same), f(2))) // (1 − 同点) ÷ 2
}

{ // hg-kakuritsu-210: 3回投げて、合計がちょうど6点
  const all = product([tokuten, tokuten, tokuten])
  const fav = all.filter((xs) => xs.reduce((s, x) => s + x, 0) === 6).length
  check('hg-kakuritsu-210', fav, all.length, add(mul(f(P(3, 3)), pt(1), pt(2), pt(3)), pow(pt(2), 3)))
}

{ // hg-kakuritsu-211: 白3個・黒3個から戻さずに3個を順に並べ、白黒白か黒白黒になる
  const stones = ['白', '白', '白', '黒', '黒', '黒']
  const all = draws(stones, 3)
  const fav = all.filter(([a, b, c]) => a !== b && b !== c).length
  check('hg-kakuritsu-211', fav, all.length, mul(f(2), f(3, 6), f(3, 5), f(2, 4)))
}

{ // hg-kakuritsu-212: 4人がそれぞれ 2/3 で返信、少なくとも2人から返信
  const r = chance(2, 3)
  const all = product([r, r, r, r])
  const fav = all.filter((xs) => xs.filter((x) => x).length >= 2).length
  check('hg-kakuritsu-212', fav, all.length, comp(add(pow(f(1, 3), 4), mul(f(4), f(2, 3), pow(f(1, 3), 3)))))
}

{ // hg-kakuritsu-213: 大小2個、2つの目の最大公約数が1（(1,1) も含む）
  const all = product([D, D])
  const fav = all.filter(([a, b]) => gcd(a, b) === 1).length
  check('hg-kakuritsu-213', fav, all.length, f(6 + 3 + 4 + 3 + 5 + 2, 6 * 6))
}

{ // hg-kakuritsu-214: 3人でじゃんけん、負けた人がぬける。ちょうど2回目で優勝者が決まる
  const hands = ['グー', 'チョキ', 'パー']
  const beats: Record<string, string> = { グー: 'チョキ', チョキ: 'パー', パー: 'グー' }
  /** 1回のじゃんけんで残る人の添字（あいこなら全員） */
  const winners = (hs: string[]) => {
    const kinds = [...new Set(hs)]
    if (kinds.length !== 2) return hs.map((_, i) => i)
    const w = beats[kinds[0]] === kinds[1] ? kinds[0] : kinds[1]
    return hs.map((h, i) => (h === w ? i : -1)).filter((i) => i >= 0)
  }
  // 1回目の3人の手と2回目の3人分の手をすべて並べ、2回目は残った人の手だけを使う
  const all = product([hands, hands, hands, hands, hands, hands])
  const fav = all.filter((xs) => {
    const w1 = winners(xs.slice(0, 3))
    if (w1.length === 1) return false
    return winners(w1.map((i) => xs[3 + i])).length === 1
  }).length
  const one = f(3 * 3, 27), two = f(3 * 3, 27), aiko = sub(f(1), add(one, two)) // 3人のじゃんけん1回
  check('hg-kakuritsu-214', fav, all.length, add(mul(aiko, one), mul(two, f(6, 9)))) // 2人で勝負がつく 6/9
}

{ // hg-kakuritsu-215: フリースロー A 1/2・B 1/4 で1本ずつ、一方だけ決めれば勝ち。決まらなければもう1本（2本まで）。Aが勝つ
  const pa = f(1, 2)
  const pb = f(1, 4)
  const a = chance(pa[0], pa[1]) // true＝決める
  const b = chance(pb[0], pb[1])
  const all = product([a, b, a, b]) // [1本目A, 1本目B, 2本目A, 2本目B]
  const fav = all.filter(([a1, b1, a2, b2]) => (a1 && !b1) || (a1 === b1 && a2 && !b2)).length
  const aOnly = mul(pa, comp(pb))
  const undecided = add(mul(pa, pb), mul(comp(pa), comp(pb))) // 2人とも決める＋2人とも外す
  check('hg-kakuritsu-215', fav, all.length, add(aOnly, mul(undecided, aOnly)))
}

{ // hg-kakuritsu-216: 雨 2/5。雨なら必ず傘、雨でなければ 1/4 で傘。傘を持てば 1/5 で置き忘れる。傘なしで帰宅したとき雨
  const all = product([chance(2, 5), chance(1, 4), chance(1, 5)]) // [雨, 雨でない日に傘を持つ, 置き忘れる]
  const cond = all.filter(([rain, take, forget]) => !(rain || take) || forget) // 持たずに出たか、持って出て置き忘れた
  const fav = cond.filter(([rain]) => rain).length
  const rainNo = mul(f(2, 5), f(1, 5))
  const dryNo = mul(f(3, 5), add(f(3, 4), mul(f(1, 4), f(1, 5))))
  check('hg-kakuritsu-216', fav, cond.length, div(rainNo, add(rainNo, dryNo)))
}

// ---- 第5回の追加ここまで ----

v.done()
