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
    return m ? `${m}分${s}秒` : `${s}秒`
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

// ===== 追加分（hg-hayasa-025〜048） =====

/** 浮動小数の誤差を除いて整数にする（整数にならなければ検算エラー） */
function toInt(x: number, label: string): number {
  const r = Math.round(x)
  if (Math.abs(r - x) > 1e-6) throw new Error(`${label}: 整数にならない ${x}`)
  return r
}

{ // hg-hayasa-025: 秒速12mのドローンが9km
  const sec = (9 * 1000) / 12
  v.text('hg-hayasa-025', fmtMin(sec / 60))
}
{ // hg-hayasa-026: 平地10kmを時速24km、坂道3kmを時速7.5km
  v.text('hg-hayasa-026', fmtMin((10 / 24 + 3 / 7.5) * 60))
}
{ // hg-hayasa-027: 33km、Pから時速30km・Qから時速36kmで同時に向かい合う。出会う地点のPからの距離
  const t = 33 / (30 + 36)
  if (Math.abs(30 * t + 36 * t - 33) > 1e-9) throw new Error('hg-hayasa-027: 出会っていない')
  v.num('hg-hayasa-027', 30 * t)
}
{ // hg-hayasa-028: 長さ195mの列車が信号機（長さなし）の前を13秒で通過
  v.num('hg-hayasa-028', mpsToKmh(195 / 13))
}
{ // hg-hayasa-029: 速さの比 A:B=5:4、Bは40分。同じ道のりをAが歩く時間
  const vA = 5, vB = 4 // 比の値をそのまま速さ（任意の単位）とみる
  const dist = vB * 40
  v.text('hg-hayasa-029', fmtMin(dist / vA))
}
{ // hg-hayasa-030: 450m前を分速210m、後ろから分速240mで追う
  // 1秒ごとに2人の位置を追い、初めて並ぶ時刻を求める
  let met = -1
  for (let s = 0; s <= 3600; s++) {
    const t = s / 60
    if (240 * t >= 450 + 210 * t - 1e-9) { met = t; break }
  }
  if (Math.abs(met - 450 / (240 - 210)) > 1e-9) throw new Error('hg-hayasa-030: 追いつく時刻が一致しない')
  v.text('hg-hayasa-030', fmtMin(met))
}
{ // hg-hayasa-031: 静水14km/時、流れ2km/時、28km下る
  v.text('hg-hayasa-031', fmtMin((28 / (14 + 2)) * 60))
}

