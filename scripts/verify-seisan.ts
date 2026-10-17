import { verify, product } from './verify-lib.ts'
const v = verify('higengo', 'seisan')

// 問題ごとに、問題文の条件の数値から計算し直す。答えの数値を直書きしない。

type Balance = Record<string, number>

/** 各人の差し引き（＋＝受け取る、−＝支払う）。paid＝支払額、burden＝負担額、loans＝[貸した人, 借りた人, 金額] */
function balances(paid: Balance, burden: Balance, loans: [string, string, number][] = []): Balance {
  const b: Balance = {}
  for (const k of Object.keys(burden)) b[k] = (paid[k] ?? 0) - burden[k]
  for (const [lender, borrower, amount] of loans) { b[lender] += amount; b[borrower] -= amount }
  return b
}

/** 選択肢の「XがYにN円」をすべて実行して、全員の差し引きが0になるか */
function settles(choice: string, bal: Balance): boolean {
  const b = { ...bal }
  const re = /([A-Z])が([A-Z])に([\d,]+)円/g
  let m: RegExpExecArray | null
  let count = 0
  while ((m = re.exec(choice))) {
    const amount = Number(m[3].replace(/,/g, ''))
    if (!(m[1] in b) || !(m[2] in b)) return false
    b[m[1]] += amount
    b[m[2]] -= amount
    count++
  }
  return count > 0 && Object.values(b).every((x) => Math.abs(x) < 1e-9)
}

const fmt = (n: number) => n.toLocaleString('en-US')
const equal = (names: string[], total: number): Balance => Object.fromEntries(names.map((k) => [k, total / names.length]))
const byRatio = (ratio: Balance, total: number): Balance => {
  const sum = Object.values(ratio).reduce((a, b) => a + b, 0)
  return Object.fromEntries(Object.entries(ratio).map(([k, r]) => [k, (total * r) / sum]))
}

{ // hg-seisan-001: 4人、Aが14,800円 → B,C,DがAに払う合計
  const bal = balances({ A: 14800 }, equal(['A', 'B', 'C', 'D'], 14800))
  v.num('hg-seisan-001', -(bal.B + bal.C + bal.D))
}
{ // hg-seisan-002: P宿泊27,000、Q交通9,600、R0 → QがPに払う
  const paid = { P: 27000, Q: 9600, R: 0 }
  const bal = balances(paid, equal(['P', 'Q', 'R'], 27000 + 9600))
  if (!(bal.P > 0 && bal.Q < 0 && bal.R < 0)) throw new Error('hg-seisan-002: 受け取るのがP1人でない')
  v.num('hg-seisan-002', -bal.Q)
}
{ // hg-seisan-003: P21,000、Q6,400 の2人
  const bal = balances({ P: 21000, Q: 6400 }, equal(['P', 'Q'], 21000 + 6400))
  v.num('hg-seisan-003', -bal.Q)
}
{ // hg-seisan-004: 5人、花束4,300(A)、本7,700(B) → Bが受け取る合計
  const bal = balances({ A: 4300, B: 7700 }, equal(['A', 'B', 'C', 'D', 'E'], 4300 + 7700))
  v.num('hg-seisan-004', bal.B)
}
{ // hg-seisan-005: PはQから3,000円借り、昼食2,400円(2人分)をQが支払い
  const bal = balances({ P: 0, Q: 2400 }, equal(['P', 'Q'], 2400), [['Q', 'P', 3000]])
  v.num('hg-seisan-005', -bal.P)
}
{ // hg-seisan-006: 45,000円を5:3:2、Pが全額 → QがPに払う
  const bal = balances({ P: 45000 }, byRatio({ P: 5, Q: 3, R: 2 }, 45000))
  v.num('hg-seisan-006', -bal.Q)
}
{ // hg-seisan-007: P8,000、Q5,000、R2,000 → 正しい精算
  const paid = { P: 8000, Q: 5000, R: 2000 }
  const bal = balances(paid, equal(['P', 'Q', 'R'], 8000 + 5000 + 2000))
  v.match('hg-seisan-007', (c) => settles(c, bal), '全員の負担が等しくなる精算')
}
{ // hg-seisan-008: タクシー5,400(A)、夕食3,900(B)、C0、AB間のやりとりなし → CがBに払う
  const bal = balances({ A: 5400, B: 3900, C: 0 }, equal(['A', 'B', 'C'], 5400 + 3900))
  // A・Bはともに受け取る側なので、Cがそれぞれの受け取り分を払う
  if (!(bal.A > 0 && bal.B > 0)) throw new Error('hg-seisan-008: 前提が崩れている')
  v.num('hg-seisan-008', bal.B)
}
{ // hg-seisan-009: P36,000、Q15,000、R9,000 → RがPに払う
  const bal = balances({ P: 36000, Q: 15000, R: 9000 }, equal(['P', 'Q', 'R'], 36000 + 15000 + 9000))
  if (!(bal.P > 0 && bal.Q < 0 && bal.R < 0)) throw new Error('hg-seisan-009: 受け取るのがP1人でない')
  v.num('hg-seisan-009', -bal.R)
}
{ // hg-seisan-010: P21,000、Q6,000、R0、PはQから4,000円借り → Qの差し引き
  const bal = balances({ P: 21000, Q: 6000, R: 0 }, equal(['P', 'Q', 'R'], 27000), [['Q', 'P', 4000]])
  const q = bal.Q
  v.text('hg-seisan-010', q >= 0 ? `差し引き${fmt(q)}円を受け取る` : `差し引き${fmt(-q)}円を支払う`)
}
{ // hg-seisan-011: 15,400円、Aは後輩1人の2倍、後輩B,C,D、Bが全額 → AがBに払う
  const bal = balances({ B: 15400 }, byRatio({ A: 2, B: 1, C: 1, D: 1 }, 15400))
  v.num('hg-seisan-011', -bal.A)
}
{ // hg-seisan-012: 16,800円、6人予定でBは2,800円渡し済み、5人で負担し直す
  const already = 16800 / 6
  v.num('hg-seisan-012', 16800 / 5 - already)
}
{ // hg-seisan-013: A12,000、B8,000、C3,000、D1,000、DはBから2,000円借り → 正しい精算
  const paid = { A: 12000, B: 8000, C: 3000, D: 1000 }
  const bal = balances(paid, equal(['A', 'B', 'C', 'D'], 24000), [['B', 'D', 2000]])
  v.match('hg-seisan-013', (c) => settles(c, bal), '貸し借りも含めて精算が完了する')
}
{ // hg-seisan-014: PはQから5,000、QはRから8,000、RはPから2,000借り → Rの差し引き
  const bal = balances({}, { P: 0, Q: 0, R: 0 }, [['Q', 'P', 5000], ['R', 'Q', 8000], ['P', 'R', 2000]])
  v.num('hg-seisan-014', bal.R)
}
{ // hg-seisan-015: P家（大人2・子1）、Q家（大人1・子2）、子どもは大人の半分、54,000円をP家
  const weight = { adult: 1, child: 0.5 }
  const pW = 2 * weight.adult + 1 * weight.child
  const qW = 1 * weight.adult + 2 * weight.child
  v.num('hg-seisan-015', (54000 * qW) / (pW + qW))
}
{ // hg-seisan-016: P18,000（うち個人1,800）、Q6,300、R0 → QがPに払う
  const common = { P: 18000 - 1800, Q: 6300, R: 0 }
  const bal = balances(common, equal(['P', 'Q', 'R'], common.P + common.Q))
  if (!(bal.P > 0 && bal.Q < 0)) throw new Error('hg-seisan-016: 前提が崩れている')
  v.num('hg-seisan-016', -bal.Q)
}

// 017〜018 組問: 4人旅行
const tripPaid = { P: 48000, Q: 14000, R: 8400, S: 13600 }
const tripTotal = Object.values(tripPaid).reduce((a, b) => a + b, 0)
{ // hg-seisan-017: 均等、Q,R,SがPに払う → RがPに払う
  const bal = balances(tripPaid, equal(['P', 'Q', 'R', 'S'], tripTotal))
  v.num('hg-seisan-017', -bal.R)
}
{ // hg-seisan-018: SはPから5,000、QはRから3,000借り → Rの差し引き支払額
  const bal = balances(tripPaid, equal(['P', 'Q', 'R', 'S'], tripTotal), [['P', 'S', 5000], ['R', 'Q', 3000]])
  if (!(bal.R < 0)) throw new Error('hg-seisan-018: Rが支払う側でない')
  v.num('hg-seisan-018', -bal.R)
}
{ // hg-seisan-019: 3:2:1、P15,000、Q9,000、R0 → RがPに払う
  const bal = balances({ P: 15000, Q: 9000, R: 0 }, byRatio({ P: 3, Q: 2, R: 1 }, 24000))
  if (!(bal.P > 0 && bal.Q > 0)) throw new Error('hg-seisan-019: 前提が崩れている')
  v.num('hg-seisan-019', bal.P)
}
{ // hg-seisan-020: P映画3,600、Q食事5,000、PはQから1,000借り → PがQに払う
  const bal = balances({ P: 3600, Q: 5000 }, equal(['P', 'Q'], 8600), [['Q', 'P', 1000]])
  v.num('hg-seisan-020', -bal.P)
}
{ // hg-seisan-021: 宿泊費x(P)、交通12,000(Q)、食事7,500(R)、RがPに6,500払い精算完了 → x
  const hits: number[] = []
  for (let x = 0; x <= 100000; x += 100) {
    const bal = balances({ P: x, Q: 12000, R: 7500 }, equal(['P', 'Q', 'R'], x + 12000 + 7500))
    // RはPに6,500円払って過不足0、QもPに払う側（QR間のやりとりなし）
    if (Math.abs(bal.R + 6500) < 1e-9 && bal.Q <= 0) hits.push(x)
  }
  if (hits.length !== 1) throw new Error('hg-seisan-021: 宿泊費が一意でない')
  v.num('hg-seisan-021', hits[0])
}
{ // hg-seisan-022: 5:3:2、P40,000、Q15,000、R5,000、QはPから2,000借り → Q・RがPに払う
  const bal = balances({ P: 40000, Q: 15000, R: 5000 }, byRatio({ P: 5, Q: 3, R: 2 }, 60000), [['P', 'Q', 2000]])
  v.match('hg-seisan-022', (c) => settles(c, bal), '貸し借りも含めて精算が完了する')
}
{ // hg-seisan-023: 宿泊32,000(P)・夕食10,000(S)は4人、レンタカー9,000(Q)はP,Q,Rの3人 → SがPに払う
  const burden: Balance = { P: 0, Q: 0, R: 0, S: 0 }
  const share = (amount: number, who: string[]) => { for (const k of who) burden[k] += amount / who.length }
  share(32000, ['P', 'Q', 'R', 'S'])
  share(10000, ['P', 'Q', 'R', 'S'])
  share(9000, ['P', 'Q', 'R'])
  const bal = balances({ P: 32000, Q: 9000, R: 0, S: 10000 }, burden)
  v.num('hg-seisan-023', -bal.S)
}
{ // hg-seisan-024: 1人1,600円で1,000円不足、2人増やし1人1,400円で600円余る → 代金
  const hits: number[] = []
  for (let x = 1; x <= 200; x++) if (1600 * x + 1000 === 1400 * (x + 2) - 600) hits.push(1600 * x + 1000)
  if (hits.length !== 1) throw new Error('hg-seisan-024: 人数が一意でない')
  v.num('hg-seisan-024', hits[0])
}

// ---- 025〜048（第2回の追加） ----

/** 差し引きの符号から「差し引き◯円を受け取る／支払う」の文言を作る */
const signed = (x: number) => (x >= 0 ? `差し引き${fmt(x)}円を受け取る` : `差し引き${fmt(-x)}円を支払う`)
/** 費用ごとに負担する人が違うときの負担額。items＝[金額, 負担する人] */
function shares(names: string[], items: [number, string[]][]): Balance {
  const burden: Balance = Object.fromEntries(names.map((k) => [k, 0]))
  for (const [amount, who] of items) for (const k of who) burden[k] += amount / who.length
  return burden
}

