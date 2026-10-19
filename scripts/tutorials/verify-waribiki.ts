/**
 * 入門編「割引・料金」（src/data/tutorials/higengo/waribiki.json）の例題の検算。
 * 例題の条件の数値から計算し直し、選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 * 区間で料金が変わるものは、1人（1枚）ずつ料金を決めて足し上げ、区切り方のまちがいが入らないようにする。
 */
import { verifyTutorial } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'waribiki')

// tut-hg-waribiki-1: 1人2,000円、5人以上のグループは全員3割引、7人 → 合計
{
  const people = 7
  const each = people >= 5 ? 2000 * (1 - 0.3) : 2000
  v.num('tut-hg-waribiki-1', each * people)
}
// tut-hg-waribiki-2: 1人3,000円、団体は11人目から1人あたり2割引、18人 → 合計
{
  let total = 0
  for (let k = 1; k <= 18; k++) total += k >= 11 ? 3000 * (1 - 0.2) : 3000
  v.num('tut-hg-waribiki-2', total)
}
// tut-hg-waribiki-3: 1〜30枚目40円、31〜100枚目25円、101枚目から15円、130枚 → 料金
{
  let total = 0
  for (let k = 1; k <= 130; k++) total += k <= 30 ? 40 : k <= 100 ? 25 : 15
  v.num('tut-hg-waribiki-3', total)
}
// tut-hg-waribiki-4: 1回800円、入会金1,500円で1回600円 → 会員のほうが安くなる最小の回数
{
  const normal = (n: number) => 800 * n
  const member = (n: number) => 1500 + 600 * n
  let n = 1
  while (!(member(n) < normal(n))) n++
  v.num('tut-hg-waribiki-4', n)
}

// tut-hg-waribiki-l1: 1人1,400円、団体は25人を超えた分が1人あたり4割引、31人 → 合計
{
  let total = 0
  for (let k = 1; k <= 31; k++) total += k > 25 ? 1400 * (1 - 0.4) : 1400
  v.num('tut-hg-waribiki-l1', total)
}
// tut-hg-waribiki-l2: 1枚900円、50枚を超えた分は1枚あたり2割引、合計55,800円 → 枚数（1枚ずつ足し上げて合計が一致する枚数を探す）
{
  const totalOf = (n: number) => {
    let t = 0
    for (let k = 1; k <= n; k++) t += k > 50 ? 900 * (1 - 0.2) : 900
    return t
  }
  const hits: number[] = []
  for (let n = 1; n <= 300; n++) if (Math.abs(totalOf(n) - 55800) < 1e-6) hits.push(n)
  if (hits.length !== 1) throw new Error(`tut-hg-waribiki-l2: 合計55,800円になる枚数が ${hits.length} 通り`)
  v.num('tut-hg-waribiki-l2', hits[0])
}
// tut-hg-waribiki-l3: 1箱800円。A：15箱以上ですべて2割引、B：12箱を超えた分は3割引。15箱以上で B が A より安くなる最小の箱数
{
  const costA = (n: number) => 800 * (1 - 0.2) * n
  const costB = (n: number) => {
    let t = 0
    for (let k = 1; k <= n; k++) t += k > 12 ? 800 * (1 - 0.3) : 800
    return t
  }
  let n = 15
  while (!(costB(n) < costA(n) - 1e-6)) n++
  // それより多い箱数でも B のほうが安いままか
  for (let m = n; m <= n + 200; m++) if (!(costB(m) < costA(m) - 1e-6)) throw new Error(`tut-hg-waribiki-l3: ${m}箱で B が安くない`)
  v.num('tut-hg-waribiki-l3', n)
}

v.done()
