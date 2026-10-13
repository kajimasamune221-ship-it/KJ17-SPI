/**
 * 場合の数（higengo/baai）の検算。
 * 各問題で「総当たりの列挙」と「公式による計算」の両方を問題文の条件から求め、
 * 両者が一致したときだけ、その値を選択肢と突き合わせる（不一致なら失敗として記録する）。
 */
import { verify, C, P, permutations, product } from './verify-lib.ts'

const v = verify('higengo', 'baai')

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const fact = (n: number) => P(n, n)

/** items から k 個を選ぶ組合せをすべて列挙する */
function combinations<T>(items: T[], k: number): T[][] {
  if (k === 0) return [[]]
  if (items.length < k) return []
  const [head, ...rest] = items
  return [...combinations(rest, k - 1).map((c) => [head, ...c]), ...combinations(rest, k)]
}

/** 異なる並びの数（同じものを含む並びの重複を除く） */
const distinct = (rows: unknown[][]) => new Set(rows.map((r) => JSON.stringify(r))).size

/** 円順列の代表形（人0 が先頭に来るように回転したもの） */
const rotateTo0 = (p: number[]) => {
  const i = p.indexOf(0)
  return [...p.slice(i), ...p.slice(0, i)]
}

/** 総当たりの値と公式の値が一致したときだけ選択肢と照合する */
function check(id: string, brute: number, formula: number) {
  if (brute !== formula) {
    v.match(id, () => false, `総当たり ${brute} と公式 ${formula} が不一致`)
    return
  }
  v.num(id, brute)
}

{ // hg-baai-001: 委員9人から委員長・副委員長を1人ずつ（兼任不可）
  const n = 9
  const people = range(1, n)
  const brute = product([people, people]).filter(([a, b]) => a !== b).length
  check('hg-baai-001', brute, P(n, 2))
}

{ // hg-baai-002: 10種類のトッピングから異なる3種類（順番は問わない）
  const n = 10, k = 3
  const brute = combinations(range(1, n), k).length
  check('hg-baai-002', brute, C(n, k))
}

{ // hg-baai-003: 6種類の鉢植えを一列に並べる
  const n = 6
  const brute = permutations(range(1, n)).length
  check('hg-baai-003', brute, fact(n))
}

{ // hg-baai-004: 8人から4人、特定の1人Aを必ず含む
  const n = 8, k = 4
  const A = 1
  const brute = combinations(range(1, n), k).filter((c) => c.includes(A)).length
  check('hg-baai-004', brute, C(n - 1, k - 1))
}

{ // hg-baai-005: 6人の円順列（回転で同じものは同一視）
  const n = 6
  const brute = distinct(permutations(range(0, n - 1)).map(rotateTo0))
  check('hg-baai-005', brute, fact(n - 1))
}

{ // hg-baai-006: 男子6人・女子4人から男子2人と女子2人
  const boys = 6, girls = 4
  const members = [...range(1, boys).map((i) => `M${i}`), ...range(1, girls).map((i) => `F${i}`)]
  const brute = combinations(members, 4).filter((c) => c.filter((x) => x.startsWith('M')).length === 2).length
  check('hg-baai-006', brute, C(boys, 2) * C(girls, 2))
}

{ // hg-baai-007: 円周上の8点から3点を選んでできる三角形の数
  const n = 8
  // 円周上の点はどの3点も一直線上にないので、3点の組がそのまま三角形になる
  const brute = combinations(range(1, n), 3).length
  check('hg-baai-007', brute, C(n, 3))
}

{ // hg-baai-008: 大小2個のさいころの目の和が4の倍数
  const D = range(1, 6)
  const brute = product([D, D]).filter(([a, b]) => (a + b) % 4 === 0).length
  // 和 s になる場合の数は s≦7 なら s−1、s≧7 なら 13−s
  const ways = (s: number) => (s <= 7 ? s - 1 : 13 - s)
  const formula = [4, 8, 12].reduce((sum, s) => sum + ways(s), 0)
  check('hg-baai-008', brute, formula)
}