{ // hg-seisan-025: 5人、ゲーム代8,000＋貸し靴代2,500をAが支払い → BがAに払う
  const total = 8000 + 2500
  const bal = balances({ A: total }, equal(['A', 'B', 'C', 'D', 'E'], total))
  v.num('hg-seisan-025', -bal.B)
}
{ // hg-seisan-026: 6人、11,400円をCが立て替え → Cが受け取る合計
  const names = ['C', 'X1', 'X2', 'X3', 'X4', 'X5']
  const bal = balances({ C: 11400 }, equal(names, 11400))
  v.num('hg-seisan-026', bal.C)
}
{ // hg-seisan-027: 5人、チケット3,800円×5枚＋駐車場1,500円をAが支払い → Aが受け取る合計
  const total = 3800 * 5 + 1500
  const bal = balances({ A: total }, equal(['A', 'B', 'C', 'D', 'E'], total))
  v.num('hg-seisan-027', bal.A)
}
{ // hg-seisan-028: AはBから1,800・700を借り、Bの文房具代1,200をAが立て替え → 精算方法
  const bal = balances({}, { A: 0, B: 0 }, [['B', 'A', 1800], ['B', 'A', 700], ['A', 'B', 1200]])
  v.match('hg-seisan-028', (c) => settles(c, bal), '差し引きで精算が完了する')
}
{ // hg-seisan-029: 21,600円を8人の予定→6人 → 1人あたりの増加額
  const total = 21600
  v.num('hg-seisan-029', total / 6 - total / 8)
}
{ // hg-seisan-030: 体験料13,500(P)をQ・Rが4,500ずつ精算済み、後日配送料2,700(Q) → P・RがQに払う
  const fee = 13500
  const paidBack = 4500
  const paid = { P: fee - paidBack * 2, Q: paidBack + 2700, R: paidBack } // 1回目の精算後の実質の支払額
  const bal = balances(paid, equal(['P', 'Q', 'R'], fee + 2700))
  if (!(bal.Q > 0 && Math.abs(bal.P - bal.R) < 1e-9)) throw new Error('hg-seisan-030: PとRの支払額が等しくない')
  v.num('hg-seisan-030', -bal.P)
}
{ // hg-seisan-031: P6,800、QがPに1,300払って均等 → Qのはじめの支払額
  const hits: number[] = []
  for (let q = 0; q <= 20000; q += 10) {
    const bal = balances({ P: 6800, Q: q }, equal(['P', 'Q'], 6800 + q))
    if (Math.abs(bal.Q + 1300) < 1e-9) hits.push(q)
  }
  if (hits.length !== 1) throw new Error('hg-seisan-031: Qの支払額が一意でない')
  v.num('hg-seisan-031', hits[0])
}
{ // hg-seisan-032: 4人、13,780円をAが支払い、1人分の100円未満切り捨てをB・C・Dが払う → Aの負担
  const total = 13780
  const each = Math.floor(total / 4 / 100) * 100
  v.num('hg-seisan-032', total - each * 3)
}
{ // hg-seisan-033: P13,600、Q1,840、QはPに2,500を貸していた → QがPに払う
  const bal = balances({ P: 13600, Q: 1840 }, equal(['P', 'Q'], 13600 + 1840), [['Q', 'P', 2500]])
  if (!(bal.Q < 0)) throw new Error('hg-seisan-033: Qが支払う側でない')
  v.num('hg-seisan-033', -bal.Q)
}
{ // hg-seisan-034: PはQに6,000、QはRに2,500、RはSに4,000、SはPに1,500の借り → Qの差し引き
  const bal = balances({}, { P: 0, Q: 0, R: 0, S: 0 }, [['Q', 'P', 6000], ['R', 'Q', 2500], ['S', 'R', 4000], ['P', 'S', 1500]])
  v.text('hg-seisan-034', signed(bal.Q))
}
{ // hg-seisan-035: きょうだいの立て替え・借金メモ → AがCに払う
  const bal = balances({}, { A: 0, B: 0, C: 0 }, [['A', 'B', 3200], ['C', 'A', 5000], ['A', 'C', 1400], ['C', 'B', 2000]])
  if (!(bal.C > 0 && bal.A < 0 && bal.B < 0)) throw new Error('hg-seisan-035: AとBがCに払う形にならない')
  v.num('hg-seisan-035', -bal.A)
}
{ // hg-seisan-036: 6:4:3、電気代10,400(P)、ガス代5,200(Q)、R0 → RがPに払う
  const bal = balances({ P: 10400, Q: 5200, R: 0 }, byRatio({ P: 6, Q: 4, R: 3 }, 10400 + 5200))
  if (!(bal.P > 0 && bal.Q > 0 && bal.R < 0)) throw new Error('hg-seisan-036: 前提が崩れている')
  v.num('hg-seisan-036', bal.P)
}
{ // hg-seisan-037: 料理12,500(A)は5人、飲み物6,000(B)はA・B・C → Bが受け取る
  const names = ['A', 'B', 'C', 'D', 'E']
  const bal = balances({ A: 12500, B: 6000 }, shares(names, [[12500, names], [6000, ['A', 'B', 'C']]]))
  if (!(bal.B > 0)) throw new Error('hg-seisan-037: Bが受け取る側でない')
  v.num('hg-seisan-037', bal.B)
}
{ // hg-seisan-038: 入館料8,800(A)はA〜D、夕食15,000(E)は6人 → Eが受け取る
  const names = ['A', 'B', 'C', 'D', 'E', 'F']
  const bal = balances({ A: 8800, E: 15000 }, shares(names, [[8800, ['A', 'B', 'C', 'D']], [15000, names]]))
  if (!(bal.A > 0 && bal.E > 0)) throw new Error('hg-seisan-038: 受け取るのがAとEでない')
  v.num('hg-seisan-038', bal.E)
}
{ // hg-seisan-039: 16,000円を4人→5人、B・C・Dは旧1人分を支払い済み → AがBに返す
  const price = 16000
  const paid = { A: price - (price / 4) * 3, B: price / 4, C: price / 4, D: price / 4, E: 0 }
  const bal = balances(paid, equal(['A', 'B', 'C', 'D', 'E'], price))
  if (!(bal.B > 0)) throw new Error('hg-seisan-039: Bが受け取る側でない')
  v.num('hg-seisan-039', bal.B)
}
{ // hg-seisan-040: Aが受け取った21,000円が総額の7/8 → 人数
  const total = 21000 / (7 / 8)
  const hits: number[] = []
  for (let n = 2; n <= 50; n++) if (Math.abs((total / n) * (n - 1) - 21000) < 1e-6) hits.push(n)
  if (hits.length !== 1) throw new Error('hg-seisan-040: 人数が一意でない')
  v.num('hg-seisan-040', hits[0])
}

// 041〜043 組問: 学園祭の模擬店
const festNames = ['A', 'B', 'C', 'D', 'E']
const festPaid = { A: 12600, B: 4800, C: 3900, D: 6700, E: 0 }
const festTotal = Object.values(festPaid).reduce((a, b) => a + b, 0)
{ // hg-seisan-041: 均等 → Aが受け取る
  const bal = balances(festPaid, equal(festNames, festTotal))
  v.num('hg-seisan-041', bal.A)
}
{ // hg-seisan-042: AはEから3,000円借り → Eの差し引き
  const bal = balances(festPaid, equal(festNames, festTotal), [['E', 'A', 3000]])
  v.text('hg-seisan-042', signed(bal.E))
}
{ // hg-seisan-043: 売上32,500円をCが預かり、費用を均等負担・利益も均等に分配 → CがAに渡す
  const sales = 32500
  const held: Balance = { A: 0, B: 0, C: sales, D: 0, E: 0 }
  const cost = balances(festPaid, equal(festNames, festTotal))
  // 各人が受け取るべき額＝費用の過不足＋売上の均等な分け前−預かっている額
  const bal: Balance = Object.fromEntries(festNames.map((k) => [k, cost[k] + sales / 5 - held[k]]))
  if (Math.abs(Object.values(bal).reduce((a, b) => a + b, 0)) > 1e-9) throw new Error('hg-seisan-043: 合計が0でない')
  if (!(bal.C < 0 && festNames.filter((k) => k !== 'C').every((k) => bal[k] > 0))) throw new Error('hg-seisan-043: Cだけが渡す形にならない')
  v.num('hg-seisan-043', bal.A)
}
{ // hg-seisan-044: A6,400、B9,200、C0、D2,400、CはAから1,500、BはDから3,000借り → Dの差し引き
  const paid = { A: 6400, B: 9200, C: 0, D: 2400 }
  const bal = balances(paid, equal(['A', 'B', 'C', 'D'], 6400 + 9200 + 2400), [['A', 'C', 1500], ['D', 'B', 3000]])
  v.text('hg-seisan-044', signed(bal.D))
}
{ // hg-seisan-045: 貸し別荘。利用料30,000(A)は5人、夕食7,600(B)はC以外の4人、乗船料10,800(D)はB・C・E → Dの差し引き
  const names = ['A', 'B', 'C', 'D', 'E']
  const boat: [number, string[]] = [10800, ['B', 'C', 'E']]
  const items: [number, string[]][] = [[30000, names], [7600, names.filter((k) => k !== 'C')], boat]
  if (boat[1].includes('D')) throw new Error('hg-seisan-045: 乗船料を支払ったDは負担しない前提')
  const bal = balances({ A: 30000, B: 7600, C: 0, D: boat[0], E: 0 }, shares(names, items))
  if (Math.abs(Object.values(bal).reduce((a, b) => a + b, 0)) > 1e-9) throw new Error('hg-seisan-045: 合計が0でない')
  v.text('hg-seisan-045', signed(bal.D))
}
{ // hg-seisan-046: バス63,000(A)、9人予定でB〜Eは支払い済み、未払いのうち2人が不参加で7人に → Aが受け取る
  const total = 63000
  const planned = 9
  const prepaid = ['B', 'C', 'D', 'E']
  const remaining = planned - 2
  const others = Array.from({ length: remaining - 1 - prepaid.length }, (_, i) => `X${i + 1}`)
  const oldShare = total / planned
  const paid: Balance = { A: total - oldShare * prepaid.length }
  for (const k of prepaid) paid[k] = oldShare
  const bal = balances(paid, equal(['A', ...prepaid, ...others], total))
  v.num('hg-seisan-046', bal.A)
}
{ // hg-seisan-047: PはQの3倍、R0、QがPに1,200払って均等 → 総額
  const hits: number[] = []
  for (let q = 10; q <= 50000; q += 10) {
    const bal = balances({ P: 3 * q, Q: q, R: 0 }, equal(['P', 'Q', 'R'], 4 * q))
    if (Math.abs(bal.Q + 1200) < 1e-9) hits.push(4 * q)
  }
  if (hits.length !== 1) throw new Error('hg-seisan-047: 総額が一意でない')
  v.num('hg-seisan-047', hits[0])
}
{ // hg-seisan-048: A17,000、B7,500、C4,500、D1,000、E0 → 正しい精算方法
  const paid = { A: 17000, B: 7500, C: 4500, D: 1000, E: 0 }
  const bal = balances(paid, equal(['A', 'B', 'C', 'D', 'E'], 17000 + 7500 + 4500 + 1000))
  v.match('hg-seisan-048', (c) => settles(c, bal), '全員の負担が等しくなる精算')
}

// ---- 049〜072（第3回の追加） ----

/** ア・イ・ウの真偽から選択肢の文言（アだけ／アとイ…）を作る */
function aiuLabel(flags: boolean[]): string {
  const names = ['ア', 'イ', 'ウ'].filter((_, i) => flags[i])
  if (names.length === 0) throw new Error('正しいものが無い')
  return names.length === 1 ? `${names[0]}だけ` : names.join('と')
}

