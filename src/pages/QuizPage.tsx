import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, MousePointerClick, X } from 'lucide-react'
import Calculator, { useCalculator } from '../components/Calculator'
import QuestionView, { Explanation } from '../components/QuestionView'
import { fieldInfo } from '../data/categories'
import { addAttempt } from '../lib/history'
import { useSessionGuard } from '../lib/sessionGuard'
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
  const [loadError, setLoadError] = useState(false)
  // 電卓の計算途中の値は、問題を進めても・画面の幅が変わっても残す
  const calc = useCalculator()
  // 経過時間は端末の時計の変更に影響されない performance.now() で測る
  const shownAt = useRef(performance.now())
  const startedAt = useRef(performance.now())
  const query = params.toString()
  const inSession = questions !== null && questions.length > 0

  useHoldReload(inSession)

  const finish = (done: AnswerItem[]) => {
    allowLeave()
    const result: SessionResult = {
      mode: isReview ? 'review' : 'practice',
      title: isReview || !setup ? '間違えた問題の復習' : `${fieldInfo(setup.field).name}の練習`,
      items: done,
      totalMs: performance.now() - startedAt.current,
      retryUrl: `/quiz?${query}`,
      calculator,
    }
    navigate('/result', { state: result, replace: true })
  }

  // 1問でも解いたら、画面を離れる前に確認し、離れるならそこまでの結果を出す
  const allowLeave = useSessionGuard({
    active: inSession,
    block: items.length > 0,
    message: '練習を終了しますか？ ここまでの結果を表示します。',
    onConfirmLeave: () => finish(items),
  })

  useEffect(() => {
    const p = new URLSearchParams(query)
    const ids = (p.get('ids') ?? '').split(',').filter(Boolean)
    const s = queryToSetup(p)
    if (!s && ids.length === 0) return
    let alive = true
    setLoadError(false)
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
      shownAt.current = performance.now()
      startedAt.current = performance.now()
    }).catch(() => alive && setLoadError(true))
    return () => { alive = false }
  }, [query])

  if (!setup && !isReview) return <p className="py-10 text-center">出題条件が正しくありません。<Link to="/" className="text-indigo-600 underline">ホームへ</Link></p>
  if (loadError) return <p className="py-10 text-center text-rose-600">問題を読み込めませんでした。通信状態を確認して、<button onClick={() => window.location.reload()} className="underline">再読み込み</button>してください。</p>
  if (!questions) return <p className="py-10 text-center text-slate-500">読み込み中…</p>
  if (questions.length === 0) return <p className="py-10 text-center text-slate-500">条件に合う問題がありません。<Link to={setup ? `/field/${setup.field}` : '/'} className="text-indigo-600 underline">戻る</Link></p>

  const q = questions[index]
  const revealed = selected !== null
  const isLast = index + 1 >= questions.length

  const choose = (i: number) => {
    if (revealed) return
    const timeMs = Math.round(performance.now() - shownAt.current)
    const correct = i === q.answer
    setSelected(i)
    setItems((cur) => [...cur, { question: q, selected: i, correct, timeMs }])
    addAttempt({ id: q.id, correct, timeMs, mode: isReview ? 'review' : 'practice', selected: i })
  }

  const next = () => {
    if (isLast) return finish(items)
    setIndex(index + 1)
    setSelected(null)
    shownAt.current = performance.now()
    window.scrollTo({ top: 0 })
  }

  const quit = () => {
    if (items.length === 0) return navigate(setup ? `/field/${setup.field}` : '/')
    if (window.confirm('練習を終了しますか？ ここまでの結果を表示します。')) finish(items)
  }

  const correctCount = items.filter((it) => it.correct).length

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex items-center gap-3 lg:gap-4">
        <button onClick={quit} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100" aria-label="終了"><X className="h-5 w-5" /></button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 lg:h-2.5">
          <div className="h-full bg-indigo-500 transition-all" style={{ width: `${((index + (revealed ? 1 : 0)) / questions.length) * 100}%` }} />
        </div>
        <span className="text-sm tabular-nums text-slate-500 lg:text-base">{index + 1}/{questions.length}</span>
        <span className="text-sm tabular-nums text-emerald-600 lg:text-base">○{correctCount}</span>
      </div>

      {/* stickyTop：ヘッダー 4rem（＋下線 1px）＋ 上の余白 2rem ＋ 進み具合の行 1.75rem ＋ 間隔 1.5rem（本文の列の最初の位置） */}
      <QuestionView
        key={q.id}
        question={q}
        selected={selected}
        revealed={revealed}
        onSelect={choose}
        stickyTop="calc(9.25rem + 1px)"
        tools={calculator && <Calculator calc={calc} variant="docked" />}
        sideHint={
          <div className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">
            <MousePointerClick className="h-6 w-6" />
            <p>選択肢を選ぶと、ここに正誤と解説が出ます</p>
          </div>
        }
        after={
          revealed && (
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
          )
        }
      />

      {calculator && <Calculator calc={calc} variant="floating" />}
    </div>
  )
}
