/**
 * 入門編「速さ」（src/data/tutorials/higengo/hayasa.json）の例題の検算。
 * 例題の条件の数値から計算し直し、選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 */
import { verifyTutorial } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'hayasa')

// tut-hg-hayasa-1: 分速60mで歩くと20分の道のりを、分速240mの自転車で進む → 何分か
{
  const distance = 60 * 20 // m
  v.num('tut-hg-hayasa-1', distance / 240)
}

// tut-hg-hayasa-2: 時速64kmで1時間45分走る → 何kmか（分は60でわって時間に直す）
v.num('tut-hg-hayasa-2', 64 * (1 + 45 / 60))

// tut-hg-hayasa-3: 6km離れた両端から、時速14kmと時速10kmで向かい合う → 出会うのは何分後か
{
  const hours = 6 / (14 + 10)
  // 確かめ：出会うまでに2人が進んだ道のりの和が全長になる
  if (Math.abs(14 * hours + 10 * hours - 6) > 1e-9) throw new Error('tut-hg-hayasa-3: 2人の道のりの和が6kmにならない')
  v.num('tut-hg-hayasa-3', hours * 60)
}

// tut-hg-hayasa-4: 時速18kmの貨物船が30分先に出発し、時速30kmの高速船が追う → 高速船の出発から何分後か
{
  const lead = 18 * (30 / 60) // 高速船が出るときの差（km）
  const hours = lead / (30 - 18)
  // 確かめ：追いついたとき、2つの船の港からの道のりが等しい
  if (Math.abs(30 * hours - 18 * (hours + 30 / 60)) > 1e-9) throw new Error('tut-hg-hayasa-4: 追いついた地点が一致しない')
  v.num('tut-hg-hayasa-4', hours * 60)
}

v.done()