{ // hg-seisan-049: 7人、入館料1,250円×7＋タクシー2,450円をAが支払い → BがAに払う
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
  const total = 1250 * names.length + 2450
  const bal = balances({ A: total }, equal(names, total))
  v.num('hg-seisan-049', -bal.B)
}
{ // hg-seisan-050: リフト券19,200(A)、レンタル8,800(B)、C・D0 → Bの差し引きの受け取り
  const bal = balances({ A: 19200, B: 8800 }, equal(['A', 'B', 'C', 'D'], 19200 + 8800))
  if (!(bal.B > 0)) throw new Error('hg-seisan-050: Bが受け取る側でない')
  v.num('hg-seisan-050', bal.B)
}
{ // hg-seisan-051: 2人分8,600円をQが支払い、PはQに1,500円貸していた → PがQに払う
  const bal = balances({ P: 0, Q: 8600 }, equal(['P', 'Q'], 8600), [['P', 'Q', 1500]])
  if (!(bal.P < 0)) throw new Error('hg-seisan-051: Pが支払う側でない')
  v.num('hg-seisan-051', -bal.P)
}
{ // hg-seisan-052: ポット5,600(A・半分ずつ)、BはAから1,500借り、Aの買い物620をBが立て替え → BがAに払う
  const bal = balances({ A: 5600, B: 620 }, { A: 5600 / 2 + 620, B: 5600 / 2 }, [['A', 'B', 1500]])
  if (!(bal.B < 0)) throw new Error('hg-seisan-052: Bが支払う側でない')
  v.num('hg-seisan-052', -bal.B)
}
{ // hg-seisan-053: 13,500円を兄:弟＝2:1、弟が全額 → 兄が弟に払う
  const bal = balances({ ani: 0, otouto: 13500 }, byRatio({ ani: 2, otouto: 1 }, 13500))
  v.num('hg-seisan-053', -bal.ani)
}
{ // hg-seisan-054: 6人、主役Eは負担せず5人で均等、料理17,400＋ケーキ4,800をAが支払い → BがAに払う
  const total = 17400 + 4800
  const bal = balances({ A: total }, { ...equal(['A', 'B', 'C', 'D', 'F'], total), E: 0 })
  v.num('hg-seisan-054', -bal.B)
}
{ // hg-seisan-055: P11,700、Q3,600、R0 → 正しい精算方法
  const paid = { P: 11700, Q: 3600, R: 0 }
  const bal = balances(paid, equal(['P', 'Q', 'R'], 11700 + 3600))
  v.match('hg-seisan-055', (c) => settles(c, bal), '全員の負担が等しくなる精算')
}
{ // hg-seisan-056: 9人、23,760円、1人分の100円未満を切り上げて9人から集める → 代金より多い額
  const people = 9
  const total = 23760
  const perHead = Math.ceil(total / people / 100) * 100
  v.num('hg-seisan-056', perHead * people - total)
}
{ // hg-seisan-057: A34,500、B7,800、C4,200、D・E0、不足の人は全員Aに払う → Aが受け取る合計
  const bal = balances({ A: 34500, B: 7800, C: 4200, D: 0, E: 0 }, equal(['A', 'B', 'C', 'D', 'E'], 34500 + 7800 + 4200))
  const payers = Object.keys(bal).filter((k) => bal[k] < 0)
  if (Object.keys(bal).some((k) => k !== 'A' && bal[k] > 0)) throw new Error('hg-seisan-057: A以外に受け取る人がいる')
  v.num('hg-seisan-057', payers.reduce((s, k) => s - bal[k], 0))
}
{ // hg-seisan-058: プレー代37,500(P)、昼食4,200(Q)、R0、RはPから5,000借り → RがPに払う
  const bal = balances({ P: 37500, Q: 4200, R: 0 }, equal(['P', 'Q', 'R'], 37500 + 4200), [['P', 'R', 5000]])
  if (!(bal.P > 0 && bal.Q < 0 && bal.R < 0)) throw new Error('hg-seisan-058: 受け取るのがP1人でない')
  v.num('hg-seisan-058', -bal.R)
}
{ // hg-seisan-059: AはBから4,000、BはCから1,500、CはAから2,500、DはAから3,000、EはDから1,000借り → 最も多く払う人
  const bal = balances({}, { A: 0, B: 0, C: 0, D: 0, E: 0 },
    [['B', 'A', 4000], ['C', 'B', 1500], ['A', 'C', 2500], ['A', 'D', 3000], ['D', 'E', 1000]])
  const min = Math.min(...Object.values(bal))
  const who = Object.keys(bal).filter((k) => bal[k] === min)
  if (who.length !== 1 || !(min < 0)) throw new Error('hg-seisan-059: 最も多く払う人が1人に決まらない')
  v.text('hg-seisan-059', `${who[0]}が${fmt(-min)}円を支払う`)
}
{ // hg-seisan-060: 相乗りタクシー、駅〜P宅2,100(PQR)、P宅〜Q宅1,200(QR)、Q宅〜R宅900(R)、Rが全額 → QがRに払う
  const legs: [number, string[]][] = [[2100, ['P', 'Q', 'R']], [1200, ['Q', 'R']], [900, ['R']]]
  const total = legs.reduce((s, [a]) => s + a, 0)
  const bal = balances({ R: total }, shares(['P', 'Q', 'R'], legs))
  v.num('hg-seisan-060', -bal.Q)
}
{ // hg-seisan-061: 基本料金は精算済み。ガソリン2,800(4人均等)＋延長1,500(Cだけ)をBが支払い → Bが受け取る合計
  const burden = shares(['A', 'B', 'C', 'D'], [[2800, ['A', 'B', 'C', 'D']], [1500, ['C']]])
  const bal = balances({ B: 2800 + 1500 }, burden)
  v.num('hg-seisan-061', bal.B)
}
{ // hg-seisan-062: 1人800円で1,400円余り、650円で400円不足（人数は同じ） → 代金
  const hits: number[] = []
  for (let n = 1; n <= 500; n++) if (800 * n - 1400 === 650 * n + 400) hits.push(800 * n - 1400)
  if (hits.length !== 1) throw new Error('hg-seisan-062: 人数が一意でない')
  v.num('hg-seisan-062', hits[0])
}
{ // hg-seisan-063: A13,800、B7,200、C3,000、D0 → 正しい精算方法
  const paid = { A: 13800, B: 7200, C: 3000, D: 0 }
  const bal = balances(paid, equal(['A', 'B', 'C', 'D'], 13800 + 7200 + 3000))
  v.match('hg-seisan-063', (c) => settles(c, bal), '全員の負担が等しくなる精算')
}
{ // hg-seisan-064: A10,500、B4,000、C3,500、D0、E2,000 → ア・イ・ウのうち正しい精算
  const paid = { A: 10500, B: 4000, C: 3500, D: 0, E: 2000 }
  const bal = balances(paid, equal(['A', 'B', 'C', 'D', 'E'], 10500 + 4000 + 3500 + 0 + 2000))
  const stem = v.get('hg-seisan-064').stem
  const lines = ['ア', 'イ', 'ウ'].map((k) => {
    const line = stem.split('\n').find((l) => l.startsWith(k + '　'))
    if (!line) throw new Error(`hg-seisan-064: ${k}の文が見つからない`)
    return line
  })
  v.text('hg-seisan-064', aiuLabel(lines.map((l) => settles(l, bal))))
}
{ // hg-seisan-065: A14,400、B6,000、C・D0、CはAから4,000借りて1,500返済済み、BはDから2,000借り → Bの差し引き
  const bal = balances({ A: 14400, B: 6000, C: 0, D: 0 }, equal(['A', 'B', 'C', 'D'], 14400 + 6000),
    [['A', 'C', 4000 - 1500], ['D', 'B', 2000]])
  if (Math.abs(Object.values(bal).reduce((a, b) => a + b, 0)) > 1e-9) throw new Error('hg-seisan-065: 合計が0でない')
  v.text('hg-seisan-065', signed(bal.B))
}
{ // hg-seisan-066: チケット2,800×3(A)、昼食3,300(B・1人1,100)、Bの飲み物300をCが立て替え、CはAから4,000借り → CがAに払う
  const ticket = 2800
  const lunch = 3300 / 3
  const paid = { A: ticket * 3, B: lunch * 3, C: 300 }
  const burden = { A: ticket + lunch, B: ticket + lunch + 300, C: ticket + lunch }
  const bal = balances(paid, burden, [['A', 'C', 4000]])
  if (!(bal.A > 0 && bal.B < 0 && bal.C < 0)) throw new Error('hg-seisan-066: BとCがAに払う形にならない')
  v.num('hg-seisan-066', -bal.C)
}
{ // hg-seisan-067: P20,500、R12,500、Q0、負担はPがQの1.5倍、RはQより2,000少ない → QがPに払う
  const total = 20500 + 12500
  const hits: number[] = []
  for (let q = 100; q <= total; q += 100) if (Math.abs(1.5 * q + q + (q - 2000) - total) < 1e-9) hits.push(q)
  if (hits.length !== 1) throw new Error('hg-seisan-067: Qの負担額が一意でない')
  const q = hits[0]
  const bal = balances({ P: 20500, Q: 0, R: 12500 }, { P: 1.5 * q, Q: q, R: q - 2000 })
  if (!(bal.P > 0 && bal.R > 0 && bal.Q < 0)) throw new Error('hg-seisan-067: QがPとRに払う形にならない')
  v.num('hg-seisan-067', bal.P)
}
{ // hg-seisan-068: 屋形船32,000(A)、8人予定で7人が4,000ずつ渡し済み、2人キャンセル（1人1,000負担）、残りを6人 → Aの精算
  const fee = 32000
  const planned = 8
  const prepaid = fee / planned
  const cancelFee = 1000
  const cancel = 2
  const attend = planned - cancel
  const newShare = (fee - cancelFee * cancel) / attend
  const refund = prepaid - cancelFee
  const collect = newShare - prepaid
  // Aの手元に残る額＝Aの負担額になっているか
  const kept = prepaid * (planned - 1) - refund * cancel + collect * (attend - 1)
  if (Math.abs(fee - kept - newShare) > 1e-9) throw new Error('hg-seisan-068: Aの負担が合わない')
  v.text('hg-seisan-068', `キャンセルした${cancel}人に${fmt(refund)}円ずつ返し、参加するA以外の${attend - 1}人から${fmt(collect)}円ずつ受け取る`)
}
{ // hg-seisan-069: AはBより4,200多く支払い、C・D・E0、5人均等でAの受け取りはBの3倍 → 総額
  const hits: number[] = []
  for (let b = 100; b <= 100000; b += 100) {
    const a = b + 4200
    const bal = balances({ A: a, B: b, C: 0, D: 0, E: 0 }, equal(['A', 'B', 'C', 'D', 'E'], a + b))
    if (bal.B > 0 && Math.abs(bal.A - 3 * bal.B) < 1e-9) hits.push(a + b)
  }
  if (hits.length !== 1) throw new Error('hg-seisan-069: 総額が一意でない')
  v.num('hg-seisan-069', hits[0])
}

// 070〜072 組問: 登山（費用ごとに負担する人が違う表）
const mtNames = ['A', 'B', 'C', 'D', 'E']
const mtItems: [number, string, string[]][] = [
  [35000, 'A', mtNames],
  [6000, 'B', mtNames],
  [4500, 'C', ['A', 'B', 'C']],
  [2400, 'D', ['B', 'D', 'E']],
]
const mtPaid: Balance = Object.fromEntries(mtNames.map((k) => [k, 0]))
for (const [amount, payer] of mtItems) mtPaid[payer] += amount
const mtBurden = shares(mtNames, mtItems.map(([amount, , who]) => [amount, who] as [number, string[]]))
const mtBal = balances(mtPaid, mtBurden)
{ // hg-seisan-070: Dの負担額
  v.num('hg-seisan-070', mtBurden.D)
}
{ // hg-seisan-071: 不足の人がそれぞれAに払う → CがAに払う
  if (mtNames.some((k) => k !== 'A' && mtBal[k] > 0)) throw new Error('hg-seisan-071: A以外に受け取る人がいる')
  v.num('hg-seisan-071', -mtBal.C)
}
{ // hg-seisan-072: 精算後、飲み物はBとEの2人で負担し直し、BとEがDに払う → EがDに払う
  const after = shares(mtNames, mtItems.map(([amount, payer, who]) => [amount, payer === 'D' ? ['B', 'E'] : who] as [number, string[]]))
  const diff = Object.fromEntries(mtNames.map((k) => [k, after[k] - mtBurden[k]]))
  if (!(diff.D < 0 && diff.B > 0 && diff.E > 0) || mtNames.some((k) => !['B', 'D', 'E'].includes(k) && diff[k] !== 0)) {
    throw new Error('hg-seisan-072: BとEがDに払う形にならない')
  }
  v.num('hg-seisan-072', diff.E)
}

// ---- 073〜120（3倍化の追加） ----

/** 受け取る側（差し引きが＋）の人を「Aだけ」「AとC」「A、C、E」の形にする */
function receiversLabel(bal: Balance): string {
  const who = Object.keys(bal).filter((k) => bal[k] > 1e-9).sort()
  if (who.length === 0) throw new Error('受け取る人がいない')
  return who.length === 1 ? `${who[0]}だけ` : who.length === 2 ? who.join('と') : who.join('、')
}
/** 設問文から「ア　…」「イ　…」「ウ　…」の行を取り出す */
function aiuLines(id: string): string[] {
  const stem = v.get(id).stem
  return ['ア', 'イ', 'ウ'].map((k) => {
    const line = stem.split('\n').find((l) => l.startsWith(k + '　'))
    if (!line) throw new Error(`${id}: ${k}の文が見つからない`)
    return line
  })
}
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const transfersIn = (c: string) => (c.match(/円/g) ?? []).length

{ // hg-seisan-073: 7人、宿泊代は内金14,000＋当日42,000（どちらもA） → BがAに払う
  const deposit = 14000
  const rest = 42000
  const total = 56000
  if (deposit + rest !== total) throw new Error('hg-seisan-073: 内金と残りの合計が宿泊代と合わない')
  const bal = balances({ A: deposit + rest }, equal(['A', 'B', 'C', 'D', 'E', 'F', 'G'], total))
  v.num('hg-seisan-073', -bal.B)
}
{ // hg-seisan-074: 入園料3,200(P)、昼食2,200＋バス600(Q) → 正しい精算
  const paid = { P: 3200, Q: 2200 + 600 }
  const bal = balances(paid, equal(['P', 'Q'], 3200 + 2200 + 600))
  v.match('hg-seisan-074', (c) => settles(c, bal), '2人の負担が等しくなる精算')
}
{ // hg-seisan-075: AはBに3,500、BはCに3,500、CはAに1,200の借り → 受け渡し1回の精算
  const bal = balances({}, { A: 0, B: 0, C: 0 }, [['B', 'A', 3500], ['C', 'B', 3500], ['A', 'C', 1200]])
  v.match('hg-seisan-075', (c) => transfersIn(c) === 1 && settles(c, bal), '1回の受け渡しで精算が完了する')
}
{ // hg-seisan-076: 1人1泊同額、A3泊・B2泊・C2泊、49,000円をAが支払い → BがAに払う
  const bal = balances({ A: 49000 }, byRatio({ A: 3, B: 2, C: 2 }, 49000))
  v.num('hg-seisan-076', -bal.B)
}
{ // hg-seisan-077: A30,000、B12,400、C2,800、D0。CはAに、DはAとBに払う（C→Bなし） → DがAに払う
  const bal = balances({ A: 30000, B: 12400, C: 2800, D: 0 }, equal(['A', 'B', 'C', 'D'], 30000 + 12400 + 2800))
  if (!(bal.A > 0 && bal.B > 0 && bal.C < 0 && bal.D < 0)) throw new Error('hg-seisan-077: 受け取る人がA・Bの2人でない')
  const dToB = bal.B // Bに払えるのはDだけ
  const dToA = -bal.D - dToB
  if (Math.abs(-bal.C + dToA - bal.A) > 1e-9) throw new Error('hg-seisan-077: Aの受け取りが合わない')
  v.num('hg-seisan-077', dToA)
}
{ // hg-seisan-078: 5,700円をPが支払い、QはRから1,500借り → Rの差し引き
  const bal = balances({ P: 5700, Q: 0, R: 0 }, equal(['P', 'Q', 'R'], 5700), [['R', 'Q', 1500]])
  v.text('hg-seisan-078', signed(bal.R))
}
{ // hg-seisan-079: 利用料＋飲み物で9,350円をAが支払い、飲み物は各自 → BがAに払う
  const drinks: Balance = { A: 500, B: 450, C: 600, D: 450, E: 350 }
  const room = 9350 - sum(Object.values(drinks))
  const names = Object.keys(drinks)
  const burden = Object.fromEntries(names.map((k) => [k, room / names.length + drinks[k]]))
  const bal = balances({ A: 9350 }, burden)
  v.num('hg-seisan-079', -bal.B)
}
{ // hg-seisan-080: 5人分15,000(A)、B〜Eは3,000ずつ支払い済み、追加2,400(A)、6人で割り直し → FがAに払う
  const total = 15000 + 2400
  const share = total / 6
  const prepaid = 15000 / 5
  // Aの最終負担＝支払い−受け取り＋返金 が1人分になっているか
  const aBurden = total - prepaid * 4 - share + (prepaid - share) * 4
  if (Math.abs(aBurden - share) > 1e-9 || !(prepaid > share)) throw new Error('hg-seisan-080: 精算が合わない')
  v.num('hg-seisan-080', share)
}
{ // hg-seisan-081: 8人、Aが全額。Aが受け取る合計はAの負担より25,200多い → 総額
  const hits: number[] = []
  for (let s = 1; s <= 100000; s++) if (7 * s - s === 25200) hits.push(8 * s)
  if (hits.length !== 1) throw new Error('hg-seisan-081: 総額が一意でない')
  v.num('hg-seisan-081', hits[0])
}
{ // hg-seisan-082: P＝1.2Q、Q＝1.25R、P20,000・R25,000支払い → QがRに払う
  const ratio = { P: 1.2 * 1.25, Q: 1.25, R: 1 }
  const bal = balances({ P: 20000, Q: 0, R: 25000 }, byRatio(ratio, 45000))
  if (!(bal.P > 0 && bal.R > 0 && bal.Q < 0)) throw new Error('hg-seisan-082: QがPとRに払う形にならない')
  v.num('hg-seisan-082', bal.R)
}
{ // hg-seisan-083: A24,000、B10,000、C6,000、D0、BはDから3,000借り → ア・イ・ウのうち正しい精算
  const bal = balances({ A: 24000, B: 10000, C: 6000, D: 0 }, equal(['A', 'B', 'C', 'D'], 40000), [['D', 'B', 3000]])
  v.text('hg-seisan-083', aiuLabel(aiuLines('hg-seisan-083').map((l) => settles(l, bal))))
}
{ // hg-seisan-084: 5人、A25,000・B9,000・C6,500・D4,500・E0、AはEから6,000、BはCから3,000借り → 受け取る側
  const bal = balances({ A: 25000, B: 9000, C: 6500, D: 4500, E: 0 }, equal(['A', 'B', 'C', 'D', 'E'], 45000),
    [['E', 'A', 6000], ['C', 'B', 3000]])
  v.text('hg-seisan-084', receiversLabel(bal))
}
{ // hg-seisan-085: 6人、15,600円をDが支払い、Eが5,000円札を渡す → おつり
  const share = 15600 / 6
  v.num('hg-seisan-085', 5000 - share)
}
{ // hg-seisan-086: 7人、Aが全額。未払いのF・Gの2人分が9,800円 → 総額
  const share = 9800 / 2
  v.num('hg-seisan-086', share * 7)
}
{ // hg-seisan-087: 21,000円を5人が4,200円ずつ → 7人で割り直し、F・Gの払う額を5人に均等に返す
  const total = 21000
  if (total / 5 !== 4200) throw new Error('hg-seisan-087: はじめの1人分が4,200円でない')
  const newShare = total / 7
  const refund = (newShare * 2) / 5
  if (Math.abs(4200 - refund - newShare) > 1e-9) throw new Error('hg-seisan-087: 返したあとの負担がそろわない')
  v.num('hg-seisan-087', refund)
}

