/**
 * 入門編「速さ」（src/data/tutorials/higengo/hayasa.json）の例題の検算。
 * 例題の条件の数値から計算し直し、選択肢の中で一致するものがちょうど1つで answer と同じかを確かめる。
 * 時間の選択肢（「1時間15分後」「11分15秒後」など）は、分に直してから比べる。
 * あわせて、point で説明している誤答（典型的なミスの計算結果）が選択肢にあることも確かめる。
 */
import { nearlyEqual, verifyTutorial } from '../verify-lib.ts'

const v = verifyTutorial('higengo', 'hayasa')

/** 「1時間15分後」「11分15秒後」「0.2分」などを分に直す（時間・分・秒のどれも無ければ null） */
function toMinutes(choice: string): number | null {
  const t = choice.replace(/,/g, '')
  const h = t.match(/(\d+(?:\.\d+)?)時間/)
  const m = t.match(/(\d+(?:\.\d+)?)分/)
  const s = t.match(/(\d+(?:\.\d+)?)秒/)
  if (!h && !m && !s) return null
  return (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0) + (s ? Number(s[1]) / 60 : 0)
}

/** 分で表した正答に、選択肢がちょうど1つ一致するかを確かめる */
function minutes(id: string, value: number) {
  v.match(id, (c) => { const n = toMinutes(c); return n !== null && nearlyEqual(n, value) }, `${value}分`)
}

/** 誤答（ミスの計算結果）が選択肢にあることを確かめる */
function hasWrongChoice(id: string, value: number, why: string, unit: 'min' | 'num' = 'min') {
  const q = v.get(id)
  const hit = q.choices.findIndex((c) => {
    const n = unit === 'min' ? toMinutes(c) : Number(c.replace(/[^0-9.]/g, ''))
    return n !== null && nearlyEqual(n, value)
  })
  if (hit < 0) throw new Error(`${id}: 誤答「${why}」の ${value} が選択肢にない`)
  if (hit === q.answer) throw new Error(`${id}: 誤答「${why}」が正答と同じになっている`)
}

// tut-hg-hayasa-1: 分速60mで歩くと20分の道のりを、分速240mの自転車で進む → 何分か
{
  const distance = 60 * 20 // m
  minutes('tut-hg-hayasa-1', distance / 240)
  hasWrongChoice('tut-hg-hayasa-1', 20 * (240 / 60), '速さが4倍だから時間も4倍')
  hasWrongChoice('tut-hg-hayasa-1', 240 / distance, '速さ ÷ 道のり と、わる順を逆にした')
  hasWrongChoice('tut-hg-hayasa-1', 20 - distance / 240, '短くなった時間を答えた')
}

// tut-hg-hayasa-2: 時速64kmで1時間45分走る → 何kmか（分は60でわって時間に直す）
{
  v.num('tut-hg-hayasa-2', 64 * (1 + 45 / 60))
  hasWrongChoice('tut-hg-hayasa-2', 64 * 1.45, '1時間45分を1.45時間とした', 'num')
  hasWrongChoice('tut-hg-hayasa-2', 64 * (60 + 45), '分のまま時速にかけた', 'num')
}

// tut-hg-hayasa-3: 6km離れた2つの家から、時速14kmと時速10kmで向かい合う → 出会うのは何分後か
{
  const hours = 6 / (14 + 10)
  // 確かめ：出会うまでに2人が進んだ道のりの和が、2つの家の間の道のりになる
  if (Math.abs(14 * hours + 10 * hours - 6) > 1e-9) throw new Error('tut-hg-hayasa-3: 2人の道のりの和が6kmにならない')
  minutes('tut-hg-hayasa-3', hours * 60)
  hasWrongChoice('tut-hg-hayasa-3', (6 / (14 - 10)) * 60, '速さを引いた')
  hasWrongChoice('tut-hg-hayasa-3', hours * 100, '0.25時間を25分と読んだ')
}

