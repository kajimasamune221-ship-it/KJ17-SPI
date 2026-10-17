import { Fragment, useId, useLayoutEffect, useRef, useState } from 'react'
import type { BarFigure, Figure, FigureTone, FlowFigure, LeagueFigure, LineFigure, TableFigure, TreeFigure, TreeNode, VennFigure, VennRegion } from '../lib/types'

/** 解説の図。種類ごとに描き分ける（数値とラベルだけを持ち、画像ファイルは使わない） */
export default function FigureView({ figure }: { figure: Figure }) {
  return (
    <figure className="space-y-2">
      {figure.type === 'venn' ? <Venn figure={figure} />
        : figure.type === 'bar' ? <Bar figure={figure} />
        : figure.type === 'tree' ? <Tree figure={figure} />
        : figure.type === 'line' ? <NumberLine figure={figure} />
        : figure.type === 'league' ? <League figure={figure} />
        : figure.type === 'table' ? <Table figure={figure} />
        : <Flow figure={figure} />}
      {figure.caption && <figcaption className="text-center text-xs text-slate-500 lg:text-sm">{figure.caption}</figcaption>}
    </figure>
  )
}

// ---- ベン図 -------------------------------------------------------------------------------------

const SET_KEYS = ['a', 'b', 'c'] as const
const SET_STROKE = ['#4f46e5', '#059669', '#d97706'] // indigo-600・emerald-600・amber-600
const SET_FILL = ['#eef2ff', '#ecfdf5', '#fffbeb']

/** 円の中心と半径・各部分の文字の位置（viewBox 360×240 の中の座標） */
const LAYOUT = {
  2: {
    circles: [{ cx: 140, cy: 125, r: 82 }, { cx: 220, cy: 125, r: 82 }],
    setLabels: [{ x: 110, y: 30 }, { x: 250, y: 30 }] as { x: number; y: number; anchor?: 'start' | 'end' }[],
    regions: { a: { x: 100, y: 130 }, b: { x: 260, y: 130 }, ab: { x: 180, y: 130 }, none: { x: 322, y: 222 } } as Partial<Record<VennRegion, { x: number; y: number }>>,
  },
  3: {
    circles: [{ cx: 148, cy: 100, r: 66 }, { cx: 212, cy: 100, r: 66 }, { cx: 180, cy: 155, r: 66 }],
    // 3つ目の集合の名前は円の右下（円の線・枠の下の線・全体の名前と重ならないように）。どれにも入らない部分の数はその上の空いたところ
    setLabels: [{ x: 98, y: 26 }, { x: 262, y: 26 }, { x: 238, y: 216, anchor: 'start' }] as { x: number; y: number; anchor?: 'start' | 'end' }[],
    regions: {
      a: { x: 118, y: 88 }, b: { x: 242, y: 88 }, c: { x: 180, y: 190 },
      ab: { x: 180, y: 70 }, ac: { x: 140, y: 146 }, bc: { x: 220, y: 146 }, abc: { x: 180, y: 118 }, none: { x: 328, y: 182 },
    } as Partial<Record<VennRegion, { x: number; y: number }>>,
  },
}

