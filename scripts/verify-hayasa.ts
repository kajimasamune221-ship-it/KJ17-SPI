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

// ===== 追加分（hg-hayasa-049〜072） =====

{ // hg-hayasa-049: 光が見えてから4.5秒後に音。音速 秒速340m
  v.num('hg-hayasa-049', 340 * 4.5)
}
{ // hg-hayasa-050: 速さの比7：4、同じ方向に20分歩いて900mの差。Aの道のり
  const ra = 7, rb = 4, gap = 900, min = 20
  // 1分あたりの速さを総当たり（m/分の整数）し、比と差の条件を満たすものを探す
  const sols: number[] = []
  for (let vb = 1; vb <= 300; vb++) {
    const va = (vb * ra) / rb
    if (Math.abs((va - vb) * min - gap) < 1e-9) sols.push(va * min)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-050: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-050', sols[0])
}
{ // hg-hayasa-051: 4.5km、分速160mと分速65mで向かい合う。出会うまでにAがBより多く進む道のり
  const t = 4500 / (160 + 65)
  if (Math.abs(160 * t + 65 * t - 4500) > 1e-9) throw new Error('hg-hayasa-051: 出会っていない')
  v.num('hg-hayasa-051', 160 * t - 65 * t)
}
{ // hg-hayasa-052: 長さ150m・秒速25mの電車が200mのホームを通過
  v.num('hg-hayasa-052', (200 + 150) / 25)
}
{ // hg-hayasa-053: 上り時速6km、下り時速10km。静水での速さ
  const up = 6, down = 10
  const current = (down - up) / 2
  const still = up + current
  if (Math.abs(still + current - down) > 1e-9) throw new Error('hg-hayasa-053: 下りと一致しない')
  v.num('hg-hayasa-053', still)
}
{ // hg-hayasa-054: 56kmを40分、10kmを20分。全体の平均
  v.num('hg-hayasa-054', (56 + 10) / ((40 + 20) / 60))
}
{ // hg-hayasa-055: 1周1,200m、同じ方向、A 分速90m、40分後に初めて追いつく。Bの速さ
  // Bの速さ（m/分の整数）を総当たりし、初めて1周差になる時刻が40分になるもの
  const sols: number[] = []
  for (let b = 1; b < 90; b++) if (Math.abs(1200 / (90 - b) - 40) < 1e-9) sols.push(b)
  if (sols.length !== 1) throw new Error(`hg-hayasa-055: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-055', sols[0])
}
{ // hg-hayasa-056: 9:00スタート、スイム1.5km分速50m、バイク40km時速30km、ラン10km時速12km、切り替え5分×2回
  const legs: [number, number][] = [[1500, 50], [40000, kmhToMpm(30)], [10000, kmhToMpm(12)]]
  const run = legs.reduce((a, [m, mpm]) => a + m / mpm, 0)
  const transitions = (legs.length - 1) * 5
  v.text('hg-hayasa-056', fmtClock(toInt(9 * 60 + run + transitions, 'hg-hayasa-056')))
}
{ // hg-hayasa-057: 4.8km、ランナー秒速4m、自転車時速18km。時間の差
  const runner = 4800 / 4 / 60 // 分
  const bike = (4.8 / 18) * 60 // 分
  v.text('hg-hayasa-057', fmtMin(Math.abs(runner - bike)))
}
{ // hg-hayasa-058: 分速75mで4分遅れ、分速90mで2分前。道のり（mの整数で総当たり）
  const sols: number[] = []
  for (let d = 1; d <= 20000; d++) {
    const open1 = d / 75 - 4 // 家を出てから開館まで（分）
    const open2 = d / 90 + 2
    if (Math.abs(open1 - open2) < 1e-9) sols.push(d)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-058: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-058', sols[0])
}
{ // hg-hayasa-059: 5,000m、A 分速80m、B 分速120m、Bは10分後に5分休む。1秒ごとに追う
  const total = 5000
  const posA = (t: number) => 80 * t
  const posB = (t: number) => (t <= 10 ? 120 * t : t <= 15 ? 1200 : 1200 + 120 * (t - 15))
  let met = -1
  for (let s = 1; s <= 3600; s++) {
    const t = s / 60
    if (posA(t) + posB(t) >= total - 1e-9) { met = t; break }
  }
  if (met < 0) throw new Error('hg-hayasa-059: 出会わない')
  // 式でも確かめる：80t + 120(t-5) = 5000
  if (Math.abs(met - (total + 120 * 5) / 200) > 1e-9) throw new Error('hg-hayasa-059: 式と一致しない')
  v.text('hg-hayasa-059', fmtMin(met) + '後')
}
{ // hg-hayasa-060: 列 分速65m、先生 分速260m、1,560m地点で追いつく。出発の差
  const place = 1560
  const diff = place / 65 - place / 260
  // 差の道のり÷速さの差 でも同じ時間で追いつくか
  if (Math.abs((65 * diff) / (260 - 65) - place / 260) > 1e-9) throw new Error('hg-hayasa-060: 追いかけ算と一致しない')
  v.text('hg-hayasa-060', fmtMin(diff) + '後')
}

// 高速バスの時刻表の組問（hayasa-r3-1）。道のりは起点Pから
{
  const stops = [
    { name: 'P', km: 0, arr: null, dep: '8:30' },
    { name: 'Q', km: 42, arr: '9:06', dep: '9:14' },
    { name: 'R', km: 98, arr: '（ア）', dep: '10:10' },
    { name: 'S', km: 158, arr: '11:00', dep: null },
  ] as const
  for (const id of ['hg-hayasa-061', 'hg-hayasa-062', 'hg-hayasa-063']) {
    const passage = v.get(id).passage ?? ''
    const rows = passage.split('\n').filter((l) => l.trim().startsWith('|')).slice(2)
      .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((s) => s.trim()))
    const want = stops.map((s) => [s.name, `${s.km}km`, s.arr ?? '－', s.dep ?? '－'])
    if (JSON.stringify(rows) !== JSON.stringify(want)) throw new Error(`hayasa-r3-1: ${id} の表が一致しない ${JSON.stringify(rows)}`)
  }
  const [P, Q, R, S] = stops
  // 061: P発車→Q到着の速さ
  const vPQ = (Q.km - P.km) / ((hm(Q.arr) - hm(P.dep)) / 60)
  v.num('hg-hayasa-061', vPQ)
  // 062: Q→Rを同じ速さで走るときのR到着（ア）
  const rArr = hm(Q.dep) + ((R.km - Q.km) / vPQ) * 60
  if (rArr > hm(R.dep)) throw new Error('hg-hayasa-062: 到着が発車より遅い')
  v.text('hg-hayasa-062', fmtClock(toInt(rArr, 'hg-hayasa-062')))
  // 063: 乗用車が8:50にPを出て時速90km。バスに追いつく時刻（1秒ごとに追う）
  const vRS = (S.km - R.km) / ((hm(S.arr) - hm(R.dep)) / 60)
  const bus = (t: number) => {
    if (t <= hm(P.dep)) return 0
    if (t <= hm(Q.arr)) return (vPQ * (t - hm(P.dep))) / 60
    if (t <= hm(Q.dep)) return Q.km
    if (t <= rArr) return Q.km + (vPQ * (t - hm(Q.dep))) / 60
    if (t <= hm(R.dep)) return R.km
    return Math.min(S.km, R.km + (vRS * (t - hm(R.dep))) / 60)
  }
  const carDep = hm('8:50'), carKmh = 90
  const car = (t: number) => (t <= carDep ? 0 : (carKmh * (t - carDep)) / 60)
  let caught = -1
  for (let s = carDep * 60 + 1; s <= hm(S.arr) * 60; s++) {
    const t = s / 60
    if (car(t) >= bus(t) - 1e-9) { caught = t; break }
  }
  if (caught < 0) throw new Error('hg-hayasa-063: 追いつかない')
  // 式でも確かめる：バスがQを出る時点の差÷速さの差
  const gap = Q.km - car(hm(Q.dep))
  if (gap <= 0) throw new Error('hg-hayasa-063: Qの停車中に追いついている')
  const byFormula = hm(Q.dep) + (gap / (carKmh - vPQ)) * 60
  if (Math.abs(byFormula - caught) > 1e-6) throw new Error(`hg-hayasa-063: 式 ${byFormula} と追跡 ${caught} が一致しない`)
  v.text('hg-hayasa-063', fmtClock(toInt(caught, 'hg-hayasa-063')))
}

{ // hg-hayasa-064: 同じ長さの周を時速12km・15km・20kmで1周ずつ。平均の速さ（1周の長さによらない）
  const speeds = [12, 15, 20]
  const avg = (lap: number) => (lap * speeds.length) / speeds.reduce((a, s) => a + lap / s, 0)
  if ([1, 7.5, 60].some((L) => Math.abs(avg(L) - avg(3)) > 1e-9)) throw new Error('hg-hayasa-064: 周の長さで平均が変わる')
  v.num('hg-hayasa-064', avg(60))
}
{ // hg-hayasa-065: 1周1,500m、反対方向に分速140mと110m。45分間に出会う回数（1秒ごとに数える）
  const lap = 1500
  let count = 0
  for (let s = 1; s <= 45 * 60; s++) {
    const prev = Math.floor(((140 + 110) * (s - 1)) / 60 / lap + 1e-12)
    const now = Math.floor(((140 + 110) * s) / 60 / lap + 1e-12)
    count += now - prev
  }
  if (count !== Math.floor(45 / (lap / 250))) throw new Error('hg-hayasa-065: 式と一致しない')
  v.num('hg-hayasa-065', count)
}
{ // hg-hayasa-066: 1,200km、追い風1時間30分、向かい風2時間。無風の速さ
  const tail = 1200 / 1.5, head = 1200 / 2
  const still = (tail + head) / 2, wind = (tail - head) / 2
  if (Math.abs(still + wind - tail) > 1e-9 || Math.abs(still - wind - head) > 1e-9) throw new Error('hg-hayasa-066: 一致しない')
  v.num('hg-hayasa-066', still)
}
{ // hg-hayasa-067: 兄12分・弟18分の道のり。弟の4分後に兄が出発。弟の出発から何分後に追いつくか
  const D = 36 // 道のり（任意の値でよい）
  const vAni = D / 12, vOto = D / 18
  let caught = -1
  for (let s = 1; s <= 18 * 60; s++) {
    const t = s / 60 // 弟の出発からの分
    const ani = t <= 4 ? 0 : vAni * (t - 4)
    if (t > 4 && ani >= vOto * t - 1e-9) { caught = t; break }
  }
  if (caught < 0 || vOto * caught > D) throw new Error('hg-hayasa-067: 公園に着く前に追いつかない')
  v.text('hg-hayasa-067', fmtMin(caught) + '後')
}
{ // hg-hayasa-068: 18kmを時速12kmの予定。20分遅れて出発し、途中から時速18kmで定刻着。速さを上げた地点
  const plan = (18 / 12) * 60
  const sols: number[] = []
  for (let k = 0; k <= 180; k++) {
    const x = k / 10
    const actual = (x / 12 + (18 - x) / 18) * 60
    if (Math.abs(actual - (plan - 20)) < 1e-9) sols.push(x)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-068: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-068', sols[0])
}
{ // hg-hayasa-069: A 分速60m、4分後にB 分速75m。C 分速100mが2人に同時に追いつく出発時刻
  const tMeet = 4 + (60 * 4) / (75 - 60) // Aの出発から
  const place = 60 * tMeet
  if (Math.abs(75 * (tMeet - 4) - place) > 1e-9) throw new Error('hg-hayasa-069: BとAの位置が一致しない')
  const cStart = tMeet - place / 100
  // Cがその時刻より前にAやBに追いつかないか（1秒ごと）
  for (let s = Math.round(cStart * 60) + 1; s < Math.round(tMeet * 60); s++) {
    const t = s / 60
    const c = 100 * (t - cStart)
    if (c >= 60 * t - 1e-9 || c >= 75 * (t - 4) - 1e-9) throw new Error('hg-hayasa-069: 先に追いついてしまう')
  }
  v.text('hg-hayasa-069', fmtMin(cStart) + '後')
}
{ // hg-hayasa-070: A 150m・B 170m、すれ違い8秒、追い越し32秒。Aの時速
  const len = 150 + 170
  const sum = len / 8, diff = len / 32
  v.num('hg-hayasa-070', mpsToKmh((sum + diff) / 2))
}
{ // hg-hayasa-071: A 分速80m・B 分速60m（同じ方向）、C 分速100m（反対方向）。CはAと出会った2分後にBと出会う。1周の長さ
  const sols: number[] = []
  for (let L = 1; L <= 20000; L++) if (Math.abs(L / (100 + 60) - L / (100 + 80) - 2) < 1e-9) sols.push(L)
  if (sols.length !== 1) throw new Error(`hg-hayasa-071: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-071', sols[0])
}
{ // hg-hayasa-072: 流れ時速3km、静水時速12kmで上る途中に帽子を落とし、20分後に引き返して拾う。拾った地点
  // 落とした地点を0、上流を正とする（km、時間）。1秒ごとに追う
  const cur = 3, still = 12, notice = 20 / 60
  const hat = (t: number) => -cur * t
  const boat = (t: number) => (t <= notice ? (still - cur) * t : (still - cur) * notice - (still + cur) * (t - notice))
  let got = -1
  for (let s = 1; s <= 3 * 3600; s++) {
    const t = s / 3600
    if (t > notice && boat(t) <= hat(t) + 1e-9) { got = t; break }
  }
  if (got < 0) throw new Error('hg-hayasa-072: 拾えない')
  v.num('hg-hayasa-072', -hat(got))
}

// ==== r3 追加分（hg-hayasa-073〜）====

{ // hg-hayasa-073: 単位のちがう速さを分速にそろえ、最も速いものを選ぶ（選択肢の文字列から速さを読み取る）
  const toMpm = (c: string): number => {
    let m: RegExpMatchArray | null
    if ((m = c.match(/^時速([\d.]+)km$/))) return kmhToMpm(Number(m[1]))
    if ((m = c.match(/^分速([\d.]+)m$/))) return Number(m[1])
    if ((m = c.match(/^秒速([\d.]+)m$/))) return Number(m[1]) * 60
    if ((m = c.match(/^([\d.]+)mを([\d.]+)秒で進む速さ$/))) return (Number(m[1]) / Number(m[2])) * 60
    throw new Error(`hg-hayasa-073: 読めない選択肢 ${c}`)
  }
  const speeds = v.get('hg-hayasa-073').choices.map(toMpm)
  const best = Math.max(...speeds)
  if (speeds.filter((s) => Math.abs(s - best) < 1e-9).length !== 1) throw new Error('hg-hayasa-073: 最も速いものが1つに決まらない')
  v.match('hg-hayasa-073', (c) => Math.abs(toMpm(c) - best) < 1e-9, `分速${best}m`)
}
{ // hg-hayasa-074: 7:35に家を出て600mを分速75m、4分待ち、6kmを時速30kmのバス
  const t = 600 / 75 + 4 + (6 / 30) * 60
  v.text('hg-hayasa-074', fmtClock(toInt(7 * 60 + 35 + t, 'hg-hayasa-074')))
}
{ // hg-hayasa-075: 20分を分速150m、10分を分速120m。全体の平均
  v.num('hg-hayasa-075', (150 * 20 + 120 * 10) / (20 + 10))
}
{ // hg-hayasa-076: 分速75mと分速85mで向かい合い、21分後に出会う。道の長さ
  const len = (75 + 85) * 21
  if (75 * 21 + 85 * 21 !== len) throw new Error('hg-hayasa-076: 2人の道のりの和と一致しない')
  v.num('hg-hayasa-076', len)
}
{ // hg-hayasa-077: トラック時速40km、15分後にバイク時速60km。追いつく地点（1秒ごとに追う）
  let place = -1
  for (let s = 1; s <= 5 * 3600; s++) {
    const h = s / 3600 // トラックの出発からの時間
    const truck = 40 * h
    const bike = h <= 0.25 ? 0 : 60 * (h - 0.25)
    if (h > 0.25 && bike >= truck - 1e-9) { place = bike; break }
  }
  if (place < 0) throw new Error('hg-hayasa-077: 追いつかない')
  v.num('hg-hayasa-077', place)
}
{ // hg-hayasa-078: 長さ120mの隊列が時速2.4kmで360mの橋を渡る（先頭が橋に入ってから最後尾が出るまで。1秒ごとに追う）
  const len = 120, bridge = 360, mpm = kmhToMpm(2.4)
  let done = -1
  for (let s = 1; s <= 3 * 3600; s++) {
    const tail = (mpm * s) / 60 - len // 先頭が橋の手前の端に着いた時を0とした、最後尾の位置
    if (tail >= bridge - 1e-9) { done = s / 60; break }
  }
  if (done < 0) throw new Error('hg-hayasa-078: 渡り終えない')
  v.text('hg-hayasa-078', fmtMin(done))
}
{ // hg-hayasa-079: 同じ方向に分速85mと分速65m、1時間15分後に初めて追いつく。1周（mの整数で総当たり）
  const t = 60 + 15
  const sols: number[] = []
  for (let L = 1; L <= 20000; L++) {
    // 初めて1周の差がつくのが t 分ちょうど
    if (Math.abs(L / (85 - 65) - t) < 1e-9) sols.push(L)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-079: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-079', sols[0])
}
{ // hg-hayasa-080: 時間の比 兄：弟＝4：5、兄 分速80m。弟の速さ
  const D = 80 * 4 // 道のりを仮に決める（比だけで決まる）
  const younger = D / 5
  if (Math.abs(D / 80 / (D / younger) - 4 / 5) > 1e-9) throw new Error('hg-hayasa-080: 時間の比が4：5にならない')
  v.num('hg-hayasa-080', younger)
}
{ // hg-hayasa-081: 静水 時速12km、流れ 時速4km、16kmを往復
  v.text('hg-hayasa-081', fmtMin((16 / (12 + 4) + 16 / (12 - 4)) * 60))
}

// ロードレースの通過記録の組問（hayasa-r3-2）。道のりはスタートから
{
  const points = [
    { name: 'スタート', km: 0, at: '8:00' },
    { name: '第1チェックポイント', km: 15, at: '8:36' },
    { name: '第2チェックポイント', km: 27, at: '9:12' },
    { name: '第3チェックポイント', km: 45, at: null },
    { name: 'ゴール', km: 60, at: '10:27' },
  ] as const
  for (const id of ['hg-hayasa-082', 'hg-hayasa-083', 'hg-hayasa-084']) {
    const passage = v.get(id).passage ?? ''
    const rows = passage.split('\n').filter((l) => l.trim().startsWith('|')).slice(2)
      .map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((s) => s.trim()))
    const want = points.map((p) => [p.name, `${p.km}km`, p.at ?? '（ア）'])
    if (JSON.stringify(rows) !== JSON.stringify(want)) throw new Error(`hayasa-r3-2: ${id} の表が一致しない ${JSON.stringify(rows)}`)
  }
  const [S, P1, P2, P3, G] = points
  // 082: 第1→第2の速さ
  const v12 = (P2.km - P1.km) / ((hm(P2.at) - hm(P1.at)) / 60)
  v.num('hg-hayasa-082', v12)
  // 083: 第3→ゴールを時速30km。（ア）
  const t3 = hm(G.at) - ((G.km - P3.km) / 30) * 60
  if (t3 <= hm(P2.at)) throw new Error('hg-hayasa-083: 第3の時刻が第2より前')
  v.text('hg-hayasa-083', fmtClock(toInt(t3, 'hg-hayasa-083')))
  // 084: Yが8:12スタート、時速30km。Xに追いつく時刻（1秒ごとに追う）
  const marks = [hm(S.at), hm(P1.at), hm(P2.at), t3, hm(G.at)]
  const kms = points.map((p) => p.km)
  const posX = (t: number) => {
    for (let i = 0; i < 4; i++) if (t <= marks[i + 1]) return kms[i] + ((kms[i + 1] - kms[i]) * (t - marks[i])) / (marks[i + 1] - marks[i])
    return G.km
  }
  const yDep = hm('8:12')
  const posY = (t: number) => (t <= yDep ? 0 : (30 * (t - yDep)) / 60)
  let caught = -1
  for (let s = yDep * 60 + 1; s <= hm(G.at) * 60; s++) {
    const t = s / 60
    if (posY(t) >= posX(t) - 1e-9) { caught = t; break }
  }
  if (caught < 0) throw new Error('hg-hayasa-084: 追いつかない')
  // 式でも確かめる：8:36の差÷速さの差
  const gap = P1.km - posY(hm(P1.at))
  const byFormula = hm(P1.at) + (gap / (30 - v12)) * 60
  if (Math.abs(byFormula - caught) > 1e-6 || caught > hm(P2.at)) throw new Error(`hg-hayasa-084: 式 ${byFormula} と追跡 ${caught} が一致しない`)
  v.text('hg-hayasa-084', fmtClock(toInt(caught, 'hg-hayasa-084')))
}

{ // hg-hayasa-085: 高さ450mを分速600mのエレベーター
  v.text('hg-hayasa-085', fmtMin(450 / 600))
}
{ // hg-hayasa-086: 72kmを時速80km、9kmを時速30km
  v.text('hg-hayasa-086', fmtMin((72 / 80 + 9 / 30) * 60))
}
{ // hg-hayasa-087: 20km、Aは時速4km、1時間15分後に出会う。Bの時速（0.1km/時きざみで総当たり）
  const t = 1 + 15 / 60
  const sols: number[] = []
  for (let k = 1; k <= 600; k++) { const b = k / 10; if (Math.abs((4 + b) * t - 20) < 1e-9) sols.push(b) }
  if (sols.length !== 1) throw new Error(`hg-hayasa-087: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-087', sols[0])
}
{ // hg-hayasa-088: 差20m、A秒速8m・B秒速6m。追いつくまでにAが走る道のり（0.01秒ごとに追う）
  let dist = -1
  for (let k = 1; k <= 100000; k++) { const t = k / 100; if (8 * t >= 20 + 6 * t - 1e-9) { dist = 8 * t; break } }
  if (dist < 0) throw new Error('hg-hayasa-088: 追いつかない')
  v.num('hg-hayasa-088', dist)
}
{ // hg-hayasa-089: 長さ150m・時速54kmの電車が、同じ向きに秒速5mの自転車を追い越す
  v.text('hg-hayasa-089', fmtMin(150 / (54 / 3.6 - 5) / 60))
}
{ // hg-hayasa-090: 1kmを6分40秒のペース。時速
  v.num('hg-hayasa-090', mpsToKmh(1000 / (6 * 60 + 40)))
}
{ // hg-hayasa-091: 歩幅60cm、1分間に125歩。時速
  const mpm = (60 / 100) * 125
  v.num('hg-hayasa-091', (mpm * 60) / 1000)
}
{ // hg-hayasa-092: 8.4km、はじめの3kmを分速60m、全体で1時間30分。残りを走った時速
  const walk = 3000 / 60
  const run = 90 - walk
  if (run <= 0) throw new Error('hg-hayasa-092: 走る時間がない')
  v.num('hg-hayasa-092', (8.4 - 3) / (run / 60))
}
{ // hg-hayasa-093: 行き14kmを時速21km、帰り10kmを時速12km。往復の平均
  v.num('hg-hayasa-093', (14 + 10) / (14 / 21 + 10 / 12))
}
{ // hg-hayasa-094: 4.2km、A分速80m（Pから）、B分速60m（Qから）。出会う地点の真ん中からのずれ
  const D = 4200
  const t = D / (80 + 60)
  const fromP = 80 * t
  if (Math.abs(fromP + 60 * t - D) > 1e-9) throw new Error('hg-hayasa-094: 出会っていない')
  const off = fromP - D / 2
  v.text('hg-hayasa-094', `${off > 0 ? 'Q' : 'P'}側に${Math.abs(off)}m`)
}
{ // hg-hayasa-095: 弟 分速60mで1.8km、兄 分速150m。駅までに追いつける最も遅い出発（1秒きざみで総当たり）
  const D = 1800
  const canCatch = (lagSec: number) => {
    // 兄が出発してから弟が駅に着くまでに、兄が弟の位置以上に達する瞬間があるか（駅で同時も含む）
    const lag = lagSec / 60
    const tEnd = D / 60
    for (let s = lagSec; s <= tEnd * 60; s++) {
      const t = s / 60
      if (150 * (t - lag) >= 60 * t - 1e-9 && t > lag) return true
    }
    return false
  }
  let latest = -1
  for (let s = 1; s <= 30 * 60; s++) if (canCatch(s)) latest = s
  v.text('hg-hayasa-095', fmtMin(latest / 60) + '後')
}
{ // hg-hayasa-096: 1周1,050m、反対方向に分速80mと70m。3回目に出会う地点（Aの向き）。1秒ごとに数える
  const L = 1050
  let count = 0, at = -1
  for (let s = 1; s <= 3600 * 3; s++) {
    const sum = ((80 + 70) * s) / 60
    const prev = ((80 + 70) * (s - 1)) / 60
    count += Math.floor(sum / L + 1e-12) - Math.floor(prev / L + 1e-12)
    if (count >= 3) { at = ((80 * s) / 60) % L; break }
  }
  if (at < 0) throw new Error('hg-hayasa-096: 3回出会わない')
  v.num('hg-hayasa-096', at)
}

{ // hg-hayasa-097: 分速80mで15分の道を時速16kmの自転車で
  v.text('hg-hayasa-097', fmtMin((80 * 15) / kmhToMpm(16)))
}
{ // hg-hayasa-098: 9:00から、待ち2分・リフト1.5kmを分速250m・滑り1.5kmを分速500m。正午までに滑り終える回数（1回分ずつ時間を足していく）
  let t = 0, done = 0
  for (;;) {
    t += 2 + 1500 / 250 + 1500 / 500
    if (t > 180 + 1e-9) break
    done++
  }
  v.num('hg-hayasa-098', done)
}
{ // hg-hayasa-099: 8km、停車を含め平均時速16km、走行は時速20km、途中9か所で同じだけ停車。1か所あたり（秒の整数で総当たり）
  const sols: number[] = []
  for (let sec = 1; sec <= 600; sec++) {
    const total = (8 / 20) * 60 + (9 * sec) / 60 // 走る時間＋停車時間（分）
    if (Math.abs(8 / (total / 60) - 16) < 1e-9) sols.push(sec)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-099: 解が1つに決まらない ${sols}`)
  v.text('hg-hayasa-099', fmtMin(sols[0] / 60))
}
{ // hg-hayasa-100: 6km、A分速200m（Pから）、B分速150m（Qから）。真ん中で出会うためのAの出発の遅れ（1秒きざみで総当たり）
  const sols: number[] = []
  for (let s = 0; s <= 60 * 60; s++) {
    const lag = s / 60
    const t = (6000 + 200 * lag) / (200 + 150) // Bの出発からの出会う時刻（200(t－lag)＋150t＝6000）
    if (t >= lag && Math.abs(150 * t - 3000) < 1e-9) sols.push(lag)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-100: 解が1つに決まらない ${sols}`)
  v.text('hg-hayasa-100', fmtMin(sols[0]) + '後')
}
{ // hg-hayasa-101: A東へ分速60m、B西へ分速90m。10分後にBが向きを変え分速210m。追いつく時刻（1秒ごとに追う）
  const posA = (t: number) => 60 * t
  const posB = (t: number) => (t <= 10 ? -90 * t : -900 + 210 * (t - 10))
  let caught = -1
  for (let s = 1; s <= 3 * 3600; s++) { const t = s / 60; if (t > 10 && posB(t) >= posA(t) - 1e-9) { caught = t; break } }
  if (caught < 0) throw new Error('hg-hayasa-101: 追いつかない')
  v.text('hg-hayasa-101', fmtMin(caught) + '後')
}
{ // hg-hayasa-102: 1周2,100m、同じ方向に分速100mと70m。初めて追いつく地点（1秒ごとに追う）
  const L = 2100
  let at = -1
  for (let s = 1; s <= 5 * 3600; s++) {
    const t = s / 60
    if (100 * t - 70 * t >= L - 1e-9) { at = (100 * t) % L; if (L - at < 1e-9) at = 0; break }
  }
  if (at < 0) throw new Error('hg-hayasa-102: 追いつかない')
  if (Math.abs(((70 * L) / 30) % L - at) > 1e-9) throw new Error('hg-hayasa-102: Bの位置と一致しない')
  v.num('hg-hayasa-102', at)
}
{ // hg-hayasa-103: 長さ300m・時速108km、完全に隠れていた時間40秒。トンネルの長さ（mの整数で総当たり）
  const sols: number[] = []
  for (let T = 301; T <= 20000; T++) if (Math.abs((T - 300) / (108 / 3.6) - 40) < 1e-9) sols.push(T)
  if (sols.length !== 1) throw new Error(`hg-hayasa-103: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-103', sols[0])
}
{ // hg-hayasa-104: 人の前を6秒、240mのホームを18秒。時速（秒速0.1mきざみ・列車の長さを総当たり）
  const sols: number[] = []
  for (let k = 1; k <= 1000; k++) {
    const mps = k / 10
    const len = mps * 6
    if (Math.abs((240 + len) / mps - 18) < 1e-9) sols.push(mps)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-104: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-104', mpsToKmh(sols[0]))
}
{ // hg-hayasa-105: A 30分、B 45分の道のりを向かい合って同時に。出会うまで（道のりの値によらない）
  const meet = (D: number) => D / (D / 30 + D / 45)
  if ([1, 7, 2.5].some((D) => Math.abs(meet(D) - meet(90)) > 1e-9)) throw new Error('hg-hayasa-105: 道のりで答えが変わる')
  v.text('hg-hayasa-105', fmtMin(meet(90)) + '後')
}
{ // hg-hayasa-106: ふだん36分、速さを2割落とす
  const D = 36 // ふだんの速さを1とした道のり
  v.text('hg-hayasa-106', fmtMin(D / (1 - 0.2)))
}
{ // hg-hayasa-107: P（上流）とQ 30km、A静水15km/時がP→Q、B静水10km/時がQ→P、流れ3km/時。出会う地点（Pから）
  const a = 15 + 3, b = 10 - 3
  const t = 30 / (a + b)
  if (Math.abs(t - 30 / (15 + 10)) > 1e-9) throw new Error('hg-hayasa-107: 静水の和と時間が一致しない')
  v.num('hg-hayasa-107', a * t)
}
{ // hg-hayasa-108: 24kmを上るのに、ふだん2時間、流れが2倍の日は3時間。静水での速さ（0.1km/時きざみで総当たり）
  const sols: number[] = []
  for (let i = 1; i <= 500; i++) for (let j = 1; j < i; j++) {
    const x = i / 10, y = j / 10
    if (x - 2 * y <= 0) continue
    if (Math.abs(24 / (x - y) - 2) < 1e-9 && Math.abs(24 / (x - 2 * y) - 3) < 1e-9) sols.push(x)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-108: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-108', sols[0])
}

{ // hg-hayasa-109: 上り時速3km・下り時速5km、A→B 1時間54分・B→A 2時間6分。Aから峠まで（0.1kmきざみで総当たり）
  const sols: number[] = []
  for (let i = 1; i <= 200; i++) for (let j = 1; j <= 200; j++) {
    const x = i / 10, y = j / 10
    const go = (x / 3 + y / 5) * 60, back = (y / 3 + x / 5) * 60
    if (Math.abs(go - 114) < 1e-9 && Math.abs(back - 126) < 1e-9) sols.push(x)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-109: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-109', sols[0])
}
{ // hg-hayasa-110: 24km。Aは時間の前半を時速12km・後半を時速8km、Bは道のりの前半を時速12km・後半を時速8km
  // Aの所要時間：1秒ごとに、その時刻までに進んだ道のりを調べる（前半・後半は全体の時間で決まるので、T を総当たり）
  let tA = -1
  for (let s = 1; s <= 5 * 3600; s++) {
    const T = s / 3600
    if (Math.abs(12 * (T / 2) + 8 * (T / 2) - 24) < 1e-9) { tA = T; break }
  }
  const tB = 12 / 12 + 12 / 8
  if (tA < 0) throw new Error('hg-hayasa-110: Aの時間が決まらない')
  const diff = toInt((tB - tA) * 60, 'hg-hayasa-110')
  v.text('hg-hayasa-110', diff === 0 ? '2人は同時に着いた' : `${diff > 0 ? 'A' : 'B'}さんが${Math.abs(diff)}分早く着いた`)
}
{ // hg-hayasa-111: 時速4kmで歩き時速12kmで走って平均時速8km。走った道のり：歩いた道のり（全体を1として総当たり）
  const sols: [number, number][] = []
  for (let k = 1; k < 1000; k++) {
    const walk = k / 1000, run = 1 - walk
    if (Math.abs(1 / (walk / 4 + run / 12) - 8) < 1e-9) sols.push([run, walk])
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-111: 解が1つに決まらない ${sols}`)
  const [run, walk] = sols[0].map((x) => Math.round(x * 1000))
  const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y))
  const g = gcd(run, walk)
  v.text('hg-hayasa-111', `${run / g}：${walk / g}`)
}
{ // hg-hayasa-112: 2.1km、同時に向かい合うと14分、Aだけ2倍で10分。Bの速さ（分速の整数で総当たり）
  const sols: number[] = []
  for (let a = 1; a <= 300; a++) for (let b = 1; b <= 300; b++) {
    if (Math.abs(2100 / (a + b) - 14) < 1e-9 && Math.abs(2100 / (2 * a + b) - 10) < 1e-9) sols.push(b)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-112: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-112', sols[0])
}
{ // hg-hayasa-113: Bの10分後にA（分速90m）が出て20分後に追いつく。Bの6分後にCが出て18分後に追いつく。Cの速さ
  const bs: number[] = []
  for (let b = 1; b < 90; b++) if (Math.abs(90 * 20 - b * (10 + 20)) < 1e-9) bs.push(b)
  if (bs.length !== 1) throw new Error(`hg-hayasa-113: Bの速さが決まらない ${bs}`)
  const cs: number[] = []
  for (let c = bs[0] + 1; c <= 300; c++) if (Math.abs(c * 18 - bs[0] * (6 + 18)) < 1e-9) cs.push(c)
  if (cs.length !== 1) throw new Error(`hg-hayasa-113: Cの速さが決まらない ${cs}`)
  v.num('hg-hayasa-113', cs[0])
}
{ // hg-hayasa-114: 1周1,500m、同じ方向に分速90mと60m。10分後にBだけ向きを変える。出会う時刻（1秒ごと、周の上の位置で追う）
  const L = 1500
  const posA = (t: number) => 90 * t
  const posB = (t: number) => (t <= 10 ? 60 * t : 600 - 60 * (t - 10))
  // 2人の位置の差が L の倍数になった瞬間が出会い（出発の瞬間を除く）
  const lap = (t: number) => Math.floor((posA(t) - posB(t)) / L + 1e-9)
  let met = -1
  for (let s = 1; s <= 3 * 3600; s++) { const t = s / 60; if (lap(t) !== lap((s - 1) / 60) || Math.abs((posA(t) - posB(t)) % L) < 1e-9) { met = t; break } }
  if (met < 0) throw new Error('hg-hayasa-114: 出会わない')
  v.text('hg-hayasa-114', fmtMin(met) + '後')
}
{ // hg-hayasa-115: 反対方向、速さの比5：3。2回目に出会うまでにAはBより480m多く歩いた。1周（mの整数で総当たり）
  const sols: number[] = []
  for (let L = 1; L <= 20000; L++) {
    const t2 = (2 * L) / (5 + 3) // 速さを5と3（m/単位時間）としたときの2回目の時刻
    if (Math.abs(5 * t2 - 3 * t2 - 480) < 1e-9) sols.push(L)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-115: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-115', sols[0])
}
{ // hg-hayasa-116: 秒速2mの人を追い越すのに15秒、反対向きに秒速2mの人とすれ違うのに12秒。列車の長さ（秒速0.1mきざみ）
  const sols: number[] = []
  for (let k = 21; k <= 1000; k++) {
    const vt = k / 10
    if (Math.abs((vt - 2) * 15 - (vt + 2) * 12) < 1e-9) sols.push((vt - 2) * 15)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-116: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-116', sols[0])
}
{ // hg-hayasa-117: 80m走でAがゴールしたときBは16m手前。同時にゴールするためにAを下げる距離（0.1mきざみ）
  const vA = 80, vB = 80 - 16 // 同じ時間に走る道のり＝速さ（単位時間あたり）
  const sols: number[] = []
  for (let k = 0; k <= 1000; k++) { const x = k / 10; if (Math.abs((80 + x) / vA - 80 / vB) < 1e-9) sols.push(x) }
  if (sols.length !== 1) throw new Error(`hg-hayasa-117: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-117', sols[0])
}
{ // hg-hayasa-118: 1回目はPから1.8km、2回目はQから1.2km。PQ間（0.1kmきざみで総当たりし、往復を追って確かめる）
  const reflect = (s: number, L: number) => { const r = s % (2 * L); return r <= L ? r : 2 * L - r }
  const secondMeet = (L: number) => {
    const a = 1.8, b = L - 1.8 // 1回目までの時間を1としたときの速さ
    const f = (t: number) => reflect(a * t, L) - (L - reflect(b * t, L))
    let count = 0, prev = f(0)
    const dt = 1e-4
    for (let t = dt; t <= 20; t += dt) {
      const cur = f(t)
      if (cur === 0 || Math.sign(cur) !== Math.sign(prev)) {
        // 2分法で出会いの時刻を詰める
        let lo = t - dt, hi = t
        for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (Math.sign(f(mid)) === Math.sign(f(lo))) lo = mid; else hi = mid }
        count++
        if (count === 2) return a * hi >= L && b * hi >= L ? reflect(a * hi, L) : NaN // 2人とも折り返したあとの出会いだけを認める
        t = hi + dt
        prev = f(t)
        continue
      }
      prev = cur
    }
    return NaN
  }
  const sols: number[] = []
  for (let k = 19; k <= 200; k++) {
    const L = k / 10
    const p = secondMeet(L)
    if (Math.abs(p - (L - 1.2)) < 1e-6) sols.push(L)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-118: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-118', sols[0])
}
{ // hg-hayasa-119: 下りの時間＝上りの時間×3/5、流れ時速3km。静水での速さ（0.1km/時きざみ）
  const sols: number[] = []
  for (let k = 31; k <= 1000; k++) {
    const s = k / 10
    const D = 1 // 道のりは何でもよい
    if (Math.abs(D / (s + 3) - (D / (s - 3)) * (3 / 5)) < 1e-9) sols.push(s)
  }
  if (sols.length !== 1) throw new Error(`hg-hayasa-119: 解が1つに決まらない ${sols}`)
  v.num('hg-hayasa-119', sols[0])
}
{ // hg-hayasa-120: 上り3時間・下り2時間。静水での速さが半分の日の上りの時間（道のりによらない）
  const upTime = (D: number) => {
    const up = D / 3, down = D / 2
    const still = (up + down) / 2, cur = (down - up) / 2
    return D / (still / 2 - cur)
  }
  if ([6, 13, 50].some((D) => Math.abs(upTime(D) - upTime(24)) > 1e-9)) throw new Error('hg-hayasa-120: 道のりで答えが変わる')
  v.text('hg-hayasa-120', fmtMin(upTime(24) * 60))
}

// ---- r4 追加（hg-hayasa-121〜）ここから ----
/** 条件を満たす値を候補から総当たりで探し、ちょうど1つであることを確かめる */
function only1<T>(id: string, cands: T[], ok: (x: T) => boolean): T {
  const sols = cands.filter(ok)
  if (sols.length !== 1) throw new Error(`${id}: 解が1つに決まらない（${sols.length}個: ${sols.slice(0, 5).join(', ')}）`)
  return sols[0]
}
/** from から to まで step きざみの候補（小数の誤差をなくすため、整数で数えてから割る） */
function grid(from: number, to: number, step: number): number[] {
  const out: number[] = []
  const n = Math.round((to - from) / step)
  for (let i = 0; i <= n; i++) out.push(Math.round((from + i * step) * 1e6) / 1e6)
  return out
}
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9
/** 時速(km) → 秒速(m) */
const kmh2mps = (kmh: number) => (kmh * 1000) / 3600

{ // hg-hayasa-121: 時速252kmで1秒間に進む道のり
  v.num('hg-hayasa-121', (252 * 1000) / 3600)
}
{ // hg-hayasa-122: 分速70mで40分、10分休み、分速60mで25分。歩いた道のり（km）
  v.num('hg-hayasa-122', (70 * 40 + 0 * 10 + 60 * 25) / 1000)
}
{ // hg-hayasa-123: 11.2km、時速6kmと8kmで向かい合う
  v.text('hg-hayasa-123', fmtMin((11.2 / (6 + 8)) * 60) + '後')
}
{ // hg-hayasa-124: バス時速72km、5分後に乗用車時速90km。乗用車が出てから追いつくまで（1秒ごとに位置を追う）
  const bus = (s: number) => (72 / 3600) * s // km（バスの出発から s 秒）
  const car = (s: number) => (s < 300 ? 0 : (90 / 3600) * (s - 300))
  let s = 301
  while (car(s) < bus(s) - 1e-9) s++
  v.text('hg-hayasa-124', fmtMin((s - 300) / 60) + '後')
}
{ // hg-hayasa-125: トラック12m・時速72km、乗用車4m・時速90km。追い越しにかかる秒数（0.1秒ごとに位置を追う）
  // 乗用車の先頭がトラックの最後尾に並んだ瞬間を0秒とし、先頭どうしの位置で考える
  const truckFront0 = 12, carFront0 = 0
  let t = 0
  for (let k = 0; k <= 100000; k++) {
    t = k / 10
    const carRear = carFront0 + kmh2mps(90) * t - 4
    const truckFront = truckFront0 + kmh2mps(72) * t
    if (carRear >= truckFront - 1e-9) break
  }
  v.num('hg-hayasa-125', t)
}
{ // hg-hayasa-126: 道のりの3/4を時速12km、1/4を時速6km。平均の速さ（全体の道のりによらない）
  const avg = (D: number) => D / ((D * 3) / 4 / 12 + D / 4 / 6)
  if ([1, 7, 100].some((D) => !near(avg(D), avg(24)))) throw new Error('hg-hayasa-126: 道のりで平均が変わる')
  v.num('hg-hayasa-126', avg(24))
}
{ // hg-hayasa-127: 反対方向に分速75mと65m、2回目に出会うのが30分後。1周（mの整数で総当たり）
  const L = only1('hg-hayasa-127', grid(1, 20000, 1), (L) => near((2 * L) / (75 + 65), 30))
  v.num('hg-hayasa-127', L)
}
{ // hg-hayasa-128: 速さの比 行き：帰り＝2：3、往復40分、帰り分速90m。片道（mの整数で総当たり）
  const back = 90, go = (back * 2) / 3
  const d = only1('hg-hayasa-128', grid(1, 10000, 1), (d) => near(d / go + d / back, 40))
  v.num('hg-hayasa-128', d)
}
{ // hg-hayasa-129: 動く歩道 立つと60秒、歩くと24秒。動かない通路を歩く秒数（長さによらない）
  const walkTime = (L: number) => L / (L / 24 - L / 60)
  if ([50, 84, 300].some((L) => !near(walkTime(L), walkTime(120)))) throw new Error('hg-hayasa-129: 長さで答えが変わる')
  v.text('hg-hayasa-129', fmtMin(walkTime(120) / 60))
}
{ // hg-hayasa-130: A80・B60（P→Q）、C70（Q→P）。CはAと出会って4分後にBと出会う。PQ（mの整数で総当たり）
  const D = only1('hg-hayasa-130', grid(1, 30000, 1), (D) => near(D / (60 + 70) - D / (80 + 70), 4))
  v.num('hg-hayasa-130', D)
}
{ // hg-hayasa-131: 1周1,500m、反対方向で6分後に出会う。Aが1周したときBはあと500m。Aの速さ（分速の整数で総当たり）
  const cands = grid(1, 500, 1).flatMap((a) => grid(1, 500, 1).map((b) => [a, b] as [number, number]))
  const [a] = only1('hg-hayasa-131', cands, ([a, b]) => near((a + b) * 6, 1500) && near(b * (1500 / a), 1500 - 500))
  v.num('hg-hayasa-131', a)
}
{ // hg-hayasa-132: 兄の速さは弟の4/3倍。弟は5分早く出て2分遅く着く。弟の時間（0.01分きざみで総当たり）
  const T = only1('hg-hayasa-132', grid(0.01, 200, 0.01), (T) => {
    const elder = T / (4 / 3) // 同じ道のりなので時間は速さに反比例
    return near(T - (5 + elder), 2)
  })
  v.num('hg-hayasa-132', T)
}

// 鉄道の組問（hayasa-r4-1）：時刻表と道のり。passage の表と一致することも確かめる
{
  const st = [
    { name: 'A駅', km: 0 }, { name: 'B駅', km: 12 }, { name: 'C駅', km: 30 }, { name: 'D駅', km: 45 },
  ]
  // [着, 発]（始発は着なし、終点は発なし）
  const down: [string | null, string | null][] = [[null, '9:00'], ['9:15', '9:17'], ['9:41', '9:43'], ['10:01', null]]
  const up: [string | null, string | null][] = [['10:14', null], ['9:57', '9:59'], ['9:31', '9:33'], [null, '9:13']]
  const cell = ([a, d]: [string | null, string | null]) => (a && d ? `${a}着・${d}発` : a ? `${a}着` : `${d}発`)
  for (const id of ['hg-hayasa-133', 'hg-hayasa-134', 'hg-hayasa-135']) {
    const p = v.get(id).passage ?? ''
    st.forEach((s, i) => {
      const line = `| ${s.name} | ${s.km}km | ${cell(down[i])} | ${cell(up[i])} |`
      if (!p.includes(line)) throw new Error(`${id}: 表の行が検算データと違う: ${line}`)
    })
  }
  /** 時刻（分）→ A駅からの位置（km）。stops は通る順の [位置, 着, 発] */
  const posFn = (stops: [number, number | null, number | null][]) => (t: number): number | null => {
    for (let i = 0; i < stops.length; i++) {
      const [x, a, d] = stops[i]
      if (a !== null && d !== null && t >= a && t <= d) return x // 停車中
      if (i + 1 < stops.length) {
        const [x2, a2] = stops[i + 1]
        const dep = d!
        if (t >= dep && t <= a2!) return x + ((x2 - x) * (t - dep)) / (a2! - dep)
      }
    }
    return null // 走っていない
  }
  const h = (s: string | null) => (s === null ? null : hm(s))
  const downStops = st.map((s, i) => [s.km, h(down[i][0]), h(down[i][1])] as [number, number | null, number | null])
  const upStops = st.map((s, i) => [s.km, h(up[i][0]), h(up[i][1])] as [number, number | null, number | null]).reverse()

  // hg-hayasa-133: 上り D→C の速さ
  const [dKm, , dDep] = upStops[0], [cKm, cArr] = upStops[1]
  v.num('hg-hayasa-133', (dKm - cKm) / ((cArr! - dDep!) / 60))

  // hg-hayasa-134: 下りがBを3分遅れで出て、B→Cを時速54km
  const bDep = downStops[1][2]! + 3
  v.text('hg-hayasa-134', fmtClock(bDep + ((downStops[2][0] - downStops[1][0]) / 54) * 60))

  // hg-hayasa-135: すれ違う時刻（1秒ごとに2本の位置を比べ、下りが上りを越えた最初の時刻）
  const pd = posFn(downStops), pu = posFn(upStops)
  let meet = -1
  for (let s = 9 * 3600; s <= 10 * 3600 + 30 * 60; s++) {
    const t = s / 60
    const a = pd(t), b = pu(t)
    if (a !== null && b !== null && a >= b - 1e-9) { meet = t; break }
  }
  if (meet < 0 || Math.abs(meet - Math.round(meet)) > 1e-9) throw new Error(`hg-hayasa-135: すれ違いの時刻が分で割り切れない ${meet}`)
  v.text('hg-hayasa-135', fmtClock(Math.round(meet)))
}

{ // hg-hayasa-136: 2.2kmを秒速5m
  v.text('hg-hayasa-136', fmtMin(2200 / 5 / 60))
}
{ // hg-hayasa-137: 長さ180m・時速72kmの列車が1,020mのトンネルを通過
  v.text('hg-hayasa-137', fmtMin((1020 + 180) / kmh2mps(72) / 60))
}
{ // hg-hayasa-138: はじめの15分で3.5km、全部で45分、全体の平均時速16km。残りの道のり（0.1kmきざみで総当たり）
  const first = 3.5, firstMin = 15, totalMin = 45, avg = 16
  const r = only1('hg-hayasa-138', grid(0.1, 50, 0.1), (r) => near((first + r) / (totalMin / 60), avg))
  // 残りの区間の速さが現実的（自転車で時速30km未満）であることも確かめる
  const restKmh = r / ((totalMin - firstMin) / 60)
  if (!(restKmh > 0 && restKmh < 30)) throw new Error(`hg-hayasa-138: 残りの区間の速さが不自然 ${restKmh}`)
  v.num('hg-hayasa-138', r)
}
{ // hg-hayasa-139: 2.8km、7:20出発、1.6kmを分速80m。7:50の2分前に着く走る速さ（分速の整数で総当たり）
  const s = only1('hg-hayasa-139', grid(1, 1000, 1), (s) => near(hm('7:20') + 1600 / 80 + (2800 - 1600) / s, hm('7:50') - 2))
  v.num('hg-hayasa-139', s)
}
{ // hg-hayasa-140: A時速18km、1.2km後ろのB時速24km。追い越したあと600m離れるまで（1秒ごと、mで追う）
  let t = -1
  let passed = false
  for (let s = 1; s <= 4 * 3600; s++) {
    const a = 1200 + (18000 / 3600) * s, b = (24000 / 3600) * s
    if (b > a + 1e-9) passed = true
    if (passed && b - a >= 600 - 1e-9) { t = s / 60; break }
  }
  v.text('hg-hayasa-140', fmtMin(t) + '後')
}
{ // hg-hayasa-141: 4.8km、分速70mと90mで向かい合う。出会ったあと1.6km離れる時刻（1秒ごと）
  let t = -1
  for (let s = 1; s <= 3 * 3600; s++) {
    const m = s / 60
    const a = 70 * m, b = 4800 - 90 * m // Aの出発点からの位置
    if (a <= 4800 && b >= 0 && a - b >= 1600 - 1e-9) { t = m; break }
  }
  v.text('hg-hayasa-141', fmtMin(t) + '後')
}
{ // hg-hayasa-142: 縮尺1：25,000で12cm、時速4.5km
  const km = (12 * 25000) / 100 / 1000
  v.text('hg-hayasa-142', fmtMin((km / 4.5) * 60))
}
{ // hg-hayasa-143: 列車150m、渡り始め〜渡り終わり36秒、全体が鉄橋の上24秒。鉄橋（秒速0.1mきざみ・mの整数）
  const cands: [number, number][] = []
  for (const sp of grid(0.1, 100, 0.1)) {
    const x = 36 * sp - 150
    if (x > 150 && Math.abs(x - Math.round(x)) < 1e-6) cands.push([Math.round(x), sp])
  }
  const [x] = only1('hg-hayasa-143', cands, ([x, sp]) => near(x - 150, 24 * sp))
  v.num('hg-hayasa-143', x)
}
{ // hg-hayasa-144: いかだ（時速2km）がPから、船（静水8km）がQ（12km下流）から。出会って引き返しQに戻るまで（1秒ごと）
  const cur = 2, still = 8, L = 12
  let s = 0, raft = 0, ship = L, phase = 0
  while (s < 10 * 3600) {
    s++
    raft += cur / 3600
    ship += phase === 0 ? -(still - cur) / 3600 : (still + cur) / 3600
    if (phase === 0 && ship <= raft + 1e-9) phase = 1
    else if (phase === 1 && ship >= L - 1e-9) break
  }
  v.text('hg-hayasa-144', fmtMin(s / 60) + '後')
}

{ // hg-hayasa-145: 1周3.6km、同じ方向に時速10kmと8km。初めて追いつくまで（1秒ごと、mで追う）
  let s = 1
  while ((10000 / 3600) * s - (8000 / 3600) * s < 3600 - 1e-9) s++
  v.text('hg-hayasa-145', fmtMin(s / 60) + '後')
}
{ // hg-hayasa-146: 反対向きに15分で2,400m、速さの比 兄：弟＝9：7。弟の速さ（分速の整数で総当たり）
  const b = only1('hg-hayasa-146', grid(1, 500, 1), (b) => near((b * 9) / 7 * 15 + b * 15, 2400))
  v.num('hg-hayasa-146', b)
}
{ // hg-hayasa-147: 静水16km/時、流れ4km/時、18km上る
  v.text('hg-hayasa-147', fmtMin((18 / (16 - 4)) * 60))
}
{ // hg-hayasa-148: 10:43出発、時速16kmで6.4km、15分買い物、分速70mで840m
  v.text('hg-hayasa-148', fmtClock(hm('10:43') + (6.4 / 16) * 60 + 15 + 840 / 70))
}
{ // hg-hayasa-149: 同じ長さの列車、時速72kmと90kmですれ違うのに8秒。1本の長さ（mの整数で総当たり）
  const L = only1('hg-hayasa-149', grid(1, 2000, 1), (L) => near((L + L) / (kmh2mps(72) + kmh2mps(90)), 8))
  v.num('hg-hayasa-149', L)
}
{ // hg-hayasa-150: 12km、休み1時間、休みを含めた平均時速2.4km。歩く速さ（0.01km/時きざみ）
  const w = only1('hg-hayasa-150', grid(0.01, 20, 0.01), (w) => near(12 / (12 / w + 1), 2.4))
  v.num('hg-hayasa-150', w)
}
{ // hg-hayasa-151: いつも30分。途中を1.5倍の速さで歩き4分早く着いた。1.5倍で歩いた時間（いつもの時間 x を0.01分きざみで総当たり）
  const x = only1('hg-hayasa-151', grid(0.01, 30, 0.01), (x) => near(30 - ((30 - x) + x / 1.5), 4))
  v.text('hg-hayasa-151', fmtMin(x / 1.5) + '間')
}
{ // hg-hayasa-152: Aは10:00に時速5km、Bは時速20kmで追い10:48に追いつく。Bの出発時刻（1分ごとに総当たり）
  const catchT = hm('10:48')
  const start = only1('hg-hayasa-152', grid(hm('10:00'), catchT - 1, 1), (b) => near((20 * (catchT - b)) / 60, (5 * (catchT - hm('10:00'))) / 60))
  v.text('hg-hayasa-152', fmtClock(start))
}
{ // hg-hayasa-153: 流れ2km/時、上り2時間30分・下り1時間30分。道のり（静水での速さを0.1km/時きざみで総当たり）
  const s = only1('hg-hayasa-153', grid(2.1, 100, 0.1), (s) => near((s - 2) * 2.5, (s + 2) * 1.5))
  v.num('hg-hayasa-153', (s - 2) * 2.5)
}
{ // hg-hayasa-154: 時速72kmで岩壁に向かう車、4秒後にこだま、音速340m/秒。鳴らした地点から岩壁（mの整数で総当たり）
  // 音は時刻 D/340 に岩壁に着き、その後は位置 2D－340t。車の位置は 20t。出会う時刻が4秒になる D を探す
  const car = kmh2mps(72)
  const D = only1('hg-hayasa-154', grid(1, 5000, 1), (D) => near((2 * D) / (340 + car), 4) && 4 >= D / 340)
  v.num('hg-hayasa-154', D)
}
{ // hg-hayasa-155: 歩くと分速80mで36分。途中まで歩き、3分待ち、時速24kmのバスで9分早く着く。歩いた道のり（mの整数）
  const total = 80 * 36, bus = 24000 / 60
  const x = only1('hg-hayasa-155', grid(0, total, 1), (x) => near(x / 80 + 3 + (total - x) / bus, 36 - 9))
  v.num('hg-hayasa-155', x)
}
{ // hg-hayasa-156: 行き時速4km、30分休み、帰り時速6km、休みを含めた平均時速4km。往復の道のり（片道0.01kmきざみ）
  const d = only1('hg-hayasa-156', grid(0.01, 50, 0.01), (d) => near((2 * d) / (d / 4 + 0.5 + d / 6), 4))
  v.num('hg-hayasa-156', 2 * d)
}

{ // hg-hayasa-157: 5.4km、時速15kmと12kmで向かい合う。Bが走った道のり
  v.num('hg-hayasa-157', 12 * (5.4 / (15 + 12)))
}
{ // hg-hayasa-158: Aは橋から分速70m、Bは橋の下流800mから分速110m、同じ向き。追いつく地点（橋から上流へ。1秒ごと）
  let s = 0
  while (-800 + (110 / 60) * s < (70 / 60) * s - 1e-9) s++
  v.num('hg-hayasa-158', (70 / 60) * s)
}
{ // hg-hayasa-159: 時速54kmで300mの鉄橋を渡るのに28秒。列車の長さ（mの整数で総当たり）
  const L = only1('hg-hayasa-159', grid(1, 2000, 1), (L) => near((300 + L) / kmh2mps(54), 28))
  v.num('hg-hayasa-159', L)
}
{ // hg-hayasa-160: 3kmを30分、6kmを20分。平均の速さ
  v.num('hg-hayasa-160', (3 + 6) / ((30 + 20) / 60))
}
{ // hg-hayasa-161: 1.8km、A分速80m・B時速6km・C秒速1.2m。最初と最後の差
  const times = [1800 / 80, 1800 / ((6 * 1000) / 60), 1800 / (1.2 * 60)]
  v.text('hg-hayasa-161', fmtMin(Math.max(...times) - Math.min(...times)))
}
{ // hg-hayasa-162: 12kmの地点までは時速9km、そこからは時速12km。2時間後の位置（1秒ごとに位置を追う・mで計算）
  const change = 12000, slow = 9000 / 3600, fast = 12000 / 3600, course = 30000
  let pos = 0
  for (let s = 1; s <= 2 * 3600; s++) {
    // この1秒の間に12kmの地点をまたぐときは、またぐ前を遅い速さ、あとを速い速さで進む
    if (pos >= change - 1e-9) pos += fast
    else if (pos + slow <= change + 1e-9) pos += slow
    else { const rest = 1 - (change - pos) / slow; pos = change + fast * rest }
  }
  if (pos > course) throw new Error('hg-hayasa-162: 2時間後にコースの外に出ている')
  v.num('hg-hayasa-162', Math.round(pos * 1e6) / 1e6 / 1000)
}
{ // hg-hayasa-163: 5.4km、Aは分速90m、Bは分速60mで向かい合う。出会ってからAがQに着くまで（1秒ごと）
  let s = 0
  while ((90 / 60) * s + (60 / 60) * s < 5400 - 1e-9) s++
  const rest = 5400 - (90 / 60) * s
  v.text('hg-hayasa-163', fmtMin(rest / 90) + '後')
}
{ // hg-hayasa-164: 1周400m、Aは1周60秒・Bは1周84秒、同じ方向。1周の差がつくまで（1秒ごと）
  let s = 1
  while (s / 60 - s / 84 < 1 - 1e-9) s++
  v.text('hg-hayasa-164', fmtMin(s / 60) + '後')
}
{ // hg-hayasa-165: A分速90m（20分後から15分休む）、B分速60m。休んだあとのAがBに追いつく時刻（1秒ごと）
  const posA = (m: number) => (m <= 20 ? 90 * m : m <= 35 ? 1800 : 1800 + 90 * (m - 35))
  const posB = (m: number) => 60 * m
  let passed = false, t = -1
  for (let s = 1; s <= 5 * 3600; s++) {
    const m = s / 60
    if (posB(m) > posA(m) + 1e-9) passed = true
    if (passed && m > 35 && posA(m) >= posB(m) - 1e-9) { t = m; break }
  }
  v.text('hg-hayasa-165', fmtMin(t) + '後')
}
{ // hg-hayasa-166: 1周1,200m、A分速200m、B分速150m（10分後から4分休む）、同じ方向。1周の差がつくまで（1秒ごと）
  const posA = (m: number) => 200 * m
  const posB = (m: number) => (m <= 10 ? 150 * m : m <= 14 ? 1500 : 1500 + 150 * (m - 14))
  let s = 1
  while (posA(s / 60) - posB(s / 60) < 1200 - 1e-9) s++
  v.text('hg-hayasa-166', fmtMin(s / 60) + '後')
}
{ // hg-hayasa-167: Aの4歩＝Bの5歩、Aの3歩の間にBは4歩。Aが1,500m進んだときのBの先行（歩幅・歩数から速さを作る）
  const strideA = 1, strideB = (4 * strideA) / 5 // 4×Aの歩幅＝5×Bの歩幅
  const rateA = 3, rateB = 4 // 同じ時間の歩数
  const vA = strideA * rateA, vB = strideB * rateB
  v.num('hg-hayasa-167', 1500 * (vB / vA) - 1500)
}
{ // hg-hayasa-168: 下り1時間12分、上り2時間。ボールが流れだけで流される時間（道のりによらない）
  const drift = (D: number) => { const down = D / (72 / 60), up = D / 2; return D / ((down - up) / 2) }
  if ([6, 13, 100].some((D) => !near(drift(D), drift(24)))) throw new Error('hg-hayasa-168: 道のりで答えが変わる')
  v.text('hg-hayasa-168', fmtMin(drift(24) * 60))
}
// ---- r4 追加 ここまで ----

// ==== r5 batch1 ====
// ---- r5 追加（hg-hayasa-169〜）。only1・grid・near・kmh2mps は r4 の部分で定義したもの ----
/** 時刻（分）→ 位置。stops は通る順の [位置, 着いた時刻, 出た時刻]（始点は着なし、終点は発なし）。走っていない時刻は null */
function r5Pos(stops: [number, number | null, number | null][]) {
  return (t: number): number | null => {
    for (let i = 0; i < stops.length; i++) {
      const [x, a, d] = stops[i]
      if (a !== null && d !== null && t >= a && t <= d) return x // 止まっている
      if (i + 1 < stops.length) {
        const [x2, a2] = stops[i + 1]
        if (d !== null && a2 !== null && t >= d && t <= a2) return x + ((x2 - x) * (t - d)) / (a2 - d)
      }
    }
    return null
  }
}

{ // hg-hayasa-169: 時速13.5kmで40分
  v.num('hg-hayasa-169', 13.5 * (40 / 60))
}
{ // hg-hayasa-170: 自転車2.4kmを時速12km・電車15kmを時速45km・徒歩600mを分速75m。8:25に着く出発時刻
  const t = (2.4 / 12) * 60 + (15 / 45) * 60 + 600 / 75
  v.text('hg-hayasa-170', fmtClock(hm('8:25') - t))
}
{ // hg-hayasa-171: 1,800mを両側から1日9mと6m。つながるまでの日数（1日ずつ数える）
  let left = 1800, days = 0
  while (left > 1e-9) { left -= 9 + 6; days++ }
  if (Math.abs(left) > 1e-9) throw new Error('hg-hayasa-171: ちょうどの日数でつながらない')
  v.num('hg-hayasa-171', days)
}
{ // hg-hayasa-172: 長さ300mの列車が秒速20mで幅20mの踏切を通過
  v.num('hg-hayasa-172', (20 + 300) / 20)
}
{ // hg-hayasa-173: 時間の3/4を時速24km、1/4を時速16km。平均の速さ（全体の時間によらない）
  const avg = (T: number) => (24 * ((T * 3) / 4) + 16 * (T / 4)) / T
  if ([0.5, 2.5, 7].some((T) => !near(avg(T), avg(1)))) throw new Error('hg-hayasa-173: 時間で平均が変わる')
  v.num('hg-hayasa-173', avg(1))
}
{ // hg-hayasa-174: 長さ240m・分速80mの行列を、係員が分速160mで最後尾→先頭→最後尾（1秒ごと。位置は m×60 の整数）
  const tail = (s: number) => 80 * s, head = (s: number) => 240 * 60 + 80 * s
  let s = 0, c = 0, dir = 1
  for (;;) {
    s++
    c += 160 * dir
    if (dir === 1 && c >= head(s)) {
      if (c !== head(s)) throw new Error('hg-hayasa-174: 先頭にちょうどの秒で着かない')
      dir = -1
    } else if (dir === -1 && c <= tail(s)) {
      if (c !== tail(s)) throw new Error('hg-hayasa-174: 最後尾にちょうどの秒で戻らない')
      break
    }
  }
  v.text('hg-hayasa-174', fmtMin(s / 60))
}
{ // hg-hayasa-175: 反対方向で15分後に初めて出会う。AはBより120m多い。A分速72m。1周（mの整数で総当たり）
  const L = only1('hg-hayasa-175', grid(1, 10000, 1), (L) => {
    const b = L / 15 - 72 // 15分で2人合わせて1周
    return b > 0 && near((72 - b) * 15, 120)
  })
  v.num('hg-hayasa-175', L)
}
{ // hg-hayasa-176: A：B＝4：3、B：C＝5：4。Cが1時間（60分）の道のりをAが歩く時間
  const t = (b: number) => { const a = (b * 4) / 3, c = (b * 4) / 5; return (c * 60) / a }
  if ([45, 72].some((b) => !near(t(b), t(60)))) throw new Error('hg-hayasa-176: Bの速さで答えが変わる')
  v.text('hg-hayasa-176', fmtMin(t(60)))
}
{ // hg-hayasa-177: 1秒1段で30段、1秒2段で40段で上に着く。止まっているときの段数（エスカレーターの速さを0.01段/秒きざみで総当たり）
  const e = only1('hg-hayasa-177', grid(0.01, 10, 0.01), (e) => near(30 + e * (30 / 1), 40 + e * (40 / 2)))
  v.num('hg-hayasa-177', 30 + e * 30)
}

// 登山の計画表の組問（hayasa-r5-1）：道のりは登山口から。passage の表と一致することも確かめる
{
  const pts = [
    { name: '登山口', km: 0, arr: null, dep: '7:30' },
    { name: '第1休憩所', km: 2.4, arr: '8:18', dep: '8:28' },
    { name: '山小屋', km: 4.2, arr: '9:28', dep: '9:58' },
    { name: '山頂', km: 5.6, arr: '（ア）', dep: null },
  ] as { name: string; km: number; arr: string | null; dep: string | null }[]
  for (const id of ['hg-hayasa-178', 'hg-hayasa-179', 'hg-hayasa-180']) {
    const p = v.get(id).passage ?? ''
    for (const s of pts) {
      const line = `| ${s.name} | ${s.km}km | ${s.arr ?? '－'} | ${s.dep ?? '－'} |`
      if (!p.includes(line)) throw new Error(`${id}: 表の行が検算データと違う: ${line}`)
    }
  }
  // hg-hayasa-178: 登山口→第1休憩所の速さ
  v.num('hg-hayasa-178', (pts[1].km - pts[0].km) / ((hm(pts[1].arr!) - hm(pts[0].dep!)) / 60))
  // hg-hayasa-179: 山小屋→山頂を時速1.2km。（ア）の時刻
  const summit = hm(pts[2].dep!) + ((pts[3].km - pts[2].km) / 1.2) * 60
  v.text('hg-hayasa-179', fmtClock(summit))
  // hg-hayasa-180: Bが8:00に時速3.6kmで出発。1秒ごとに2人の位置を比べ、BがAに追いつく最初の時刻
  const posA = r5Pos(pts.map((s, i) => [s.km, i === 3 ? summit : s.arr ? hm(s.arr) : null, s.dep ? hm(s.dep) : null]))
  const start = hm('8:00')
  let meet = -1
  for (let s = start * 60 + 1; s <= summit * 60; s++) {
    const t = s / 60
    const a = posA(t)!, b = (3.6 * (t - start)) / 60
    if (b >= a - 1e-9) { meet = t; break }
  }
  if (meet < 0 || Math.abs(meet - Math.round(meet)) > 1e-9) throw new Error('hg-hayasa-180: ちょうどの分で追いつかない')
  v.text('hg-hayasa-180', fmtClock(Math.round(meet)))
}
// ==== r5 batch1 end ====

// ==== r5 batch2 ====
{ // hg-hayasa-181: 150kmを時速24km
  v.text('hg-hayasa-181', fmtMin((150 / 24) * 60) + '後')
}
{ // hg-hayasa-182: 長さ60m・分速30mの動く歩道を、逆向きに分速80mで歩く
  v.text('hg-hayasa-182', fmtMin(60 / (80 - 30)))
}
{ // hg-hayasa-183: A：B＝3：5、B分速75m。Aが2.7km歩く時間（分）
  v.num('hg-hayasa-183', 2700 / ((75 * 3) / 5))
}
{ // hg-hayasa-184: 180km、高速時速80km・一般道時速40kmで2時間45分。一般道の道のり（0.01kmきざみで総当たり）
  const x = only1('hg-hayasa-184', grid(0, 180, 0.01), (x) => near(x / 40 + (180 - x) / 80, 2 + 45 / 60))
  v.num('hg-hayasa-184', x)
}
{ // hg-hayasa-185: 長さ180mと240mの列車が同じ速さで同じ鉄橋。時間の差3秒。速さ（秒速0.1mきざみ。鉄橋の長さによらない）
  const speed = (B: number) => only1('hg-hayasa-185', grid(0.1, 100, 0.1), (s) => near((B + 240) / s - (B + 180) / s, 3))
  if ([100, 333, 900].some((B) => !near(speed(B), speed(500)))) throw new Error('hg-hayasa-185: 鉄橋の長さで答えが変わる')
  v.num('hg-hayasa-185', mpsToKmh(speed(500)))
}
{ // hg-hayasa-186: A 9:00にPから分速70m、B 9:10にQから分速80m、9:40に出会う。PQ（mの整数で総当たり）
  const D = only1('hg-hayasa-186', grid(1, 20000, 1), (D) => near(70 * (hm('9:40') - hm('9:00')), D - 80 * (hm('9:40') - hm('9:10'))))
  v.num('hg-hayasa-186', D)
}
{ // hg-hayasa-187: 1周240mを16分。秒速（cm）
  v.num('hg-hayasa-187', ((240 / 16) / 60) * 100)
}
{ // hg-hayasa-188: Aは1周6分、同じ方向で15分ごとに追い越す。反対方向で出会う間隔（1周の長さによらない）
  const gap = (L: number) => { const a = L / 6, b = a - L / 15; return L / (a + b) }
  if ([1, 450, 2000].some((L) => !near(gap(L), gap(1200)))) throw new Error('hg-hayasa-188: 1周の長さで答えが変わる')
  v.text('hg-hayasa-188', fmtMin(gap(1200)))
}
{ // hg-hayasa-189: A分速80m、10分後にB分速200m、Bは3分後から分速120m（息が切れて速さを落とす）。追いつくまで（1秒ごと。位置は m×60 の整数）
  const A = (s: number) => 80 * (s + 600)
  const B = (s: number) => (s <= 180 ? 200 * s : 200 * 180 + 120 * (s - 180))
  let s = 1
  while (B(s) < A(s)) s++
  v.text('hg-hayasa-189', fmtMin(s / 60) + '後')
}
{ // hg-hayasa-190: 行きは帰りの1.5倍、往復の平均が時速9.6km。行きの速さ（帰りを0.01きざみで総当たり）
  const b = only1('hg-hayasa-190', grid(0.01, 50, 0.01), (b) => near(2 / (1 / (1.5 * b) + 1 / b), 9.6))
  v.num('hg-hayasa-190', Math.round(1.5 * b * 1e6) / 1e6)
}
{ // hg-hayasa-191: 長さ120mの船が時速9kmで、幅30mの橋の下を通過
  v.text('hg-hayasa-191', fmtMin((30 + 120) / kmh2mps(9) / 60))
}
{ // hg-hayasa-192: 静水：流れ＝4：1、上り2時間。下りの時間（速さの大きさによらない）
  const down = (k: number) => { const D = (4 * k - k) * 2; return D / (4 * k + k) }
  if ([1, 2.5, 7].some((k) => !near(down(k), down(3)))) throw new Error('hg-hayasa-192: 速さで答えが変わる')
  v.text('hg-hayasa-192', fmtMin(down(3) * 60))
}
// ==== r5 batch2 end ====

// ==== r5 batch3 ====
{ // hg-hayasa-193: 1周400m、A秒速9m・B秒速7mで同じ方向。1周の差がつくまで（1秒ごと）
  let s = 1
  while (9 * s - 7 * s < 400) s++
  v.text('hg-hayasa-193', fmtMin(s / 60) + '後')
}
{ // hg-hayasa-194: A分速60m・B分速90mで向かい合い、Pから1.2kmで出会う。PQ（mの整数で総当たり）
  const D = only1('hg-hayasa-194', grid(1, 20000, 1), (D) => near((D - 1200) / 90, 1200 / 60))
  v.num('hg-hayasa-194', D / 1000)
}
{ // hg-hayasa-195: 片道3km、行き45分・帰り30分。往復の平均の速さ
  v.num('hg-hayasa-195', (3 * 2) / ((45 + 30) / 60))
}
{ // hg-hayasa-196: 9:28出発、4＋2.5＋3.5kmを時速30km、3か所で5分ずつ止まる。3か所目を終える時刻
  const run = ((4 + 2.5 + 3.5) / 30) * 60
  v.text('hg-hayasa-196', fmtClock(hm('9:28') + run + 5 * 3))
}
{ // hg-hayasa-197: 2.5秒の間隔を、時速72kmと時速90kmで比べた道のりの差
  v.num('hg-hayasa-197', kmh2mps(90) * 2.5 - kmh2mps(72) * 2.5)
}
{ // hg-hayasa-198: A時速15km、20分後にバス時速30km、追いつくまでに合わせて6分止まる（止まる時刻を変えても同じか、1秒ごとに確かめる）
  // 位置は m×6 の整数（時速15km＝秒速25/6m、時速30km＝秒速50/6m）
  const catchAt = (stops: [number, number][]) => { // stops：バスが止まる [始め, 終わり]（Aの出発からの秒）
    let s = 0, bus = 0
    for (;;) {
      s++
      const moving = s > 20 * 60 && !stops.some(([a, b]) => s > a && s <= b)
      if (moving) bus += 50
      if (bus >= 25 * s) break
    }
    if (stops.some(([, b]) => b > s)) throw new Error('hg-hayasa-198: 追いついた後に止まっている')
    return s
  }
  const s1 = catchAt([[25 * 60, 31 * 60]]), s2 = catchAt([[24 * 60, 26 * 60], [40 * 60, 44 * 60]])
  if (s1 !== s2) throw new Error('hg-hayasa-198: 止まる時刻で答えが変わる')
  v.text('hg-hayasa-198', fmtMin(s1 / 60) + '後')
}
{ // hg-hayasa-199: Bが出て15分後に、Bの1.2倍の速さのAが追う。Bの出発から追いつくまで（0.01分きざみ。Bの速さによらない）
  const t = (b: number) => only1('hg-hayasa-199', grid(15.01, 600, 0.01), (t) => near(1.2 * b * (t - 15), b * t))
  if ([40, 75].some((b) => !near(t(b), t(50)))) throw new Error('hg-hayasa-199: 速さで答えが変わる')
  v.text('hg-hayasa-199', fmtMin(t(50)) + '後')
}
{ // hg-hayasa-200: 時速72kmの列車Aの乗客の前を、反対向きの時速108kmの列車Bが5秒で通り過ぎる。Bの長さ
  v.num('hg-hayasa-200', (kmh2mps(72) + kmh2mps(108)) * 5)
}
{ // hg-hayasa-201: PQ 4km、A分速80m（P）・B分速120m（Q）。同時とBが5分遅れのときの出会う地点のずれ（1秒ごと。位置は m×60 の整数）
  const meetFromP = (delayMin: number) => {
    let s = 0
    for (;;) {
      s++
      const a = 80 * s, b = 4000 * 60 - 120 * Math.max(0, s - delayMin * 60)
      if (a >= b) {
        if (a !== b) throw new Error('hg-hayasa-201: ちょうどの秒で出会わない')
        return a / 60
      }
    }
  }
  const d = meetFromP(5) - meetFromP(0)
  v.text('hg-hayasa-201', `${d > 0 ? 'Q' : 'P'}側に${Math.abs(d)}m`)
}
{ // hg-hayasa-202: AがQに着いたときBはQの600m手前。Aは引き返してQから360mでBと出会う。PQ（mの整数で総当たり）
  const D = only1('hg-hayasa-202', grid(601, 20000, 1), (D) => near(D / (D - 600), 360 / (600 - 360)))
  v.num('hg-hayasa-202', D)
}
{ // hg-hayasa-203: 予定は時速15km。10分で引き返し、家で5分、時速20kmで5分遅れ。道のり（0.01kmきざみで総当たり）
  const D = only1('hg-hayasa-203', grid(0.01, 100, 0.01), (D) => near(10 + 10 + 5 + (D / 20) * 60, (D / 15) * 60 + 5))
  if (D <= (15 * 10) / 60) throw new Error('hg-hayasa-203: 引き返す前に着いてしまう')
  v.num('hg-hayasa-203', D)
}
{ // hg-hayasa-204: PQ 48km、静水時速16kmの2隻が向かい合う。真ん中から下流へ3kmで出会う。流れの速さ（0.01きざみで総当たり）
  const c = only1('hg-hayasa-204', grid(0.01, 15.99, 0.01), (c) => {
    const t = 48 / (16 + c + (16 - c))
    return near((16 + c) * t, 48 / 2 + 3)
  })
  v.num('hg-hayasa-204', c)
}
// ==== r5 batch3 end ====

// ==== r5 batch4 ====
{ // hg-hayasa-205: 無風時速800km、追い風時速80km、1,320km
  v.text('hg-hayasa-205', fmtMin((1320 / (800 + 80)) * 60))
}
{ // hg-hayasa-206: 先発時速3km、40分後に後発時速4.5km。後発の出発から追いつくまで（1秒ごと。位置は m×12 の整数）
  const lead = (s: number) => 10 * s // 時速3km＝秒速5/6m
  const follow = (s: number) => 15 * Math.max(0, s - 40 * 60) // 時速4.5km＝秒速5/4m
  let s = 40 * 60 + 1
  while (follow(s) < lead(s)) s++
  v.text('hg-hayasa-206', fmtMin((s - 40 * 60) / 60) + '後')
}
{ // hg-hayasa-207: 22:40発、504kmを平均時速60km。翌日の到着時刻
  const arrive = hm('22:40') + (504 / 60) * 60
  if (arrive < 24 * 60 || arrive >= 48 * 60) throw new Error('hg-hayasa-207: 翌日に着かない')
  v.text('hg-hayasa-207', fmtClock(arrive - 24 * 60))
}
{ // hg-hayasa-208: 全体の3/5を時速18km、2/5を時速12kmで2時間40分。全体の道のり（0.01kmきざみで総当たり）
  const L = only1('hg-hayasa-208', grid(0.01, 200, 0.01), (L) => near((L * 3) / 5 / 18 + (L * 2) / 5 / 12, 2 + 40 / 60))
  v.num('hg-hayasa-208', L)
}
{ // hg-hayasa-209: 36km、走る速さ時速16km、休憩込みの平均時速12km。休憩（分）
  v.num('hg-hayasa-209', (36 / 12 - 36 / 16) * 60)
}
{ // hg-hayasa-210: Aは1周72秒、Bは1周120秒。2人が初めて同時にスタート地点を通る時刻（1秒ごと）
  let s = 1
  while (s % 72 !== 0 || s % 120 !== 0) s++
  v.text('hg-hayasa-210', fmtMin(s / 60) + '後')
}
{ // hg-hayasa-211: 電柱10秒・630mのトンネル38秒の列車Aと、長さ150m・時速54kmの列車Bのすれ違い（Aの速さを秒速0.1mきざみで総当たり）
  const sp = only1('hg-hayasa-211', grid(0.1, 100, 0.1), (sp) => near((630 + sp * 10) / sp, 38))
  const lenA = sp * 10
  v.num('hg-hayasa-211', (lenA + 150) / (sp + kmh2mps(54)))
}
{ // hg-hayasa-212: 2.4km、A分速70m・B分速50m、犬は分速200mで2人の間を行き来。犬の道のり（行き来を1回ずつ足して確かめる）
  let a = 0, b = 2400, dog = 0, dir = 1, total = 0
  for (let k = 0; k < 200 && b - a > 1e-9; k++) {
    // 犬がいまの相手（dir=1 なら B、-1 なら A）に着くまでの時間
    const t = dir === 1 ? (b - dog) / (200 + 50) : (dog - a) / (200 + 70)
    a += 70 * t; b -= 50 * t; dog += dir * 200 * t; total += 200 * t; dir = -dir
  }
  const direct = 200 * (2400 / (70 + 50))
  if (Math.abs(total - direct) > 1e-6) throw new Error('hg-hayasa-212: 行き来の合計が合わない')
  v.num('hg-hayasa-212', direct / 1000)
}
{ // hg-hayasa-213: 同時に出るとP側から2：3で出会い、Aが6分早く出ると真ん中で出会う。BがQからPまでの時間（0.1分きざみで総当たり）
  const D = 3000 // PQ間は何mでもよい
  const T = only1('hg-hayasa-213', grid(0.1, 300, 0.1), (T) => {
    const b = D / T, a = (b * 2) / 3 // 同じ時間に歩く道のりが2：3
    return near(D / 2 / a - D / 2 / b, 6)
  })
  v.text('hg-hayasa-213', fmtMin(T))
}

// 観光船の時刻表の組問（hayasa-r5-2）：道のりはPから。passage の表と一致することも確かめる
{
  const st = [{ name: 'P', km: 0 }, { name: 'Q', km: 6 }, { name: 'R', km: 15 }]
  const down: [string | null, string | null][] = [[null, '10:00'], ['10:20', '10:30'], ['11:00', null]]
  const up: [string | null, string | null][] = [['11:30', null], ['10:55', '11:00'], [null, '10:10']]
  const cell = ([a, d]: [string | null, string | null]) => (a && d ? `${a}着・${d}発` : a ? `${a}着` : `${d}発`)
  for (const id of ['hg-hayasa-214', 'hg-hayasa-215', 'hg-hayasa-216']) {
    const p = v.get(id).passage ?? ''
    st.forEach((s, i) => {
      const line = `| ${s.name} | ${s.km}km | ${cell(down[i])} | ${cell(up[i])} |`
      if (!p.includes(line)) throw new Error(`${id}: 表の行が検算データと違う: ${line}`)
    })
  }
  const h = (s: string | null) => (s === null ? null : hm(s))
  const downStops = st.map((s, i) => [s.km, h(down[i][0]), h(down[i][1])] as [number, number | null, number | null])
  const upStops = st.map((s, i) => [s.km, h(up[i][0]), h(up[i][1])] as [number, number | null, number | null]).reverse()
  const speed = (stops: [number, number | null, number | null][], i: number) =>
    Math.abs(stops[i + 1][0] - stops[i][0]) / ((stops[i + 1][1]! - stops[i][2]!) / 60)

  // hg-hayasa-214: 下り便の Q→R の速さ
  v.num('hg-hayasa-214', speed(downStops, 1))

  // hg-hayasa-215: 流れの速さ。下りは2区間とも同じ速さ、上りも2区間とも同じ速さであることを確かめてから求める
  const dv = speed(downStops, 0), uv = speed(upStops, 0)
  if (!near(dv, speed(downStops, 1)) || !near(uv, speed(upStops, 1))) throw new Error('hayasa-r5-2: 区間で速さが違う')
  v.num('hg-hayasa-215', (dv - uv) / 2)

  // hg-hayasa-216: すれ違う時刻（1秒ごとに2つの便の位置を比べ、下り便が上り便に並んだ最初の時刻）
  const pd = r5Pos(downStops), pu = r5Pos(upStops)
  let meet = -1
  for (let s = 10 * 3600; s <= 11 * 3600 + 30 * 60; s++) {
    const t = s / 60
    const a = pd(t), b = pu(t)
    if (a !== null && b !== null && a >= b - 1e-9) { meet = t; break }
  }
  if (meet < 0 || Math.abs(meet - Math.round(meet)) > 1e-9) throw new Error('hg-hayasa-216: ちょうどの分ですれ違わない')
  v.text('hg-hayasa-216', fmtClock(Math.round(meet)))
}
// ---- r5 追加 ここまで ----
// ==== r5 batch4 end ====

v.done()