// tut-hg-hayasa-4: 時速18kmの貨物船が30分先に出発し、時速30kmの高速船が追う → 高速船の出発から何分後か
{
  const lead = 18 * (30 / 60) // 高速船が出るときの差（km）
  const hours = lead / (30 - 18)
  // 確かめ：追いついたとき、2つの船の港からの道のりが等しい
  if (Math.abs(30 * hours - 18 * (hours + 30 / 60)) > 1e-9) throw new Error('tut-hg-hayasa-4: 追いついた地点が一致しない')
  minutes('tut-hg-hayasa-4', hours * 60)
  hasWrongChoice('tut-hg-hayasa-4', (lead / 30) * 60, '貨物船も進むことを忘れて高速船の速さでわった')
  hasWrongChoice('tut-hg-hayasa-4', (lead / (30 + 18)) * 60, '速さを足した')
  hasWrongChoice('tut-hg-hayasa-4', hours * 60 + 30, '貨物船の出発から数えた')
}

// tut-hg-hayasa-l1: 2.1kmを12分で走る → 時速何kmか（12分は60でわって時間に直す）
{
  v.num('tut-hg-hayasa-l1', 2.1 / (12 / 60))
  hasWrongChoice('tut-hg-hayasa-l1', 2.1 / 0.12, '12分を0.12時間とした', 'num')
  hasWrongChoice('tut-hg-hayasa-l1', 2.1 / 12, '分のままわった', 'num')
  hasWrongChoice('tut-hg-hayasa-l1', 2.1 * 12, '道のりに時間をかけた', 'num')
}

// tut-hg-hayasa-l2: 駅から公民館まで5km。Aさんが時速4kmで先に出発し、15分後にBさんが時速16kmで向かい合って出発
//   → 出会うのは、Bさんが出発してから何分後か
{
  const lead = 4 * (15 / 60) // Bさんが出発するまでにAさんが進んだ道のり（km）
  const hours = (5 - lead) / (4 + 16)
  // 確かめ：出会うまでに2人が進んだ道のりの和が、2つの家の間の道のりになる
  if (Math.abs(4 * (15 / 60 + hours) + 16 * hours - 5) > 1e-9) throw new Error('tut-hg-hayasa-l2: 2人の道のりの和が5kmにならない')
  if (lead >= 5) throw new Error('tut-hg-hayasa-l2: Bさんが出発する前にAさんが公民館に着いてしまう')
  minutes('tut-hg-hayasa-l2', hours * 60)
  hasWrongChoice('tut-hg-hayasa-l2', (5 / (4 + 16)) * 60, '先に進んだ分を引き忘れた')
  hasWrongChoice('tut-hg-hayasa-l2', hours * 100, '0.2時間を20分と読んだ')
  hasWrongChoice('tut-hg-hayasa-l2', hours * 60 + 15, 'Aさんの出発から数えた')
}

// tut-hg-hayasa-l3: 入口から2,800m先の展望台へ、A 分速140m・B 分速60m が同時に出発。
//   Aは展望台で10分休んでから引き返し、Bは歩き続ける → 引き返したAとBが出会うのは、展望台から何mの地点か
{
  const d = 2800
  const [a, b] = [140, 60]
  const rest = 10 // Aさんが展望台で休む時間（分）
  const tArrive = d / a // Aさんが展望台に着くまで（分）
  const tLeave = tArrive + rest // Aさんが展望台を出るまで（分）
  if (b * tLeave >= d) throw new Error('tut-hg-hayasa-l3: Aさんが展望台を出る前に、Bさんが展望台に着いてしまう')
  const gap = d - b * tLeave // Aさんが展望台を出るときの2人の間（m）
  const t = gap / (a + b) // 引き返してから出会うまで（分）
  const fromTop = a * t
  // 確かめ：Bさんの位置も展望台から同じ距離。2人の道のりの和は往復分（2d）
  if (Math.abs(d - b * (tLeave + t) - fromTop) > 1e-9) throw new Error('tut-hg-hayasa-l3: 出会う地点が一致しない')
  if (Math.abs(a * (tArrive + t) + b * (tLeave + t) - 2 * d) > 1e-9) throw new Error('tut-hg-hayasa-l3: 2人の道のりの和が往復分にならない')
  v.num('tut-hg-hayasa-l3', fromTop)
  hasWrongChoice('tut-hg-hayasa-l3', a * ((d - b * tArrive) / (a + b)), '展望台で休んだ時間を忘れた', 'num')
  hasWrongChoice('tut-hg-hayasa-l3', b * (tLeave + t), '入口から測った', 'num')
  hasWrongChoice('tut-hg-hayasa-l3', gap, 'Aさんが展望台を出るときの2人の間を答えた', 'num')
  hasWrongChoice('tut-hg-hayasa-l3', b * t, '引き返してからの時間にBさんの速さをかけた', 'num')
}

v.done()