{ // hg-baai-009: 0〜4 の5枚から3枚で3けたの整数
  const cards = range(0, 4)
  const brute = product([cards, cards, cards])
    .filter(([a, b, c]) => a !== 0 && a !== b && b !== c && a !== c).length
  check('hg-baai-009', brute, (cards.length - 1) * (cards.length - 1) * (cards.length - 2))
}

{ // hg-baai-010: A, B を含む6人が一列、AとBが隣り合う
  const n = 6
  const brute = permutations(range(0, n - 1)).filter((p) => Math.abs(p.indexOf(0) - p.indexOf(1)) === 1).length
  check('hg-baai-010', brute, fact(n - 1) * fact(2))
}

{ // hg-baai-011: 男子3人・女子3人が一列に交互に並ぶ（0〜2 が男子、3〜5 が女子）
  const isBoy = (x: number) => x < 3
  const brute = permutations(range(0, 5))
    .filter((p) => p.every((x, i) => i === 0 || isBoy(x) !== isBoy(p[i - 1]))).length
  check('hg-baai-011', brute, 2 * fact(3) * fact(3))
}

{ // hg-baai-012: 男子5人・女子4人から3人、女子が少なくとも1人
  const boys = 5, girls = 4
  const members = [...range(1, boys).map((i) => `M${i}`), ...range(1, girls).map((i) => `F${i}`)]
  const brute = combinations(members, 3).filter((c) => c.some((x) => x.startsWith('F'))).length
  check('hg-baai-012', brute, C(boys + girls, 3) - C(boys, 3))
}

{ // hg-baai-013: 赤3本・白2本・青1本の旗を一列に並べる（同色は区別しない）
  const flags = ['赤', '赤', '赤', '白', '白', '青']
  const brute = distinct(permutations(flags))
  check('hg-baai-013', brute, fact(6) / (fact(3) * fact(2) * fact(1)))
}

{ // hg-baai-014: 東へ4区画・北へ3区画の最短経路
  const east = 4, north = 3
  const moves = [...Array(east).fill('E'), ...Array(north).fill('N')]
  const brute = distinct(permutations(moves))
  check('hg-baai-014', brute, C(east + north, north))
}

{ // hg-baai-015: 100円玉3枚・50円玉4枚・10円玉6枚でちょうど300円を払う
  const total = 300
  const brute = product([range(0, 3), range(0, 4), range(0, 6)])
    .filter(([a, b, c]) => 100 * a + 50 * b + 10 * c === total).length
  // 100円玉の枚数ごとに、残りを50円玉（4枚まで）と10円玉（6枚まで）で払える数を数える
  let formula = 0
  for (let a = 0; a <= 3; a++) {
    const rest = total - 100 * a
    for (let b = 0; b <= 4; b++) {
      const r = rest - 50 * b
      if (r >= 0 && r % 10 === 0 && r / 10 <= 6) formula++
    }
  }
  check('hg-baai-015', brute, formula)
}

{ // hg-baai-016: A, B を含む8人から3人、AとBを同時に選ばない
  const n = 8, k = 3
  const A = 1, B = 2
  const brute = combinations(range(1, n), k).filter((c) => !(c.includes(A) && c.includes(B))).length
  check('hg-baai-016', brute, C(n, k) - C(n - 2, k - 2))
}

{ // hg-baai-017: 10人からリーダー1人と、区別のない補佐役3人
  const n = 10
  const people = range(1, n)
  let brute = 0
  for (const leader of people) brute += combinations(people.filter((x) => x !== leader), 3).length
  check('hg-baai-017', brute, n * C(n - 1, 3))
}

{ // hg-baai-018: 正九角形の対角線の本数
  const n = 9
  const brute = combinations(range(0, n - 1), 2).filter(([a, b]) => {
    const d = (b - a + n) % n
    return d !== 1 && d !== n - 1 // 隣り合う頂点どうし（辺）を除く
  }).length
  check('hg-baai-018', brute, (n * (n - 3)) / 2)
}