// フェリーの時刻表の組問（hayasa-r2-1）
{
  const ports = [
    { name: 'P港', arr: null, dep: '9:20', dist: null },
    { name: 'Q港', arr: '9:44', dep: '9:52', dist: 12 },
    { name: 'R港', arr: '10:22', dep: '10:32', dist: 18 },
    { name: 'S港', arr: '11:08', dep: null, dist: 15 },
  ] as const
  const passage = v.get('hg-hayasa-032').passage ?? ''
  const rows = passage.split('\n').filter((l) => l.trim().startsWith('|')).slice(2)
    .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((s) => s.trim()))
  const want = ports.map((s) => [s.name, s.arr ?? '－', s.dep ?? '－', s.dist === null ? '－' : `${s.dist}km`])
  if (JSON.stringify(rows) !== JSON.stringify(want)) throw new Error(`hayasa-r2-1: 表が一致しない ${JSON.stringify(rows)}`)

  const [P, Q, R, S] = ports
  // 032: Q港出発→R港到着の速さ
  const vQR = R.dist / ((hm(R.arr) - hm(Q.dep)) / 60)
  v.num('hg-hayasa-032', vQR)

  // 033: 停泊を除いた航行時間だけで、P→Sの平均の速さ
  const legs: [string, string, number][] = [[P.dep, Q.arr, Q.dist], [Q.dep, R.arr, R.dist], [R.dep, S.arr, S.dist]]
  const sailMin = legs.reduce((a, [d, ar]) => a + (hm(ar) - hm(d)), 0)
  const totalKm = legs.reduce((a, [, , km]) => a + km, 0)
  // 停泊込みの時間から停泊時間を引いても同じになるか
  const stayMin = (hm(Q.dep) - hm(Q.arr)) + (hm(R.dep) - hm(R.arr))
  if (hm(S.arr) - hm(P.dep) - stayMin !== sailMin) throw new Error('hg-hayasa-033: 航行時間が一致しない')
  v.num('hg-hayasa-033', totalKm / (sailMin / 60))

  // 034: 別の船がR港を9:40に出発し、時速18kmでQ港へ。フェリーと出会う時刻
  // 位置はQ港からの道のり(km)。1秒ごとに追う
  const other = { dep: hm('9:40'), kmh: 18 }
  const ferryPos = (t: number) => {
    if (t <= hm(Q.dep)) return 0 // Q港に停泊中（9:44〜9:52）
    return Math.min(R.dist, (vQR * (t - hm(Q.dep))) / 60)
  }
  const otherPos = (t: number) => (t <= other.dep ? R.dist : Math.max(0, R.dist - (other.kmh * (t - other.dep)) / 60))
  let meet = -1
  for (let s = hm(Q.arr) * 60; s <= hm(R.arr) * 60; s++) {
    const t = s / 60
    if (ferryPos(t) >= otherPos(t) - 1e-9) { meet = t; break }
  }
  if (meet < 0) throw new Error('hg-hayasa-034: 出会わない')
  // 式でも確かめる：9:52までに別の船が進んだ分を引き、速さの和で割る
  const gap = R.dist - (other.kmh * (hm(Q.dep) - other.dep)) / 60
  const byFormula = hm(Q.dep) + (gap / (vQR + other.kmh)) * 60
  if (Math.abs(byFormula - meet) > 1e-6) throw new Error(`hg-hayasa-034: 式 ${byFormula} と追跡 ${meet} が一致しない`)
  v.text('hg-hayasa-034', fmtClock(toInt(meet, 'hg-hayasa-034')))
}