// 088〜090 組問: ボランティア（参加日数に応じて負担する表）
const volDays: Balance = { A: 5, B: 5, C: 4, D: 3, E: 3 }
const volPaid: Balance = { A: 44000, B: 13500, C: 11000, D: 7500, E: 0 }
const volTotal = sum(Object.values(volPaid))
const volPerDay = volTotal / sum(Object.values(volDays))
const volBal = balances(volPaid, byRatio(volDays, volTotal))
{ // hg-seisan-088: 1人1日あたりの負担額
  v.num('hg-seisan-088', volPerDay)
}
{ // hg-seisan-089: 不足の人がそれぞれAに払う → DがAに払う
  if (Object.keys(volBal).some((k) => k !== 'A' && volBal[k] > 0)) throw new Error('hg-seisan-089: A以外に受け取る人がいる')
  v.num('hg-seisan-089', -volBal.D)
}
{ // hg-seisan-090: 精算後、Eの日数が2日とわかり、1日あたりを計算し直す → CがEに払う差額
  const fixed = { ...volDays, E: 2 }
  const before = byRatio(volDays, volTotal)
  const after = byRatio(fixed, volTotal)
  const diff = Object.fromEntries(Object.keys(fixed).map((k) => [k, after[k] - before[k]]))
  if (!(diff.E < 0) || ['A', 'B', 'C', 'D'].some((k) => !(diff[k] > 0))) throw new Error('hg-seisan-090: A〜DがEに払う形にならない')
  v.num('hg-seisan-090', diff.C)
}
{ // hg-seisan-091: 6人、A36,000・B9,600・C4,200・D2,400・E,F0 → 受け取る側
  const bal = balances({ A: 36000, B: 9600, C: 4200, D: 2400, E: 0, F: 0 }, equal(['A', 'B', 'C', 'D', 'E', 'F'], 36000 + 9600 + 4200 + 2400))
  v.text('hg-seisan-091', receiversLabel(bal))
}
{ // hg-seisan-092: 祝いの品12,000(A・4人均等)、Cの参加費6,500をBが立て替え、DはAから2,000借り → Bの差し引き
  const bal = balances({ A: 12000, B: 6500 }, { ...equal(['A', 'B', 'C', 'D'], 12000), C: 12000 / 4 + 6500 }, [['A', 'D', 2000]])
  if (Math.abs(sum(Object.values(bal))) > 1e-9) throw new Error('hg-seisan-092: 合計が0でない')
  v.text('hg-seisan-092', signed(bal.B))
}
{ // hg-seisan-093: 先輩2人・後輩5人、先輩は後輩より1,200多い、24,800円をAが支払い → 後輩CがAに払う
  const hits: number[] = []
  for (let x = 1; x <= 24800; x++) if (5 * x + 2 * (x + 1200) === 24800) hits.push(x)
  if (hits.length !== 1) throw new Error('hg-seisan-093: 後輩の負担額が一意でない')
  v.num('hg-seisan-093', hits[0])
}
{ // hg-seisan-094: 2人部屋18,000(A,B)、3人部屋24,000(C,D,E)はA、夕食15,000(5人)はD → Dの差し引き
  const names = ['A', 'B', 'C', 'D', 'E']
  const burden = shares(names, [[18000, ['A', 'B']], [24000, ['C', 'D', 'E']], [15000, names]])
  const bal = balances({ A: 18000 + 24000, D: 15000 }, burden)
  v.text('hg-seisan-094', signed(bal.D))
}
{ // hg-seisan-095: 宿泊40,000(A・A〜E)、夕食9,000(B・A〜E)、観覧席8,000(F・C〜F)、昼食7,800(D・6人) → Fの差し引き
  const names = ['A', 'B', 'C', 'D', 'E', 'F']
  const items: [number, string, string[]][] = [
    [40000, 'A', ['A', 'B', 'C', 'D', 'E']],
    [9000, 'B', ['A', 'B', 'C', 'D', 'E']],
    [8000, 'F', ['C', 'D', 'E', 'F']],
    [7800, 'D', names],
  ]
  const paid: Balance = {}
  for (const [amount, payer] of items) paid[payer] = (paid[payer] ?? 0) + amount
  const bal = balances(paid, shares(names, items.map(([amount, , who]) => [amount, who] as [number, string[]])))
  v.text('hg-seisan-095', signed(bal.F))
}
{ // hg-seisan-096: 漫画5,000(A・5人均等)、AはBから3,000、Cの映画1,800をB、DはCから2,500、Eの本2,200をA、Dのタクシー1,400をE → 受け取る側
  const names = ['A', 'B', 'C', 'D', 'E']
  const burden = { ...equal(names, 5000) }
  burden.C += 1800
  burden.E += 2200
  burden.D += 1400
  const bal = balances({ A: 5000 + 2200, B: 1800, E: 1400 }, burden, [['B', 'A', 3000], ['C', 'D', 2500]])
  if (Math.abs(sum(Object.values(bal))) > 1e-9) throw new Error('hg-seisan-096: 合計が0でない')
  v.text('hg-seisan-096', receiversLabel(bal))
}
{ // hg-seisan-097: A家3人・B家2人・C家5人、36,000円をA家が支払い、1人あたり均等 → C家がA家に払う
  const bal = balances({ A: 36000 }, byRatio({ A: 3, B: 2, C: 5 }, 36000))
  v.num('hg-seisan-097', -bal.C)
}
{ // hg-seisan-098: BはAから5,000借り、2,000返し、Bのチケット1,800をAが立て替え → 精算方法
  const bal = balances({}, { A: 0, B: 0 }, [['A', 'B', 5000], ['B', 'A', 2000], ['A', 'B', 1800]])
  v.match('hg-seisan-098', (c) => settles(c, bal), '差し引きで精算が完了する')
}
{ // hg-seisan-099: P4,500、Q3,000、R0 → 正しい精算方法
  const bal = balances({ P: 4500, Q: 3000, R: 0 }, equal(['P', 'Q', 'R'], 7500))
  v.match('hg-seisan-099', (c) => settles(c, bal), '全員の負担が等しくなる精算')
}
{ // hg-seisan-100: 1人2,000円ずつ集めて2,800円余り、全員に400円ずつ返す → 代金
  const surplus = 2800
  const back = 400
  const people = surplus / back
  if (!Number.isInteger(people)) throw new Error('hg-seisan-100: 人数が整数にならない')
  const price = 2000 * people - surplus
  if (price !== (2000 - back) * people) throw new Error('hg-seisan-100: 1人の実際の負担×人数と合わない')
  v.num('hg-seisan-100', price)
}
{ // hg-seisan-101: コース4,500円×8人、料理代の10%のサービス料、クーポン2,000円引き → BがAに払う
  const food = 4500 * 8
  const paid = food + food / 10 - 2000
  const bal = balances({ A: paid }, equal(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], paid))
  v.num('hg-seisan-101', -bal.B)
}
{ // hg-seisan-102: 宿泊48,000をA・Bが半分ずつ、追加料理6,400(C)、タクシー3,200(A)、D0 → Bが受け取る
  const bal = balances({ A: 48000 / 2 + 3200, B: 48000 / 2, C: 6400, D: 0 }, equal(['A', 'B', 'C', 'D'], 48000 + 6400 + 3200))
  if (!(bal.B > 0)) throw new Error('hg-seisan-102: Bが受け取る側でない')
  v.num('hg-seisan-102', bal.B)
}
{ // hg-seisan-103: A36,000、B8,000、C10,000、D0。Dはお土産用にBから3,000借りた（費用に入れない） → Dの支払い
  const bal = balances({ A: 36000, B: 8000, C: 10000, D: 0 }, equal(['A', 'B', 'C', 'D'], 36000 + 8000 + 10000), [['B', 'D', 3000]])
  if (!(bal.D < 0)) throw new Error('hg-seisan-103: Dが支払う側でない')
  v.num('hg-seisan-103', -bal.D)
}
{ // hg-seisan-104: 16,800円を4人で均等に精算済み → Dはほかの1人の半分に変更、A〜CがDに差額 → BがDに払う
  const hits: number[] = []
  for (let x = 1; x <= 16800; x++) if (3 * x + x / 2 === 16800) hits.push(x)
  if (hits.length !== 1) throw new Error('hg-seisan-104: 負担額が一意でない')
  const before = 16800 / 4
  const diffB = hits[0] - before
  if (!(diffB > 0) || Math.abs(3 * diffB - (before - hits[0] / 2)) > 1e-9) throw new Error('hg-seisan-104: 差額が合わない')
  v.num('hg-seisan-104', diffB)
}
{ // hg-seisan-105: C・D・EがそれぞれAに2,800、Bに1,000払って精算完了 → Aが払ったツアー代金
  const share = 2800 + 1000
  const aPaid = share + 2800 * 3
  const bPaid = share + 1000 * 3
  if ((aPaid + bPaid) / 5 !== share) throw new Error('hg-seisan-105: 1人分が合わない')
  v.num('hg-seisan-105', aPaid)
}
{ // hg-seisan-106: X家（大人2・子2）、Y家（大人2・子1・幼児1）、子は大人の6割・幼児0、利用料24,000(X)・食材費10,800(Y) → Y家がX家に払う
  const hits: number[] = []
  for (let a = 1; a <= 34800; a++) if (40 * a + 3 * 6 * a === 348000) hits.push(a) // 4a＋3×0.6a＝34,800 を10倍
  if (hits.length !== 1) throw new Error('hg-seisan-106: 大人1人分が一意でない')
  const a = hits[0]
  const child = (a * 6) / 10
  const bal = balances({ X: 24000, Y: 10800 }, { X: 2 * a + 2 * child, Y: 2 * a + child + 0 })
  if (!(bal.Y < 0)) throw new Error('hg-seisan-106: Y家が支払う側でない')
  v.num('hg-seisan-106', -bal.Y)
}
{ // hg-seisan-107: コート14,000(A)、7人予定でB〜Gが1人分ずつ渡し済み、当日Gが欠席しH・Iが参加、シャトル2,800(B)、参加した8人で割り直し → Bの差し引き
  const planned = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
  const court = 14000
  const shuttle = 2800
  const prepaid = court / planned.length
  const joined = [...planned.filter((k) => k !== 'G'), 'H', 'I']
  if (joined.length !== 8) throw new Error('hg-seisan-107: 当日の人数が8人でない')
  const burden: Balance = { ...equal(joined, court + shuttle), G: 0 } // 来られなかったGは負担しない
  const bal = balances({ A: court, B: shuttle }, burden,
    planned.filter((k) => k !== 'A').map((k) => [k, 'A', prepaid] as [string, string, number])) // B〜GがAに渡した1人分
  if (Math.abs(sum(Object.values(bal))) > 1e-9) throw new Error('hg-seisan-107: 合計が0でない')
  if (!(bal.G > 0)) throw new Error('hg-seisan-107: Gに返す形にならない')
  v.text('hg-seisan-107', signed(bal.B))
}
{ // hg-seisan-108: P5,000・Q1,000受け取り、R2,500・S3,500支払い、P＝2R → Qが払った費用
  const hits: number[] = []
  for (let s = 3500; s <= 100000; s++) {
    const paid = { P: s + 5000, Q: s + 1000, R: s - 2500, S: s - 3500 }
    if (paid.P === 2 * paid.R && sum(Object.values(paid)) / 4 === s) hits.push(paid.Q)
  }
  if (hits.length !== 1) throw new Error('hg-seisan-108: Qの支払いが一意でない')
  v.num('hg-seisan-108', hits[0])
}
{ // hg-seisan-109: 9人、団体料金1,200円×9＋ガイド3,600円をAが支払い → BがAに払う
  const total = 1200 * 9 + 3600
  const bal = balances({ A: total }, equal(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'], total))
  v.num('hg-seisan-109', -bal.B)
}
{ // hg-seisan-110: フェリー10,800(P)、レンタサイクル2,700(Q)、R0。QとRがPに払う → Pが受け取る合計
  const bal = balances({ P: 10800, Q: 2700, R: 0 }, equal(['P', 'Q', 'R'], 10800 + 2700))
  if (!(bal.Q < 0 && bal.R < 0)) throw new Error('hg-seisan-110: QとRが払う側でない')
  v.num('hg-seisan-110', -bal.Q - bal.R)
}
{ // hg-seisan-111: 高速・ガソリン6,000(A・A以外の3人)、昼食8,400(B・4人) → Cが払う合計
  const names = ['A', 'B', 'C', 'D']
  const bal = balances({ A: 6000, B: 8400 }, shares(names, [[6000, ['B', 'C', 'D']], [8400, names]]))
  if (!(bal.A > 0 && bal.B > 0 && bal.C < 0 && bal.D < 0)) throw new Error('hg-seisan-111: CとDがAとBに払う形にならない')
  v.num('hg-seisan-111', -bal.C)
}
{ // hg-seisan-112: 25,200円を6人で精算済み、のちに1,800円返金 → AがB〜Fの1人に返す額
  const before = 25200 / 6
  const after = (25200 - 1800) / 6
  v.num('hg-seisan-112', before - after)
}
{ // hg-seisan-113: 持ち帰るもちの量 A家4kg・B家3kg・C家5kgに比例、A家19,200・C家4,800 → C家がA家に払う
  const bal = balances({ A: 19200, B: 0, C: 4800 }, byRatio({ A: 4, B: 3, C: 5 }, 19200 + 4800))
  if (!(bal.A > 0 && bal.B < 0 && bal.C < 0)) throw new Error('hg-seisan-113: B家とC家がA家に払う形にならない')
  v.num('hg-seisan-113', -bal.C)
}
{ // hg-seisan-114: BはAから5,000借り、CがBの代わりに2,000をAに返し、Cの昼食1,200をAが立て替え → Cの差し引き
  const bal = balances({}, { A: 0, B: 0, C: 0 }, [['A', 'B', 5000], ['C', 'A', 2000], ['A', 'C', 1200]])
  // CがBの代わりにAへ渡した2,000円は「CがAに渡したお金」として数える（BのAへの借りはそのまま5,000円）。
  // 差し引きでは、BのAへの借りのうち2,000円がCへの借りに変わったのと同じになる
  if (bal.B !== -5000) throw new Error('hg-seisan-114: Bの差し引きが借りた額と合わない')
  v.text('hg-seisan-114', signed(bal.C))
}
{ // hg-seisan-115: A21,000、B7,000、C2,000、D・E0 → 正しい精算方法
  const bal = balances({ A: 21000, B: 7000, C: 2000, D: 0, E: 0 }, equal(['A', 'B', 'C', 'D', 'E'], 30000))
  v.match('hg-seisan-115', (c) => settles(c, bal), '全員の負担が等しくなる精算')
}

// 116〜117 組問: 下宿の3人の立て替え・貸し借りの記録
const ldNames = ['A', 'B', 'C']
/** 記録の行：[金額, 払った人, だれの分か（人の配列）]。貸し借りは [金額, 貸した人, [借りた人]] で同じ形になる */
const ldRows: [number, string, string[]][] = [
  [1800, 'A', ldNames],
  [1900, 'B', ['C']],
  [3600, 'C', ldNames],
  [1500, 'A', ['B']],
  [2000, 'B', ['A']],
]
function ledgerBalance(rows: [number, string, string[]][]): Balance {
  const paid: Balance = {}
  for (const [amount, payer] of rows) paid[payer] = (paid[payer] ?? 0) + amount
  return balances(paid, shares(ldNames, rows.map(([amount, , who]) => [amount, who] as [number, string[]])))
}
{ // hg-seisan-116: 4月の記録をまとめる → Bの差し引き
  v.text('hg-seisan-116', signed(ledgerBalance(ldRows).B))
}
{ // hg-seisan-117: 5月1日にCが3人分4,500円（3人で均等）を追加 → 正しい精算方法
  const bal = ledgerBalance([...ldRows, [4500, 'C', ldNames]])
  v.match('hg-seisan-117', (c) => settles(c, bal), '4月分と5月分をあわせた精算')
}
{ // hg-seisan-118: A18,000、B7,800、C3,000、D0、CはBからx円借り。Cの支払い＝Bの受け取り×3 → x
  const hits: number[] = []
  for (let x = 1; x <= 28800; x++) {
    const bal = balances({ A: 18000, B: 7800, C: 3000, D: 0 }, equal(['A', 'B', 'C', 'D'], 28800), [['B', 'C', x]])
    if (bal.B > 0 && bal.C < 0 && -bal.C === 3 * bal.B) hits.push(x)
  }
  if (hits.length !== 1) throw new Error('hg-seisan-118: 借りていた額が一意でない')
  v.num('hg-seisan-118', hits[0])
}
{ // hg-seisan-119: Aのレシート7,560（うちBの洗剤480・Aのパン360）、飲み物2,480(C)、たこ焼き器1,200(D) → BがAに払う
  const party = 7560 - 480 - 360 + 2480 + 1200
  const burden = equal(['A', 'B', 'C', 'D'], party)
  burden.B += 480
  burden.A += 360
  const bal = balances({ A: 7560, B: 0, C: 2480, D: 1200 }, burden)
  if (Object.keys(bal).some((k) => k !== 'A' && bal[k] > 0)) throw new Error('hg-seisan-119: A以外に受け取る人がいる')
  v.num('hg-seisan-119', -bal.B)
}
{ // hg-seisan-120: 社会人P・Qは学生R・Sの1.5倍、P36,000・R9,000・S5,000・Q0 → 正しい精算方法
  const bal = balances({ P: 36000, Q: 0, R: 9000, S: 5000 }, byRatio({ P: 1.5, Q: 1.5, R: 1, S: 1 }, 50000))
  v.match('hg-seisan-120', (c) => settles(c, bal), '負担の比どおりになる精算')
}

// ---- 121〜168（3倍化の追加・第4回） ----

/** 差し引きの数から「XがYにN円支払う」の文言を作る（2人の間のやりとり。x は X から見た差し引き） */
const between = (x: string, y: string, bx: number) => (bx < 0 ? `${x}が${y}に${fmt(-bx)}円支払う` : `${y}が${x}に${fmt(bx)}円支払う`)

{ // hg-seisan-121: 室料7,800＋フリードリンク450円×6人分をBが支払い、6人で均等 → AがBに払う
  const names = ['A', 'B', 'C', 'D', 'E', 'F']
  const total = 7800 + 450 * names.length
  const bal = balances({ B: total }, equal(names, total))
  v.num('hg-seisan-121', -bal.A)
}
{ // hg-seisan-122: 入場料7,200(A)、食堂8,400(B)、C・D0 → Aが受け取る合計
  const bal = balances({ A: 7200, B: 8400, C: 0, D: 0 }, equal(['A', 'B', 'C', 'D'], 7200 + 8400))
  if (!(bal.A > 0 && bal.B > 0 && bal.C < 0 && bal.D < 0)) throw new Error('hg-seisan-122: AとBが受け取り、CとDが払う形にならない')
  v.num('hg-seisan-122', bal.A)
}
{ // hg-seisan-123: 6,900(Q・3人で均等)、PはQに2,000貸していた → PとQのやりとり
  const bal = balances({ P: 0, Q: 6900, R: 0 }, equal(['P', 'Q', 'R'], 6900), [['P', 'Q', 2000]])
  if (!(bal.Q > 0 && bal.P < 0 && bal.R < 0)) throw new Error('hg-seisan-123: 受け取るのがQだけでない')
  v.text('hg-seisan-123', between('P', 'Q', bal.P))
}
{ // hg-seisan-124: AがBの前売り券1,600を立て替え、BがAの昼食1,250を立て替え、AはBから800借りた
  const bal = balances({}, { A: 0, B: 0 }, [['A', 'B', 1600], ['B', 'A', 1250], ['B', 'A', 800]])
  v.text('hg-seisan-124', between('A', 'B', bal.A))
}
{ // hg-seisan-125: インク代6,300(P)、印刷枚数 P160・Q200 に比例 → QがPに払う
  const bal = balances({ P: 6300, Q: 0 }, byRatio({ P: 160, Q: 200 }, 6300))
  v.num('hg-seisan-125', -bal.Q)
}
{ // hg-seisan-126: 宿泊40,000(A・5人)、ダイビング27,000(B・B,C,Dの3人) → Bの差し引き
  const names = ['A', 'B', 'C', 'D', 'E']
  const bal = balances({ A: 40000, B: 27000 }, shares(names, [[40000, names], [27000, ['B', 'C', 'D']]]))
  v.text('hg-seisan-126', signed(bal.B))
}
{ // hg-seisan-127: 利用料36,000(A)を4人で精算済み、E・Fが加わり追加料金3,000×2をEが支払い → 6人で均等にし直したEの差し引き
  const fee = 36000
  const extra = 3000 * 2
  const first = fee / 4 // B、C、DがAに渡した1人分
  const names = ['A', 'B', 'C', 'D', 'E', 'F']
  const paid = { A: fee - first * 3, B: first, C: first, D: first, E: extra, F: 0 }
  const bal = balances(paid, equal(names, fee + extra))
  v.text('hg-seisan-127', signed(bal.E))
}
{ // hg-seisan-128: 入館料3,600(Q・3人)、昼食代x(P・PとQの2人)。精算でRがQに1,200、QがPに900で終わった → x（総当たり）
  const names = ['P', 'Q', 'R']
  const hits: number[] = []
  for (let lunch = 100; lunch <= 30000; lunch += 100) {
    const bal = balances({ P: lunch, Q: 3600, R: 0 }, shares(names, [[3600, names], [lunch, ['P', 'Q']]]))
    if (settles('RがQに1,200円、QがPに900円', bal)) hits.push(lunch)
  }
  if (hits.length !== 1) throw new Error('hg-seisan-128: 昼食代が一意に決まらない')
  v.num('hg-seisan-128', hits[0])
}
{ // hg-seisan-129: A12,800、B5,600、C2,000、D0 → 正しい精算方法
  const bal = balances({ A: 12800, B: 5600, C: 2000, D: 0 }, equal(['A', 'B', 'C', 'D'], 12800 + 5600 + 2000))
  v.match('hg-seisan-129', (c) => settles(c, bal), '全員の負担が等しくなる精算')
}

// 130〜132 組問: 果物の共同注文（品物の代金は各自、送料2,400円は4人で均等。Aがまとめて支払い）
const frNames = ['A', 'B', 'C', 'D']
const frPrice: Balance = { A: 3200, B: 2800, C: 3200, D: 4500 } // 1箱の値段
const frBoxes: Balance = { A: 1, B: 2, C: 2, D: 1 }
const frShip = 2400
const frItem = (k: string) => frPrice[k] * frBoxes[k]
const frItemsTotal = sum(frNames.map(frItem))
{ // hg-seisan-130: CがAに払う
  const burden: Balance = Object.fromEntries(frNames.map((k) => [k, frItem(k) + frShip / frNames.length]))
  const bal = balances({ A: frItemsTotal + frShip }, burden)
  v.num('hg-seisan-130', -bal.C)
}
{ // hg-seisan-131: 品物の代金だけ10%引き（各人の代金に同じ割合）→ BがAに払う
  const off = (x: number) => (x * 9) / 10
  const burden: Balance = Object.fromEntries(frNames.map((k) => [k, off(frItem(k)) + frShip / frNames.length]))
  const bal = balances({ A: off(frItemsTotal) + frShip }, burden)
  v.num('hg-seisan-131', -bal.B)
}
{ // hg-seisan-132: Dの代金から900円返金（Aが受け取る）、送料は箱の数に比例 → Aが受け取る合計
  const refund = 900
  const perBox = frShip / sum(frNames.map((k) => frBoxes[k]))
  const burden: Balance = Object.fromEntries(frNames.map((k) => [k, frItem(k) - (k === 'D' ? refund : 0) + perBox * frBoxes[k]]))
  const bal = balances({ A: frItemsTotal + frShip - refund }, burden)
  if (frNames.some((k) => k !== 'A' && bal[k] >= 0)) throw new Error('hg-seisan-132: A以外に受け取る人がいる')
  v.num('hg-seisan-132', bal.A)
}

{ // hg-seisan-133: 体験料5,400×4＋写真代1,200をCが支払い → DがCに払う
  const names = ['A', 'B', 'C', 'D']
  const total = 5400 * names.length + 1200
  const bal = balances({ C: total }, equal(names, total))
  v.num('hg-seisan-133', -bal.D)
}
{ // hg-seisan-134: A16,500、B4,500、C3,000、D・E0 → Bの差し引き
  const paid = { A: 16500, B: 4500, C: 3000, D: 0, E: 0 }
  const bal = balances(paid, equal(Object.keys(paid), sum(Object.values(paid))))
  v.text('hg-seisan-134', signed(bal.B))
}
{ // hg-seisan-135: A48,000、B8,000、C・D0。BはAに3,000、DはCに2,000の借り → Bの差し引き
  const bal = balances({ A: 48000, B: 8000, C: 0, D: 0 }, equal(['A', 'B', 'C', 'D'], 56000), [['A', 'B', 3000], ['C', 'D', 2000]])
  v.text('hg-seisan-135', signed(bal.B))
}
{ // hg-seisan-136: Aがコーヒーメーカー15,000（3人で均等）、BがAに3,000渡した、CがBに4,000貸し、BがCのチケット6,500立て替え → Cの差し引き
  const bal = balances({ A: 15000 }, equal(['A', 'B', 'C'], 15000), [['B', 'A', 3000], ['C', 'B', 4000], ['B', 'C', 6500]])
  v.text('hg-seisan-136', signed(bal.C))
}
{ // hg-seisan-137: 乗っていた時間 P5・Q3・R2 に比例。レンタカー9,000(P)、ガソリン3,000(Q) → QがPに払う
  const bal = balances({ P: 9000, Q: 3000, R: 0 }, byRatio({ P: 5, Q: 3, R: 2 }, 9000 + 3000))
  if (!(bal.P > 0 && bal.Q < 0 && bal.R < 0)) throw new Error('hg-seisan-137: 受け取るのがPだけでない')
  v.num('hg-seisan-137', -bal.Q)
}
{ // hg-seisan-138: 宿泊54,000(A・6人)、釣り体験は12,400(C)からC個人の釣り具1,200を除く(B〜E)、タクシー4,800(F・A,B,F) → Cの差し引き
  const names = ['A', 'B', 'C', 'D', 'E', 'F']
  const fishingPaid = 12400
  const gear = 1200
  const burden = shares(names, [[54000, names], [fishingPaid - gear, ['B', 'C', 'D', 'E']], [4800, ['A', 'B', 'F']], [gear, ['C']]])
  const bal = balances({ A: 54000, C: fishingPaid, F: 4800 }, burden)
  v.text('hg-seisan-138', signed(bal.C))
}
{ // hg-seisan-139: 21,000を5人で精算済み、のちにEの分を残り4人で負担し直す → 1人が出す額
  const total = 21000
  const before = total / 5
  const after = total / 4
  if (after * 4 !== total) throw new Error('hg-seisan-139: 4人の負担の合計が代金と合わない')
  v.num('hg-seisan-139', after - before)
}
{ // hg-seisan-140: ボート18,000(P)をある比で負担、Q（支払い0）がPに7,200を払って精算 → 負担の比 P:Q（既約の比を総当たり）
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  const hits: string[] = []
  for (let p = 1; p <= 20; p++) {
    for (let q = 1; q <= 20; q++) {
      if (gcd(p, q) !== 1) continue
      const bal = balances({ P: 18000, Q: 0 }, byRatio({ P: p, Q: q }, 18000))
      if (settles('QがPに7,200円', bal)) hits.push(`${p}:${q}`)
    }
  }
  if (hits.length !== 1) throw new Error('hg-seisan-140: 負担の比が一意に決まらない')
  v.text('hg-seisan-140', hits[0])
}
{ // hg-seisan-141: A9,600、B3,200、C・D0 → 正しい精算方法（Bはちょうど1人分）
  const bal = balances({ A: 9600, B: 3200, C: 0, D: 0 }, equal(['A', 'B', 'C', 'D'], 9600 + 3200))
  if (bal.B !== 0) throw new Error('hg-seisan-141: Bの差し引きが0でない')
  v.match('hg-seisan-141', (c) => settles(c, bal), '全員の負担が等しくなる精算')
}
{ // hg-seisan-142: 宿泊28,000(A)、自転車8,000(B)、昼食6,000(C・Bから借りたお金で)、D0 → Cの差し引き
  const bal = balances({ A: 28000, B: 8000, C: 6000, D: 0 }, equal(['A', 'B', 'C', 'D'], 28000 + 8000 + 6000), [['B', 'C', 6000]])
  v.text('hg-seisan-142', signed(bal.C))
}
{ // hg-seisan-143: A18,000、B12,500、C3,900、D1,600、E・F0。支払う人はそれぞれ受け取る人の1人だけに払う → Bに払う組（総当たり）
  const paid = { A: 18000, B: 12500, C: 3900, D: 1600, E: 0, F: 0 }
  const bal = balances(paid, equal(Object.keys(paid), sum(Object.values(paid))))
  const recv = Object.keys(bal).filter((k) => bal[k] > 0)
  const payers = Object.keys(bal).filter((k) => bal[k] < 0)
  if (recv.join() !== 'A,B') throw new Error('hg-seisan-143: 受け取るのがAとBでない')
  const hits: string[] = []
  for (const to of product(payers.map(() => recv))) {
    const got: Balance = { A: 0, B: 0 }
    payers.forEach((p, i) => { got[to[i]] += -bal[p] })
    if (recv.every((r) => got[r] === bal[r])) {
      const toB = payers.filter((_, i) => to[i] === 'B')
      hits.push(toB.length === 1 ? `${toB[0]}だけ` : toB.join('と'))
    }
  }
  if (hits.length !== 1) throw new Error(`hg-seisan-143: 分け方が一意でない（${hits.join(' / ')}）`)
  v.text('hg-seisan-143', hits[0])
}
{ // hg-seisan-144: 代金22,500（食事券2,500＋現金20,000、どちらもAのお金）を5人で均等 → BがAに払う
  const coupon = 2500
  const cash = 20000
  const total = 22500
  if (coupon + cash !== total) throw new Error('hg-seisan-144: 食事券と現金の合計が代金と合わない')
  const bal = balances({ A: coupon + cash }, equal(['A', 'B', 'C', 'D', 'E'], total))
  v.num('hg-seisan-144', -bal.B)
}

{ // hg-seisan-145: 腕時計13,500＋ラッピング420＋色紙と花1,200をAが立て替え、贈る6人で均等（Gは負担しない） → BがAに払う
  const names = ['A', 'B', 'C', 'D', 'E', 'F']
  const total = 13500 + 420 + 1200
  const bal = balances({ A: total }, equal(names, total))
  v.num('hg-seisan-145', -bal.B)
}
{ // hg-seisan-146: 電車4,200(P)、昼食5,100(Q)、ケーブルカー1,500(R) → RがQに払う
  const bal = balances({ P: 4200, Q: 5100, R: 1500 }, equal(['P', 'Q', 'R'], 4200 + 5100 + 1500))
  if (!(bal.P > 0 && bal.Q > 0 && bal.R < 0)) throw new Error('hg-seisan-146: 払うのがRだけでない')
  v.num('hg-seisan-146', bal.Q) // 払うのはRだけなので、Qの受け取りはすべてRから
}
{ // hg-seisan-147: 屋台 A4,200・B1,800・C0、CはBに1,000貸し → Bの差し引き
  const bal = balances({ A: 4200, B: 1800, C: 0 }, equal(['A', 'B', 'C'], 4200 + 1800), [['C', 'B', 1000]])
  v.text('hg-seisan-147', signed(bal.B))
}
{ // hg-seisan-148: A家がB家の町内会費3,600、B家がA家の灯油2,900と代金引換1,300を立て替え → 精算
  const bal = balances({}, { A: 0, B: 0 }, [['A', 'B', 3600], ['B', 'A', 2900], ['B', 'A', 1300]])
  v.text('hg-seisan-148', bal.A < 0 ? `A家がB家に${fmt(-bal.A)}円支払う` : `B家がA家に${fmt(bal.A)}円支払う`)
}
{ // hg-seisan-149: 社会人A・B・Cと学生D（社会人の半分）、21,000をAが支払い → Aが受け取る合計
  const bal = balances({ A: 21000 }, byRatio({ A: 1, B: 1, C: 1, D: 0.5 }, 21000))
  v.num('hg-seisan-149', bal.A)
}
{ // hg-seisan-150: コート代4,800(4人)、レンタル代1,200(A・B・C)をAが支払い → BがAに払う
  const names = ['A', 'B', 'C', 'D']
  const bal = balances({ A: 4800 + 1200 }, shares(names, [[4800, names], [1200, ['A', 'B', 'C']]]))
  v.num('hg-seisan-150', -bal.B)
}
{ // hg-seisan-151: 1人4,000×5をAが前払い、B〜Eが4,000ずつ渡す。Eが不参加で2,000返金、キャンセル料は参加4人で負担、Eに全額返す → Aの差し引き
  const fee = 4000
  const refund = fee / 2
  const paid = { A: fee * 5 - fee * 4 - refund, B: fee, C: fee, D: fee, E: fee }
  const burden = { ...equal(['A', 'B', 'C', 'D'], fee * 5 - refund), E: 0 }
  const bal = balances(paid, burden)
  if (bal.E !== fee) throw new Error('hg-seisan-151: Eに全額が返らない')
  v.text('hg-seisan-151', signed(bal.A))
}
{ // hg-seisan-152: 宿泊費(A)・交通費(B)、C・D0。精算でAが18,000、Bが3,000受け取った → 宿泊費（総当たり）
  const hits: number[] = []
  for (let hotel = 100; hotel <= 60000; hotel += 100) {
    for (let fare = 100; fare <= 60000; fare += 100) {
      const bal = balances({ A: hotel, B: fare, C: 0, D: 0 }, equal(['A', 'B', 'C', 'D'], hotel + fare))
      if (bal.A === 18000 && bal.B === 3000) hits.push(hotel)
    }
  }
  if (hits.length !== 1) throw new Error('hg-seisan-152: 宿泊費が一意に決まらない')
  v.num('hg-seisan-152', hits[0])
}
{ // hg-seisan-153: A10,400、B6,000、C1,600、D0 → ア・イ・ウのうち正しい精算
  const bal = balances({ A: 10400, B: 6000, C: 1600, D: 0 }, equal(['A', 'B', 'C', 'D'], 10400 + 6000 + 1600))
  v.text('hg-seisan-153', aiuLabel(aiuLines('hg-seisan-153').map((l) => settles(l, bal))))
}
{ // hg-seisan-154: 弁当4,800(A・4人)、BはCから1,500借り、タクシー2,700(C・B,C,D)、DはAに2,000貸し → 受け取る人と金額
  const names = ['A', 'B', 'C', 'D']
  const burden = shares(names, [[4800, names], [2700, ['B', 'C', 'D']]])
  const bal = balances({ A: 4800, C: 2700 }, burden, [['C', 'B', 1500], ['D', 'A', 2000]])
  if (Math.abs(sum(Object.values(bal))) > 1e-9) throw new Error('hg-seisan-154: 合計が0でない')
  const who = Object.keys(bal).filter((k) => bal[k] > 0).sort()
  const label = who.length === 1 ? `${who[0]}だけが${fmt(bal[who[0]])}円を受け取る` : `${who.map((k) => `${k}が${fmt(bal[k])}円`).join('、')}を受け取る`
  v.text('hg-seisan-154', label)
}
{ // hg-seisan-155: X家3人3泊・Y家2人2泊・Z家4人1泊、1人1泊あたり均等。利用料48,000(X)、食材13,200(Z) → Z家の差し引き
  const units = { X: 3 * 3, Y: 2 * 2, Z: 4 * 1 }
  const bal = balances({ X: 48000, Y: 0, Z: 13200 }, byRatio(units, 48000 + 13200))
  v.text('hg-seisan-155', signed(bal.Z))
}
{ // hg-seisan-156: 10人以上1人4,500・9人以下5,000。Aが45,000を払い、B〜Jが4,500ずつ渡した。Jが不参加（キャンセル料900はJ）、Aが不足分を追加 → Aの差し引き
  const price = (n: number) => (n >= 10 ? 4500 : 5000)
  const all = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']
  const going = all.filter((k) => k !== 'J')
  const cancelFee = 900
  const billed = price(going.length) * going.length + cancelFee
  const first = price(all.length) // はじめに1人ずつ渡した額
  const paid: Balance = Object.fromEntries(all.map((k) => [k, first]))
  paid.A = billed - first * (all.length - 1) // Aは請求額をすべて払い、B〜Jから受け取った
  const burden: Balance = { ...Object.fromEntries(going.map((k) => [k, price(going.length)])), J: cancelFee }
  const bal = balances(paid, burden)
  v.text('hg-seisan-156', signed(bal.A))
}

{ // hg-seisan-157: 1人3,600円のコース12人、幹事1人分が無料（11人分をAが支払い）、12人で均等 → BがAに払う
  const people = 12
  const total = 3600 * (people - 1)
  const names = Array.from({ length: people }, (_, i) => String.fromCharCode(65 + i)) // A〜L
  const bal = balances({ A: total }, equal(names, total))
  v.num('hg-seisan-157', -bal.B)
}
{ // hg-seisan-158: A29,000、B22,000、C9,000、D・E0。先にDとEが1人分ずつAへ → そのあとAがBに払う額
  const paid = { A: 29000, B: 22000, C: 9000, D: 0, E: 0 }
  const names = Object.keys(paid)
  const share = sum(Object.values(paid)) / names.length
  const bal = balances(paid, equal(names, share * names.length))
  const restA = bal.A - share * 2 // DとEから受け取ったあとのAの残りの差し引き（−なら払う）
  if (!(restA < 0 && -restA + -bal.C === bal.B)) throw new Error('hg-seisan-158: AとCがBに払って終わる形にならない')
  v.num('hg-seisan-158', -restA)
}
{ // hg-seisan-159: P12,600、Q5,400、R0。QはPに3,000、RはQに2,000貸し → Qの差し引き
  const bal = balances({ P: 12600, Q: 5400, R: 0 }, equal(['P', 'Q', 'R'], 12600 + 5400), [['Q', 'P', 3000], ['R', 'Q', 2000]])
  v.text('hg-seisan-159', signed(bal.Q))
}
{ // hg-seisan-160: AはBに2,000、BはCに3,500、CはDに1,000、DはAに2,500の借り → 受け渡しの最少回数
  const bal = balances({}, { A: 0, B: 0, C: 0, D: 0 }, [['B', 'A', 2000], ['C', 'B', 3500], ['D', 'C', 1000], ['A', 'D', 2500]])
  const xs = Object.values(bal).filter((x) => Math.abs(x) > 1e-9)
  const n = xs.length
  // 0 でない人を「合計0の組」にできるだけ多く分ける（組の数が k なら、最少の回数は n − k）
  const zero = (mask: number) => Math.abs(xs.reduce((s, x, i) => (mask & (1 << i) ? s + x : s), 0)) < 1e-9
  const best: number[] = Array(1 << n).fill(-Infinity)
  best[0] = 0
  for (let m = 1; m < 1 << n; m++) {
    for (let sub = m; sub; sub = (sub - 1) & m) if (zero(sub) && best[m ^ sub] + 1 > best[m]) best[m] = best[m ^ sub] + 1
  }
  v.text('hg-seisan-160', `${n - best[(1 << n) - 1]}回`)
}
{ // hg-seisan-161: 福袋10,800(P)、定価 P8,000・Q6,000・R10,000 に比例 → RがPに払う
  const bal = balances({ P: 10800, Q: 0, R: 0 }, byRatio({ P: 8000, Q: 6000, R: 10000 }, 10800))
  v.num('hg-seisan-161', -bal.R)
}
{ // hg-seisan-162: ガソリン3,600(A・A,B,C)、食材と炭9,000(D・6人)、ソフトクリーム900(C・A,B,C) → Bが払う合計
  const names = ['A', 'B', 'C', 'D', 'E', 'F']
  const car = ['A', 'B', 'C']
  const bal = balances({ A: 3600, C: 900, D: 9000 }, shares(names, [[3600, car], [9000, names], [900, car]]))
  v.num('hg-seisan-162', -bal.B)
}
{ // hg-seisan-163: 料理代×1.1−1,100 を5人で均等、Bの支払い4,400 → 料理代（総当たり）
  const hits: number[] = []
  for (let food = 100; food <= 60000; food += 100) {
    const bill = (food * 11) / 10 - 1100
    if (bill / 5 === 4400) hits.push(food)
  }
  if (hits.length !== 1) throw new Error('hg-seisan-163: 料理代が一意に決まらない')
  v.num('hg-seisan-163', hits[0])
}
{ // hg-seisan-164: A18,000、B7,500、C4,500、D・E0、CはBに2,000の借り → 正しい精算のうち回数がもっとも少ないもの
  const bal = balances({ A: 18000, B: 7500, C: 4500, D: 0, E: 0 }, equal(['A', 'B', 'C', 'D', 'E'], 30000), [['B', 'C', 2000]])
  const ok = v.get('hg-seisan-164').choices.filter((c) => settles(c, bal))
  const fewest = Math.min(...ok.map(transfersIn))
  if (ok.filter((c) => transfersIn(c) === fewest).length !== 1) throw new Error('hg-seisan-164: 回数がもっとも少ない正しい方法が1つでない')
  v.match('hg-seisan-164', (c) => settles(c, bal) && transfersIn(c) === fewest, `正しい精算のうち${fewest}回のもの`)
}
{ // hg-seisan-165: マルゲリータ2,500(5人)、シーフード3,200(E以外)、照り焼き2,700(A,B,C)はA、飲み物1,500(5人)はE → Aが受け取る合計
  const names = ['A', 'B', 'C', 'D', 'E']
  const burden = shares(names, [[2500, names], [3200, ['A', 'B', 'C', 'D']], [2700, ['A', 'B', 'C']], [1500, names]])
  const bal = balances({ A: 2500 + 3200 + 2700, E: 1500 }, burden)
  v.num('hg-seisan-165', bal.A)
}
{ // hg-seisan-166: 冷蔵庫72,000(A)を4人で精算済み。Dの負担をはじめの1人分の1/4にし、残りを3人で → Aの差し引き
  const price = 72000
  const first = price / 4
  const dNew = first / 4
  const paid = { A: price - first * 3, B: first, C: first, D: first }
  const burden = { ...equal(['A', 'B', 'C'], price - dNew), D: dNew }
  const bal = balances(paid, burden)
  v.text('hg-seisan-166', signed(bal.A))
}
{ // hg-seisan-167: X家（大人2・子ども2）とY家（大人1・子ども3）、合計49,000、Y家の分23,000 → 子ども1人分（総当たり）
  const X = { adult: 2, child: 2 }
  const Y = { adult: 1, child: 3 }
  const hits: number[] = []
  for (let a = 100; a <= 20000; a += 100) {
    for (let c = 100; c <= 20000; c += 100) {
      const cost = (f: { adult: number; child: number }) => f.adult * a + f.child * c
      if (cost(X) + cost(Y) === 49000 && cost(Y) === 23000) hits.push(c)
    }
  }
  if (hits.length !== 1) throw new Error('hg-seisan-167: 子どもの値段が一意に決まらない')
  v.num('hg-seisan-167', hits[0])
}
{ // hg-seisan-168: 宿泊費27,000(A)は先輩A・Bが後輩C・Dの2倍、コート代8,400(C)と昼食代3,600(D)は4人で均等、BはCに1,500の借り → ア・イ・ウのうち正しい方法
  const names = ['A', 'B', 'C', 'D']
  const hotel = byRatio({ A: 2, B: 2, C: 1, D: 1 }, 27000)
  const rest = equal(names, 8400 + 3600)
  const burden: Balance = Object.fromEntries(names.map((k) => [k, hotel[k] + rest[k]]))
  const bal = balances({ A: 27000, B: 0, C: 8400, D: 3600 }, burden, [['C', 'B', 1500]])
  v.text('hg-seisan-168', aiuLabel(aiuLines('hg-seisan-168').map((l) => settles(l, bal))))
}

// ---- 169〜216（3倍化の追加・第5回） ----

{ // hg-seisan-169: まぐろ100gあたり680円×1.5kg＋のり・野菜2,100円をAが支払い、6人で均等 → BがAに払う
  const names = ['A', 'B', 'C', 'D', 'E', 'F']
  const tuna = 680 * ((1.5 * 1000) / 100)
  const total = tuna + 2100
  const bal = balances({ A: total }, equal(names, total))
  v.num('hg-seisan-169', -bal.B)
}
{ // hg-seisan-170: PはQより3,800円多く支払い、2人で均等 → QがPに払う（Qの支払額をすべて試して一定か）
  const got = new Set<number>()
  for (let q = 0; q <= 50000; q += 100) {
    const bal = balances({ P: q + 3800, Q: q }, equal(['P', 'Q'], q + 3800 + q))
    got.add(-bal.Q)
  }
  if (got.size !== 1) throw new Error('hg-seisan-170: Qの支払額によって答えが変わる')
  v.num('hg-seisan-170', [...got][0])
}
{ // hg-seisan-171: 7,800(B・3人で均等)、AはBから4,500借りて2,000返済済み → AがBに払う
  const bal = balances({ B: 7800 }, equal(['A', 'B', 'C'], 7800), [['B', 'A', 4500 - 2000]])
  if (!(bal.A < 0 && bal.C < 0 && bal.B > 0)) throw new Error('hg-seisan-171: 受け取るのがBだけでない')
  v.num('hg-seisan-171', -bal.A)
}
{ // hg-seisan-172: 回数券21,000(P)、使った回数 P6・Q3・R1 に比例 → QがPに払う
  const bal = balances({ P: 21000 }, byRatio({ P: 6, Q: 3, R: 1 }, 21000))
  v.num('hg-seisan-172', -bal.Q)
}
{ // hg-seisan-173: レシート11,200(A)を4人で均等に精算済み、うちA個人の日用品1,600 → AがB〜Dの1人に返す
  const receipt = 11200
  const personal = 1600
  const first = receipt / 4
  const paid = { A: receipt - first * 3, B: first, C: first, D: first } // はじめの精算のあと
  const burden = equal(['A', 'B', 'C', 'D'], receipt - personal)
  burden.A += personal
  const bal = balances(paid, burden)
  if (!(bal.B === bal.C && bal.C === bal.D && bal.B > 0 && bal.A < 0)) throw new Error('hg-seisan-173: AがB〜Dに同じ額を返す形にならない')
  v.num('hg-seisan-173', bal.B)
}
{ // hg-seisan-174: BはAから3,000借り、BがAの参考書2,200を立て替え、AがBの食券450×2を買った
  const bal = balances({}, { A: 0, B: 0 }, [['A', 'B', 3000], ['B', 'A', 2200], ['A', 'B', 450 * 2]])
  v.text('hg-seisan-174', between('A', 'B', bal.A))
}
{ // hg-seisan-175: Aが7,200（弁当・飲み物3,600は3人、Bのお土産2,100、Cの野菜1,500） → BがAに払う
  const bal = balances({ A: 3600 + 2100 + 1500 }, shares(['A', 'B', 'C'], [[3600, ['A', 'B', 'C']], [2100, ['B']], [1500, ['C']]]))
  v.num('hg-seisan-175', -bal.B)
}
{ // hg-seisan-176: チケット5枚＋車の費用3,500をAが支払い、5人で均等、BがAに3,300 → チケット1枚（総当たり）
  const hits: number[] = []
  for (let t = 100; t <= 20000; t += 100) {
    const total = t * 5 + 3500
    const bal = balances({ A: total }, equal(['A', 'B', 'C', 'D', 'E'], total))
    if (-bal.B === 3300) hits.push(t)
  }
  if (hits.length !== 1) throw new Error('hg-seisan-176: チケットの値段が一意に決まらない')
  v.num('hg-seisan-176', hits[0])
}
{ // hg-seisan-177: P6,600、Q2,100、R900 → 正しい精算の方法
  const bal = balances({ P: 6600, Q: 2100, R: 900 }, equal(['P', 'Q', 'R'], 6600 + 2100 + 900))
  v.match('hg-seisan-177', (c) => settles(c, bal), '全員の負担が等しくなる精算')
}

// 178〜180 組問: フリーマーケットの共同出店（出店料4,000はA、備品代1,200はB、4人で均等。売上はCが預かり、各自が自分の分を受け取る）
const fmNames = ['A', 'B', 'C', 'D']
const fmSales: Balance = { A: 6800, B: 3100, C: 4500, D: 7600 }
const fmPaid: Balance = { A: 4000, B: 1200, C: 0, D: 0 }
const fmShare = sum(Object.values(fmPaid)) / fmNames.length
/** 各自が受け取る額（売上−手数料−費用の1人分＋立て替えた額）。pct は手数料の割合（%） */
const fmTake = (k: string, pct: number) => fmSales[k] - (fmSales[k] * pct) / 100 - fmShare + fmPaid[k]
{ // hg-seisan-178: Dの売上−費用の1人分
  v.num('hg-seisan-178', fmSales.D - fmShare)
}
{ // hg-seisan-179: CがBに渡す（全員分を渡すとCの手元が自分の取り分と一致するかも確かめる）
  const given = ['A', 'B', 'D'].map((k) => fmTake(k, 0))
  if (sum(Object.values(fmSales)) - sum(given) !== fmTake('C', 0)) throw new Error('hg-seisan-179: Cの手元が合わない')
  v.num('hg-seisan-179', fmTake('B', 0))
}
{ // hg-seisan-180: 売上の10%の手数料（各自の売上に応じて負担、Cが預かった売上から支払う） → CがA・B・Dに渡す合計
  const rate = 10
  const fee = sum(fmNames.map((k) => (fmSales[k] * rate) / 100))
  const given = sum(['A', 'B', 'D'].map((k) => fmTake(k, rate)))
  if (Math.abs(sum(Object.values(fmSales)) - fee - given - fmTake('C', rate)) > 1e-9) throw new Error('hg-seisan-180: Cの手元が合わない')
  v.num('hg-seisan-180', given)
}

{ // hg-seisan-181: Cが10,000円札2枚を出しておつり1,350、5人で均等 → DがCに払う
  const total = 10000 * 2 - 1350
  const bal = balances({ C: total }, equal(['A', 'B', 'C', 'D', 'E'], total))
  v.num('hg-seisan-181', -bal.D)
}
{ // hg-seisan-182: 入洞券1,800×5(A)、水160×5(B)、駐車場1,200(C)、D・E0、5人で均等 → Bの差し引き
  const names = ['A', 'B', 'C', 'D', 'E']
  const paid = { A: 1800 * 5, B: 160 * 5, C: 1200 }
  const bal = balances(paid, equal(names, sum(Object.values(paid))))
  if (!(bal.A > 0 && names.filter((k) => bal[k] > 0).length === 1)) throw new Error('hg-seisan-182: 受け取るのがAだけでない')
  v.text('hg-seisan-182', signed(bal.B))
}
{ // hg-seisan-183: 利用料5,600(A・4人で均等)、CはDに2,000の借り → Aが差し引きで受け取る額
  const bal = balances({ A: 5600 }, equal(['A', 'B', 'C', 'D'], 5600), [['D', 'C', 2000]])
  v.num('hg-seisan-183', bal.A)
}
{ // hg-seisan-184: 家賃96,000(P)、床面積 P14・Q10・R8 に比例 → QがPに払う
  const bal = balances({ P: 96000 }, byRatio({ P: 14, Q: 10, R: 8 }, 96000))
  v.num('hg-seisan-184', -bal.Q)
}
{ // hg-seisan-185: ツアー16,000(A)、夕食(B)を6,840と伝えて精算済み、実際は6,480 → Bが3人に返す合計
  const names = ['A', 'B', 'C', 'D']
  const settle = (dinner: number) => balances({ A: 16000, B: dinner }, equal(names, 16000 + dinner))
  const told = settle(6840)
  const real = settle(6480)
  const diff: Balance = Object.fromEntries(names.map((k) => [k, real[k] - told[k]]))
  const others = names.filter((k) => k !== 'B')
  if (!others.every((k) => diff[k] > 0 && diff[k] === diff.A)) throw new Error('hg-seisan-185: B以外の3人に同じ額を返す形にならない')
  v.num('hg-seisan-185', -diff.B)
}
{ // hg-seisan-186: ケーキ2,700(A・3人で均等)、BはCに1,000の借り、CがAの昼食1,100を立て替え → Cの差し引き
  const bal = balances({ A: 2700 }, equal(['A', 'B', 'C'], 2700), [['C', 'B', 1000], ['C', 'A', 1100]])
  v.text('hg-seisan-186', signed(bal.C))
}
{ // hg-seisan-187: 1時間1,500円×4時間(A)。前半2時間はA・B・C、後半2時間は5人 → DがAに払う
  const names = ['A', 'B', 'C', 'D', 'E']
  const perHour = 1500
  const burden = shares(names, [[perHour * 2, ['A', 'B', 'C']], [perHour * 2, names]])
  const bal = balances({ A: perHour * 4 }, burden)
  v.num('hg-seisan-187', -bal.D)
}
{ // hg-seisan-188: 全員で割ると2,400、Aを除くと2,800 → 代金（人数を総当たり）
  const hits: number[] = []
  for (let n = 2; n <= 100; n++) if (2400 * n === 2800 * (n - 1)) hits.push(2400 * n)
  if (hits.length !== 1) throw new Error('hg-seisan-188: 人数が一意に決まらない')
  v.num('hg-seisan-188', hits[0])
}
{ // hg-seisan-189: A13,600、B4,800、C・D0 → 正しい精算の方法
  const bal = balances({ A: 13600, B: 4800, C: 0, D: 0 }, equal(['A', 'B', 'C', 'D'], 13600 + 4800))
  v.match('hg-seisan-189', (c) => settles(c, bal), '全員の負担が等しくなる精算')
}
{ // hg-seisan-190: PはQより2割多く、RはQより4割少なく負担。P24,000、Q18,000、R0 → RがQに払う
  const q = 10 // Qの負担を10とした比
  const ratio = { P: (q * 12) / 10, Q: q, R: (q * 6) / 10 }
  const bal = balances({ P: 24000, Q: 18000, R: 0 }, byRatio(ratio, 24000 + 18000))
  if (!(bal.P > 0 && bal.Q > 0 && bal.R < 0)) throw new Error('hg-seisan-190: RがPとQに払う形にならない')
  v.num('hg-seisan-190', bal.Q)
}
{ // hg-seisan-191: AはBに3,000、CはBに1,500、BはDに2,000、DはAに500の借り → 受け取る人と金額
  const names = ['A', 'B', 'C', 'D']
  const bal = balances({}, Object.fromEntries(names.map((k) => [k, 0])), [['B', 'A', 3000], ['B', 'C', 1500], ['D', 'B', 2000], ['A', 'D', 500]])
  const who = Object.keys(bal).filter((k) => bal[k] > 0).sort()
  const label = who.length === 1 ? `${who[0]}だけが${fmt(bal[who[0]])}円を受け取る` : `${who.map((k) => `${k}が${fmt(bal[k])}円`).join('、')}を受け取る`
  v.text('hg-seisan-191', label)
}
{ // hg-seisan-192: 最初の2時間6,000＋30分ごと1,200、4時間使用(A)、5人で均等 → BがAに払う
  const minutes = 4 * 60
  const fee = 6000 + 1200 * Math.ceil((minutes - 2 * 60) / 30)
  const bal = balances({ A: fee }, equal(['A', 'B', 'C', 'D', 'E'], fee))
  v.num('hg-seisan-192', -bal.B)
}

{ // hg-seisan-193: A9,600、B6,200、C2,800、D1,400、4人で均等 → 受け取る側の受け取る合計
  const bal = balances({ A: 9600, B: 6200, C: 2800, D: 1400 }, equal(['A', 'B', 'C', 'D'], 9600 + 6200 + 2800 + 1400))
  const plus = sum(Object.values(bal).filter((x) => x > 0))
  const minus = -sum(Object.values(bal).filter((x) => x < 0))
  if (plus !== minus) throw new Error('hg-seisan-193: 受け取る合計と支払う合計が合わない')
  v.num('hg-seisan-193', plus)
}
{ // hg-seisan-194: A18,000、B6,500、C5,500、D・E0。DはCに1,000、EはBに2,500、BはDに2,000の借り → もっとも多く支払う人と額
  const names = ['A', 'B', 'C', 'D', 'E']
  const bal = balances({ A: 18000, B: 6500, C: 5500, D: 0, E: 0 }, equal(names, 30000), [['C', 'D', 1000], ['B', 'E', 2500], ['D', 'B', 2000]])
  const low = Math.min(...names.map((k) => bal[k]))
  const who = names.filter((k) => bal[k] === low)
  if (who.length !== 1 || low >= 0) throw new Error('hg-seisan-194: もっとも多く支払う人が1人に決まらない')
  v.text('hg-seisan-194', `${who[0]}が${fmt(-low)}円を支払う`)
}
{ // hg-seisan-195: 利用料12,000(P)を3人で均等に精算済み → 使った時間 P4・Q3・R1 に比例で負担し直す → Pの差し引き
  const fee = 12000
  const first = fee / 3
  const paid = { P: fee - first * 2, Q: first, R: first } // いったん済ませた精算のあと
  const bal = balances(paid, byRatio({ P: 4, Q: 3, R: 1 }, fee))
  v.text('hg-seisan-195', signed(bal.P))
}
{ // hg-seisan-196: 入場料（一般1,800×A・B・C、大学生1,200×D・E）はA、カフェ6,500(B・5人で均等) → Eの差し引き
  const names = ['A', 'B', 'C', 'D', 'E']
  const ticket: Balance = { A: 1800, B: 1800, C: 1800, D: 1200, E: 1200 }
  const cafe = 6500
  const burden: Balance = Object.fromEntries(names.map((k) => [k, ticket[k] + cafe / names.length]))
  const bal = balances({ A: sum(Object.values(ticket)), B: cafe }, burden)
  v.text('hg-seisan-196', signed(bal.E))
}
{ // hg-seisan-197: プロジェクター18,000を3人で均等に精算済み、申し出た人を加えて均等にし直すと、はじめの3人の負担が4,000ずつ減った → 申し出た人数（総当たり）
  const price = 18000
  const first = price / 3
  const hits: number[] = []
  for (let n = 4; n <= 100; n++) {
    const share = price / n
    const back = ((n - 3) * share) / 3 // 申し出た人の支払いを3人に均等に返す
    if (first - share === 4000 && back === 4000) hits.push(n - 3)
  }
  if (hits.length !== 1) throw new Error('hg-seisan-197: 人数が一意に決まらない')
  v.num('hg-seisan-197', hits[0])
}
{ // hg-seisan-198: A4,800、B7,600、C1,200、D0 → ア・イ・ウのうち正しい精算の方法
  const bal = balances({ A: 4800, B: 7600, C: 1200, D: 0 }, equal(['A', 'B', 'C', 'D'], 4800 + 7600 + 1200))
  v.text('hg-seisan-198', aiuLabel(aiuLines('hg-seisan-198').map((l) => settles(l, bal))))
}
{ // hg-seisan-199: Wi-Fi7,200(P)はデータ量 P3・Q5・R4 に比例、タクシー6,000(R)は3人で均等 → QがPに払う
  const names = ['P', 'Q', 'R']
  const wifi = byRatio({ P: 3, Q: 5, R: 4 }, 7200)
  const taxi = equal(names, 6000)
  const burden: Balance = Object.fromEntries(names.map((k) => [k, wifi[k] + taxi[k]]))
  const bal = balances({ P: 7200, R: 6000 }, burden)
  if (!(bal.P > 0 && bal.R > 0 && bal.Q < 0)) throw new Error('hg-seisan-199: QがPとRに払う形にならない')
  v.num('hg-seisan-199', bal.P)
}
{ // hg-seisan-200: AはBに3,000、BはCに2,500、CはAに1,500、DはBに1,000の借り → 別々に返す場合よりまとめると何円少ないか
  const names = ['A', 'B', 'C', 'D']
  const loans: [string, string, number][] = [['B', 'A', 3000], ['C', 'B', 2500], ['A', 'C', 1500], ['B', 'D', 1000]]
  const separate = sum(loans.map((l) => l[2]))
  const bal = balances({}, Object.fromEntries(names.map((k) => [k, 0])), loans)
  const together = sum(Object.values(bal).filter((x) => x > 0)) // 支払う側が受け取る側に直接払う
  v.num('hg-seisan-200', separate - together)
}
{ // hg-seisan-201: 宿泊32,000と犬2,500はA、食材6,000はB。宿泊・食材は4人、犬はC → Cが払う合計
  const names = ['A', 'B', 'C', 'D']
  const bal = balances({ A: 32000 + 2500, B: 6000 }, shares(names, [[32000, names], [6000, names], [2500, ['C']]]))
  v.num('hg-seisan-201', -bal.C)
}
{ // hg-seisan-202: 貸し切り18,000の2割増し＋有料道路1,600（割り増しなし）をB、4人で均等 → CがBに払う
  const total = (18000 * 12) / 10 + 1600
  const bal = balances({ B: total }, equal(['A', 'B', 'C', 'D'], total))
  v.num('hg-seisan-202', -bal.C)
}
{ // hg-seisan-203: 早割3,600・通常4,200。B〜Eは3,600ずつAに渡し、Aが通常料金で5人分を支払い差額はAが負担。飲み物1,500(B・5人で均等) → Bが受け取る合計
  const names = ['A', 'B', 'C', 'D', 'E']
  const early = 3600
  const normal = 4200
  const drinks = 1500
  const others = names.filter((k) => k !== 'A')
  const paid: Balance = { A: normal * names.length - early * others.length, B: early + drinks, C: early, D: early, E: early }
  const burden: Balance = Object.fromEntries(names.map((k) => [k, (k === 'A' ? normal * names.length - early * others.length : early) + drinks / names.length]))
  const bal = balances(paid, burden)
  if (!names.filter((k) => k !== 'B').every((k) => bal[k] < 0)) throw new Error('hg-seisan-203: 受け取るのがBだけでない')
  v.num('hg-seisan-203', bal.B)
}
{ // hg-seisan-204: 100円未満を切り上げて全員から集めると420円多く、切り捨てると280円少ない → 人数（代金と人数を総当たり）
  const ns = new Set<number>()
  for (let n = 1; n <= 40; n++) {
    for (let total = 100; total <= 100000; total++) {
      const share = total / n
      const up = Math.ceil(share / 100) * 100
      const down = Math.floor(share / 100) * 100
      if (up * n - total === 420 && total - down * n === 280) ns.add(n)
    }
  }
  if (ns.size !== 1) throw new Error('hg-seisan-204: 人数が一意に決まらない')
  v.num('hg-seisan-204', [...ns][0])
}

// 205〜207 組問: ツアーの料金表（基本料金18,500円＋選んだオプション。4人分をAがまとめて支払い）
const trNames = ['A', 'B', 'C', 'D']
const trBase = 18500
const trOpt: Balance = { dinner: 3000, bath: 1600, seat: 1100 }
const trSel: Record<string, string[]> = { A: ['dinner', 'seat'], B: ['bath', 'seat'], C: ['dinner', 'bath'], D: ['seat'] }
const trFee = (k: string) => trBase + sum(trSel[k].map((o) => trOpt[o]))
const trTotal = sum(trNames.map(trFee))
{ // hg-seisan-205: CがAに払う
  const bal = balances({ A: trTotal }, Object.fromEntries(trNames.map((k) => [k, trFee(k)])))
  v.num('hg-seisan-205', -bal.C)
}
{ // hg-seisan-206: 昼食7,200(B・4人で均等)、精算はすべてAとの間 → BがAに払う
  const lunch = 7200
  const burden: Balance = Object.fromEntries(trNames.map((k) => [k, trFee(k) + lunch / 4]))
  const bal = balances({ A: trTotal, B: lunch }, burden)
  if (!(bal.A > 0 && bal.B < 0 && bal.C < 0 && bal.D < 0)) throw new Error('hg-seisan-206: 受け取るのがAだけでない')
  v.num('hg-seisan-206', -bal.B)
}
{ // hg-seisan-207: Dがキャンセル（料金の20%がキャンセル料、残りはAに返金）、Cは露天風呂1,600を取りやめ（Aに返金） → Aが受け取る合計
  const dFee = trFee('D')
  const cancel = (dFee * 20) / 100
  const refund = dFee - cancel
  const cFee = trFee('C') - trOpt.bath
  const burden: Balance = { A: trFee('A'), B: trFee('B'), C: cFee, D: cancel }
  const bal = balances({ A: trTotal - refund - trOpt.bath }, burden)
  if (Math.abs(bal.A + bal.B + bal.C + bal.D) > 1e-9) throw new Error('hg-seisan-207: 合計が0でない')
  v.num('hg-seisan-207', bal.A)
}
{ // hg-seisan-208: AはBの2倍、BはCの1.5倍、3人の合計39,600、Dは0、4人で均等 → 受け取る人と金額（Cの支払額を総当たり）
  const hits: Balance[] = []
  for (let c = 100; c <= 40000; c += 100) {
    const b = c * 1.5
    const a = b * 2
    if (a + b + c === 39600) hits.push({ A: a, B: b, C: c, D: 0 })
  }
  if (hits.length !== 1) throw new Error('hg-seisan-208: 支払額が一意に決まらない')
  const bal = balances(hits[0], equal(['A', 'B', 'C', 'D'], 39600))
  const who = Object.keys(bal).filter((k) => bal[k] > 0).sort()
  const label = who.length === 1 ? `${who[0]}だけが${fmt(bal[who[0]])}円を受け取る` : `${who.map((k) => `${k}が${fmt(bal[k])}円`).join('、')}を受け取る`
  v.text('hg-seisan-208', label)
}
{ // hg-seisan-209: ピクニック12,000(A・4人)、映画会7,500(C・A,B,C)、DはBから3,500借りて1,500返済済み → 受け取る人と金額
  const names = ['A', 'B', 'C', 'D']
  const burden = shares(names, [[12000, names], [7500, ['A', 'B', 'C']]])
  const bal = balances({ A: 12000, C: 7500 }, burden, [['B', 'D', 3500 - 1500]])
  if (Math.abs(sum(Object.values(bal))) > 1e-9) throw new Error('hg-seisan-209: 合計が0でない')
  const who = Object.keys(bal).filter((k) => bal[k] > 0).sort()
  const label = who.length === 1 ? `${who[0]}だけが${fmt(bal[who[0]])}円を受け取る` : `${who.map((k) => `${k}が${fmt(bal[k])}円`).join('、')}を受け取る`
  v.text('hg-seisan-209', label)
}
{ // hg-seisan-210: 21,000をX:Y＝3:2、クラブ内は均等（X4人・Y3人）。A15,000、E6,000。クラブ内で精算後、AとEの間の差額
  const X = ['A', 'B', 'C', 'D']
  const Y = ['E', 'F', 'G']
  const club = byRatio({ X: 3, Y: 2 }, 21000)
  const perX = club.X / X.length
  const perY = club.Y / Y.length
  // クラブ内の精算のあと、AとEに残る差し引き（＋＝まだ多く出している）
  const remA = 15000 - perX * (X.length - 1) - perX
  const remE = 6000 - perY * (Y.length - 1) - perY
  if (Math.abs(remA + remE) > 1e-9) throw new Error('hg-seisan-210: AとEの差額が打ち消し合わない')
  v.text('hg-seisan-210', between('E', 'A', remE))
}
{ // hg-seisan-211: 1人1泊5,000×4人×3泊をAが前払い、B〜Dは15,000ずつ渡した。最後の1泊を取りやめ半額返金、変更手数料1,600(B) → AがCに返す
  const names = ['A', 'B', 'C', 'D']
  const prepaid = 5000 * 4 * 3
  const first = prepaid / 4
  const refund = (5000 * 4) / 2
  const fee = 1600
  const actual = prepaid - refund + fee
  const paid: Balance = { A: prepaid - first * 3 - refund, B: first + fee, C: first, D: first }
  const bal = balances(paid, equal(names, actual))
  if (!(bal.A < 0 && bal.B > 0 && bal.C > 0 && bal.D > 0)) throw new Error('hg-seisan-211: Aが3人に返す形にならない')
  v.num('hg-seisan-211', bal.C)
}
{ // hg-seisan-212: 日用品3,500(A・5人)、BがCの宅配便1,200を立て替え、CはDから3,000借り、鍋2,700(D・A,B,D)、Eの借り2,000(A)のうち500をBが肩代わり → Bの差し引き
  const names = ['A', 'B', 'C', 'D', 'E']
  const burden = shares(names, [[3500, names], [2700, ['A', 'B', 'D']]])
  const bal = balances({ A: 3500, D: 2700 }, burden, [['B', 'C', 1200], ['D', 'C', 3000], ['A', 'E', 2000 - 500], ['B', 'E', 500]])
  if (Math.abs(sum(Object.values(bal))) > 1e-9) throw new Error('hg-seisan-212: 合計が0でない')
  v.text('hg-seisan-212', signed(bal.B))
}
{ // hg-seisan-213: Aが6人から6,000ずつ集めて支払い、不足はAが出した。宿泊24,000・夕食9,000は6人、釣り堀7,500はB,C,D → Eの差し引き
  const names = ['A', 'B', 'C', 'D', 'E', 'F']
  const items: [number, string[]][] = [[24000, names], [9000, names], [7500, ['B', 'C', 'D']]]
  const pool = 6000 * names.length
  const spent = sum(items.map((x) => x[0]))
  const paid: Balance = Object.fromEntries(names.map((k) => [k, 6000]))
  paid.A += spent - pool
  const bal = balances(paid, shares(names, items))
  v.text('hg-seisan-213', signed(bal.E))
}
{ // hg-seisan-214: 宿泊費(P)、交通費4,800(Q)。Rの負担は、5:3:2の比の案が均等の案より2,400少ない → 宿泊費（総当たり）
  const hits: number[] = []
  for (let x = 100; x <= 100000; x += 100) {
    const total = x + 4800
    const even = equal(['P', 'Q', 'R'], total).R
    const ratio = byRatio({ P: 5, Q: 3, R: 2 }, total).R
    if (Math.abs(even - ratio - 2400) < 1e-9) hits.push(x)
  }
  if (hits.length !== 1) throw new Error('hg-seisan-214: 宿泊費が一意に決まらない')
  v.num('hg-seisan-214', hits[0])
}
{ // hg-seisan-215: A25,000、B14,000、C3,500、D2,500、E0 → 正しい精算のうち受け渡す合計がもっとも少ないもの
  const bal = balances({ A: 25000, B: 14000, C: 3500, D: 2500, E: 0 }, equal(['A', 'B', 'C', 'D', 'E'], 45000))
  const moved = (c: string) => sum([...c.matchAll(/([\d,]+)円/g)].map((m) => Number(m[1].replace(/,/g, ''))))
  const ok = v.get('hg-seisan-215').choices.filter((c) => settles(c, bal))
  const least = Math.min(...ok.map(moved))
  if (ok.filter((c) => moved(c) === least).length !== 1) throw new Error('hg-seisan-215: 合計がもっとも少ない正しい方法が1つでない')
  v.match('hg-seisan-215', (c) => settles(c, bal) && moved(c) === least, `正しい精算のうち合計${least}円のもの`)
}
{ // hg-seisan-216: 宿泊28,000(A・4人)、夕食6,000(C・A,B,C)、レンタサイクル3,600(B・B,C,D)、昼食4,800(D・4人) → 正しい精算の方法
  const names = ['A', 'B', 'C', 'D']
  const burden = shares(names, [[28000, names], [6000, ['A', 'B', 'C']], [3600, ['B', 'C', 'D']], [4800, names]])
  const bal = balances({ A: 28000, B: 3600, C: 6000, D: 4800 }, burden)
  v.match('hg-seisan-216', (c) => settles(c, bal), '全員の負担が等しくなる精算')
}

v.done()
