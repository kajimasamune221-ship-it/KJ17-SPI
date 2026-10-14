import { useId } from 'react'
import type { BarFigure, Figure, VennFigure, VennRegion } from '../lib/types'

/** 解説の図。種類ごとに描き分ける（数値とラベルだけを持ち、画像ファイルは使わない） */
export default function FigureView({ figure }: { figure: Figure }) {
  return (
    <figure className="space-y-2">
      {figure.type === 'venn' ? <Venn figure={figure} /> : <Bar figure={figure} />}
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
    // 3つ目の集合の名前は円の右下（枠の下の線・全体の名前と重ならないように）
    setLabels: [{ x: 98, y: 26 }, { x: 262, y: 26 }, { x: 224, y: 216, anchor: 'start' }] as { x: number; y: number; anchor?: 'start' | 'end' }[],
    regions: {
      a: { x: 118, y: 88 }, b: { x: 242, y: 88 }, c: { x: 180, y: 190 },
      ab: { x: 180, y: 70 }, ac: { x: 146, y: 140 }, bc: { x: 214, y: 140 }, abc: { x: 180, y: 118 }, none: { x: 330, y: 222 },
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
    let el = <rect x="6" y="6" width="348" height="228" fill="#fde68a" mask={`url(#${uid}-not-${outside.join('')})`} />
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
      <rect x="6" y="6" width="348" height="228" rx="14" fill="white" stroke="#cbd5e1" strokeWidth="1.5" />
      {/* 全体の名前は左下（集合の名前は円の上にあるので、左上だと重なる） */}
      {f.universe && <text x="18" y="224" fontSize="13" fill="#64748b">{f.universe}</text>}
      {lay.circles.map((c, i) => <circle key={i} {...c} fill={SET_FILL[i]} fillOpacity="0.55" />)}
      {(f.highlight ?? []).map(paint)}
      {lay.circles.map((c, i) => <circle key={i} {...c} fill="none" stroke={SET_STROKE[i]} strokeWidth="2.5" />)}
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
