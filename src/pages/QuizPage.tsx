import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, X } from 'lucide-react'
import Calculator, { useCalculator } from '../components/Calculator'
import QuestionView, { Explanation } from '../components/QuestionView'
import { fieldInfo } from '../data/categories'
import { levelStars, lastSeenMap, nextLevel, pickFresh, pickUnit, startLevel, type Level } from '../lib/adaptive'
import { addAttempt, getAttempts } from '../lib/history'
import { useSessionGuard } from '../lib/sessionGuard'
import { loadAllQuestions, loadCategories, pickQuestions } from '../lib/questions'
import { queryToSetup, type AnswerItem, type SessionResult } from '../lib/session'
import type { Question } from '../lib/types'
import { useHoldReload } from '../pwa'

/**
 * 練習モード：1問ごとに即時採点し、解説を表示する。
 * ?ids=... のときは指定した問題だけを出す（間違えた問題の復習）。
 * adapt=1 のときは、1問ずつ正誤に合わせて次の問題の難しさを選ぶ（正解で1段難しく・不正解で1段やさしく）。
 */
export default function QuizPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const setup = queryToSetup(params)
  const reviewIds = (params.get('ids') ?? '').split(',').filter(Boolean)
  const isReview = reviewIds.length > 0
  const calculator = isReview ? params.get('calc') === '1' : setup?.calculator ?? false
  const adaptive = !isReview && !!setup?.adaptive

  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [items, setItems] = useState<AnswerItem[]>([])
  const [loadError, setLoadError] = useState(false)
  // 適応型：出題のもとになる問題・解いた日時・出す問題数・解答したときに次の問題を新しく選んだか（案内を出すため）
  const pool = useRef<Question[]>([])
  const seen = useRef<Map<string, string>>(new Map())
  const [target, setTarget] = useState(0)
  const [pickedNext, setPickedNext] = useState(false)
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
      adaptive: adaptive && setup ? [{ field: setup.field, path: done.map((it) => it.question.difficulty) }] : undefined,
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
          const candidates = all.filter((q) => s!.difficulties.includes(q.difficulty))
          const n = s!.count === 0 ? candidates.length : Math.min(s!.count, candidates.length)
          const attempts = getAttempts()
          const lastSeen = lastSeenMap(attempts)
          if (s!.adaptive) {
            // 最初の1問（組問ならそのまとまり）だけ選び、あとは解くたびに選ぶ
            const start = startLevel(attempts, s!.field, s!.difficulties)
            pool.current = candidates
            seen.current = lastSeen
            setTarget(n)
            return (pickUnit(candidates, start, new Set(), lastSeen) ?? []).slice(0, n)
          }
          return s!.fresh ? pickFresh(candidates, n, lastSeen) : pickQuestions(candidates, n)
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
  const total = adaptive ? target : questions.length
  const isLast = index + 1 >= total
  // 次に新しい問題を選ぶか（組問の続きでなければ、正誤で決めた難しさで選ぶ）
  const choosesNext = adaptive && !isLast && index + 1 >= questions.length

  const choose = (i: number) => {
    if (revealed) return
    const timeMs = Math.round(performance.now() - shownAt.current)
    const correct = i === q.answer
    setSelected(i)
    setItems((cur) => [...cur, { question: q, selected: i, correct, timeMs }])
    addAttempt({ id: q.id, correct, timeMs, mode: isReview ? 'review' : 'practice', selected: i })
    // 解答した時点で次の問題を決める（案内に、実際に出る問題の難しさを出せるように。その難しさの問題が残っていなければ近い難しさになる）
    if (choosesNext && setup) {
      const unit = pickUnit(pool.current, nextLevel(q.difficulty, correct, setup.difficulties), new Set(questions.map((x) => x.id)), seen.current)
      if (unit) setQuestions([...questions, ...unit.slice(0, target - questions.length)])
      setPickedNext(!!unit)
    }
  }

  const next = () => {
    // 出せる問題が無くなったら、そこで終える
    if (isLast || index + 1 >= questions.length) return finish(items)
    setIndex(index + 1)
    setPickedNext(false)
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
    // どの幅でも縦1列（問題集と同じ並び）。広い画面では読みやすい幅（max-w-4xl）にして中央に置く
    <div className="mx-auto w-full max-w-4xl space-y-4 lg:space-y-6">
      <div className="flex items-center gap-3 lg:gap-4">
        <button onClick={quit} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100" aria-label="終了"><X className="h-5 w-5" /></button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 lg:h-2.5">
          <div className="h-full bg-indigo-500 transition-all" style={{ width: `${((index + (revealed ? 1 : 0)) / total) * 100}%` }} />
        </div>
        {adaptive && <span className="text-sm tracking-tight text-amber-500 lg:text-base" title="この問題の難しさ" aria-label={`難しさ ${q.difficulty}`}>{levelStars(q.difficulty)}</span>}
        <span className="text-sm tabular-nums text-slate-500 lg:text-base">{index + 1}/{total}</span>
        <span className="text-sm tabular-nums text-emerald-600 lg:text-base">○{correctCount}</span>
      </div>

      <QuestionView
        key={q.id}
        question={q}
        selected={selected}
        revealed={revealed}
        onSelect={choose}
        tools={calculator && <Calculator calc={calc} variant="docked" />}
        after={revealed && <Explanation question={q} selected={selected} />}
        footer={
          revealed && (
            <div className="space-y-2">
              {pickedNext && questions[index + 1] && <NextLevelNote correct={selected === q.answer} from={q.difficulty} to={questions[index + 1].difficulty} />}
              <button
                onClick={next}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 font-bold text-white shadow hover:bg-indigo-700"
              >
                {isLast ? '結果を見る' : '次の問題へ'}
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          )
        }
      />

      {calculator && <Calculator calc={calc} variant="floating" />}
    </div>
  )
}

/** 適応型で、次に出る問題の難しさ（実際に選んだ問題の難易度）がどう変わるか */
export function NextLevelNote({ correct, from, to }: { correct: boolean; from: Level; to: Level }) {
  const text = to > from ? `${correct ? '正解したので、' : ''}次は少し難しい問題です`
    : to < from ? `${correct ? '' : 'まちがえたので、'}次は少しやさしい問題です`
    : '次も同じくらいの難しさです'
  return (
    <p className="text-center text-xs text-slate-500 lg:text-sm">
      {text}（次の難しさ <span className="text-amber-500">{levelStars(to)}</span>）
    </p>
  )
}
