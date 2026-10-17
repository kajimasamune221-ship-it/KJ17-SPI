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

// ---- hg-baai-073 以降（第3回の追加） ----

/** 円順列の総当たり：人0 を席0 に固定し、残りの人の並べ方をすべて列挙する（回転して同じものは1つだけ数える） */
const circular = (n: number) => permutations(range(1, n - 1)).map((p) => [0, ...p])
/** 円形の並び p で、x と y が隣り合うか */
const adjacentOnCircle = (p: number[], x: number, y: number) => {
  const i = p.indexOf(x), j = p.indexOf(y)
  return (i - j + p.length) % p.length === 1 || (j - i + p.length) % p.length === 1
}

{ // hg-baai-073: A〜G駅の7駅、乗る駅と降りる駅が異なる片道乗車券（向きを区別）
  const stations = [...'ABCDEFG']
  const brute = product([stations, stations]).filter(([from, to]) => from !== to).length
  check('hg-baai-073', brute, P(stations.length, 2))
}

{ // hg-baai-074: 6本の直線（平行なし・3本が1点で交わらない）の交点の数
  // y = k x + k^3（k = 1〜6）は傾きがすべて違い、どの3本も1点で交わらない。交点を実際に求めて、異なる点を数える
  const n = 6
  const lines = range(1, n).map((k) => [k, k ** 3])
  const points = new Set<string>()
  for (const [[a, b], [c, d]] of combinations(lines, 2)) {
    const x = (d - b) / (a - c)
    points.add(`${x.toFixed(9)},${(a * x + b).toFixed(9)}`)
  }
  check('hg-baai-074', points.size, C(n, 2))
}

{ // hg-baai-075: 男子4人・女子5人から3人、全員男子か全員女子
  const people = [...Array(4).fill('男'), ...Array(5).fill('女')].map((s, i) => ({ s, i }))
  const brute = combinations(people, 3).filter((c) => new Set(c.map((x) => x.s)).size === 1).length
  check('hg-baai-075', brute, C(4, 3) + C(5, 3))
}

{ // hg-baai-076: 2のカード2枚・5のカード3枚をすべて並べた5けたの整数
  const rows = permutations([2, 2, 5, 5, 5])
  check('hg-baai-076', distinct(rows), C(5, 2))
}

{ // hg-baai-077: 3つのダイヤル（各0〜9）、隣り合うダイヤルは違う数字
  const d = range(0, 9)
  const brute = product([d, d, d]).filter(([a, b, c]) => a !== b && b !== c).length
  check('hg-baai-077', brute, d.length * (d.length - 1) * (d.length - 1))
}

{ // hg-baai-078: 正六角形の3頂点でできる直角三角形
  const n = 6
  const pts = range(0, n - 1).map((k) => [Math.cos((2 * Math.PI * k) / n), Math.sin((2 * Math.PI * k) / n)])
  const right = (o: number[], p: number[], q: number[]) =>
    Math.abs((p[0] - o[0]) * (q[0] - o[0]) + (p[1] - o[1]) * (q[1] - o[1])) < 1e-9
  const brute = combinations(pts, 3).filter(([a, b, c]) => right(a, b, c) || right(b, a, c) || right(c, a, b)).length
  // 直径（向かい合う頂点の組）n/2 本 × 3個目の頂点 (n − 2) 個
  check('hg-baai-078', brute, (n / 2) * (n - 2))
}

{ // hg-baai-079: 社員4人（0〜3）・来客3人（4〜6）が一列、来客3人が続けて並ぶ
  const isGuest = (x: number) => x >= 4
  const brute = permutations(range(0, 6)).filter((p) => {
    const idx = p.map((x, i) => (isGuest(x) ? i : -1)).filter((i) => i >= 0)
    return idx[2] - idx[0] === 2
  }).length
  check('hg-baai-079', brute, fact(5) * fact(3))
}

{ // hg-baai-080: 男子4人（0〜3）・女子2人（4・5）が円卓、女子2人が隣り合わない
  const brute = circular(6).filter((p) => !adjacentOnCircle(p, 4, 5)).length
  check('hg-baai-080', brute, fact(5) - fact(4) * 2)
}

{ // hg-baai-081: 区別のない8個のあめをA・B・Cで分ける、全員2個以上
  const total = 8, min = 2
  const brute = product([range(0, total), range(0, total)])
    .filter(([a, b]) => a >= min && b >= min && total - a - b >= min).length
  // 先に2個ずつ配った残り r 個を3人に分ける：○ r 個と仕切り2本の並べ方
  const r = total - min * 3
  check('hg-baai-081', brute, C(r + 2, 2))
}

{ // hg-baai-082: 1が1枚・2が2枚・3が3枚の6枚から3枚で3けたの整数
  const cards = [1, 2, 2, 3, 3, 3]
  const rows = arrangements(range(0, cards.length - 1), 3).map((r) => r.map((i) => cards[i]))
  const brute = distinct(rows)
  // 使う数字の組で場合分け：全部違う 3!、2つ同じ（2枚以上ある数字）×残りの数字×3通り、3つ同じ（3枚以上ある数字）
  const count = (x: number) => cards.filter((c) => c === x).length
  const digits = [1, 2, 3]
  const formula = fact(3)
    + digits.filter((x) => count(x) >= 2).length * (digits.length - 1) * 3
    + digits.filter((x) => count(x) >= 3).length
  check('hg-baai-082', brute, formula)
}

{ // hg-baai-083: 4人のじゃんけん1回、あいこになる出し方
  const hands = ['グー', 'チョキ', 'パー']
  const brute = product(Array.from({ length: 4 }, () => hands)).filter((r) => new Set(r).size !== 2).length
  check('hg-baai-083', brute, 3 ** 4 - C(3, 2) * (2 ** 4 - 2))
}

{ // hg-baai-084: 異なる5冊をA・B・Cに配る、全員1冊以上
  const brute = product(Array.from({ length: 5 }, () => [0, 1, 2])).filter((r) => new Set(r).size === 3).length
  check('hg-baai-084', brute, 3 ** 5 - 3 * 2 ** 5 + 3)
}

{ // hg-baai-085: ボランティア8人から受付・案内・会計を1人ずつ（兼任不可）
  const brute = arrangements(range(1, 8), 3).length
  check('hg-baai-085', brute, P(8, 3))
}

{ // hg-baai-086: 7人が円形に座る（回転して同じものは同じ）
  const n = 7
  const all = permutations(range(0, n - 1))
  const brute = distinct(all.map(rotateTo0))
  check('hg-baai-086', brute, fact(n - 1))
}

{ // hg-baai-087: 大小2個のさいころ、目の差が2以下（同じ目は差0）
  const die = range(1, 6)
  const brute = product([die, die]).filter(([a, b]) => Math.abs(a - b) <= 2).length
  // 差0は6通り、差 d（1以上）は (6 − d) 組 × 2
  check('hg-baai-087', brute, 6 + range(1, 2).reduce((s, d) => s + (6 - d) * 2, 0))
}

{ // hg-baai-088: 1〜7の7枚から3枚で3けたの偶数
  const cards = range(1, 7)
  const brute = arrangements(cards, 3).filter((r) => r[2] % 2 === 0).length
  const evens = cards.filter((x) => x % 2 === 0).length
  check('hg-baai-088', brute, evens * (cards.length - 1) * (cards.length - 2))
}

{ // hg-baai-089: 5種類のスタンプを3マスに（重複可）、☆を少なくとも1つ含む
  const stamps = ['○', '△', '□', '◇', '☆']
  const brute = product([stamps, stamps, stamps]).filter((r) => r.includes('☆')).length
  check('hg-baai-089', brute, 5 ** 3 - 4 ** 3)
}

{ // hg-baai-090: 1〜9の9枚から3枚、和が偶数
  const brute = combinations(range(1, 9), 3).filter((c) => (c[0] + c[1] + c[2]) % 2 === 0).length
  check('hg-baai-090', brute, C(4, 3) + C(5, 2) * C(4, 1))
}

{ // hg-baai-091: 赤2・白2・青1を一列に（同色は区別しない）、赤どうしが隣り合わない
  const rows = permutations(['赤', '赤', '白', '白', '青'])
    .filter((r) => r.every((x, i) => i === 0 || !(x === '赤' && r[i - 1] === '赤')))
  // 白・白・青の並べ方 3C1 × 間と両端4か所から赤の2か所 4C2
  check('hg-baai-091', distinct(rows), C(3, 1) * C(4, 2))
}

{ // hg-baai-092: 0〜5の6枚から4枚で4けたの整数、3000以上
  const brute = arrangements(range(0, 5), 4)
    .filter((r) => r[0] !== 0 && r[0] * 1000 + r[1] * 100 + r[2] * 10 + r[3] >= 3000).length
  check('hg-baai-092', brute, 3 * P(5, 3))
}

