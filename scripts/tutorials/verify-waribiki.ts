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

v.done()