{ // hg-baai-019: 東4・北3の最短経路で、X(東2,北1) → Y(東3,北1) の道が通行止め
  const moves = ['E', 'E', 'E', 'E', 'N', 'N', 'N']
  const paths = [...new Set(permutations(moves).map((p) => p.join('')))]
  const usesXY = (path: string) => {
    let x = 0, y = 0
    for (const m of path) {
      if (x === 2 && y === 1 && m === 'E') return true
      if (m === 'E') x++
      else y++
    }
    return false
  }
  const brute = paths.filter((p) => !usesXY(p)).length
  // 全体 − (S→X) × (Y→G)
  const formula = C(7, 3) - C(3, 1) * C(1 + 2, 1)
  check('hg-baai-019', brute, formula)
}

{ // hg-baai-020: 100円玉1枚・50円玉3枚・10円玉4枚で支払える金額（0円を除く）
  const amounts = new Set(
    product([range(0, 1), range(0, 3), range(0, 4)]).map(([a, b, c]) => 100 * a + 50 * b + 10 * c),
  )
  amounts.delete(0)
  const brute = amounts.size
  // 100円玉と50円玉で 0〜250円の50円刻み（6通り）× 10円玉で 0〜40円（5通り）− 0円
  const formula = ((100 + 50 * 3) / 50 + 1) * (4 + 1) - 1
  check('hg-baai-020', brute, formula)
}

{ // hg-baai-021: 6人を2人ずつ区別のない3組に分ける
  const forms = permutations(range(0, 5)).map((p) => {
    const pairs = [[p[0], p[1]], [p[2], p[3]], [p[4], p[5]]].map((pr) => pr.sort((a, b) => a - b))
    return pairs.sort((a, b) => a[0] - b[0])
  })
  const brute = distinct(forms)
  check('hg-baai-021', brute, (C(6, 2) * C(4, 2) * C(2, 2)) / fact(3))
}

{ // hg-baai-022: 区別のない6個を A, B, C に1個以上ずつ分ける
  const n = 6, r = 3
  const brute = product([range(1, n), range(1, n), range(1, n)]).filter((xs) => xs[0] + xs[1] + xs[2] === n).length
  check('hg-baai-022', brute, C(n - 1, r - 1))
}

{ // hg-baai-023: 男子4人・女子3人が一列、女子どうしが隣り合わない（0〜3 が男子、4〜6 が女子）
  const isGirl = (x: number) => x >= 4
  const brute = permutations(range(0, 6))
    .filter((p) => p.every((x, i) => i === 0 || !(isGirl(x) && isGirl(p[i - 1])))).length
  check('hg-baai-023', brute, fact(4) * P(5, 3))
}

{ // hg-baai-024: 男子3人・女子3人が円卓に交互に座る（0〜2 が男子、3〜5 が女子）
  const isBoy = (x: number) => x < 3
  const n = 6
  const alternating = permutations(range(0, n - 1))
    .filter((p) => p.every((x, i) => isBoy(x) !== isBoy(p[(i + 1) % n])))
  const brute = distinct(alternating.map(rotateTo0))
  check('hg-baai-024', brute, fact(3 - 1) * fact(3))
}

/** items から k 個を選んで並べる順列をすべて列挙する */
const arrangements = <T,>(items: T[], k: number): T[][] =>
  product(Array.from({ length: k }, () => items)).filter((r) => new Set(r).size === r.length)

{ // hg-baai-025: 5問のアンケートに各問3択（はい・いいえ・どちらでもない）で答える
  const questions = 5
  const options = ['はい', 'いいえ', 'どちらでもない']
  const brute = product(Array.from({ length: questions }, () => options)).length
  check('hg-baai-025', brute, options.length ** questions)
}

{ // hg-baai-026: 12チームの総当たり戦の試合数
  const teams = 12
  const brute = product([range(1, teams), range(1, teams)]).filter(([a, b]) => a < b).length
  check('hg-baai-026', brute, C(teams, 2))
}

{ // hg-baai-027: 11種類から4種類、バニラ(1)は必ず入れ、ミント(2)は入れない
  const n = 11, k = 4
  const vanilla = 1, mint = 2
  const brute = combinations(range(1, n), k).filter((c) => c.includes(vanilla) && !c.includes(mint)).length
  check('hg-baai-027', brute, C(n - 2, k - 1))
}

