/**
 * 確率（higengo/kakuritsu）の検算。
 * 各問題で「同様に確からしい根元事象の総当たり列挙」と「公式（確率の積・和・余事象）」の両方を
 * 問題文の条件から求め、両者が一致したときだけ、その分数を選択肢と突き合わせる。
 * 1試合に勝つ確率が 2/3 のような場合は、勝ち2つ・負け1つの「同様に確からしい3通り」として列挙する。
 */
import { verify, C, P, product, gcd } from './verify-lib.ts'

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

v.done()
