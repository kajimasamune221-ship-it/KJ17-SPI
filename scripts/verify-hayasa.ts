/**
 * 速さ（higengo/hayasa）の検算。
 * 問題文の条件（速さ・時間・道のり）から計算し直し、時間や時刻は選択肢と同じ書式の文字列にして照合する。
 * 時刻表の組問は、passage の表と検算データが一致することも確かめる。
 */
import { verify } from './verify-lib.ts'

const v = verify('higengo', 'hayasa')

/** 分（小数可）を「40分」「1時間30分」「2分30秒」の形にする */
function fmtMin(min: number): string {
  const totalSec = Math.round(min * 60)
  if (Math.abs(totalSec - min * 60) > 1e-6) throw new Error(`秒単位で割り切れない時間: ${min}分`)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  if (s !== 0) {
    if (h) throw new Error('時間と秒の混在は未対応')
    return `${m}分${s}秒`
  }
  if (h) return m ? `${h}時間${m}分` : `${h}時間`
  return `${m}分`
}

/** 0時からの分を「午前8時9分」の形にする */
function fmtClock(minOfDay: number): string {
  const h = Math.floor(minOfDay / 60)
  const m = minOfDay % 60
  return `${h < 12 ? '午前' : '午後'}${h % 12}時${m}分`
}

/** "13:40" → 0時からの分 */
const hm = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }

/** 時速(km) → 分速(m) */
const kmhToMpm = (kmh: number) => (kmh * 1000) / 60
/** 秒速(m) → 時速(km) */
const mpsToKmh = (mps: number) => (mps * 3600) / 1000

{ // hg-hayasa-001: 時速4.2kmで25分歩いた道のり
  v.num('hg-hayasa-001', kmhToMpm(4.2) * 25)
}
{ // hg-hayasa-002: 12kmを時速18kmで進む時間（分）
  v.text('hg-hayasa-002', fmtMin((12 / 18) * 60))
}
{ // hg-hayasa-003: 1.8kmを15分で走った時速
  v.num('hg-hayasa-003', 1.8 / (15 / 60))
}
{ // hg-hayasa-004: 時速48kmで52km
  v.text('hg-hayasa-004', fmtMin((52 / 48) * 60))
}
{ // hg-hayasa-005: 7時48分出発、1.2kmを分速80m、残りを分速150m
  const total = 2100, walk = 1200
  const t = walk / 80 + (total - walk) / 150
  v.text('hg-hayasa-005', fmtClock(7 * 60 + 48 + t))
}
{ // hg-hayasa-006: 3.6km離れて分速70mと80mで向かい合う
  v.text('hg-hayasa-006', fmtMin(3600 / (70 + 80)) + '後')
}
{ // hg-hayasa-007: 弟 分速60m、10分後に兄 分速180m
  const lead = 60 * 10
  v.text('hg-hayasa-007', fmtMin(lead / (180 - 60)) + '後')
}

// 池の組問：周囲1,800m、A 分速70m、B 分速50m
{
  const lap = 1800, a = 70, b = 50
  v.text('hg-hayasa-008', fmtMin(lap / (a + b)) + '後') // 反対方向で初めて出会う
  v.text('hg-hayasa-009', fmtMin(lap / (a - b)) + '後') // 同じ方向で初めて追いつく
}

{ // hg-hayasa-010: 往復の平均の速さ（行き15km/時、帰り10km/時）。片道は任意の値でよい
  const avg = (d: number) => (2 * d) / (d / 15 + d / 10)
  if ([7, 1, 45].some((d) => Math.abs(avg(d) - avg(30)) > 1e-9)) throw new Error('hg-hayasa-010: 片道の道のりで平均の速さが変わる')
  v.num('hg-hayasa-010', avg(30))
}
{ // hg-hayasa-011: 上り2.4kmを時速3km、下り3.6kmを時速9km
  v.num('hg-hayasa-011', (2.4 + 3.6) / (2.4 / 3 + 3.6 / 9))
}
{ // hg-hayasa-012: 長さ160mの列車が440mの鉄橋を30秒で渡る
  v.num('hg-hayasa-012', mpsToKmh((440 + 160) / 30))
}
{ // hg-hayasa-013: 160m・時速108kmと140m・時速72kmのすれ違い
  const va = (108 * 1000) / 3600, vb = (72 * 1000) / 3600
  v.num('hg-hayasa-013', (160 + 140) / (va + vb))
}