function Venn({ figure: f }: { figure: VennFigure }) {
  const uid = useId().replace(/:/g, '')
  const n = f.sets.length as 2 | 3
  const lay = LAYOUT[n]
  const keys = SET_KEYS.slice(0, n)
  const label = `ベン図：${f.universe ? `${f.universe}のうち、` : ''}${f.sets.join('・')}`

  // 部分（例：ab ＝ a と b に入り、c には入らない）を塗る：入る集合の円で切り抜き、入らない集合の円を隠す
  const paint = (region: VennRegion) => {
    const inside = region === 'none' ? [] : keys.filter((k) => region.includes(k))
    const outside = keys.filter((k) => !inside.includes(k))
    let el = <rect x="6" y="6" width="348" height="228" rx="14" fill="#fde68a" mask={`url(#${uid}-not-${outside.join('')})`} />
    for (const k of inside) el = <g clipPath={`url(#${uid}-in-${k})`}>{el}</g>
    return <g key={region}>{el}</g>
  }
  const outsideSets = (f.highlight ?? []).map((r) => keys.filter((k) => r === 'none' || !r.includes(k)).join(''))

  return (
    <svg viewBox="0 0 360 240" role="img" aria-label={label} className="mx-auto block w-full max-w-md">
      <defs>
        {keys.map((k, i) => (
          <clipPath key={k} id={`${uid}-in-${k}`}><circle {...lay.circles[i]} /></clipPath>
        ))}
        {[...new Set(outsideSets)].map((out) => (
          <mask key={out} id={`${uid}-not-${out}`}>
            <rect x="0" y="0" width="360" height="240" fill="white" />
            {out.split('').filter(Boolean).map((k) => <circle key={k} {...lay.circles[keys.indexOf(k as 'a')]} fill="black" />)}
          </mask>
        ))}
      </defs>
      <rect x="6" y="6" width="348" height="228" rx="14" fill="white" />
      {lay.circles.map((c, i) => <circle key={i} {...c} fill={SET_FILL[i]} fillOpacity="0.55" />)}
      {(f.highlight ?? []).map(paint)}
      {lay.circles.map((c, i) => <circle key={i} {...c} fill="none" stroke={SET_STROKE[i]} strokeWidth="2.5" />)}
      {/* 枠線と全体の名前は塗りの後に描く（どれにも入らない部分〈none〉を塗っても隠れないように）。全体の名前は左下（左上だと集合の名前と重なる） */}
      <rect x="6" y="6" width="348" height="228" rx="14" fill="none" stroke="#cbd5e1" strokeWidth="1.5" />
      {f.universe && <text x="18" y="224" fontSize="13" fill="#64748b">{f.universe}</text>}
      {f.sets.map((name, i) => (
        <text key={name} x={lay.setLabels[i].x} y={lay.setLabels[i].y} textAnchor={lay.setLabels[i].anchor ?? 'middle'} fontSize="15" fontWeight="700" fill={SET_STROKE[i]}>{name}</text>
      ))}
      {(Object.keys(f.regions) as VennRegion[]).map((r) => {
        const pos = lay.regions[r]
        if (!pos) return null
        return (
          <text key={r} x={pos.x} y={pos.y} textAnchor="middle" dominantBaseline="middle" fontSize="16" fontWeight="700" fill="#0f172a">
            {f.regions[r]}
          </text>
        )
      })}
    </svg>
  )
}

// ---- 線分図 -------------------------------------------------------------------------------------

