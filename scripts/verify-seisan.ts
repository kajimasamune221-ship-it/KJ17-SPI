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

v.done()