// 時刻表の組問
{
  const stops = [
    { name: 'A', arr: null, dep: '13:40', dist: null },
    { name: 'B', arr: '13:52', dep: '13:54', dist: 7 },
    { name: 'C', arr: '14:12', dep: '14:20', dist: 6 },
    { name: 'D', arr: '14:40', dep: null, dist: 12 },
  ] as const
  // passage の表と一致するか
  const passage = v.get('hg-hayasa-014').passage ?? ''
  const rows = passage.split('\n').filter((l) => l.trim().startsWith('|')).slice(2)
    .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((s) => s.trim()))
  const want = stops.map((s) => [s.name, s.arr ?? '－', s.dep ?? '－', s.dist === null ? '－' : `${s.dist}km`])
  if (JSON.stringify(rows) !== JSON.stringify(want)) throw new Error(`hayasa-bus: 表が一致しない ${JSON.stringify(rows)}`)

  const [A, B, C, D] = stops
  // 014: B発車→C到着の平均時速
  v.num('hg-hayasa-014', C.dist / ((hm(C.arr) - hm(B.dep)) / 60))
  // 015: A発車→D到着（停車を含む）
  const totalDist = B.dist + C.dist + D.dist
  v.num('hg-hayasa-015', totalDist / ((hm(D.arr) - hm(A.dep)) / 60))
  // 016: A→Bが5分遅れ。停車・B→Cは時刻表どおり、Dに定刻に着くためのC→Dの時速
  const delay = 5
  const bArr = hm(B.arr) + delay
  const bDep = bArr + (hm(B.dep) - hm(B.arr))
  const cArr = bDep + (hm(C.arr) - hm(B.dep))
  const cDep = cArr + (hm(C.dep) - hm(C.arr))
  v.num('hg-hayasa-016', D.dist / ((hm(D.arr) - cDep) / 60))
}

{ // hg-hayasa-017: 6km、A 分速60m、10分後にB 分速90m、Aが出発してから何分後
  const rest = 6000 - 60 * 10
  v.text('hg-hayasa-017', fmtMin(10 + rest / (60 + 90)) + '後')
}
{ // hg-hayasa-018: 妹 8:00 分速50m、姉 8:12 分速80m。追いつく地点
  const lead = 50 * 12
  const t = lead / (80 - 50)
  if (80 * t !== 50 * (12 + t)) throw new Error('hg-hayasa-018: 位置が一致しない')
  v.num('hg-hayasa-018', 80 * t)
}
{ // hg-hayasa-019: 3.6kmを30分。分速60mで歩き、途中から分速150mで走る
  // 歩いた時間 w、走った時間 r を総当たり（分単位）
  const sols: number[] = []
  for (let r = 0; r <= 30; r++) if (60 * (30 - r) + 150 * r === 3600) sols.push(150 * r)
  if (sols.length !== 1) throw new Error('hg-hayasa-019: 解が1つに決まらない')
  v.num('hg-hayasa-019', sols[0])
}
{ // hg-hayasa-020: 周囲2.4km、反対方向16分で出会い、同じ方向80分で追いつく
  const sum = 2400 / 16, diff = 2400 / 80
  v.num('hg-hayasa-020', (sum + diff) / 2)
}
{ // hg-hayasa-021: 行き分速60m、往復の平均 分速75m。帰りの速さ x は 2/(1/60+1/x)=75
  // 1/x = 2/75 - 1/60
  const x = 1 / (2 / 75 - 1 / 60)
  v.num('hg-hayasa-021', x, 1e-9)
}
{ // hg-hayasa-022: トンネル1,200mを50秒、鉄橋360mを20秒。列車の長さ L
  // (1200+L)/50 = (360+L)/20 → 20(1200+L) = 50(360+L)
  const L = (50 * 360 - 20 * 1200) / (20 - 50)
  if ((1200 + L) / 50 !== (360 + L) / 20) throw new Error('hg-hayasa-022: 速さが一致しない')
  v.num('hg-hayasa-022', L)
}
{ // hg-hayasa-023: 18分後に出会い、兄は出会ってから12分でBへ。弟がAに着くまで
  // 兄の速さ p、弟の速さ q。M→B（弟が18分で進んだ道のり 18q）を兄が12分 → 18q = 12p
  const p = 1, q = (12 * p) / 18
  v.num('hg-hayasa-023', (18 * p) / q)
}
{ // hg-hayasa-024: PQ 2.4km、A 分速90m・B 分速70mで同時にPを出発、AはQで折り返す
  // 1分ごとに位置を追って出会う時刻を求める（秒単位で十分細かく）
  const L = 2400
  let met = -1
  for (let s = 1; s <= 3600 * 2; s++) {
    const t = s / 60
    const a = 90 * t <= L ? 90 * t : 2 * L - 90 * t // Pからの位置
    const b = 70 * t
    if (90 * t > L && Math.abs(a - b) < 1e-9) { met = b; break }
  }
  if (met < 0) throw new Error('hg-hayasa-024: 出会わない')
  v.num('hg-hayasa-024', L - met)
}

v.done()