function Bar({ figure: f }: { figure: BarFigure }) {
  const max = Math.max(...f.rows.map((r) => r.parts.reduce((s, p) => s + p.value, 0)))
  return (
    <div role="img" aria-label={`線分図：${f.rows.map((r) => `${r.label ?? ''} ${r.parts.map((p) => p.text).join('と')}${r.total ? `（合計 ${r.total}）` : ''}`).join('。')}`} className="space-y-3">
      {f.rows.map((row, i) => {
        const sum = row.parts.reduce((s, p) => s + p.value, 0)
        return (
          <div key={i} className="space-y-1">
            {(row.label || row.total) && (
              <div className="flex items-baseline justify-between gap-2 text-xs font-bold text-slate-600 lg:text-sm">
                <span>{row.label}</span>
                {row.total && <span className="tabular-nums">合計 {row.total}</span>}
              </div>
            )}
            <div className="flex overflow-hidden rounded-lg border-2 border-slate-400" style={{ width: `${(sum / max) * 100}%` }}>
              {row.parts.map((p, j) => (
                <div
                  key={j}
                  style={{ flexGrow: p.value, flexBasis: 0 }}
                  className={`relative flex min-w-0 items-center justify-center px-1.5 py-2 text-center text-xs font-bold leading-snug lg:text-sm ${j > 0 ? 'border-l-2 border-dashed border-slate-400' : ''} ${
                    p.tone === 'accent' ? 'bg-amber-100 text-amber-900' : p.tone === 'muted' ? 'bg-slate-50 text-slate-500' : 'bg-indigo-50 text-indigo-900'
                  }`}
                >
                  {p.arrow === 'left' && <span aria-hidden className="mr-1 shrink-0">←</span>}
                  <span className="min-w-0 break-words">{p.text}</span>
                  {p.arrow === 'right' && <span aria-hidden className="ml-1 shrink-0">→</span>}
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ---- 勝敗表 -------------------------------------------------------------------------------------

/** 1行（1チーム）の勝敗の数。空欄が残る行は決まっていないので「?」 */
function recordOf(row: string[]) {
  if (row.some((v) => v === '')) return '?'
  const count = (mark: string) => row.filter((v) => v === mark).length
  const d = count('△')
  return `${count('○')}勝${count('×')}敗${d ? `${d}分` : ''}`
}

function League({ figure: f }: { figure: LeagueFigure }) {
  const showTotals = f.totals !== false
  const hl = new Set(f.highlight ?? [])
  const accent = new Set((f.accent ?? []).flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]))
  const label = `勝敗表：${f.teams.map((t, i) => `${t}は${f.teams.map((u, j) => (i === j || !f.results[i][j] ? '' : `${u}に${f.results[i][j] === '○' ? '勝ち' : f.results[i][j] === '×' ? '負け' : '引き分け'}`)).filter(Boolean).join('、') || 'まだ決まらない'}`).join('。')}`
  const cell = 'h-9 min-w-9 border border-slate-300 px-1 text-center lg:h-10 lg:min-w-11'
  return (
    <div role="img" aria-label={label} className="overflow-x-auto">
      <table className="mx-auto border-collapse text-[13px] lg:text-[15px]">
        <thead>
          <tr>
            <th className={`${cell} bg-slate-100`} />
            {f.teams.map((t) => <th key={t} className={`${cell} font-bold ${hl.has(t) ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700'}`}>{t}</th>)}
            {showTotals && <th className={`${cell} bg-slate-100 px-2 font-bold text-slate-700`}>勝敗</th>}
          </tr>
        </thead>
        <tbody>
          {f.teams.map((t, i) => (
            <tr key={t}>
              <th className={`${cell} font-bold ${hl.has(t) ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700'}`}>{t}</th>
              {f.teams.map((u, j) => {
                const v = f.results[i][j]
                const self = i === j
                return (
                  <td
                    key={u}
                    className={`${cell} font-bold ${
                      self ? 'bg-slate-200 text-slate-400'
                        : accent.has(`${t}|${u}`) ? 'bg-amber-200 text-amber-950'
                        : v === '○' ? 'bg-white text-rose-600' : v === '×' ? 'bg-white text-indigo-700' : 'bg-white text-slate-600'
                    }`}
                  >
                    {self ? '' : v}
                  </td>
                )
              })}
              {showTotals && (
                <td className={`${cell} whitespace-nowrap px-2 font-bold tabular-nums ${hl.has(t) ? 'bg-amber-50 text-amber-900' : 'bg-white text-slate-700'}`}>
                  {recordOf(f.results[i].filter((_, j) => j !== i))}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-center text-[11px] text-slate-500 lg:text-xs">○ 勝ち・× 負け{f.results.some((r) => r.includes('△')) ? '・△ 引き分け' : ''}（左の列のチームから見た結果）{f.results.some((r) => r.includes('')) ? '。空欄はまだ決まらない試合' : ''}</p>
    </div>
  )
}

// ---- 表（場合分け・対応表など） --------------------------------------------------------------------

function Table({ figure: f }: { figure: TableFigure }) {
  const label = `表：${f.columns.join('・')}。${f.rows.map((r) => `${r.cells.join('、')}${r.tone === 'muted' ? '（条件に合わない）' : r.tone === 'accent' ? '（答え）' : ''}`).join('。')}`
  const cell = 'border border-slate-300 px-1.5 py-1.5 text-center lg:px-3 lg:py-2'
  return (
    <div role="img" aria-label={label} className="overflow-x-auto">
      <table className="mx-auto border-collapse text-[13px] leading-snug lg:text-[15px]">
        <thead>
          <tr>{f.columns.map((c, i) => <th key={i} className={`${cell} bg-slate-100 font-bold text-slate-700`}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {f.rows.map((r, i) => (
            <tr
              key={i}
              className={r.tone === 'accent' ? 'bg-amber-100 font-bold text-amber-950' : r.tone === 'muted' ? 'bg-slate-50 text-slate-400 line-through decoration-slate-400' : 'bg-white text-slate-800'}
            >
              {r.cells.map((v, j) => {
                const Tag = f.rowHeader && j === 0 ? 'th' : 'td'
                return <Tag key={j} className={`${cell} ${f.rowHeader && j === 0 ? 'font-bold' : ''}`}>{v}</Tag>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ---- 共通 ---------------------------------------------------------------------------------------

/** 文字の幅のおよその見積もり（px）。全角は1文字分、半角は0.6文字分 */
function textWidth(text: string, fontSize: number) {
  let em = 0
  for (const ch of text) em += /[ -~]/.test(ch) ? (/[,.:;!|' ]/.test(ch) ? 0.3 : 0.6) : 1
  return em * fontSize
}

/** 枝・範囲の帯・ラベルの色（線分図・ベン図と同じ配色：ふつうは indigo、accent は amber、muted は slate） */
const TONE_PILL: Record<'none' | FigureTone, string> = {
  none: 'border-indigo-200 bg-indigo-50 text-indigo-900',
  accent: 'border-amber-300 bg-amber-100 text-amber-900',
  muted: 'border-slate-200 bg-white text-slate-400',
}
const tone = (t?: FigureTone) => t ?? 'none'

/** 要素の実際の幅（px）と文字の大きさ。数直線の数字の重なり・お金の流れの矢印の位置を px で決めるのに使う */
function useBox<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [box, setBox] = useState({ w: 0, fs: 12 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setBox((b) => {
      const w = el.clientWidth
      const fs = parseFloat(getComputedStyle(el).fontSize) || 12
      return b.w === w && b.fs === fs ? b : { w, fs }
    })
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, box] as const
}

/** 横に並ぶラベルが重ならないように段を分ける（左から順に、空いている一番上の段へ）。返り値は各ラベルの段 */
function stagger(items: { left: number; width: number }[], gap = 4) {
  const ends: number[] = []
  return items.map(({ left, width }) => {
    let row = ends.findIndex((end) => left >= end + gap)
    if (row < 0) row = ends.length
    ends[row] = left + width
    return row
  })
}

// ---- 樹形図 -------------------------------------------------------------------------------------

interface TreeCell {
  node: TreeNode
  depth: number
  /** 葉の行の何行目から何行分か（0始まり） */
  row: number
  span: number
  /** 兄弟の中での位置（つなぐ線の形を決める） */
  pos: 'only' | 'first' | 'middle' | 'last'
  path: string[]
}

function layoutTree(nodes: TreeNode[]) {
  const cells: TreeCell[] = []
  const leaves: TreeCell[] = []
  let depth = 0
  const walk = (list: TreeNode[], d: number, path: string[]) => {
    depth = Math.max(depth, d)
    list.forEach((node, i) => {
      const cell: TreeCell = {
        node, depth: d, row: leaves.length, span: 0, path: [...path, node.label],
        pos: list.length === 1 ? 'only' : i === 0 ? 'first' : i === list.length - 1 ? 'last' : 'middle',
      }
      cells.push(cell)
      if (node.children?.length) walk(node.children, d + 1, cell.path)
      else leaves.push(cell)
      cell.span = leaves.length - cell.row
    })
  }
  walk(nodes, 1, [])
  return { cells, leaves, depth }
}

/** 樹形図：左から右へ枝分かれ。CSS グリッドで葉1つを1行にし、枝の途中の場合はその下の葉の行をまたいで縦の中央に置く */
function Tree({ figure: f }: { figure: TreeFigure }) {
  const { cells, leaves, depth } = layoutTree(f.nodes)
  const hasNotes = leaves.some((l) => l.node.note)
  const head = f.levels?.length ? 1 : 0
  const label = `樹形図${f.levels?.length ? `（${f.levels.join('→')}）` : ''}：${leaves
    .map((l) => `${l.path.join('→')}${l.node.note ? `（${l.node.note}）` : ''}`)
    .join('、')}。全${leaves.length}通り${f.more ? `。${f.more}` : ''}`
  return (
    <div role="img" aria-label={label} className="overflow-x-auto">
      <div
        className="mx-auto grid w-max text-[13px] lg:text-base"
        style={{ gridTemplateColumns: `repeat(${depth}, auto)${hasNotes ? ' auto' : ''}` }}
      >
        {f.levels?.map((lv, i) => (
          <div key={`h${i}`} className={`whitespace-nowrap pb-1 text-xs font-bold text-slate-500 lg:text-sm ${i > 0 && i < depth ? 'pl-3' : ''} ${i >= depth ? 'pl-1.5' : ''}`} style={{ gridRow: 1, gridColumn: i + 1 }}>
            {lv}
          </div>
        ))}
        {cells.map((c, i) => {
          const leaf = !c.node.children?.length
          const line = c.node.tone === 'muted' ? 'bg-slate-300' : 'bg-slate-400'
          return (
            <Fragment key={i}>
              <div
                className={`relative flex items-center py-0.5 ${c.depth > 1 ? 'pl-3' : ''}`}
                style={{ gridRow: `${c.row + 1 + head} / span ${c.span}`, gridColumn: leaf ? `${c.depth} / ${depth + 1}` : c.depth }}
              >
                {c.depth > 1 && (
                  <>
                    <span aria-hidden className={`absolute left-0 top-1/2 h-0.5 w-3 -translate-y-1/2 ${line}`} />
                    {c.pos !== 'only' && (
                      <span aria-hidden className={`absolute left-0 w-0.5 bg-slate-400 ${c.pos === 'first' ? 'top-1/2 bottom-0' : c.pos === 'last' ? 'top-0 bottom-1/2' : 'inset-y-0'}`} />
                    )}
                  </>
                )}
                <span className={`whitespace-nowrap rounded-md border px-1.5 py-px font-bold leading-snug ${TONE_PILL[tone(c.node.tone)]}`}>{c.node.label}</span>
                {!leaf && <span aria-hidden className="h-0.5 min-w-2.5 flex-1 bg-slate-400" />}
                {leaf && hasNotes && c.node.note && <span aria-hidden className="ml-1 min-w-2 flex-1 border-t-2 border-dotted border-slate-300" />}
              </div>
              {leaf && c.node.note && (
                <div
                  className={`flex items-center whitespace-nowrap pl-1.5 text-xs font-bold tabular-nums lg:text-sm ${c.node.tone === 'accent' ? 'text-amber-800' : c.node.tone === 'muted' ? 'text-slate-400' : 'text-slate-700'}`}
                  style={{ gridRow: c.row + 1 + head, gridColumn: depth + 1 }}
                >
                  {c.node.note}
                </div>
              )}
            </Fragment>
          )
        })}
        {f.more && (
          <div className="pt-1 text-xs text-slate-500 lg:text-sm" style={{ gridRow: leaves.length + 1 + head, gridColumn: '1 / -1' }}>
            {f.more}
          </div>
        )}
      </div>
    </div>
  )
}

// ---- 数直線 -------------------------------------------------------------------------------------

// Tailwind が拾えるよう、クラス名は組み立てずにそのまま書く
const LINE_BAR: Record<'none' | FigureTone, { bar: string; dot: string; text: string; toLeft: string; toRight: string }> = {
  none: { bar: 'bg-indigo-500', dot: 'border-indigo-600', text: 'text-indigo-900', toLeft: 'border-r-indigo-500', toRight: 'border-l-indigo-500' },
  accent: { bar: 'bg-amber-500', dot: 'border-amber-600', text: 'text-amber-900', toLeft: 'border-r-amber-500', toRight: 'border-l-amber-500' },
  muted: { bar: 'bg-slate-300', dot: 'border-slate-400', text: 'text-slate-400', toLeft: 'border-r-slate-300', toRight: 'border-l-slate-300' },
}
const LINE_FILL: Record<'none' | FigureTone, string> = { none: 'bg-indigo-600', accent: 'bg-amber-600', muted: 'bg-slate-400' }
/** 目盛りの両端の余白（px）。端の点・数字が切れないように */
const LINE_PAD = 12

function NumberLine({ figure: f }: { figure: LineFigure }) {
  const [axisRef, { w, fs }] = useBox<HTMLDivElement>()
  const t = (v: number) => (v - f.min) / (f.max - f.min)
  const at = (v: number) => `calc(${LINE_PAD}px + (100% - ${LINE_PAD * 2}px) * ${t(v)})`
  const fromRight = (v: number) => `calc(${LINE_PAD}px + (100% - ${LINE_PAD * 2}px) * ${1 - t(v)})`
  /** 端に近い数字は内側に寄せる（ラベルの幅に対する左へのずらし） */
  const shiftK = (v: number) => (t(v) < 0.06 ? 0.25 : t(v) > 0.94 ? 0.75 : 0.5)
  const shift = (v: number) => `-${shiftK(v) * 100}%`
  const ranges = f.ranges ?? []
  const points = f.points ?? []
  const ticks = [...new Set(f.ticks ?? [...ranges.flatMap((r) => [r.from, r.to]), ...points.map((p) => p.at)].filter((v): v is number => v !== null))]
    .filter((v) => v >= f.min && v <= f.max)
    .sort((a, b) => a - b)
  const u = f.unit ?? ''
  const num = (v: number) => v.toLocaleString('ja-JP')
  const say = (r: (typeof ranges)[number]) =>
    r.from !== null && r.from === r.to ? `${num(r.from)}${u}`
      : `${r.from === null ? '' : `${num(r.from)}${u}${r.fromOpen ? 'より大きい' : '以上'}`}${r.to === null ? '' : `${num(r.to)}${u}${r.toOpen ? '未満' : '以下'}`}`
  const label = `数直線：${[...ranges.map((r) => `${r.label}は${say(r)}`), ...points.map((p) => `点「${p.label}」は${num(p.at)}${u}`)].join('、')}`
  // 近い目盛りの数・点の名前は重ならないよう段をずらす（数は下へ、点の名前は上へ）。幅は実際の表示幅から見積もる
  const px = (v: number) => LINE_PAD + (w - LINE_PAD * 2) * t(v)
  const place = (v: number, text: string, size: number) => {
    const width = textWidth(text, size) + 2
    return { left: px(v) - width * shiftK(v), width }
  }
  const tickRow = w ? stagger(ticks.map((v) => place(v, num(v), fs))) : ticks.map(() => 0)
  const sortedPoints = points.map((p, i) => ({ p, i })).sort((a, b) => a.p.at - b.p.at)
  const pointRow: number[] = []
  if (w) stagger(sortedPoints.map(({ p }) => place(p.at, p.label, fs))).forEach((row, j) => (pointRow[sortedPoints[j].i] = row))
  const tickRows = Math.max(0, ...tickRow) + 1
  const pointRows = points.length ? Math.max(0, ...pointRow.filter((r) => r !== undefined)) + 1 : 0
  const ROW = Math.round(fs * 1.35)
  /** 目盛りから上へのばす点線（行をまたいで1本につながる）。half：目盛りの線の行では上半分だけ */
  const guides = (half = false) =>
    ticks.map((v) => <span key={v} aria-hidden className={`absolute top-0 border-l border-dashed border-slate-300 ${half ? 'bottom-1/2' : 'bottom-0'}`} style={{ left: at(v) }} />)
  const dot = (v: number, open: boolean, c: { dot: string }, fill: string, key: string) => (
    <span key={key} aria-hidden className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${c.dot} ${open ? 'bg-white' : fill}`} style={{ left: at(v) }} />
  )

  return (
    <div role="img" aria-label={label} className="mx-auto grid max-w-xl grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2">
      {ranges.map((r, i) => {
        const c = LINE_BAR[tone(r.tone)]
        const fill = LINE_FILL[tone(r.tone)]
        const single = r.from !== null && r.from === r.to
        return (
          <Fragment key={i}>
            <div className={`max-w-[9em] text-xs font-bold leading-tight lg:text-sm ${c.text}`}>{r.label}</div>
            <div className="relative h-8">
              {guides()}
              {!single && (
                <span
                  aria-hidden
                  className={`absolute top-1/2 h-1.5 -translate-y-1/2 ${c.bar} ${r.from === null ? 'rounded-r-full' : r.to === null ? 'rounded-l-full' : 'rounded-full'}`}
                  style={{ left: r.from === null ? '8px' : at(r.from), right: r.to === null ? '8px' : fromRight(r.to) }}
                />
              )}
              {r.from === null && <span aria-hidden className={`absolute left-0 top-1/2 h-0 w-0 -translate-y-1/2 border-y-[6px] border-r-[9px] border-y-transparent ${c.toLeft}`} />}
              {r.to === null && <span aria-hidden className={`absolute right-0 top-1/2 h-0 w-0 -translate-y-1/2 border-y-[6px] border-l-[9px] border-y-transparent ${c.toRight}`} />}
              {single ? dot(r.from!, false, c, fill, 's')
                : (
                  <>
                    {r.from !== null && dot(r.from, !!r.fromOpen, c, fill, 'f')}
                    {r.to !== null && dot(r.to, !!r.toOpen, c, fill, 't')}
                  </>
                )}
            </div>
          </Fragment>
        )
      })}
      {/* 目盛り（点があれば線の上に名前、下に数） */}
      <div className="self-end pb-0.5 text-[11px] text-slate-500 lg:text-xs">{u && `単位：${u}`}</div>
      <div ref={axisRef} className="relative text-xs lg:text-sm">
        {points.length > 0 && (
          <div className="relative" style={{ height: pointRows * ROW + 4 }}>
            {guides()}
            {points.map((p, i) => (
              <span key={i} className={`absolute whitespace-nowrap font-bold leading-none ${LINE_BAR[tone(p.tone)].text}`} style={{ left: at(p.at), bottom: 4 + (pointRow[i] ?? 0) * ROW, transform: `translateX(${shift(p.at)})` }}>
                {p.label}
              </span>
            ))}
          </div>
        )}
        <div className="relative h-3">
          {guides(true)}
          <span aria-hidden className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-slate-500" />
          <span aria-hidden className="absolute -right-1 top-1/2 h-0 w-0 -translate-y-1/2 border-y-[5px] border-l-[8px] border-y-transparent border-l-slate-500" />
          {ticks.map((v) => <span key={v} aria-hidden className="absolute top-1/2 h-2.5 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-slate-500" style={{ left: at(v) }} />)}
          {points.map((p, i) => (
            <span key={i} aria-hidden className={`absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white ${LINE_FILL[tone(p.tone)]}`} style={{ left: at(p.at) }} />
          ))}
        </div>
        <div className="relative" style={{ height: tickRows * ROW + 4 }}>
          {ticks.map((v, i) => (
            <span key={v} className="absolute whitespace-nowrap leading-none tabular-nums text-slate-600" style={{ left: at(v), top: 4 + tickRow[i] * ROW, transform: `translateX(${shift(v)})` }}>
              {num(v)}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

// ---- お金の流れ ---------------------------------------------------------------------------------

const FLOW_COLOR: Record<'none' | FigureTone, { line: string; text: string; fill: string }> = {
  none: { line: '#4f46e5', text: '#312e81', fill: '#ffffff' }, // indigo-600・indigo-900
  accent: { line: '#d97706', text: '#78350f', fill: '#fef3c7' }, // amber-600・amber-900・amber-100
  muted: { line: '#94a3b8', text: '#64748b', fill: '#ffffff' }, // slate-400・slate-500
}

interface FlowArc {
  t: FlowFigure['transfers'][number]
  from: number
  to: number
  lo: number
  hi: number
  side: 'above' | 'below'
  level: number
  /** 横の線の左右（px）と、ラベルの幅 */
  x1: number
  x2: number
  labelW: number
}

/** 横に並べた人どうしを、上（交差するものは下）に回した角の丸い矢印でつなぐ。幅は実際の表示幅を測って px で描く */
function Flow({ figure: f }: { figure: FlowFigure }) {
  const [ref, { w, fs }] = useBox<HTMLDivElement>()
  const n = f.people.length
  const col = w / n
  const cx = (i: number) => (i + 0.5) * col
  const idx = (name: string) => f.people.indexOf(name)

  // 矢印の段：短いものから順に、重なる矢印より1段上に置く。すでにある矢印と交差するなら下側に回す
  const arcs: FlowArc[] = f.transfers
    .map((t) => {
      const from = idx(t.from), to = idx(t.to)
      return { t, from, to, lo: Math.min(from, to), hi: Math.max(from, to), side: 'above' as const, level: 1, x1: 0, x2: 0, labelW: textWidth(t.amount, fs) + 14 }
    })
    .filter((a) => a.from >= 0 && a.to >= 0 && a.from !== a.to)
    .sort((a, b) => a.hi - a.lo - (b.hi - b.lo) || a.lo - b.lo)
  const placed: FlowArc[] = []
  const crosses = (a: FlowArc, b: FlowArc) => (a.lo < b.lo && b.lo < a.hi && a.hi < b.hi) || (b.lo < a.lo && a.lo < b.hi && b.hi < a.hi)
  const extent = (a: FlowArc) => {
    const mid = (cx(a.lo) + cx(a.hi)) / 2
    return [Math.min(cx(a.lo) - 10, mid - a.labelW / 2), Math.max(cx(a.hi) + 10, mid + a.labelW / 2)]
  }
  for (const a of arcs) {
    const onSide = (side: FlowArc['side']) => placed.filter((p) => p.side === side)
    a.side = onSide('above').some((p) => crosses(a, p)) && !onSide('below').some((p) => crosses(a, p)) ? 'below' : 'above'
    const [l, r] = extent(a)
    a.level = 1 + Math.max(0, ...onSide(a.side).filter((p) => { const [pl, pr] = extent(p); return pl < r && l < pr }).map((p) => p.level))
    placed.push(a)
  }
  // 1人の箱に何本もつながるときは、つなぐ位置を横にずらす（外側の段ほど外側に。左へのびる矢印を左に置く）
  const STEP = 12 // 矢じりの幅（10px）より広く
  for (let i = 0; i < n; i++) {
    for (const side of ['above', 'below'] as const) {
      const ends = placed.flatMap((a) => (a.side !== side ? [] : [...(a.lo === i ? [{ a, end: 'lo' as const }] : []), ...(a.hi === i ? [{ a, end: 'hi' as const }] : [])]))
      const left = ends.filter((e) => e.end === 'hi').sort((p, q) => p.a.level - q.a.level)
      const right = ends.filter((e) => e.end === 'lo').sort((p, q) => q.a.level - p.a.level)
      ;[...left, ...right].forEach((e, j, all) => {
        const x = cx(i) + (j - (all.length - 1) / 2) * STEP
        if (e.end === 'lo') e.a.x1 = x
        else e.a.x2 = x
      })
    }
  }

  const LH = 26 // 段の間隔
  const GAP = 18 // 箱と1段目の横線の間
  const BOX_H = 30
  const levels = (side: FlowArc['side']) => Math.max(0, ...placed.filter((a) => a.side === side).map((a) => a.level))
  const up = levels('above'), down = levels('below')
  const boxTop = up ? 11 + GAP + (up - 1) * LH : 4
  const boxBottom = boxTop + BOX_H
  const height = down ? boxBottom + GAP + (down - 1) * LH + 11 : boxBottom + 4
  const yOf = (a: FlowArc) => (a.side === 'above' ? boxTop - GAP - (a.level - 1) * LH : boxBottom + GAP + (a.level - 1) * LH)

  const path = (a: FlowArc) => {
    const y0 = a.side === 'above' ? boxTop : boxBottom
    const v = a.side === 'above' ? -1 : 1 // 縦にのびる向き
    const y = yOf(a)
    const [sx, ex] = a.from === a.lo ? [a.x1, a.x2] : [a.x2, a.x1]
    const dir = Math.sign(ex - sx)
    const r = Math.min(7, Math.abs(ex - sx) / 2, GAP / 2)
    const tip = y0 + v * 1 // 矢じりの先
    const neck = y0 + v * 8
    return {
      d: `M ${sx} ${y0} L ${sx} ${y - v * r} Q ${sx} ${y} ${sx + dir * r} ${y} L ${ex - dir * r} ${y} Q ${ex} ${y} ${ex} ${y - v * r} L ${ex} ${neck}`,
      head: `${ex - 5},${neck} ${ex + 5},${neck} ${ex},${tip}`,
    }
  }

  const label = `お金の流れ：${f.transfers.map((t) => `${t.from}から${t.to}へ${t.amount}`).join('、')}${
    f.notes?.length ? `。${f.notes.map((m) => `${m.person}：${m.text.replace(/\n/g, '、')}`).join('。')}` : ''
  }`
  const noteOf = (p: string) => f.notes?.filter((m) => m.person === p).map((m) => m.text).join('\n')
  const notesFit = (f.notes ?? []).every((m) => m.text.split('\n').every((line) => textWidth(line, fs) <= col - 6))

  return (
    <div ref={ref} role="img" aria-label={label} className="mx-auto max-w-xl text-xs lg:text-[13px]">
      {w > 0 && (
        <svg width={w} height={height} viewBox={`0 0 ${w} ${height}`} className="block" aria-hidden>
          {placed.map((a, i) => {
            const c = FLOW_COLOR[tone(a.t.tone)]
            const { d, head } = path(a)
            return (
              <g key={i}>
                <path d={d} fill="none" stroke={c.line} strokeWidth="2" strokeLinejoin="round" strokeDasharray={a.t.tone === 'muted' ? '5 4' : undefined} />
                <polygon points={head} fill={c.line} />
              </g>
            )
          })}
          {/* ラベルは線の上に重ねて描く（ほかの線より手前） */}
          {placed.map((a, i) => {
            const c = FLOW_COLOR[tone(a.t.tone)]
            const mid = (a.x1 + a.x2) / 2
            const y = yOf(a)
            return (
              <g key={i}>
                <rect x={mid - a.labelW / 2} y={y - 10} width={a.labelW} height={20} rx={10} fill={c.fill} stroke={c.line} strokeWidth="1.5" />
                <text x={mid} y={y} textAnchor="middle" dominantBaseline="central" fontSize={fs} fontWeight="700" fill={c.text}>{a.t.amount}</text>
              </g>
            )
          })}
          {f.people.map((p, i) => {
            const bw = Math.min(col - 6, Math.max(36, textWidth(p, 15) + 20))
            return (
              <g key={p}>
                <rect x={cx(i) - bw / 2} y={boxTop} width={bw} height={BOX_H} rx={9} fill="#f1f5f9" stroke="#64748b" strokeWidth="2" />
                <text x={cx(i)} y={boxTop + BOX_H / 2} textAnchor="middle" dominantBaseline="central" fontSize="15" fontWeight="700" fill="#0f172a">{p}</text>
              </g>
            )
          })}
        </svg>
      )}
      {/* メモは人の真下に。1行が列の幅に収まらないとき（人数が多いときなど）は、図の下に「名前 メモ」の形で並べる */}
      {f.notes?.length ? (
        notesFit ? (
          <div className="mt-1 grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
            {f.people.map((p) => (
              <div key={p} className="whitespace-pre-line px-0.5 text-center leading-snug text-slate-600">{noteOf(p)}</div>
            ))}
          </div>
        ) : (
          <div className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1 leading-snug text-slate-600">
            {f.people.filter((p) => noteOf(p)).map((p) => (
              <span key={p}><span className="font-bold text-slate-800">{p}</span> {noteOf(p)!.replace(/\n/g, '／')}</span>
            ))}
          </div>
        )
      ) : null}
    </div>
  )
}