{ // hg-baai-028: 6人家族（0=父, 1=母, 2〜5=子ども）が一列、父と母が両端
  const n = 6
  const brute = permutations(range(0, n - 1))
    .filter((p) => (p[0] === 0 && p[n - 1] === 1) || (p[0] === 1 && p[n - 1] === 0)).length
  check('hg-baai-028', brute, fact(2) * fact(n - 2))
}

{ // hg-baai-029: 円を5等分した扇形を異なる5色で塗る（回転で同じものは同一、裏返しは考えない）
  const n = 5
  const brute = distinct(permutations(range(0, n - 1)).map(rotateTo0))
  check('hg-baai-029', brute, fact(n - 1))
}

{ // hg-baai-030: 「たけやぶやけた」の7文字の並べかえ
  const word = [...'たけやぶやけた']
  const brute = distinct(permutations(word))
  const counts = new Map<string, number>()
  for (const ch of word) counts.set(ch, (counts.get(ch) ?? 0) + 1)
  const formula = [...counts.values()].reduce((x, c) => x / fact(c), fact(word.length))
  check('hg-baai-030', brute, formula)
}

{ // hg-baai-031: 1〜8の8枚から2枚で2けたの整数、奇数
  const cards = range(1, 8)
  const brute = arrangements(cards, 2).filter(([, ones]) => ones % 2 === 1).length
  const odd = cards.filter((x) => x % 2 === 1).length
  check('hg-baai-031', brute, odd * (cards.length - 1))
}

{ // hg-baai-032: 8人から第1〜第4走者、第1走者はA(1)かB(2)
  const n = 8, legs = 4
  const A = 1, B = 2
  const brute = arrangements(range(1, n), legs).filter((r) => r[0] === A || r[0] === B).length
  check('hg-baai-032', brute, 2 * P(n - 1, legs - 1))
}

{ // hg-baai-033: 文系5・理系4の9科目から4科目、どちらも1科目以上
  const bun = 5, ri = 4, k = 4
  const subjects = [...range(1, bun).map((i) => `文${i}`), ...range(1, ri).map((i) => `理${i}`)]
  const brute = combinations(subjects, k)
    .filter((c) => c.some((x) => x.startsWith('文')) && c.some((x) => x.startsWith('理'))).length
  check('hg-baai-033', brute, C(bun + ri, k) - C(bun, k) - C(ri, k))
}

{ // hg-baai-034: 異なる7色のビーズで輪（回転・裏返しで同じものは同一）
  const n = 7
  const canon = (p: number[]) => {
    const forms: string[] = []
    for (const q of [p, [...p].reverse()]) {
      for (let i = 0; i < n; i++) forms.push(JSON.stringify([...q.slice(i), ...q.slice(0, i)]))
    }
    return forms.sort()[0]
  }
  const brute = new Set(permutations(range(0, n - 1)).map(canon)).size
  check('hg-baai-034', brute, fact(n - 1) / 2)
}

{ // hg-baai-035: A(0)・B(1)を含む8人の円卓、AとBが真向かい（回転で同じものは同一）
  const n = 8
  const opposite = permutations(range(0, n - 1))
    .filter((p) => Math.abs(p.indexOf(0) - p.indexOf(1)) === n / 2)
  const brute = distinct(opposite.map(rotateTo0))
  check('hg-baai-035', brute, fact(n - 2))
}

{ // hg-baai-036: 東6・北3の最短経路で、交差点P(東3,北1)を必ず通る
  const east = 6, north = 3
  const px = 3, py = 1
  // 北へ進む回をどこに入れるかで最短経路を列挙する
  const paths = combinations(range(0, east + north - 1), north).map((ns) =>
    range(0, east + north - 1).map((i) => (ns.includes(i) ? 'N' : 'E')))
  const passesP = (path: string[]) => {
    let x = 0, y = 0
    if (x === px && y === py) return true
    for (const m of path) {
      if (m === 'E') x++
      else y++
      if (x === px && y === py) return true
    }
    return false
  }
  const brute = paths.filter(passesP).length
  check('hg-baai-036', brute, C(px + py, py) * C(east - px + north - py, north - py))
}