{ // hg-baai-093: 6人から4人を選び、2人ずつのペアで1試合（ペアの左右は区別しない）
  const matches = new Set<string>()
  for (const four of combinations(range(1, 6), 4)) {
    for (const p of permutations(four)) {
      const pairs = [[p[0], p[1]].sort().join('-'), [p[2], p[3]].sort().join('-')].sort()
      matches.add(pairs.join(' vs '))
    }
  }
  check('hg-baai-093', matches.size, (C(6, 4) * C(4, 2)) / 2)
}

{ // hg-baai-094: 正七角形の3頂点の三角形で、辺を1本も共有しない
  const n = 7
  const adjacent = (a: number, b: number) => (a - b + n) % n === 1 || (b - a + n) % n === 1
  const brute = combinations(range(0, n - 1), 3)
    .filter(([a, b, c]) => !adjacent(a, b) && !adjacent(b, c) && !adjacent(a, c)).length
  // 全体 − 辺を2本共有（n 個）− 辺を1本だけ共有（n 本 × (n − 4) 個）
  check('hg-baai-094', brute, C(n, 3) - n - n * (n - 4))
}

{ // hg-baai-095: A〜Eの5人が一列、AとBは隣り合い、CとDは隣り合わない
  const next = (p: string[], x: string, y: string) => Math.abs(p.indexOf(x) - p.indexOf(y)) === 1
  const brute = permutations([...'ABCDE']).filter((p) => next(p, 'A', 'B') && !next(p, 'C', 'D')).length
  check('hg-baai-095', brute, fact(4) * 2 - fact(3) * 2 * 2)
}

{ // hg-baai-096: A（0）・B（1）・C（2）を含む7人が円卓、Aの両隣にBもCも座らない
  const brute = circular(7).filter((p) => !adjacentOnCircle(p, 0, 1) && !adjacentOnCircle(p, 0, 2)).length
  check('hg-baai-096', brute, P(4, 2) * fact(4))
}

{ // hg-baai-097: 会員15人から実行委員2人（役割の区別なし）
  check('hg-baai-097', combinations(range(1, 15), 2).length, C(15, 2))
}

{ // hg-baai-098: 部員10人（A＝1、B＝2）から4人、Aは必ず入れ、Bは入れない
  const brute = combinations(range(1, 10), 4).filter((c) => c.includes(1) && !c.includes(2)).length
  check('hg-baai-098', brute, C(10 - 2, 4 - 1))
}

{ // hg-baai-099: 男子3人（0〜2）・女子3人（3〜5）が一列、両端がどちらも女子
  const isGirl = (x: number) => x >= 3
  const brute = permutations(range(0, 5)).filter((p) => isGirl(p[0]) && isGirl(p[5])).length
  check('hg-baai-099', brute, P(3, 2) * fact(4))
}

{ // hg-baai-100: 異なる6冊をA・B・Cに2冊ずつ配る
  const brute = product(Array.from({ length: 6 }, () => [0, 1, 2]))
    .filter((r) => [0, 1, 2].every((x) => r.filter((y) => y === x).length === 2)).length
  check('hg-baai-100', brute, C(6, 2) * C(4, 2) * C(2, 2))
}

{ // hg-baai-101: 10点のうち4点だけが一直線上（ほかに一直線上の3点の組はない）、三角形の個数
  // 直線 y = 0 上の4点（x = −4〜−1）と、放物線 y = x^2 + 1 上の6点（x = 4〜9）で実際に配置し、一直線上でない3点の組を数える
  // （放物線上の2点を通る直線が y = 0 と交わるのは x = (ab − 1) ÷ (a + b) > 0 なので、直線上の4点とは一直線に並ばない）
  const pts = [...range(-4, -1).map((x) => [x, 0]), ...range(4, 9).map((x) => [x, x * x + 1])]
  const collinear = ([a, b, c]: number[][]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) === 0
  const triples = combinations(pts, 3)
  // 配置が問題文どおり（一直線上の3点の組は、直線上の4点から選んだものだけ）であることも確かめる
  const lineTriples = triples.filter(collinear)
  if (lineTriples.some((t) => t.some((p) => p[1] !== 0))) v.match('hg-baai-101', () => false, '配置に余分な一直線上の3点がある')
  else check('hg-baai-101', triples.length - lineTriples.length, C(10, 3) - C(4, 3))
}

{ // hg-baai-102: ベテラン3人（0〜2）・若手5人から4人、ベテラン2人以上
  const brute = combinations(range(0, 7), 4).filter((c) => c.filter((x) => x < 3).length >= 2).length
  check('hg-baai-102', brute, C(3, 2) * C(5, 2) + C(3, 3) * C(5, 1))
}

{ // hg-baai-103: A（0）・B（1）を含む5人の発表順、AがBより先、Aのすぐ次がBではない
  const brute = permutations(range(0, 4)).filter((p) => {
    const a = p.indexOf(0), b = p.indexOf(1)
    return a < b && b !== a + 1
  }).length
  check('hg-baai-103', brute, fact(5) / 2 - fact(4))
}

{ // hg-baai-104: きょうだい3組（0・1、2・3、4・5）が円卓、どの組も隣り合う
  const brute = circular(6).filter((p) => adjacentOnCircle(p, 0, 1) && adjacentOnCircle(p, 2, 3) && adjacentOnCircle(p, 4, 5)).length
  check('hg-baai-104', brute, fact(3 - 1) * 2 ** 3)
}

{ // hg-baai-105: 1〜5の5枚から3枚で3けたの整数、4の倍数
  const cards = range(1, 5)
  const brute = arrangements(cards, 3).filter((r) => (r[0] * 100 + r[1] * 10 + r[2]) % 4 === 0).length
  // 下2けたの候補（異なる2枚の2けたで4の倍数）× 百の位（残り3枚）
  const tails = arrangements(cards, 2).filter(([t, u]) => (t * 10 + u) % 4 === 0).length
  check('hg-baai-105', brute, tails * (cards.length - 2))
}

{ // hg-baai-106: 社員8人（新人＝0・1）から司会・記録・タイムキーパー、新人を1人以上含み、司会は新人以外
  const isNew = (x: number) => x < 2
  const brute = arrangements(range(0, 7), 3).filter((r) => !isNew(r[0]) && r.some(isNew)).length
  check('hg-baai-106', brute, 6 * (P(7, 2) - P(5, 2)))
}

{ // hg-baai-107: 1年4人・2年3人・3年2人から4人、どの学年からも1人以上
  const grade = [1, 1, 1, 1, 2, 2, 2, 3, 3]
  const brute = combinations(range(0, 8), 4).filter((c) => new Set(c.map((i) => grade[i])).size === 3).length
  check('hg-baai-107', brute, C(4, 2) * 3 * 2 + 4 * C(3, 2) * 2 + 4 * 3 * C(2, 2))
}

{ // hg-baai-108: 2×2×2 のジャングルジムで、Pから正反対の角Qまでの最短経路
  // 棒のつなぎ目（東西・南北・上下に 0〜2 の 3×3×3 個の点）を、6方向すべての棒でつないだ図で幅優先探索し、
  // 最短の道のりと、その道のりで進む進み方の数を数える（西・南・下へ戻る道も候補に入れたうえで最短を求める）
  const N = 2
  const key = (p: number[]) => p.join(',')
  const dist = new Map<string, number>([[key([0, 0, 0]), 0]])
  const ways = new Map<string, number>([[key([0, 0, 0]), 1]])
  const queue = [[0, 0, 0]]
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
  while (queue.length > 0) {
    const cur = queue.shift()!
    const d = dist.get(key(cur))!, w = ways.get(key(cur))!
    for (const dir of dirs) {
      const nxt = cur.map((c, i) => c + dir[i])
      if (nxt.some((c) => c < 0 || c > N)) continue
      const k = key(nxt)
      if (!dist.has(k)) { dist.set(k, d + 1); ways.set(k, w); queue.push(nxt) }
      else if (dist.get(k) === d + 1) ways.set(k, ways.get(k)! + w)
    }
  }
  const goal = key([N, N, N])
  if (dist.get(goal) !== 3 * N) v.match('hg-baai-108', () => false, `最短の道のりが ${dist.get(goal)} 本分で、6本分にならない`)
  else check('hg-baai-108', ways.get(goal)!, fact(6) / (fact(2) * fact(2) * fact(2)))
}

{ // hg-baai-109: A（0）・B（1）・C（2）を含む6人が円卓、Aの両隣がBとC
  const brute = circular(6).filter((p) => adjacentOnCircle(p, 0, 1) && adjacentOnCircle(p, 0, 2)).length
  check('hg-baai-109', brute, 2 * fact(3))
}