{ // hg-hayasa-035: 4.5kmを時速2.7km、休憩20分、1.6kmを時速2.4km。正午に山頂
  const need = (4.5 / 2.7) * 60 + 20 + (1.6 / 2.4) * 60
  v.text('hg-hayasa-035', fmtClock(toInt(12 * 60 - need, 'hg-hayasa-035')))
}
{ // hg-hayasa-036: 5kmを時速5km、10kmを時速20km。全体の平均
  v.num('hg-hayasa-036', (5 + 10) / (5 / 5 + 10 / 20))
}
{ // hg-hayasa-037: A 時速4.5km、15分後にBが出発し、9分後に追いつく。Bの時速
  const aKm = 4.5 * ((15 + 9) / 60)
  const vB = aKm / (9 / 60)
  // 速さの差で考えても一致するか
  if (Math.abs(4.5 + (4.5 * (15 / 60)) / (9 / 60) - vB) > 1e-9) throw new Error('hg-hayasa-037: 別解と一致しない')
  v.num('hg-hayasa-037', vB)
}
{ // hg-hayasa-038: 1周400m、A 分速250m・B 分速200m、同じ方向。初めて追い越すときのAの周回数
  // 1秒ごとに走った道のりを追い、AがBより1周多くなる最初の時刻を探す
  const lap = 400
  let t = -1
  for (let s = 1; s <= 3600; s++) {
    const m = s / 60
    if (250 * m - 200 * m >= lap - 1e-9) { t = m; break }
  }
  if (t < 0) throw new Error('hg-hayasa-038: 追い越さない')
  v.num('hg-hayasa-038', (250 * t) / lap)
}
{ // hg-hayasa-039: 急行120m・時速99kmが普通200m・時速63kmを追い越す
  const diff = ((99 - 63) * 1000) / 3600
  v.num('hg-hayasa-039', (120 + 200) / diff)
}
{ // hg-hayasa-040: 1.2倍の速さで5分早く着く。いつもの時間T（分）を総当たり
  const sols: number[] = []
  for (let T = 1; T <= 600; T++) if (Math.abs(T - T / 1.2 - 5) < 1e-9) sols.push(T)
  if (sols.length !== 1) throw new Error('hg-hayasa-040: 解が1つに決まらない')
  v.text('hg-hayasa-040', fmtMin(sols[0]))
}
{ // hg-hayasa-041: 18km、上り1時間30分・下り54分。流れの速さ
  const up = 18 / 1.5, down = 18 / (54 / 60)
  v.num('hg-hayasa-041', (down - up) / 2)
}
{ // hg-hayasa-042: 84mの動く歩道に立って1分45秒。分速72mで歩く人が歩道の上を歩くと
  const walkway = 84 / ((60 + 45) / 60) // 分速
  v.text('hg-hayasa-042', fmtMin(84 / (walkway + 72)))
}
{ // hg-hayasa-043: 客 分速75m、12分後にフロント係が分速225mで追いかけ、追いついてすぐ戻る
  const lead = 75 * 12
  const catchUp = lead / (225 - 75)
  const where = 225 * catchUp
  if (Math.abs(where - 75 * (12 + catchUp)) > 1e-9) throw new Error('hg-hayasa-043: 位置が一致しない')
  const back = where / 225
  v.text('hg-hayasa-043', fmtMin(12 + catchUp + back) + '後')
}
{ // hg-hayasa-044: 13.5kmを時速18kmの予定。途中から時速6kmで押して歩き、40分遅れ。パンク地点
  // パンク地点 x を 0.1km 刻みで総当たり
  const plan = 13.5 / 18
  const sols: number[] = []
  for (let k = 0; k <= 135; k++) {
    const x = k / 10
    const actual = x / 18 + (13.5 - x) / 6
    if (Math.abs((actual - plan) * 60 - 40) < 1e-9) sols.push(x)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-044: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-044', sols[0])
}
{ // hg-hayasa-045: 30km、最初の6kmを時速12km。全体の平均を時速15kmにする残り24kmの速さ
  const total = 30 / 15
  const rest = total - 6 / 12
  v.num('hg-hayasa-045', 24 / rest)
}
{ // hg-hayasa-046: PQ 3km、A（P発）分速120m・B（Q発）分速80m、端で折り返して往復。2回目に出会う地点
  const L = 3000
  const bounce = (d: number) => { const r = d % (2 * L); return r <= L ? r : 2 * L - r }
  const posA = (t: number) => bounce(120 * t) // Pからの位置
  const posB = (t: number) => L - bounce(80 * t)
  // 1/60分（1秒）ごとに差の符号の変化（または一致）で出会いを数える
  const meets: number[] = []
  let prev = posA(0) - posB(0)
  for (let s = 1; s <= 60 * 200 && meets.length < 2; s++) {
    const t = s / 60
    const d = posA(t) - posB(t)
    if (d === 0 || Math.sign(d) !== Math.sign(prev)) { if (prev !== 0) meets.push(t) }
    prev = d
  }
  if (meets.length < 2) throw new Error('hg-hayasa-046: 2回出会わない')
  const t2 = meets[1]
  if (Math.abs(posA(t2) - posB(t2)) > 1e-6) throw new Error('hg-hayasa-046: 秒の刻みで一致しない')
  if (Math.abs(t2 - (3 * L) / (120 + 80)) > 1e-9) throw new Error('hg-hayasa-046: 道のりの和3つ分と一致しない')
  v.num('hg-hayasa-046', posA(t2))
}
{ // hg-hayasa-047: 1,500m競走。Aのゴール時にBは300m手前、Bのゴール時にCは150m手前
  const race = 1500
  const bAtA = race - 300
  const cPerB = (race - 150) / race // 同じ時間でCが走る道のり ÷ Bが走る道のり
  v.num('hg-hayasa-047', race - bAtA * cPerB)
}
{ // hg-hayasa-048: 静水15km/時・流れ3km/時で24km上る途中、エンジンが10分止まり流される
  const up = 15 - 3
  const plan = 24 / up
  const delays = [2, 8.5, 20].map((d0) => {
    // d0 km 進んだところで止まり、10分流されてから残りを上る
    const drift = 3 * (10 / 60)
    const actual = d0 / up + 10 / 60 + (24 - d0 + drift) / up
    return (actual - plan) * 60
  })
  if (delays.some((d) => Math.abs(d - delays[0]) > 1e-9)) throw new Error('hg-hayasa-048: 止まった地点で遅れが変わる')
  v.text('hg-hayasa-048', fmtMin(delays[0]))
}

v.done()