{ // hg-baai-037: 0〜5の6枚から3枚で3けたの整数、5の倍数
  const cards = range(0, 5)
  const brute = arrangements(cards, 3).filter(([h, , o]) => h !== 0 && o % 5 === 0).length
  // 一の位が0：百の位5通り×十の位4通り、一の位が5：百の位（0と5以外）4通り×十の位4通り
  const formula = (cards.length - 1) * (cards.length - 2) + (cards.length - 2) * (cards.length - 2)
  check('hg-baai-037', brute, formula)
}

{ // hg-baai-038: 5人を和室・洋室の2部屋に、どちらも1人以上
  const n = 5
  const brute = product(Array.from({ length: n }, () => ['和', '洋']))
    .filter((r) => r.includes('和') && r.includes('洋')).length
  check('hg-baai-038', brute, 2 ** n - 2)
}

{ // hg-baai-039: 9人を4人・3人・2人の班に分ける
  const sizes = [4, 3, 2]
  const n = sizes.reduce((a, b) => a + b, 0)
  const brute = product(Array.from({ length: n }, () => range(0, sizes.length - 1)))
    .filter((r) => sizes.every((s, g) => r.filter((x) => x === g).length === s)).length
  check('hg-baai-039', brute, C(9, 4) * C(5, 3) * C(2, 2))
}

{ // hg-baai-040: 電車3路線・バス4路線で往復、帰りは電車もバスも行きと違う路線
  const trains = range(1, 3), buses = range(1, 4)
  const brute = product([trains, buses, buses, trains])
    .filter(([t1, b1, b2, t2]) => t1 !== t2 && b1 !== b2).length
  check('hg-baai-040', brute, (trains.length * buses.length) * ((buses.length - 1) * (trains.length - 1)))
}

{ // hg-baai-041: A(0)・B(1)を含む7人が一列、AとBの間にちょうど2人
  const n = 7, between = 2
  const brute = permutations(range(0, n - 1))
    .filter((p) => Math.abs(p.indexOf(0) - p.indexOf(1)) === between + 1).length
  check('hg-baai-041', brute, (n - between - 1) * 2 * fact(n - 2))
}

{ // hg-baai-042: 1〜6の6枚から3枚で3けたの整数、3の倍数
  const cards = range(1, 6)
  const brute = arrangements(cards, 3).filter((r) => (r[0] * 100 + r[1] * 10 + r[2]) % 3 === 0).length
  // 3で割った余り 0・1・2 のグループから1枚ずつ選び、3! 通りに並べる
  const groups = [0, 1, 2].map((m) => cards.filter((x) => x % 3 === m).length)
  check('hg-baai-042', brute, groups.reduce((a, b) => a * b, 1) * fact(3))
}

{ // hg-baai-043: 1〜5の5枚から3枚でできる3けたの整数を小さい順に並べた35番目
  const cards = range(1, 5)
  const target = 35
  const nums = arrangements(cards, 3).map((r) => r[0] * 100 + r[1] * 10 + r[2]).sort((a, b) => a - b)
  const brute = nums[target - 1]
  // まとまりごとの個数で、上の位から決めていく
  let rest = cards.slice()
  let k = target
  let formula = 0
  for (let place = 2; place >= 0; place--) {
    const per = P(rest.length - 1, place) // この位を1つ決めたときの個数
    const idx = Math.ceil(k / per) - 1
    const digit = rest[idx]
    formula = formula * 10 + digit
    k -= idx * per
    rest = rest.filter((x) => x !== digit)
  }
  check('hg-baai-043', brute, formula)
}

{ // hg-baai-044: 3種類の果物から合わせて5個（0個の種類があってもよい）
  const total = 5, kinds = 3
  const brute = product(Array.from({ length: kinds }, () => range(0, total)))
    .filter((r) => r.reduce((a, b) => a + b, 0) === total).length
  check('hg-baai-044', brute, C(total + kinds - 1, kinds - 1))
}