{ // hg-baai-110: 東へ5区画・北へ2区画の最短経路
  const brute = product(Array.from({ length: 7 }, () => ['東', '北'])).filter((r) => r.filter((x) => x === '北').length === 2).length
  check('hg-baai-110', brute, C(7, 2))
}

{ // hg-baai-111〜113（組問 baai-r3-2）: 10チームを5チームずつのA・Bブロックに分け、ブロック内リーグ戦→上位4チームのトーナメント
  const teams = range(0, 9)
  // 111: 試合数。リーグ戦は各ブロックの2チームの組を数え、トーナメントは1試合ごとに1チームが消えるのを順にたどる
  const league = combinations(range(1, 5), 2).length * 2
  let alive = 4, tournament = 0
  while (alive > 1) { tournament += Math.floor(alive / 2); alive -= Math.floor(alive / 2) }
  check('hg-baai-111', league + tournament, C(5, 2) * 2 + (4 - 1))
  // 112: Aブロックに入る5チームの集合をすべて列挙
  const splits = combinations(teams, 5)
  check('hg-baai-112', splits.length, C(10, 5))
  // 113: P＝0・Q＝1 が別々、R＝2・S＝3 も別々
  const sep = (a: number[], x: number, y: number) => a.includes(x) !== a.includes(y)
  const brute = splits.filter((a) => sep(a, 0, 1) && sep(a, 2, 3)).length
  check('hg-baai-113', brute, 2 * 2 * C(6, 3))
}

{ // hg-baai-114・115（組問 baai-r3-3）: 主菜5・副菜4・汁物2
  const mains = range(1, 5), sides = range(1, 4), soups = range(1, 2)
  // 114: 1種類ずつ
  check('hg-baai-114', product([mains, sides, soups]).length, 5 * 4 * 2)
  // 115: 主菜1・副菜は異なる2種類（順番なし）・汁物は付けない（0）か1種類
  const brute = product<number | string>([mains, combinations(sides, 2).map((c) => c.join(',')), [0, ...soups]]).length
  check('hg-baai-115', brute, 5 * C(4, 2) * (2 + 1))
}

{ // hg-baai-116: 東5・北3の格子、P（東2北1）→Q（東3北1）の道だけ通れない
  // 交差点 (x, y) までの道順を、通れない道を除いて1つずつ足し上げる
  const W = 5, H = 3
  const blocked = (x1: number, y1: number, x2: number, y2: number) => x1 === 2 && y1 === 1 && x2 === 3 && y2 === 1
  const ways: number[][] = Array.from({ length: W + 1 }, () => Array(H + 1).fill(0))
  ways[0][0] = 1
  for (let x = 0; x <= W; x++) for (let y = 0; y <= H; y++) {
    if (x === 0 && y === 0) continue
    const fromWest = x > 0 && !blocked(x - 1, y, x, y) ? ways[x - 1][y] : 0
    const fromSouth = y > 0 && !blocked(x, y - 1, x, y) ? ways[x][y - 1] : 0
    ways[x][y] = fromWest + fromSouth
  }
  check('hg-baai-116', ways[W][H], C(8, 3) - C(3, 1) * C(4, 2))
}

{ // hg-baai-117: 縦3・横4マスの方眼にできる正方形
  const m = 3, n = 4
  let brute = 0
  // 正方形の左下の格子点 (x, y) と1辺 k をすべて試す
  for (let k = 1; k <= Math.max(m, n); k++) for (let x = 0; x <= n; x++) for (let y = 0; y <= m; y++) if (x + k <= n && y + k <= m) brute++
  check('hg-baai-117', brute, range(1, Math.min(m, n)).reduce((s, k) => s + (m - k + 1) * (n - k + 1), 0))
}

{ // hg-baai-118: 0〜5の6枚から3枚で3けた、十の位が百の位・一の位より大きい
  const brute = arrangements(range(0, 5), 3).filter(([h, t, u]) => h !== 0 && t > h && t > u).length
  check('hg-baai-118', brute, C(5, 3) * 2 + C(5, 2) * 1)
}

{ // hg-baai-119: 6人を名前のない2グループに（どちらも1人以上）
  const shapes = new Set<string>()
  for (const r of product(Array.from({ length: 6 }, () => [0, 1]))) {
    if (new Set(r).size !== 2) continue
    const g0 = range(0, 5).filter((i) => r[i] === 0).join(','), g1 = range(0, 5).filter((i) => r[i] === 1).join(',')
    shapes.add([g0, g1].sort().join('|'))
  }
  check('hg-baai-119', shapes.size, C(6, 1) + C(6, 2) + C(6, 3) / 2)
}

{ // hg-baai-120: 大中小3個のさいころ、目の和が10
  const die = range(1, 6)
  const brute = product([die, die, die]).filter((r) => r[0] + r[1] + r[2] === 10).length
  // 大の目 a ごとに、中＋小 = s（= 10 − a）になる数：s ≦ 7 なら s − 1、s ≧ 7 なら 13 − s
  const two = (s: number) => (s <= 7 ? s - 1 : 13 - s)
  check('hg-baai-120', brute, die.reduce((t, a) => t + two(10 - a), 0))
}

// ---- r4（hg-baai-121〜168）----

{ // hg-baai-121: 9人から優勝・準優勝・審査員特別賞を1人ずつ（兼任不可）
  const brute = arrangements(range(1, 9), 3).length
  check('hg-baai-121', brute, P(9, 3))
}

