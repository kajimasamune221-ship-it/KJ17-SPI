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

v.done()
