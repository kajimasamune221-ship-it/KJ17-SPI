import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Check, ChevronDown, ChevronUp, Clock, Home, RotateCcw, X } from 'lucide-react'
import QuestionView, { Explanation } from '../components/QuestionView'
import { CATEGORIES, fieldInfo } from '../data/categories'
import type { SessionResult } from '../lib/session'

export function formatDuration(ms: number): string {
  const sec = Math.round(ms / 1000)
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return m > 0 ? `${m}分${String(s).padStart(2, '0')}秒` : `${s}秒`
}

function rateColor(rate: number): string {
  if (rate >= 0.8) return 'bg-emerald-500'
  if (rate >= 0.5) return 'bg-amber-400'
  return 'bg-rose-400'
}

export default function ResultPage() {
  const result = useLocation().state as SessionResult | null
  const navigate = useNavigate()
  const [openId, setOpenId] = useState<string | null>(null)

  if (!result) {
    return (
      <p className="py-10 text-center text-slate-500">
        表示できる結果がありません。<Link to="/" className="text-indigo-600 underline">ホームへ</Link>
      </p>
    )
  }

  const { items } = result
  const correct = items.filter((it) => it.correct).length
  const rate = items.length ? correct / items.length : 0
  const answeredMs = items.reduce((s, it) => s + it.timeMs, 0)

  // カテゴリ別の成績
  // 分野をまたぐ結果（模試など）では「空欄補充」「長文読解」のように同名のカテゴリがあるので、分野名も添える
  const multiField = new Set(items.map((it) => it.question.field)).size > 1
  const byCat = new Map<string, { key: string; name: string; total: number; correct: number; ms: number }>()
  for (const it of items) {
    const key = `${it.question.field}/${it.question.category}`
    const catName = CATEGORIES.find((c) => c.field === it.question.field && c.id === it.question.category)?.name ?? it.question.category
    const name = multiField ? `${fieldInfo(it.question.field).name}・${catName}` : catName
    const row = byCat.get(key) ?? { key, name, total: 0, correct: 0, ms: 0 }
    row.total += 1
    row.correct += it.correct ? 1 : 0
    row.ms += it.timeMs
    byCat.set(key, row)
  }
  const wrongIds = items.filter((it) => !it.correct).map((it) => it.question.id)

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
        <p className="text-sm text-slate-500">{result.title}</p>
        <p className="mt-2 text-5xl font-bold tabular-nums">{Math.round(rate * 100)}<span className="text-2xl">%</span></p>
        <p className="mt-1 text-slate-600">{items.length}問中 {correct}問正解</p>
        <div className="mt-3 flex justify-center gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />所要時間 {formatDuration(result.totalMs)}</span>
          <span>1問平均 {formatDuration(items.length ? answeredMs / items.length : 0)}</span>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-bold text-slate-600">カテゴリ別の成績</h2>
        <ul className="space-y-2.5">
          {[...byCat.values()].map((row) => (
            <li key={row.key}>
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium">{row.name}</span>
                <span className="tabular-nums text-slate-500">{row.correct}/{row.total}（{Math.round((row.correct / row.total) * 100)}%）・平均 {formatDuration(row.ms / row.total)}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full ${rateColor(row.correct / row.total)}`} style={{ width: `${(row.correct / row.total) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-2 sm:grid-cols-3">
        {wrongIds.length > 0 && (
          <button
            onClick={() => navigate(`/quiz?ids=${wrongIds.join(',')}${result.calculator ? '&calc=1' : ''}`)}
            className="flex items-center justify-center gap-2 rounded-xl bg-rose-500 py-3 font-bold text-white"
          >
            <RotateCcw className="h-4 w-4" />間違えた{wrongIds.length}問を解き直す
          </button>
        )}
        {result.retryUrl && (
          <button onClick={() => navigate(result.retryUrl!)} className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 font-bold text-white">
            <RotateCcw className="h-4 w-4" />同じ条件でもう一度
          </button>
        )}
        <Link to="/" className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 font-bold text-slate-600">
          <Home className="h-4 w-4" />ホームへ
        </Link>
      </div>

      <section>
        <h2 className="mb-2 text-sm font-bold text-slate-600">解答の振り返り</h2>
        <ul className="space-y-2">
          {items.map((it, i) => {
            const open = openId === it.question.id
            return (
              <li key={it.question.id} className="rounded-xl border border-slate-200 bg-white">
                <button onClick={() => setOpenId(open ? null : it.question.id)} className="flex w-full items-center gap-3 p-3 text-left">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${it.correct ? 'bg-emerald-500' : 'bg-rose-400'}`}>
                    {it.correct ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm">
                    <span className="mr-1 text-slate-400">Q{i + 1}</span>
                    {it.question.stem.replace(/\n/g, ' ')}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-slate-400">{it.timedOut ? '時間切れ' : formatDuration(it.timeMs)}</span>
                  {open ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                </button>
                {open && (
                  <div className="space-y-4 border-t border-slate-100 p-3">
                    <QuestionView question={it.question} selected={it.selected} revealed />
                    <Explanation question={it.question} selected={it.selected} timedOut={it.timedOut} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