{ // hg-baai-122: 正十角形の10頂点から4個を選んでできる四角形
  // 正十角形の頂点 (cos, sin) で、どの3点も一直線上にないことを確かめてから、4点の組を数える
  const n = 10
  const pts = range(0, n - 1).map((k) => [Math.cos((2 * Math.PI * k) / n), Math.sin((2 * Math.PI * k) / n)])
  const area2 = (a: number[], b: number[], c: number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  const straight = combinations(pts, 3).some(([a, b, c]) => Math.abs(area2(a, b, c)) < 1e-9)
  if (straight) v.match('hg-baai-122', () => false, '一直線上に並ぶ3頂点がある')
  else check('hg-baai-122', combinations(pts, 4).length, P(n, 4) / fact(4))
}

{ // hg-baai-123: 1〜9の9枚から4枚、最も小さい数字が3
  const brute = combinations(range(1, 9), 4).filter((c) => Math.min(...c) === 3).length
  check('hg-baai-123', brute, C(9 - 3, 3))
}

{ // hg-baai-124: 6人が前列3・後列3、A（0）とBが前列で隣り合う
  // 位置 0〜2 が前列（左から）、3〜5 が後列。p[i] は位置 i に並ぶ人
  const brute = permutations(range(0, 5)).filter((p) => {
    const a = p.indexOf(0), b = p.indexOf(1)
    return a < 3 && b < 3 && Math.abs(a - b) === 1
  }).length
  check('hg-baai-124', brute, 2 * 2 * fact(4))
}

{ // hg-baai-125: 8人から5人を選んで円卓（回転で同じものは同一視）
  // 5人を選んで一列に並べ、選んだ人のうち番号が最小の人が先頭に来るように回転したものを代表にする
  const reps = new Set<string>()
  for (const r of arrangements(range(0, 7), 5)) {
    const i = r.indexOf(Math.min(...r))
    reps.add([...r.slice(i), ...r.slice(0, i)].join(','))
  }
  check('hg-baai-125', reps.size, C(8, 5) * fact(5 - 1))
}

{ // hg-baai-126: COFFEE の並べ方で、2つのFが隣り合う
  const rows = permutations([...'COFFEE']).filter((p) => p.join('').includes('FF'))
  check('hg-baai-126', distinct(rows), fact(5) / fact(2))
}

{ // hg-baai-127: 東3・北3 の最短経路で、P（東1北2）か Q（東2北1）の少なくとも一方を通る
  const passes = (route: string[], x: number, y: number) => {
    let cx = 0, cy = 0
    for (const s of route) {
      if (s === '東') cx++
      else cy++
      if (cx === x && cy === y) return true
    }
    return false
  }
  const routes = permutations([...'東東東北北北'])
  const uniq = [...new Set(routes.map((r) => r.join('')))].map((s) => [...s])
  const brute = uniq.filter((r) => passes(r, 1, 2) || passes(r, 2, 1)).length
  // Pを通る（S→P × P→G）＋ Qを通る（S→Q × Q→G）。両方を通る道順は東・北だけでは作れないので0
  check('hg-baai-127', brute, C(3, 1) * C(3, 1) + C(3, 2) * C(3, 2) - 0)
}

{ // hg-baai-128: 0〜5の6枚から3枚で3けた、各位の数字の和が9
  const brute = arrangements(range(0, 5), 3).filter(([h, t, u]) => h !== 0 && h + t + u === 9).length
  // 数字の組（和が9）ごとに、0を含む組は 2 × 2 × 1、含まない組は 3!
  const formula = combinations(range(0, 5), 3)
    .filter((c) => c[0] + c[1] + c[2] === 9)
    .reduce((s, c) => s + (c.includes(0) ? 2 * 2 * 1 : fact(3)), 0)
  check('hg-baai-128', brute, formula)
}

{ // hg-baai-129: 異なる6点の絵画を、本社3・東支社2・西支社1に割り当てる
  const brute = product(Array.from({ length: 6 }, () => [0, 1, 2]))
    .filter((r) => r.filter((x) => x === 0).length === 3 && r.filter((x) => x === 1).length === 2).length
  check('hg-baai-129', brute, C(6, 3) * C(3, 2) * C(1, 1))
}

{ // hg-baai-130: 大小2個のさいころ、目の積が12
  const die = range(1, 6)
  const brute = product([die, die]).filter(([a, b]) => a * b === 12).length
  // 大の目 a ごとに、小の目 12 ÷ a が 1〜6 の整数になるか
  check('hg-baai-130', brute, die.filter((a) => 12 % a === 0 && 12 / a <= 6).length)
}

{ // hg-baai-131: A〜Dの4種類で4文字（重複可）、ちょうど2回の文字が1つ、残り2文字はほかと異なる
  const brute = product(Array.from({ length: 4 }, () => [...'ABCD'])).filter((r) => {
    const counts = [...'ABCD'].map((ch) => r.filter((x) => x === ch).length).filter((c) => c > 0).sort()
    return counts.join(',') === '1,1,2'
  }).length
  check('hg-baai-131', brute, 4 * C(4, 2) * 3 * 2)
}

{ // hg-baai-132: A（0）・B（1）・C（2）・D（3）を含む8人から4人、AならばB、CとDは同時に選ばない
  const brute = combinations(range(0, 7), 4)
    .filter((c) => (!c.includes(0) || c.includes(1)) && !(c.includes(2) && c.includes(3))).length
  check('hg-baai-132', brute, (C(6, 2) - 1) + (C(7, 4) - C(5, 2)))
}

{ // hg-baai-133: 5種類のセットから3日間（重複可・日を区別）
  const sets = range(1, 5)
  check('hg-baai-133', product([sets, sets, sets]).length, 5 ** 3)
}

{ // hg-baai-134: 13人から先に出発する11人
  check('hg-baai-134', combinations(range(1, 13), 11).length, C(13, 13 - 11))
}

{ // hg-baai-135: 8種類（チョコ＝0〜2）から3種類、チョコをちょうど1種類
  const brute = combinations(range(0, 7), 3).filter((c) => c.filter((x) => x < 3).length === 1).length
  check('hg-baai-135', brute, C(3, 1) * C(8 - 3, 2))
}

{ // hg-baai-136: A〜F（0〜5）が一列、AがBより左、CがDより左
  const brute = permutations(range(0, 5)).filter((p) => p.indexOf(0) < p.indexOf(1) && p.indexOf(2) < p.indexOf(3)).length
  check('hg-baai-136', brute, fact(6) / (2 * 2))
}

{ // hg-baai-137: A（0）・B（1）・C（2）・D（3）を含む6人が円卓、AとB、CとDがそれぞれ真向かい
  // p[i] は席 i の人。真向かいは席の番号が3違う
  const opposite = (p: number[], x: number, y: number) => Math.abs(p.indexOf(x) - p.indexOf(y)) === 3
  const brute = circular(6).filter((p) => opposite(p, 0, 1) && opposite(p, 2, 3)).length
  check('hg-baai-137', brute, 1 * 4 * 1 * fact(2))
}

{ // hg-baai-138: 0〜4の5枚から4枚で4けた、小さい順で3021は何番目か
  const nums = arrangements(range(0, 4), 4).filter((r) => r[0] !== 0).map((r) => Number(r.join(''))).sort((a, b) => a - b)
  const brute = nums.indexOf(3021) + 1
  // 千の位1・2（4P3 ずつ）＋ 30□□ のうち 3021 より小さいもの（百の位0のあと、十の位1：残り2枚から1枚）＋ 自分
  const formula = 2 * P(4, 3) + 1 * P(2, 1) + 1
  if (brute !== formula) v.match('hg-baai-138', () => false, `総当たり ${brute} と公式 ${formula} が不一致`)
  else v.match('hg-baai-138', (c) => c === `${brute}番目`, `${brute}番目`)
}

{ // hg-baai-139: 同じおはじき7個を区別のない3つの山（どれも1個以上）
  const shapes = new Set(product([range(1, 7), range(1, 7), range(1, 7)])
    .filter((r) => r[0] + r[1] + r[2] === 7)
    .map((r) => [...r].sort((a, b) => b - a).join(',')))
  // いちばん大きい山 m ごとに、残り 7 − m を m 以下の2つの山（大きい順 b ≧ c ≧ 1）に分ける数
  let formula = 0
  for (let m = 1; m <= 7; m++) for (let b = 1; b <= m; b++) { const c = 7 - m - b; if (c >= 1 && c <= b) formula++ }
  check('hg-baai-139', shapes.size, formula)
}

{ // hg-baai-140: さいころ3回、1回目＜2回目＜3回目
  const die = range(1, 6)
  const brute = product([die, die, die]).filter(([a, b, c]) => a < b && b < c).length
  check('hg-baai-140', brute, C(6, 3))
}

{ // hg-baai-141: 3×3 に並んだ9点から3点で三角形
  const pts = product([range(0, 2), range(0, 2)])
  const collinear = ([a, b, c]: number[][]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) === 0
  const brute = combinations(pts, 3).filter((t) => !collinear(t)).length
  check('hg-baai-141', brute, C(9, 3) - (3 + 3 + 2))
}

{ // hg-baai-142: A（0）・B（1）を含む7人が一列、AとBの少なくとも一方が端
  const end = (i: number) => i === 0 || i === 6
  const brute = permutations(range(0, 6)).filter((p) => end(p.indexOf(0)) || end(p.indexOf(1))).length
  check('hg-baai-142', brute, fact(7) - P(5, 2) * fact(5))
}

{ // hg-baai-143: 1〜5の5枚から3枚でできる3けたの整数の合計
  const brute = arrangements(range(1, 5), 3).reduce((s, [h, t, u]) => s + h * 100 + t * 10 + u, 0)
  check('hg-baai-143', brute, (1 + 2 + 3 + 4 + 5) * P(4, 2) * 111)
}

{ // hg-baai-144: 自宅→駅 3本、駅→会社 4本、自宅→会社 直接 2本。同じ場所を2回通らない行き方
  const roads: [string, string][] = [
    ...range(1, 3).map((): [string, string] => ['自宅', '駅']),
    ...range(1, 4).map((): [string, string] => ['駅', '会社']),
    ...range(1, 2).map((): [string, string] => ['自宅', '会社']),
  ]
  // 道を向きのない辺として、自宅から会社まで、同じ場所を2回通らない道順を数える。ただし駅を通るのは「自宅→駅→会社」の順だけ
  let count = 0
  const walk = (at: string, seen: string[]) => {
    if (at === '会社') { count++; return }
    for (const [a, b] of roads) {
      const next = a === at ? b : b === at ? a : null
      if (next && !seen.includes(next)) walk(next, [...seen, next])
    }
  }
  walk('自宅', ['自宅'])
  check('hg-baai-144', count, 3 * 4 + 2)
}

{ // hg-baai-145: 4色の旗（1本ずつ）から1〜3本を選んで上から並べる合図
  const flags = range(1, 4)
  const brute = range(1, 3).reduce((s, k) => s + arrangements(flags, k).length, 0)
  check('hg-baai-145', brute, P(4, 1) + P(4, 2) + P(4, 3))
}

{ // hg-baai-146: 6種類のトッピングから1種類以上（何種類でも、順番なし）
  const brute = range(1, 6).reduce((s, k) => s + combinations(range(1, 6), k).length, 0)
  check('hg-baai-146', brute, 2 ** 6 - 1)
}

{ // hg-baai-147: 6冊（辞書＝0）を一列、辞書は両端に置かない
  const brute = permutations(range(0, 5)).filter((p) => p.indexOf(0) !== 0 && p.indexOf(0) !== 5).length
  check('hg-baai-147', brute, (6 - 2) * fact(5))
}

{ // hg-baai-148: 番号付きの6席（円形）に6人。席に番号があるので回転しても同じにならない
  const brute = permutations(range(1, 6)).length
  check('hg-baai-148', brute, fact(6))
}

{ // hg-baai-149: 0〜9から異なる4個の暗証番号（先頭0可）、7を含む
  const brute = arrangements(range(0, 9), 4).filter((r) => r.includes(7)).length
  check('hg-baai-149', brute, 4 * P(9, 3))
}

{ // hg-baai-150: A班8人・B班7人、同じ班どうしで1回ずつ握手
  const team = [...range(1, 8).map(() => 'A'), ...range(1, 7).map(() => 'B')]
  const brute = combinations(range(0, 14), 2).filter(([i, j]) => team[i] === team[j]).length
  check('hg-baai-150', brute, C(8, 2) + C(7, 2))
}

{ // hg-baai-151: A（0）・B（1）を含む10人から4人、AとBは両方選ぶか両方選ばない
  const brute = combinations(range(0, 9), 4).filter((c) => c.includes(0) === c.includes(1)).length
  check('hg-baai-151', brute, C(8, 2) + C(8, 4))
}

{ // hg-baai-152: 7番勝負（先に4勝で終わり）、挑戦者が4勝2敗で優勝する勝ち負けの順番
  // 6局の勝ち負けの並びのうち、5局目までに4勝しておらず、6局目で4勝目になり、負けが2つのもの
  const brute = product(Array.from({ length: 6 }, () => ['勝', '負'])).filter((r) => {
    const wins5 = r.slice(0, 5).filter((x) => x === '勝').length
    const loss5 = r.slice(0, 5).filter((x) => x === '負').length
    return wins5 === 3 && loss5 === 2 && r[5] === '勝'
  }).length
  check('hg-baai-152', brute, C(5, 2))
}

{ // hg-baai-153: 定員4人のボートA・Bに7人全員が乗る
  const brute = product(Array.from({ length: 7 }, () => ['A', 'B'])).filter((r) => {
    const a = r.filter((x) => x === 'A').length
    return a <= 4 && 7 - a <= 4
  }).length
  check('hg-baai-153', brute, C(7, 4) + C(7, 3))
}

{ // hg-baai-154: 一列の10席から3席、どの2席も隣り合わない
  const brute = combinations(range(1, 10), 3).filter(([a, b, c]) => b - a >= 2 && c - b >= 2).length
  check('hg-baai-154', brute, C(10 - 3 + 1, 3))
}

{ // hg-baai-155: A（0）・B（1）・C（2）を含む6人が一列、AとBの間にCがいる
  const brute = permutations(range(0, 5)).filter((p) => {
    const a = p.indexOf(0), b = p.indexOf(1), c = p.indexOf(2)
    return Math.min(a, b) < c && c < Math.max(a, b)
  }).length
  check('hg-baai-155', brute, C(6, 3) * 2 * fact(3))
}

{ // hg-baai-156: 正方形のテーブル（各辺2席・計8席）に8人、テーブルの回転で同じものは同一視
  // 席 0〜7 を辺の順に（辺 k の左側 2k、右側 2k + 1）並べると、90°の回転は席番号を2つずらす
  const rotate = (p: number[], k: number) => p.map((_, i) => p[(i + 2 * k) % 8])
  const reps = new Set<string>()
  for (const p of permutations(range(0, 7))) {
    const forms = range(0, 3).map((k) => rotate(p, k).join(','))
    reps.add(forms.sort()[0])
  }
  check('hg-baai-156', reps.size, fact(8) / 4)
}

{ // hg-baai-157: 7日にランニング3・水泳2・休み2を割り当てる
  const rows = permutations([...'ラララ水水休休'])
  check('hg-baai-157', distinct(rows), fact(7) / (fact(3) * fact(2) * fact(2)))
}

{ // hg-baai-158: 0・1・2（重複可）で3けたの整数
  const brute = range(100, 999).filter((n) => [...String(n)].every((d) => '012'.includes(d))).length
  check('hg-baai-158', brute, (3 - 1) * 3 * 3)
}

{ // hg-baai-159: 1〜5（重複可）で3けた、同じ数字が2回以上
  const d = range(1, 5)
  const brute = product([d, d, d]).filter((r) => new Set(r).size < 3).length
  check('hg-baai-159', brute, 5 ** 3 - P(5, 3))
}

{ // hg-baai-160: 8人を区別のない4人ずつ2チームに、A（0）とB（1）が同じチーム
  const splits = new Set<string>()
  for (const team of combinations(range(0, 7), 4)) {
    const other = range(0, 7).filter((x) => !team.includes(x))
    if (team.includes(0) === team.includes(1)) splits.add([team.join(','), other.join(',')].sort().join('|'))
  }
  check('hg-baai-160', splits.size, C(6, 2))
}

{ // hg-baai-161: A・B・Cでパス（自分以外へ）、Aから4回パスしてAに戻る
  const people = ['A', 'B', 'C']
  let count = 0
  const pass = (holder: string, left: number) => {
    if (left === 0) { if (holder === 'A') count++; return }
    for (const p of people) if (p !== holder) pass(p, left - 1)
  }
  pass('A', 4)
  // n 人で k 回パスして最初の人に戻る数は ((n − 1)^k + (n − 1) × (−1)^k) ÷ n
  const n = 3, k = 4
  check('hg-baai-161', count, ((n - 1) ** k + (n - 1) * (-1) ** k) / n)
}

{ // hg-baai-162: BANANA から4文字を取り出して並べる（同じ文字は区別しない）
  const rows = permutations([...'BANANA']).map((p) => p.slice(0, 4))
  // 取り出す A・N・B の個数の組ごとに 4! ÷ (a! × n! × b!) を足す
  let formula = 0
  for (let a = 0; a <= 3; a++) for (let nn = 0; nn <= 2; nn++) for (let b = 0; b <= 1; b++) {
    if (a + nn + b === 4) formula += fact(4) / (fact(a) * fact(nn) * fact(b))
  }
  check('hg-baai-162', distinct(rows), formula)
}

{ // hg-baai-163: 同じコップ8個を上・中・下の3段に（0個の段可・1段4個まで）
  const total = 8, cap = 4, shelves = 3
  const c = range(0, cap)
  const brute = product([c, c, c]).filter((r) => r[0] + r[1] + r[2] === total).length
  // 上限なし（8個と2本の仕切り）10C2 から、1つの段が5個以上になる分（その段に5個置き、残り3個を3段に 5C2）を3段分引く。
  // 2つの段が同時に5個以上になるのは 5 + 5 > 8 なのでない
  const over = total - (cap + 1)
  const formula = C(total + shelves - 1, shelves - 1) - shelves * C(over + shelves - 1, shelves - 1)
  // 個数の組（大きい順）ごとの割り当て数の和でも確かめる
  const shapes = product([c, c, c]).filter((r) => r[0] + r[1] + r[2] === total && r[0] >= r[1] && r[1] >= r[2])
  const byShape = shapes.reduce((s, r) => s + fact(3) / [...new Set(r)].reduce((d, x) => d * fact(r.filter((y) => y === x).length), 1), 0)
  if (byShape !== formula) v.match('hg-baai-163', () => false, `組ごとの和 ${byShape} と公式 ${formula} が不一致`)
  else check('hg-baai-163', brute, formula)
}

{ // hg-baai-164: 100円・200円・300円の品で合計1,200円（0個可）
  let brute = 0
  for (let g = 0; g <= 12; g++) for (let ch = 0; ch <= 6; ch++) for (let k = 0; k <= 4; k++) if (100 * g + 200 * ch + 300 * k === 1200) brute++
  // クッキー k 個ごとに、チョコレートは 0〜(残り ÷ 200 の整数部分) 個
  const formula = range(0, 4).reduce((s, k) => s + Math.floor((1200 - 300 * k) / 200) + 1, 0)
  check('hg-baai-164', brute, formula)
}

{ // hg-baai-165・166（組問 baai-r4-1）: 5人が2〜5階のどこかで降りる
  const floors = range(2, 5)
  const all = product(Array.from({ length: 5 }, () => floors))
  // 165: 降り方の全体
  check('hg-baai-165', all.length, 4 ** 5)
  // 166: 人が降りる階がちょうど2つ
  const brute = all.filter((r) => new Set(r).size === 2).length
  check('hg-baai-166', brute, C(4, 2) * (2 ** 5 - 2))
}

{ // hg-baai-167・168（組問 baai-r4-2）: 一列の5区画に赤・青・白の3台
  // r[i] は i 番目の車（赤・青・白）が止まる区画（1〜5）
  const all = arrangements(range(1, 5), 3)
  // 167: 止まり方の全体
  check('hg-baai-167', all.length, P(5, 3))
  // 168: 空いている2区画が隣り合わない
  const brute = all.filter((r) => {
    const [x, y] = range(1, 5).filter((s) => !r.includes(s))
    return y - x >= 2
  }).length
  check('hg-baai-168', brute, (C(5, 2) - 4) * fact(3))
}

// ---- r5（hg-baai-169〜216）----

/** 人の列を2人ずつの組に分ける分け方（組の順番は区別しない）をすべて列挙する */
function pairings<T>(items: T[]): [T, T][][] {
  if (items.length === 0) return [[]]
  const [first, ...rest] = items
  return rest.flatMap((x, i) =>
    pairings([...rest.slice(0, i), ...rest.slice(i + 1)]).map((ps) => [[first, x] as [T, T], ...ps]))
}

/** 東（E）・北（N）の並びで表した最短経路を、通る交差点の列（[東, 北]）に直す */
const walk = (route: string[]) => {
  const pts: [number, number][] = [[0, 0]]
  for (const s of route) {
    const [x, y] = pts[pts.length - 1]
    pts.push(s === 'E' ? [x + 1, y] : [x, y + 1])
  }
  return pts
}
/** 東 e 区画・北 n 区画の最短経路をすべて列挙する */
const routes = (e: number, n: number) =>
  [...new Set(permutations([...'E'.repeat(e) + 'N'.repeat(n)]).map((r) => r.join('')))].map((s) => [...s])

/** 完全順列（だれも元の位置にいない並べ方）の数を総当たりで数える */
const derangements = (n: number) => permutations(range(0, n - 1)).filter((p) => p.every((x, i) => x !== i)).length

{ // hg-baai-169: 5人が5席（運転席・助手席・後部座席3席）、運転席はAかB
  // p[i] は席 i（0 が運転席）に座る人。A = 0、B = 1
  const brute = permutations(range(0, 4)).filter((p) => p[0] === 0 || p[0] === 1).length
  check('hg-baai-169', brute, 2 * fact(4))
}

{ // hg-baai-170: 9種類のアトラクションから3種類（順番は考えない）
  check('hg-baai-170', combinations(range(1, 9), 3).length, C(9, 3))
}

{ // hg-baai-171: 1〜12の12枚から2枚、積が3の倍数
  const cards = range(1, 12)
  const brute = combinations(cards, 2).filter(([a, b]) => (a * b) % 3 === 0).length
  const non3 = cards.filter((x) => x % 3 !== 0).length
  check('hg-baai-171', brute, C(12, 2) - C(non3, 2))
}

{ // hg-baai-172: 10円・50円・100円を投げ、表の合計が60円以上（60円を含む）
  const brute = product([[0, 10], [0, 50], [0, 100]]).filter((r) => r[0] + r[1] + r[2] >= 60).length
  // 100円玉が表なら 2 × 2 通りすべて、裏なら 10円・50円がともに表の1通り
  check('hg-baai-172', brute, 2 * 2 + 1)
}

{ // hg-baai-173: 3けたの整数で、各位の数字がすべて偶数（0 は偶数）
  const brute = range(100, 999).filter((n) => [...String(n)].every((d) => Number(d) % 2 === 0)).length
  check('hg-baai-173', brute, 4 * 5 * 5)
}

{ // hg-baai-174: 数学3冊・英語2冊を、教科ごとにまとめて一列に並べる
  const books = ['M1', 'M2', 'M3', 'E1', 'E2']
  const together = (p: string[], s: string) => {
    const idx = p.map((b, i) => (b[0] === s ? i : -1)).filter((i) => i >= 0)
    return idx[idx.length - 1] - idx[0] === idx.length - 1
  }
  const brute = permutations(books).filter((p) => together(p, 'M') && together(p, 'E')).length
  check('hg-baai-174', brute, fact(2) * fact(3) * fact(2))
}

{ // hg-baai-175: 梅2・さけ2・こんぶ2 のおにぎりを A〜F の6人に1個ずつ配る（同じ具は区別しない）、AとBの具が違う
  // r[i] は人 i（0 = A、1 = B、2〜5 = C〜F）に配る具
  const all = [...new Set(permutations(['梅', '梅', 'さけ', 'さけ', 'こんぶ', 'こんぶ']).map((r) => r.join(',')))].map((s) => s.split(','))
  const brute = all.filter((r) => r[0] !== r[1]).length
  // Aの具3通り × Bの具（Aと違う）2通り × 残り4個（1個・1個・2個）の並べ方 4! ÷ 2!
  const formula = 3 * 2 * (fact(4) / fact(2))
  // 全体 6! ÷ (2!)^3 から、AとBが同じ具（3通り × 4! ÷ (2! × 2!)）を引いた数とも一致するか
  const byComplement = fact(6) / fact(2) ** 3 - 3 * (fact(4) / (fact(2) * fact(2)))
  check('hg-baai-175', brute, formula === byComplement ? formula : NaN)
}

{ // hg-baai-176: 男性4人（0〜3）と女性4人（4〜7）で、男女のペアを4組
  const all = pairings(range(0, 7))
  const brute = all.filter((ps) => ps.every(([a, b]) => (a < 4) !== (b < 4))).length
  check('hg-baai-176', brute, fact(4))
}

{ // hg-baai-177: 円形の6席に4人（2席は空席）、回転して同じものは同一視
  // r[i] は人 i（A〜D）の席番号。Aの席が0になるように回転したものを代表にする
  const reps = new Set(arrangements(range(0, 5), 4).map((r) => r.map((s) => (s - r[0] + 6) % 6).join(',')))
  check('hg-baai-177', reps.size, P(6, 4) / 6)
}

{ // hg-baai-178: 正三角形の頂点（0〜2）と辺の真ん中（3〜5）の6か所に異なる6色、回転のみ同一視
  // 回転：頂点 i → i + 1、辺の真ん中 3 + i → 3 + (i + 1)（それぞれ3つの中で回る）
  const rot = (pos: number) => (pos < 3 ? (pos + 1) % 3 : 3 + ((pos - 3 + 1) % 3))
  const reps = new Set<string>()
  for (const p of permutations(range(0, 5))) {
    // p[pos] はその位置の色。回した並びの中で、文字列として最小のものを代表にする
    const forms: string[] = []
    let cur = p
    for (let k = 0; k < 3; k++) {
      const next = new Array(6)
      cur.forEach((color, pos) => { next[rot(pos)] = color })
      cur = next
      forms.push(cur.join(','))
    }
    reps.add(forms.sort()[0])
  }
  // 赤が頂点にあるとき 5!、辺の真ん中にあるとき 5!（720 ÷ 3 とも一致する）
  const formula = fact(5) + fact(5)
  if (formula !== fact(6) / 3) v.match('hg-baai-178', () => false, `${formula} と 6!÷3 が不一致`)
  else check('hg-baai-178', reps.size, formula)
}

{ // hg-baai-179: 円形に並んだ8本（1〜8）から、どの2本も隣り合わない3本
  const near = (a: number, b: number) => Math.abs(a - b) === 1 || Math.abs(a - b) === 7
  const brute = combinations(range(1, 8), 3).filter(([a, b, c]) => !near(a, b) && !near(a, c) && !near(b, c)).length
  // 1番を選ぶ：3〜7番（5本）から隣り合わない2本 = (5 − 2 + 1)C2、選ばない：2〜8番（7本）から3本 = (7 − 3 + 1)C3
  check('hg-baai-179', brute, C(5 - 2 + 1, 2) + C(7 - 3 + 1, 3))
}

{ // hg-baai-180: 5人の席替えで、ちょうど2人だけが前と同じ席
  const brute = permutations(range(0, 4)).filter((p) => p.filter((x, i) => x === i).length === 2).length
  check('hg-baai-180', brute, C(5, 2) * derangements(3))
}

{ // hg-baai-181: 4個のランプが「消」「赤」「緑」のどれか、4個とも消えている状態は除く
  const states = ['消', '赤', '緑']
  const brute = product(Array.from({ length: 4 }, () => states)).filter((r) => r.some((s) => s !== '消')).length
  check('hg-baai-181', brute, 3 ** 4 - 1)
}

{ // hg-baai-182: 立方体の8頂点を結ぶ線分のうち、辺でないもの
  // 頂点は (x, y, z)（各 0 か 1）。辺は、ちょうど1つの座標だけが違う2頂点を結ぶ
  const verts = product([[0, 1], [0, 1], [0, 1]])
  const diff = (a: number[], b: number[]) => a.filter((x, i) => x !== b[i]).length
  const segs = combinations(verts, 2)
  const edges = segs.filter(([a, b]) => diff(a, b) === 1).length
  const brute = segs.filter(([a, b]) => diff(a, b) >= 2).length
  check('hg-baai-182', brute, C(8, 2) - edges)
}

{ // hg-baai-183: 10人から4人、AとBの2人とも必ず選ぶ
  const brute = combinations(range(1, 10), 4).filter((c) => c.includes(1) && c.includes(2)).length
  check('hg-baai-183', brute, C(10 - 2, 4 - 2))
}

{ // hg-baai-184: 30人のトーナメント戦の試合数（不戦勝は数えない）
  // 1回戦から順に、残り人数を半分（切り上げ）にしながら試合数を足していく
  let left = 30, games = 0
  while (left > 1) {
    games += Math.floor(left / 2)
    left = Math.ceil(left / 2)
  }
  check('hg-baai-184', games, 30 - 1)
}

{ // hg-baai-185: 英字（a〜e、重複可）3文字＋数字（1〜4）1文字の4文字パスワード
  const letters = [...'abcde'], digits = [...'1234']
  const chars = [...letters, ...digits]
  const brute = product(Array.from({ length: 4 }, () => chars))
    .filter((r) => r.filter((c) => digits.includes(c)).length === 1).length
  check('hg-baai-185', brute, 4 * 4 * 5 ** 3)
}

{ // hg-baai-186: 1点・3点・5点の的に3回、合計がちょうど9点（順番を区別）
  const pts = [1, 3, 5]
  const brute = product([pts, pts, pts]).filter((r) => r[0] + r[1] + r[2] === 9).length
  // 1回目・2回目を決めると3回目が決まる：3回目の点が 1・3・5 のどれかになる組を数える
  const formula = product([pts, pts]).filter(([a, b]) => pts.includes(9 - a - b)).length
  check('hg-baai-186', brute, formula)
}

{ // hg-baai-187: 2けたの整数で、十の位 ＞ 一の位
  const brute = range(10, 99).filter((n) => Math.floor(n / 10) > n % 10).length
  check('hg-baai-187', brute, C(10, 2))
}

{ // hg-baai-188: 身長の違う5人、いちばん背の高い子が真ん中で、左右の端へ向かって低くなる
  // 0 がいちばん高く、数が大きいほど低い
  const brute = permutations(range(0, 4)).filter((p) =>
    p[2] === 0 && p[1] < p[0] && p[2] < p[1] && p[2] < p[3] && p[3] < p[4]).length
  check('hg-baai-188', brute, C(4, 2))
}

{ // hg-baai-189: 異なる6個を3人に、3個・2個・1個（だれが何個かは決まっていない）
  const brute = product(Array.from({ length: 6 }, () => [0, 1, 2])).filter((r) => {
    const counts = [0, 1, 2].map((k) => r.filter((x) => x === k).length).sort()
    return counts.join(',') === '1,2,3'
  }).length
  check('hg-baai-189', brute, fact(3) * C(6, 3) * C(3, 2))
}

{ // hg-baai-190: 5種類のメニューを4日間（重複可）、カレーとそばをどちらも少なくとも1日
  const menus = ['カレー', 'そば', 'うどん', '定食', '丼']
  const brute = product(Array.from({ length: 4 }, () => menus)).filter((r) => r.includes('カレー') && r.includes('そば')).length
  check('hg-baai-190', brute, 5 ** 4 - (4 ** 4 + 4 ** 4 - 3 ** 4))
}

{ // hg-baai-191: 正六角形の6頂点と中心の7点から、三角形をつくる3点
  const pts: number[][] = [[0, 0], ...range(0, 5).map((k) => [Math.cos((Math.PI * k) / 3), Math.sin((Math.PI * k) / 3)])]
  const area2 = (a: number[], b: number[], c: number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  const triples = combinations(pts, 3)
  const straight = triples.filter(([a, b, c]) => Math.abs(area2(a, b, c)) < 1e-9).length
  const brute = triples.length - straight
  check('hg-baai-191', brute, C(7, 3) - 6 / 2)
}

{ // hg-baai-192: 百の位＝一の位の3けたの整数（aba）で、6の倍数
  const brute = range(100, 999).filter((n) => Math.floor(n / 100) === n % 10 && n % 6 === 0).length
  // a（偶数）ごとに、2a + b が3の倍数になる b（0〜9）の個数を足す
  const formula = [2, 4, 6, 8].reduce((s, a) => s + range(0, 9).filter((b) => (2 * a + b) % 3 === 0).length, 0)
  check('hg-baai-192', brute, formula)
}

{ // hg-baai-193: Aを含む6人が一列、Aの両隣にBとC（人0・1・2）
  const brute = permutations(range(0, 5)).filter((p) => {
    const a = p.indexOf(0), b = p.indexOf(1), c = p.indexOf(2)
    return Math.abs(b - a) === 1 && Math.abs(c - a) === 1
  }).length
  // B・A・C のまとまりとほかの3人の4つを並べ、まとまりの中は BとC の入れかえ2通り
  check('hg-baai-193', brute, fact(4) * 2)
}

{ // hg-baai-194: SUCCESS の7文字の並べ方（同じ文字は区別しない）
  const word = [...'SUCCESS']
  const count = (ch: string) => word.filter((x) => x === ch).length
  check('hg-baai-194', distinct(permutations(word)), fact(7) / (fact(count('S')) * fact(count('C'))))
}

{ // hg-baai-195: 異なる5個を、Aの袋に2個・Bの袋に2個・残り1個
  // r[i] はお菓子 i の行き先（0 = A、1 = B、2 = 自分）
  const brute = product(Array.from({ length: 5 }, () => [0, 1, 2]))
    .filter((r) => r.filter((x) => x === 0).length === 2 && r.filter((x) => x === 1).length === 2).length
  check('hg-baai-195', brute, C(5, 2) * C(3, 2))
}

{ // hg-baai-196: 異なる8種類の皿を回転テーブルに（回転で同じものは同一視）
  check('hg-baai-196', distinct(permutations(range(0, 7)).map(rotateTo0)), fact(8 - 1))
}

{ // hg-baai-197: 凸八角形の対角線の、内部の交点の数（3本が1点で交わらない）
  // 円周上の不規則な角度に8点をとり（凸八角形）、対角線どうしの交点を実際に求めて、異なる点を数える
  const ang = [0, 0.71, 1.53, 2.2, 3.05, 3.82, 4.49, 5.37]
  const pt = ang.map((t) => [Math.cos(t), Math.sin(t)])
  const diags = combinations(range(0, 7), 2).filter(([i, j]) => j - i !== 1 && !(i === 0 && j === 7))
  const cross = (a: number[], b: number[], c: number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  const points: number[][] = []
  for (const [[i, j], [k, l]] of combinations(diags, 2)) {
    if (new Set([i, j, k, l]).size < 4) continue
    const [p1, p2, p3, p4] = [pt[i], pt[j], pt[k], pt[l]]
    const d1 = cross(p1, p2, p3), d2 = cross(p1, p2, p4), d3 = cross(p3, p4, p1), d4 = cross(p3, p4, p2)
    if (d1 * d2 < 0 && d3 * d4 < 0) {
      const t = d3 / (d3 - d4)
      points.push([p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])])
    }
  }
  const uniq = points.filter((p, idx) => points.findIndex((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9) === idx)
  // 3本が1点で交わっていない（交わる対角線の組の数と、異なる交点の数が同じ）ことも確かめる
  if (uniq.length !== points.length) v.match('hg-baai-197', () => false, '3本の対角線が1点で交わっている')
  else check('hg-baai-197', uniq.length, C(8, 4))
}

{ // hg-baai-198: 11人から4人、AとBのちょうど一方だけを入れる
  const brute = combinations(range(1, 11), 4).filter((c) => c.includes(1) !== c.includes(2)).length
  check('hg-baai-198', brute, C(9, 3) * 2)
}

{ // hg-baai-199: 360個を同じ個数ずつ袋に分ける（1個ずつ・360個も含む）＝360の約数の個数
  const brute = range(1, 360).filter((d) => 360 % d === 0).length
  // 360 = 2^3 × 3^2 × 5 の指数を求めて (a + 1)(b + 1)(c + 1)
  const exps: number[] = []
  let n = 360
  for (const p of [2, 3, 5]) {
    let e = 0
    while (n % p === 0) { n /= p; e++ }
    exps.push(e)
  }
  const formula = n === 1 ? exps.reduce((s, e) => s * (e + 1), 1) : NaN
  check('hg-baai-199', brute, formula)
}

{ // hg-baai-200: 1〜9の9枚から3枚で3けた、偶数の数字がちょうど1つ
  const cards = range(1, 9)
  const brute = arrangements(cards, 3).filter((r) => r.filter((d) => d % 2 === 0).length === 1).length
  const even = cards.filter((d) => d % 2 === 0).length, odd = cards.length - even
  // 偶数を置く位3通り × 偶数の選び方 × 残り2つの位に奇数を並べる
  check('hg-baai-200', brute, 3 * even * P(odd, 2))
}

{ // hg-baai-201: 東3・北2 の行き（最短）と、行きを逆向きにたどらない帰り（西3・南2 の最短）の組
  const go = routes(3, 2).map(walk)
  // 帰りは図書館（東3・北2）から西（W）か南（S）へ進む。通る交差点の列をつくる
  const back = [...new Set(permutations([...'WWWSS']).map((r) => r.join('')))].map((r) => {
    const pts: [number, number][] = [[3, 2]]
    for (const s of r) {
      const [x, y] = pts[pts.length - 1]
      pts.push(s === 'W' ? [x - 1, y] : [x, y - 1])
    }
    return pts
  })
  // 帰りの交差点の列を逆にしたものが行きと一致するとき、行きを逆向きにたどる道順
  const sameRoute = (g: [number, number][], b: [number, number][]) => JSON.stringify(g) === JSON.stringify([...b].reverse())
  let brute = 0
  for (const g of go) for (const b of back) if (!sameRoute(g, b)) brute++
  check('hg-baai-201', brute, C(5, 2) * (C(5, 2) - 1))
}

{ // hg-baai-202: 1〜15の15枚から3枚、和が3の倍数
  const brute = combinations(range(1, 15), 3).filter(([a, b, c]) => (a + b + c) % 3 === 0).length
  const per = range(1, 15).filter((x) => x % 3 === 0).length // 余りごとの枚数（どの余りも5枚）
  check('hg-baai-202', brute, C(per, 3) * 3 + per ** 3)
}

{ // hg-baai-203: 男子3人・女子3人が一列、女子のちょうど2人だけが隣り合う（3人続くのは除く）
  const girl = (x: number) => x >= 3
  const brute = permutations(range(0, 5)).filter((p) => {
    const g = p.map(girl)
    let adjPairs = 0
    for (let i = 0; i + 1 < g.length; i++) if (g[i] && g[i + 1]) adjPairs++
    return adjPairs === 1
  }).length
  check('hg-baai-203', brute, fact(3) * C(3, 2) * fact(2) * P(4, 2))
}

{ // hg-baai-204: A3勝・B3勝の6回で、どの回の終わりでもBの勝ち数がAを上回らない
  const seqs = [...new Set(permutations([...'AAABBB']).map((r) => r.join('')))]
  const brute = seqs.filter((s) => {
    let a = 0, b = 0
    for (const ch of s) {
      if (ch === 'A') a++
      else b++
      if (b > a) return false
    }
    return true
  }).length
  // 1回目はA、6回目はBに決まる。残り4回（A2・B2）を2回ずつ区切って書き出した5通り
  const listed = ['AAABBB', 'AABABB', 'AABBAB', 'ABAABB', 'ABABAB']
  const ok = listed.every((s) => seqs.includes(s))
  check('hg-baai-204', brute, ok ? listed.length : NaN)
}

{ // hg-baai-205〜207（組問 baai-r5-1）: 新入社員8人（男性0〜4、女性5〜7）を東京・大阪に4人ずつ
  const women = [5, 6, 7]
  const tokyoSets = combinations(range(0, 7), 4) // 東京会場の4人（大阪は残り）
  // 205: 振り分け方の全体
  check('hg-baai-205', tokyoSets.length, C(8, 4))
  // 206: どちらの会場にも女性が少なくとも1人
  const both = tokyoSets.filter((t) => {
    const w = t.filter((x) => women.includes(x)).length
    return w >= 1 && w <= 2
  })
  check('hg-baai-206', both.length, C(8, 4) - C(5, 1) * 2)
  // 207: 各会場でリーダーを1人ずつ選び、2人とも女性
  let brute = 0
  for (const t of tokyoSets) {
    const o = range(0, 7).filter((x) => !t.includes(x))
    for (const lt of t) for (const lo of o) if (women.includes(lt) && women.includes(lo)) brute++
  }
  check('hg-baai-207', brute, 3 * 2 * C(6, 3))
}

{ // hg-baai-208〜210（組問 baai-r5-2）: 5つの部の発表順（0 合唱・1 吹奏楽・2 軽音楽・3 演劇・4 ダンス）
  const orders = permutations(range(0, 4))
  // 208: 順番の全体
  check('hg-baai-208', orders.length, fact(5))
  // 209: 吹奏楽部（1）と軽音楽部（2）が隣り合わない
  const brute209 = orders.filter((p) => Math.abs(p.indexOf(1) - p.indexOf(2)) !== 1).length
  check('hg-baai-209', brute209, fact(3) * P(4, 2))
  // 210: 間（0〜3：k 番目と k+1 番目の発表の間）の2か所に休憩、演劇部（3）のすぐあとに休憩
  let brute210 = 0
  for (const p of orders) for (const gaps of combinations(range(0, 3), 2)) {
    const k = p.indexOf(3)
    if (k < 4 && gaps.includes(k)) brute210++
  }
  check('hg-baai-210', brute210, 4 * fact(4) * 3)
}

{ // hg-baai-211: 4組の夫婦（夫 2i・妻 2i+1）が一列、どの夫婦も隣り合う
  const brute = permutations(range(0, 7)).filter((p) =>
    range(0, 3).every((i) => Math.abs(p.indexOf(2 * i) - p.indexOf(2 * i + 1)) === 1)).length
  check('hg-baai-211', brute, fact(4) * 2 ** 4)
}

{ // hg-baai-212: 男子4人（0〜3）・女子2人（4・5）を3人ずつの班に（班に区別なし）、女子が1人ずつ
  // 0 を含む班を代表にして、班の区別をなくす
  const splits = combinations(range(0, 5), 3).filter((g) => g.includes(0))
  const brute = splits.filter((g) => g.filter((x) => x >= 4).length === 1).length
  check('hg-baai-212', brute, C(4, 2))
}

{ // hg-baai-213: 正四面体の4面を4色で塗る（回転で同じものは同一視）
  // 面 0〜3（面 i は頂点 i の向かいの面）。回転は頂点の偶置換（12通り）で、面も同じように移る
  const parity = (p: number[]) => {
    let inv = 0
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) inv++
    return inv % 2
  }
  const rotations = permutations(range(0, 3)).filter((g) => parity(g) === 0)
  const reps = new Set<string>()
  for (const coloring of permutations(range(0, 3))) {
    // 回転 g で、面 i の色は面 g[i] へ移る
    const forms = rotations.map((g) => {
      const next = new Array(4)
      coloring.forEach((c, i) => { next[g[i]] = c })
      return next.join(',')
    })
    reps.add(forms.sort()[0])
  }
  check('hg-baai-213', reps.size, fact(3 - 1))
}

{ // hg-baai-214: 円卓8席に8人、AとBが隣り合わず真向かいでもない（回転で同じものは同一視）
  // circular(8)：人0（A）を席0 に固定した並び。B（人1）の席 s が 1・7（隣）と 4（真向かい）以外
  const brute = circular(8).filter((p) => {
    const s = p.indexOf(1)
    return s !== 1 && s !== 7 && s !== 4
  }).length
  check('hg-baai-214', brute, (7 - 2 - 1) * fact(6))
}

{ // hg-baai-215: 区別のないクッキー10枚を A・B・C に（各1枚以上）、AがBより多く、Cより多い
  const triples = product([range(1, 10), range(1, 10)]).map(([a, b]) => [a, b, 10 - a - b]).filter((r) => r[2] >= 1)
  const brute = triples.filter(([a, b, c]) => a > b && a > c).length
  // Aの個数 a ごとに、B + C = 10 − a、1 ≦ B ≦ a − 1、1 ≦ C ≦ a − 1 となる (B, C) の個数を足す（a = 4〜8 だけが1通り以上になる）
  const formula = range(1, 10).reduce((s, a) => s + range(1, a - 1).filter((b) => 10 - a - b >= 1 && 10 - a - b <= a - 1).length, 0)
  check('hg-baai-215', brute, formula)
}

{ // hg-baai-216: 8人の円卓で、A・B・C（人0・1・2）のどの2人も隣り合わない
  const brute = circular(8).filter((p) => !adjacentOnCircle(p, 0, 1) && !adjacentOnCircle(p, 0, 2) && !adjacentOnCircle(p, 1, 2)).length
  // ほかの5人の円順列 (5 − 1)! × 5か所のすき間に3人を入れる 5P3
  check('hg-baai-216', brute, fact(5 - 1) * P(5, 3))
}

v.done()