{ // hg-baai-045: 4人のプレゼント交換で全員が自分以外のものを受け取る
  const n = 4
  const brute = permutations(range(0, n - 1)).filter((p) => p.every((x, i) => x !== i)).length
  // 包除原理：Σ (−1)^k × nCk × (n − k)!
  const formula = range(0, n).reduce((s, k) => s + (-1) ** k * C(n, k) * fact(n - k), 0)
  check('hg-baai-045', brute, formula)
}

{ // hg-baai-046〜048（組問 baai-r2-1）: 作品A〜Gの7点から4点を選び、左から一列に飾る
  const works = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
  const slots = 4
  const all = arrangements(works, slots)
  // 046: 飾り方の総数
  check('hg-baai-046', all.length, P(works.length, slots))
  // 047: AとBの両方を飾る
  check('hg-baai-047', all.filter((r) => r.includes('A') && r.includes('B')).length,
    C(works.length - 2, slots - 2) * fact(slots))
  // 048: Aを左端か右端に飾り、Bは飾らない
  check('hg-baai-048', all.filter((r) => (r[0] === 'A' || r[slots - 1] === 'A') && !r.includes('B')).length,
    2 * P(works.length - 2, slots - 1))
}

{ // hg-baai-049: 異なる4枚の写真を3冊のアルバムのどれかに入れる（空のアルバムがあってもよい）
  const photos = 4, albums = ['A', 'B', 'C']
  const brute = product(Array.from({ length: photos }, () => albums)).length
  check('hg-baai-049', brute, albums.length ** photos)
}

{ // hg-baai-050: 「・」と「－」を1個以上4個以下並べる信号
  const marks = ['・', '－'], maxLen = 4
  const brute = range(1, maxLen)
    .map((len) => new Set(product(Array.from({ length: len }, () => marks)).map((r) => r.join(''))).size)
    .reduce((a, b) => a + b, 0)
  check('hg-baai-050', brute, marks.length ** (maxLen + 1) - marks.length)
}

{ // hg-baai-051: 異なる7冊から5冊を選ぶ
  const n = 7, k = 5
  const brute = combinations(range(1, n), k).length
  check('hg-baai-051', brute, C(n, n - k))
}

{ // hg-baai-052: 平行な4本の直線と、それと交わる平行な5本の直線でできる平行四辺形
  const lines = [...range(1, 4).map(() => 'x'), ...range(1, 5).map(() => 'y')]
  // 9本から4本を選び、各組から2本ずつのときだけ平行四辺形になる
  const brute = combinations(range(0, lines.length - 1), 4)
    .filter((c) => c.filter((i) => lines[i] === 'x').length === 2).length
  check('hg-baai-052', brute, C(4, 2) * C(5, 2))
}

{ // hg-baai-053: 12人から3人、A(0)とB(1)の少なくとも一方を含む
  const n = 12, k = 3
  const brute = combinations(range(0, n - 1), k).filter((c) => c.includes(0) || c.includes(1)).length
  check('hg-baai-053', brute, C(n, k) - C(n - 2, k))
}

{ // hg-baai-054: 葉物5種類・根菜4種類から5種類、葉物 > 根菜、根菜1種類以上
  const kinds = [...range(1, 5).map(() => 'leaf'), ...range(1, 4).map(() => 'root')]
  const brute = combinations(range(0, kinds.length - 1), 5).filter((c) => {
    const leaf = c.filter((i) => kinds[i] === 'leaf').length
    const root = c.length - leaf
    return leaf > root && root >= 1
  }).length
  const formula = range(1, 5)
    .filter((root) => 5 - root > root)
    .reduce((s, root) => s + C(5, 5 - root) * C(4, root), 0)
  check('hg-baai-054', brute, formula)
}

{ // hg-baai-055: 上(0)・中(1)・下(2)巻を含む7冊、3冊は左から上・中・下の順に連続
  const n = 7
  const brute = permutations(range(0, n - 1)).filter((p) => {
    const i = p.indexOf(0)
    return p[i + 1] === 1 && p[i + 2] === 2
  }).length
  check('hg-baai-055', brute, fact(n - 3 + 1))
}

