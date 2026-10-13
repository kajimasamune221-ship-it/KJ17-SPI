import { verify } from './verify-lib.ts'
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

v.done()
