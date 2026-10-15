/**
 * 入門編「推論」（src/data/tutorials/higengo/suiron.json）の例題の検算。
 * 例題の条件を満たす並び・組合せ・数を permutations / product / 範囲のループで総当たりし、
 *   全部の場合で真 → 正しい（確実にいえる）／全部の場合で偽 → 誤り／それ以外 → どちらともいえない
 * と判定してから、その判定に対応する選択肢を導いて照合する（答えの選択肢を直書きしない）。
 */
import { verifyTutorial, permutations, product } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'suiron')

type Judge = '正しい' | '誤り' | 'どちらともいえない'

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)
const at = (order: string[], x: string) => order.indexOf(x) // 0 始まりの位置

/** 全部の場合で真 → 正しい、全部の場合で偽 → 誤り、それ以外 → どちらともいえない */
function judge<T>(sols: T[], pred: (s: T) => boolean): Judge {
  if (sols.length === 0) throw new Error('条件を満たす場合が1つもない')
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

/** 「前の発言が正しければ、後の発言も必ず正しい」か（前の発言を満たすすべての数で、後の発言が成り立つか） */
function implies<T>(domain: T[], premise: (x: T) => boolean, conclusion: (x: T) => boolean): boolean {
  const xs = domain.filter(premise)
  if (xs.length === 0) throw new Error('前の発言を満たす場合が1つもない')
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

/** 「確実にいえる」: 選択肢ごとの判定式を与え、全部の場合で真になる選択肢を正答とする */
function certain<T>(id: string, sols: T[], opts: Record<string, (s: T) => boolean>) {
  const cs = v.get(id).choices.map((c) => c.trim())
  const labels = Object.keys(opts)
  if (cs.length !== labels.length || !labels.every((l) => cs.includes(l))) {
    return v.match(id, () => false, '検算の選択肢が例題の選択肢と一致しない')
  }
  const ok = labels.filter((k) => judge(sols, opts[k]) === '正しい')
  v.match(id, (c) => ok.includes(c.trim()), `確実にいえる: ${ok.join(' / ') || 'なし'}`)
}

{ // tut-hg-suiron-1: 4人の歩数（o は歩数の多い順）。B＞A、A＞C、B＞D
  const sols = permutations(['A', 'B', 'C', 'D']).filter((o) =>
    at(o, 'B') < at(o, 'A') && at(o, 'A') < at(o, 'C') && at(o, 'B') < at(o, 'D'))
  if (sols.length !== 3) throw new Error(`tut-hg-suiron-1: 並び方は3通りのはずが ${sols.length}通り`)
  certain('tut-hg-suiron-1', sols, {
    '最も少なく歩いたのはCである': (o) => o[3] === 'C',
    'DはAより少なく歩いた': (o) => at(o, 'D') > at(o, 'A'),
    'Aは多いほうから2番目である': (o) => o[1] === 'A',
    '最も多く歩いたのはBである': (o) => o[0] === 'B',
    'DはCより多く歩いた': (o) => at(o, 'D') < at(o, 'C'),
  })
}

{ // tut-hg-suiron-2: 月〜木の水やり当番（o[i] は i 番目の曜日〈0＝月曜日〉の当番）
  const sols = permutations(['A', 'B', 'C', 'D']).filter((o) =>
    at(o, 'A') !== 0 && at(o, 'B') > at(o, 'C') && at(o, 'D') === 1)
  if (sols.length !== 2) throw new Error(`tut-hg-suiron-2: 入り方は2通りのはずが ${sols.length}通り`)
  v.text('tut-hg-suiron-2', grid(
    judge(sols, (o) => at(o, 'C') === 0),
    judge(sols, (o) => at(o, 'B') < at(o, 'A')),
  ))
}

{ // tut-hg-suiron-3: 14人が3つのテントに。どのテントも2人以上、人数はすべて異なる、最も多いテントは6人
  const TOTAL = 14, MIN = 2, MAX = 6
  const all = product([range(0, TOTAL), range(0, TOTAL), range(0, TOTAL)]).filter((t) =>
    t[0] + t[1] + t[2] === TOTAL && t.every((n) => n >= MIN) && Math.max(...t) === MAX)
  const sols = all.filter((t) => new Set(t).size === 3)
  const mins = [...new Set(sols.map((t) => Math.min(...t)))]
  if (mins.length !== 1) throw new Error(`tut-hg-suiron-3: 最も少ないテントの人数が1つに決まらない（${mins.join(' / ')}）`)
  v.num('tut-hg-suiron-3', mins[0])
  // point：「すべて異なる」を見落とすと、残りの (14 − 6) ÷ 2 ＝ 4人ずつ（6・4・4）も入ってしまう
  if (!all.some((t) => Math.min(...t) === (TOTAL - MAX) / 2)) throw new Error('tut-hg-suiron-3: point の「4人」の説明が条件と合わない')
}

{ // tut-hg-suiron-4: 池のカモの数の発言（0〜200羽の整数を総当たり）
  const domain = range(0, 200)
  const X = (n: number) => n <= 40
  const Y = (n: number) => n > 25
  const Z = (n: number) => n >= 30 && n <= 35
  v.text('tut-hg-suiron-4', which([
    implies(domain, Z, X),
    implies(domain, X, Y),
    implies(domain, Z, Y),
  ]))
  // 手順・図の反例（20羽・25羽はXに入るがYに入らない）と、point の「XとYは26〜40羽で重なる」
  for (const n of [20, 25]) if (!(X(n) && !Y(n))) throw new Error(`tut-hg-suiron-4: ${n}羽がイの反例になっていない`)
  const both = domain.filter((n) => X(n) && Y(n))
  if (both[0] !== 26 || both[both.length - 1] !== 40) throw new Error(`tut-hg-suiron-4: XとYの重なりが26〜40羽でない（${both[0]}〜${both[both.length - 1]}）`)
}

v.done()