{ // hg-baai-056: A(0)・B(1)・C(2)を含む7人が一列、前からA、B、Cの順（間に人が入ってもよい）
  const n = 7
  const brute = permutations(range(0, n - 1))
    .filter((p) => p.indexOf(0) < p.indexOf(1) && p.indexOf(1) < p.indexOf(2)).length
  check('hg-baai-056', brute, fact(n) / fact(3))
}

{ // hg-baai-057: A(0)・B(1)を含む6人が一列、Aは左端でなく、Bは右端でない
  const n = 6
  const brute = permutations(range(0, n - 1)).filter((p) => p[0] !== 0 && p[n - 1] !== 1).length
  check('hg-baai-057', brute, fact(n) - (fact(n - 1) + fact(n - 1) - fact(n - 2)))
}

{ // hg-baai-058: A(0)・B(1)を含む7人が輪になる（回転同一）、AとBが隣り合う
  const n = 7
  // 回転で同じものは、Aを先頭に回した代表形1つだけを数える
  const reps = permutations(range(0, n - 1)).filter((p) => p[0] === 0)
  const brute = reps.filter((p) => p[1] === 1 || p[n - 1] === 1).length
  check('hg-baai-058', brute, fact(n - 1 - 1) * 2)
}

{ // hg-baai-059: 立方体の6面を異なる6色で塗る（回転して同じものは同一）
  // 面の番号: 0=上 1=下 2=前 3=後 4=左 5=右。塗り方 c[面] = 色
  const turnV = [0, 1, 4, 5, 3, 2] // 縦の軸のまわりに90度（前←左、後←右、左←後、右←前）
  const turnF = [4, 5, 2, 3, 1, 0] // 前後の軸のまわりに90度（上←左、下←右、左←下、右←上）
  const key = (p: number[]) => p.join(',')
  const compose = (a: number[], b: number[]) => a.map((x) => b[x])
  const group = new Map<string, number[]>([[key(range(0, 5)), range(0, 5)]])
  for (let grew = true; grew;) {
    grew = false
    for (const g of [...group.values()]) {
      for (const t of [turnV, turnF]) {
        const h = compose(g, t)
        if (!group.has(key(h))) { group.set(key(h), h); grew = true }
      }
    }
  }
  const rotations = [...group.values()]
  const canon = (c: number[]) => rotations.map((r) => key(r.map((f) => c[f]))).sort()[0]
  const brute = new Set(permutations(range(0, 5)).map(canon)).size
  // 回転は 24 通り、上面固定で底面5通り × 側面の円順列 (4 − 1)!
  if (rotations.length !== 24) v.match('hg-baai-059', () => false, `回転の数が ${rotations.length}`)
  else check('hg-baai-059', brute, 5 * fact(4 - 1))
}

{ // hg-baai-060: 白5個・黒3個を一列（同色は区別しない）
  const white = 5, black = 3
  const brute = product(Array.from({ length: white + black }, () => ['白', '黒']))
    .filter((r) => r.filter((x) => x === '黒').length === black).length
  check('hg-baai-060', brute, fact(white + black) / (fact(white) * fact(black)))
}

{ // hg-baai-061: A、A、B、B、C、Cの6文字を並べ、両端が同じ文字
  const letters = ['A', 'A', 'B', 'B', 'C', 'C']
  const rows = permutations(letters).filter((p) => p[0] === p[letters.length - 1])
  check('hg-baai-061', distinct(rows), 3 * (fact(4) / (fact(2) * fact(2))))
}

{ // hg-baai-062: 2、3、4、6、8の5枚から3枚で3けたの整数、400より大きい
  const cards = [2, 3, 4, 6, 8]
  const brute = arrangements(cards, 3).filter((r) => r[0] * 100 + r[1] * 10 + r[2] > 400).length
  // 百の位が4以上なら、残りがどのカードでも400より大きい
  const top = cards.filter((x) => x >= 4).length
  check('hg-baai-062', brute, top * P(cards.length - 1, 2))
}

