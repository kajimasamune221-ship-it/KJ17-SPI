import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Check, ChevronDown, ChevronUp, Clock, GraduationCap, Home, RotateCcw, TrendingUp, X } from 'lucide-react'
import QuestionView, { Explanation } from '../components/QuestionView'
import { CATEGORIES, fieldInfo, findCategory } from '../data/categories'
import { LEVEL_NAME, levelStars, type Level } from '../lib/adaptive'
import type { AnswerItem, SessionResult } from '../lib/session'
import type { Field } from '../lib/types'
import { tutorialPathOf } from '../lib/tutorials'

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
  const byCat = new Map<string, { key: string; name: string; learn: string | null; total: number; correct: number; ms: number }>()
  for (const it of items) {
    const key = `${it.question.field}/${it.question.category}`
    const catName = CATEGORIES.find((c) => c.field === it.question.field && c.id === it.question.category)?.name ?? it.question.category
    const name = multiField ? `${fieldInfo(it.question.field).name}・${catName}` : catName
    const row = byCat.get(key) ?? { key, name, learn: tutorialPathOf(it.question.field, it.question.category), total: 0, correct: 0, ms: 0 }
    row.total += 1
    row.correct += it.correct ? 1 : 0
    row.ms += it.timeMs
    byCat.set(key, row)
  }
  const wrongIds = items.filter((it) => !it.correct).map((it) => it.question.id)

  // どの幅でも縦1列：成績 → カテゴリ別の成績 → 次にすること（ボタン） → 解答の振り返り。
  // 左右の列には分けない。広い画面では練習・模試の画面と同じ読みやすい幅（max-w-4xl）にして中央に置く
  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 lg:space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm lg:p-8">
        <div>
          <p className="text-sm text-slate-500 lg:text-base">{result.title}</p>
          <p className="mt-2 text-5xl font-bold tabular-nums lg:text-6xl">{Math.round(rate * 100)}<span className="text-2xl lg:text-3xl">%</span></p>
          <p className="mt-1 text-slate-600 lg:mt-2 lg:text-lg">{items.length}問中 {correct}問正解</p>
        </div>
        <div className="mt-3 flex justify-center gap-4 text-xs text-slate-500 lg:mt-5 lg:gap-8 lg:border-t lg:border-slate-100 lg:pt-5 lg:text-base">
          <span className="flex items-center gap-1 lg:gap-2"><Clock className="h-3.5 w-3.5 lg:h-5 lg:w-5 lg:text-slate-400" />所要時間 {formatDuration(result.totalMs)}</span>
          <span>1問平均 {formatDuration(items.length ? answeredMs / items.length : 0)}</span>
        </div>
      </section>

      {result.adaptive && result.adaptive.length > 0 && <LevelPath items={result.items} fields={result.adaptive.map((a) => a.field)} />}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 lg:p-6">
        <h2 className="mb-3 text-sm font-bold text-slate-600 lg:mb-4">カテゴリ別の成績</h2>
        <ul className="space-y-2.5 lg:space-y-4">
          {[...byCat.values()].map((row) => (
            <li key={row.key}>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">{row.name}</span>
                <span className="tabular-nums text-slate-500">{row.correct}/{row.total}（{Math.round((row.correct / row.total) * 100)}%）・平均 {formatDuration(row.ms / row.total)}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full ${rateColor(row.correct / row.total)}`} style={{ width: `${(row.correct / row.total) * 100}%` }} />
              </div>
              {/* 正答率が低いカテゴリは、入門編で考え方を読み直せるようにする */}
              {row.learn && row.correct / row.total < 0.6 && (
                <Link to={row.learn} className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline lg:text-sm">
                  <GraduationCap className="h-3.5 w-3.5" />入門編で考え方を読む
                </Link>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-2 sm:grid-cols-3 lg:gap-3">
        {wrongIds.length > 0 && (
          <button
            onClick={() => navigate(`/quiz?ids=${wrongIds.join(',')}${result.calculator ? '&calc=1' : ''}`)}
            className="flex items-center justify-center gap-2 rounded-xl bg-rose-500 py-3 font-bold text-white hover:bg-rose-600"
          >
            <RotateCcw className="h-4 w-4" />間違えた{wrongIds.length}問を解き直す
          </button>
        )}
        {result.retryUrl && (
          <button onClick={() => navigate(result.retryUrl!)} className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 font-bold text-white hover:bg-indigo-700">
            <RotateCcw className="h-4 w-4" />同じ条件でもう一度
          </button>
        )}
        <Link to="/" className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 font-bold text-slate-600 hover:border-slate-400">
          <Home className="h-4 w-4" />ホームへ
        </Link>
      </div>

      <AnswerReview items={items} />
    </div>
  )
}

/** 解答の振り返り：1問1行（○×・設問・かかった時間）。行を開くと、選んだ答え・正答・解説が出る */
export function AnswerReview({ items, reviewIds }: { items: AnswerItem[]; reviewIds?: Set<string> }) {
  const [openId, setOpenId] = useState<string | null>(null)
  return (
    <section>
      <h2 className="mb-2 text-sm font-bold text-slate-600 lg:mb-3">解答の振り返り</h2>
      <ul className="space-y-2">
        {items.map((it, i) => {
          const open = openId === it.question.id
          const cat = findCategory(it.question.field, it.question.category)
          return (
            <li key={it.question.id} className="rounded-xl border border-slate-200 bg-white lg:rounded-2xl">
              <button onClick={() => setOpenId(open ? null : it.question.id)} aria-expanded={open} className="flex w-full items-center gap-3 p-3 text-left lg:gap-4 lg:px-5 lg:py-3.5">
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${it.correct ? 'bg-emerald-500' : 'bg-rose-400'}`}>
                  {it.correct ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                  <span className="sr-only">{it.correct ? '正解' : 'まちがい'}</span>
                </span>
                <span className="min-w-0 flex-1 truncate text-sm lg:text-[15px]">
                  <span className="mr-1 text-slate-400 lg:mr-2">Q{i + 1}</span>
                  {reviewIds?.has(it.question.id) && <span className="mr-1 rounded bg-rose-50 px-1 text-xs font-bold text-rose-600">解き直し</span>}
                  {it.question.stem.replace(/\n/g, ' ')}
                </span>
                <span className="hidden w-40 shrink-0 truncate text-xs text-indigo-700 lg:block">{cat?.name ?? it.question.category}</span>
                <span className="shrink-0 text-xs tabular-nums text-slate-400 lg:w-16 lg:text-right">{it.timedOut ? '時間切れ' : formatDuration(it.timeMs)}</span>
                {open ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
              </button>
              {open && (
                <div className="space-y-4 border-t border-slate-100 p-3 lg:p-6">
                  <QuestionView
                    question={it.question}
                    selected={it.selected}
                    revealed
                    after={<Explanation question={it.question} selected={it.selected} timedOut={it.timedOut} />}
                  />
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

const TILE: Record<Level, string> = { 1: 'bg-sky-100 text-sky-800', 2: 'bg-indigo-200 text-indigo-900', 3: 'bg-indigo-600 text-white' }

/**
 * 正誤で難しさを変えたときの、分野ごとの難しさの移り変わり（1問1マス。まちがえた問題は赤い枠）。
 * summary を false にすると「最後の何問の難しさ」を出さない（今日のテストは、はじめと終わりの難しさを別に出す）
 */
export function LevelPath({ items, fields, summary = true }: { items: AnswerItem[]; fields: Field[]; summary?: boolean }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 lg:p-6">
      <h2 className="mb-1 flex items-center gap-1.5 text-sm font-bold text-slate-600"><TrendingUp className="h-4 w-4" />難しさの移り変わり</h2>
      <p className="mb-3 text-xs text-slate-500">正解すると次は難しく、まちがえるとやさしくなります。数字は難易度（1 基本・2 標準・3 応用）、赤い枠はまちがえた問題です</p>
      <ul className="space-y-3">
        {fields.map((field) => {
          const its = items.filter((it) => it.question.field === field)
          const last = its.slice(-5)
          const reached = Math.round(last.reduce((s, it) => s + it.question.difficulty, 0) / Math.max(1, last.length)) as Level
          return (
            <li key={field}>
              <p className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">{fieldInfo(field).name}</span>
                {summary && <span className="text-slate-500">最後の{last.length}問の難しさ <span className="text-amber-500">{levelStars(reached)}</span> {LEVEL_NAME[reached]}</span>}
              </p>
              <ol className="mt-1.5 flex flex-wrap gap-1">
                {its.map((it, i) => (
                  <li
                    key={it.question.id}
                    aria-label={`${i + 1}問目 難易度${it.question.difficulty} ${it.correct ? '正解' : 'まちがい'}`}
                    className={`flex h-6 w-6 items-center justify-center rounded text-[11px] font-bold tabular-nums ${TILE[it.question.difficulty]} ${it.correct ? '' : 'ring-2 ring-rose-500 ring-offset-1'}`}
                  >
                    {it.question.difficulty}
                  </li>
                ))}
              </ol>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
