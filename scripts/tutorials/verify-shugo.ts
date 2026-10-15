/**
 * 入門編「集合」（src/data/tutorials/higengo/shugo.json）の例題の検算。
 * 例題の条件の数値から計算し直し、選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 */
import { verifyTutorial } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'shugo')

/** 2つの集合の4つの部分（Aだけ・Bだけ・両方・どちらでもない）が、すべて0以上で全体に一致するかを確かめる */
function checkParts(id: string, total: number, a: number, b: number, both: number) {
  const parts = { onlyA: a - both, onlyB: b - both, both, none: total - (a + b - both) }
  if (Object.values(parts).some((n) => n < 0 || !Number.isInteger(n))) throw new Error(`${id}: 部分の人数が負または整数でない ${JSON.stringify(parts)}`)
  return parts
}

// tut-hg-shugo-1: 部員45人、ピアノ14人、ギター25人、両方9人 → ギターだけ
v.num('tut-hg-shugo-1', checkParts('tut-hg-shugo-1', 45, 14, 25, 9).onlyB)

// tut-hg-shugo-2: 客160人、フィルム72人、ケース95人、どちらも買わない21人 → 両方
// 全体 ＝ A ＋ B − 両方 ＋ どちらでもない を、両方について解く
{
  const both = 72 + 95 + 21 - 160
  if (checkParts('tut-hg-shugo-2', 160, 72, 95, both).none !== 21) throw new Error('tut-hg-shugo-2: どちらでもない人数が21人にならない')
  v.num('tut-hg-shugo-2', both)
}

// tut-hg-shugo-3: 注文150件、配達62件、花束90件、配達の花束35件 → 店頭の鉢植え
// 2×2の表を、空欄が1つの行・列から埋める
{
  const total = 150
  const delivery = 62
  const bouquet = 90
  const deliveryBouquet = 35
  const shop = total - delivery // 店頭の計
  const shopBouquet = bouquet - deliveryBouquet // 店頭の花束
  const shopPot = shop - shopBouquet // 店頭の鉢植え
  // 確かめ：ベン図（配達・花束の円）の外側と同じになる
  if (checkParts('tut-hg-shugo-3', total, delivery, bouquet, deliveryBouquet).none !== shopPot) throw new Error('tut-hg-shugo-3: 表とベン図の結果が一致しない')
  v.num('tut-hg-shugo-3', shopPot)
}

v.done()