{ // hg-baai-063: 0、2、3、5、7の5枚から3枚で3けたの偶数
  const cards = [0, 2, 3, 5, 7]
  const brute = arrangements(cards, 3).filter((r) => r[0] !== 0 && r[2] % 2 === 0).length
  // 一の位が0：百の位4通り×十の位3通り。一の位が2：百の位（0と2以外）3通り×十の位3通り
  check('hg-baai-063', brute, (cards.length - 1) * (cards.length - 2) + (cards.length - 2) * (cards.length - 2))
}

{ // hg-baai-064: 6人を4人部屋と2人部屋に割り当てる（定員ちょうど）
  const n = 6, big = 4
  const brute = product(Array.from({ length: n }, () => [0, 1]))
    .filter((r) => r.filter((x) => x === 0).length === big).length
  check('hg-baai-064', brute, C(n, big) * C(n - big, n - big))
}

{ // hg-baai-065: 8人を3人・3人・2人の区別のない3班に分ける
  const sizes = [3, 3, 2]
  const n = sizes.reduce((a, b) => a + b, 0)
  const labeled = product(Array.from({ length: n }, () => range(0, sizes.length - 1)))
    .filter((r) => sizes.every((s, g) => r.filter((x) => x === g).length === s))
  // 班の名前をなくす：各班のメンバーの集合を並べかえたものを代表にする
  const shapes = labeled.map((r) => sizes.map((_, g) => range(0, n - 1).filter((i) => r[i] === g).join(',')).sort().join('|'))
  check('hg-baai-065', new Set(shapes).size, (C(8, 3) * C(5, 3)) / fact(2))
}

{ // hg-baai-066: 大・中・小3個のさいころ、目の積が奇数
  const die = range(1, 6)
  const brute = product([die, die, die]).filter((r) => (r[0] * r[1] * r[2]) % 2 === 1).length
  check('hg-baai-066', brute, die.filter((x) => x % 2 === 1).length ** 3)
}

{ // hg-baai-067: 一列の5つの花壇を3色で、隣り合う花壇は違う色
  const colors = ['赤', '白', '黄'], n = 5
  const brute = product(Array.from({ length: n }, () => colors))
    .filter((r) => r.every((x, i) => i === 0 || x !== r[i - 1])).length
  check('hg-baai-067', brute, colors.length * (colors.length - 1) ** (n - 1))
}

{ // hg-baai-068: 8段の階段を1段または2段ずつ上る
  const steps = 8
  const ways = (rest: number): number => (rest === 0 ? 1 : rest < 0 ? 0 : ways(rest - 1) + ways(rest - 2))
  const brute = ways(steps)
  // 2段上りの回数 k ごとに、歩数 (steps − k) 歩のうちどこで2段上るかを選ぶ
  const formula = range(0, Math.floor(steps / 2)).reduce((s, k) => s + C(steps - k, k), 0)
  check('hg-baai-068', brute, formula)
}

{ // hg-baai-069〜072（組問 baai-r3-1）: 菓子パン4種類（s）・総菜パン3種類（d）の計7種類
  const breads = ['s1', 's2', 's3', 's4', 'd1', 'd2', 'd3']
  const isSweet = (b: string) => b.startsWith('s')
  // 069: 異なる3種類を選ぶ
  check('hg-baai-069', combinations(breads, 3).length, C(7, 3))
  // 070: 菓子パンと総菜パンを1種類ずつ
  check('hg-baai-070', combinations(breads, 2).filter((c) => c.filter(isSweet).length === 1).length,
    breads.filter(isSweet).length * breads.filter((b) => !isSweet(b)).length)
  // 071: 異なる4種類、総菜パンを少なくとも1種類
  check('hg-baai-071', combinations(breads, 4).filter((c) => c.some((b) => !isSweet(b))).length,
    C(7, 4) - C(4, 4))
  // 072: 菓子パン2種類・総菜パン2種類を選んで一列に並べ、菓子パンどうしは隣り合わない
  const rows = arrangements(breads, 4).filter((r) => r.filter(isSweet).length === 2)
    .filter((r) => r.every((b, i) => i === 0 || !(isSweet(b) && isSweet(r[i - 1]))))
  check('hg-baai-072', rows.length, C(4, 2) * C(3, 2) * (fact(4) - fact(3) * 2))
}

v.done()
