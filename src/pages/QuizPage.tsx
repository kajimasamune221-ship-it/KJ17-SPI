import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, X } from 'lucide-react'
import Calculator from '../components/Calculator'
import QuestionView, { Explanation } from '../components/QuestionView'
import { fieldInfo } from '../data/categories'
import { loadAllQuestions, loadCategories, pickQuestions } from '../lib/questions'
import { queryToSetup, type AnswerItem, type SessionResult } from '../lib/session'
import type { Question } from '../lib/types'
import { useHoldReload } from '../pwa'

/**
 * 練習モード：1問ごとに即時採点し、解説を表示する。
 * ?ids=... のときは指定した問題だけを出す（間違えた問題の復習）。
 */
export default function QuizPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const setup = queryToSetup(params)
  const reviewIds = (params.get('ids') ?? '').split(',').filter(Boolean)
  const isReview = reviewIds.length > 0
  const calculator = isReview ? params.get('calc') === '1' : setup?.calculator ?? false

  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [items, setItems] = useState<AnswerItem[]>([])
  const shownAt = useRef(Date.now())
  const startedAt = useRef(Date.now())
  const query = params.toString()

  useHoldReload(questions !== null && questions.length > 0)

  useEffect(() => {
    const p = new URLSearchParams(query)
    const ids = (p.get('ids') ?? '').split(',').filter(Boolean)
    const s = queryToSetup(p)
    if (!s && ids.length === 0) return
    let alive = true
    const load = ids.length
      ? loadAllQuestions().then((all) => {
          const byId = new Map(all.map((q) => [q.id, q]))
          return ids.map((id) => byId.get(id)).filter((q): q is Question => !!q)
        })
      : loadCategories(s!.field, s!.categories).then((all) => {
          const pool = all.filter((q) => s!.difficulties.includes(q.difficulty))
          return pickQuestions(pool, s!.count === 0 ? pool.length : s!.count)
        })
    load.then((qs) => {
      if (!alive) return
      setQuestions(qs)
      setIndex(0)
      setSelected(null)
      setItems([])
      shownAt.current = Date.now()
      startedAt.current = Date.now()
    })
    return () => { alive = false }
  }, [query])

  if (!setup && !isReview) return <p className="py-10 text-center">出題条件が正しくありません。<Link to="/" className="text-indigo-600 underline">ホームへ</Link></p>
  if (!questions) return <p className="py-10 text-center text-slate-500">読み込み中…</p>
  if (questions.length === 0) return <p className="py-10 text-center text-slate-500">条件に合う問題がありません。<Link to={setup ? `/field/${setup.field}` : '/'} className="text-indigo-600 underline">戻る</Link></p>

  const q = questions[index]
  const revealed = selected !== null
  const isLast = index + 1 >= questions.length

  const choose = (i: number) => {
    if (revealed) return
    setSelected(i)
    setItems((cur) => [...cur, { question: q, selected: i, correct: i === q.answer, timeMs: Date.now() - shownAt.current }])
  }

  const finish = (done: AnswerItem[]) => {
    const result: SessionResult = {
      mode: isReview ? 'review' : 'practice',
      title: isReview || !setup ? '間違えた問題の復習' : `${fieldInfo(setup.field).name}の練習`,
      items: done,
      totalMs: Date.now() - startedAt.current,
      retryUrl: `/quiz?${query}`,
    }
    navigate('/result', { state: result, replace: true })
  }

  const next = () => {
    if (isLast) return finish(items)
    setIndex(index + 1)
    setSelected(null)
    shownAt.current = Date.now()
    window.scrollTo({ top: 0 })
  }

  const quit = () => {
    if (items.length === 0) return navigate(setup ? `/field/${setup.field}` : '/')
    if (window.confirm('ここで終了して結果を表示しますか？')) finish(items)
  }

  const correctCount = items.filter((it) => it.correct).length

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={quit} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100" aria-label="終了"><X className="h-5 w-5" /></button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full bg-indigo-500 transition-all" style={{ width: `${((index + (revealed ? 1 : 0)) / questions.length) * 100}%` }} />
        </div>
        <span className="text-sm tabular-nums text-slate-500">{index + 1}/{questions.length}</span>
        <span className="text-sm tabular-nums text-emerald-600">○{correctCount}</span>
      </div>

      <QuestionView key={q.id} question={q} selected={selected} revealed={revealed} onSelect={choose} />

      {revealed && (
        <>
          <Explanation question={q} selected={selected} />
          <button
            onClick={next}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 font-bold text-white shadow hover:bg-indigo-700"
          >
            {isLast ? '結果を見る' : '次の問題へ'}
            <ArrowRight className="h-5 w-5" />
          </button>
        </>
      )}

      {calculator && <Calculator />}
    </div>
  )
}
