import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowRight, Play, Timer, X } from 'lucide-react'
import QuestionView, { choiceLabel } from '../components/QuestionView'
import { fieldInfo } from '../data/categories'
import { addAttempt } from '../lib/history'
import { useSessionGuard } from '../lib/sessionGuard'
import { MOCK_COUNTS, MOCK_PRESETS, TIME_SCALES, buildMock, timeLimitOf, type TimeScale } from '../lib/mock'
import type { AnswerItem, SessionResult } from '../lib/session'
import { readJSON, writeJSON } from '../lib/storage'
import type { Question } from '../lib/types'
import { useHoldReload } from '../pwa'
import { Chip } from './FieldPage'

const SETTINGS_KEY = 'spi.mock-settings'

interface MockSettings {
  preset: string
  count: number
  scale: TimeScale
}

interface Running {
  questions: Question[]
  title: string
  scale: TimeScale
}

export default function MockPage() {
  const [running, setRunning] = useState<Running | null>(null)
  if (running) return <MockRunner {...running} />
  return <MockSetup onStart={setRunning} />
}

function MockSetup({ onStart }: { onStart: (r: Running) => void }) {
  const saved = readJSON<MockSettings>(SETTINGS_KEY, { preset: 'kiso', count: 20, scale: 'normal' })
  const [presetId, setPresetId] = useState(saved.preset)
  const [count, setCount] = useState(saved.count)
  const [scale, setScale] = useState<TimeScale>(saved.scale)
  const [loading, setLoading] = useState(false)
  const preset = MOCK_PRESETS.find((p) => p.id === presetId) ?? MOCK_PRESETS[0]

  const start = async () => {
    setLoading(true)
    writeJSON(SETTINGS_KEY, { preset: preset.id, count, scale } satisfies MockSettings)
    let questions: Question[]
    try {
      questions = await buildMock(preset, count)
    } catch {
      // 失敗した import() は同じページでは読み直せないので、再読み込みで回復する
      if (window.confirm('問題を読み込めませんでした。通信状態を確認して、ページを再読み込みしますか？')) window.location.reload()
      return
    } finally {
      setLoading(false)
    }
    if (questions.length === 0) {
      window.alert('この検査の問題がまだありません。')
      return
    }
    onStart({ questions, title: `模試：${preset.name}`, scale })
  }

  // FieldPage と同じく、どの幅でも縦1列：検査の種類（横長のバー） → 模試の設定 → 開始ボタン。
  // 広い画面では模試の設定を1枚のカードにまとめ、問題数・制限時間・開始ボタンを横に並べる
  return (
    <div className="space-y-5 lg:space-y-8">
      <div className="space-y-5 lg:space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold lg:text-3xl"><Timer className="h-6 w-6 text-indigo-600 lg:h-8 lg:w-8" />模試モード</h1>
          <p className="mt-1 text-sm text-slate-500 lg:mt-2 lg:text-base lg:leading-relaxed">
            テストセンター形式です。1問ごとに制限時間があり、時間切れになると自動で次の問題に進みます（選んでいた選択肢があればそれを解答とします）。前の問題には戻れず、電卓は使えません。
          </p>
        </div>

        <section className="space-y-2 lg:space-y-3">
          <h2 className="text-sm font-bold text-slate-600 lg:text-base">検査の種類</h2>
          <ul className="grid gap-2 lg:gap-3">
            {MOCK_PRESETS.map((p) => (
              <li key={p.id} className="flex">
                <button
                  aria-pressed={p.id === preset.id}
                  onClick={() => setPresetId(p.id)}
                  className={`w-full rounded-xl border-2 p-3 text-left transition lg:flex lg:items-center lg:gap-6 lg:rounded-2xl lg:px-6 lg:py-4 ${p.id === preset.id ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-white lg:hover:border-indigo-300 lg:hover:shadow-md lg:hover:shadow-indigo-50'}`}
                >
                  <span className="min-w-0 lg:flex-1">
                    <span className="block font-bold lg:text-lg">{p.name}</span>
                    <span className="block text-xs text-slate-500 lg:mt-0.5 lg:truncate lg:text-sm">{p.description}</span>
                  </span>
                  {/* 広い画面では、どの分野をどれくらい出すかも右端に見せる */}
                  <span className="hidden shrink-0 flex-wrap justify-end gap-1.5 lg:flex">
                    {p.parts.map((part) => (
                      <span key={part.field} className="rounded-md bg-white/80 px-2 py-0.5 text-xs text-slate-600 ring-1 ring-slate-200">
                        {fieldInfo(part.field).name}{p.parts.length > 1 ? ` ${Math.round(part.share * 100)}%` : ''}
                      </span>
                    ))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-label="模試の設定" className="contents space-y-5 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto] lg:items-end lg:gap-8 lg:space-y-0 lg:rounded-2xl lg:border lg:border-slate-200 lg:bg-white lg:p-6 lg:shadow-sm">
        <h2 className="hidden text-base font-bold lg:col-span-3 lg:block">模試の設定</h2>
        <section className="space-y-2 lg:self-start">
          <h2 className="text-sm font-bold text-slate-600">問題数</h2>
          <div className="flex flex-wrap gap-2">
            {MOCK_COUNTS.map((n) => <Chip key={n} active={count === n} onClick={() => setCount(n)}>{n}問</Chip>)}
          </div>
        </section>

        <section className="space-y-2 lg:self-start">
          <h2 className="text-sm font-bold text-slate-600">制限時間</h2>
          <div className="flex flex-wrap gap-2">
            {TIME_SCALES.map((t) => <Chip key={t.id} active={scale === t.id} onClick={() => setScale(t.id)}>{t.name}</Chip>)}
          </div>
          <p className="text-xs text-slate-500 lg:leading-relaxed">1問あたりの目安（標準）：非言語 60〜120秒、言語・英語 25〜55秒、構造的把握 90〜150秒。難易度と本文の長さで変わります。</p>
        </section>

        <div>
          <p className="mb-3 hidden text-sm text-slate-500 lg:block">{preset.name}・{count}問</p>
          <button
            disabled={loading}
            onClick={start}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 font-bold text-white shadow-lg hover:bg-indigo-700 disabled:bg-slate-300 lg:px-10 lg:shadow-indigo-200"
          >
            <Play className="h-5 w-5" />{loading ? '準備中…' : '模試を始める'}
          </button>
        </div>
      </section>
    </div>
  )
}

function MockRunner({ questions, title, scale }: Running) {
  const navigate = useNavigate()
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  // 経過時間は端末の時計の変更に影響されない performance.now() で測る
  const [now, setNow] = useState(() => performance.now())
  const items = useRef<AnswerItem[]>([])
  const shownAt = useRef(performance.now())
  const startedAt = useRef(performance.now())
  const advancedFor = useRef(-1) // 同じ問題で二重に進まないように

  useHoldReload(true)

  const q = questions[index]
  const firstOfPassage = !!q.passage && (index === 0 || !q.groupId || questions[index - 1].groupId !== q.groupId)
  const limitMs = timeLimitOf(q, firstOfPassage, scale) * 1000
  const remainMs = Math.max(0, limitMs - (now - shownAt.current))
  const ratio = remainMs / limitMs

  const finish = useCallback((suffix = '') => {
    allowLeave()
    const result: SessionResult = { mode: 'mock', title: `${title}${suffix}`, items: items.current, totalMs: performance.now() - startedAt.current }
    navigate('/result', { state: result, replace: true })
    // allowLeave（下で宣言）は描画をまたいで同じ関数なので依存に入れなくてよい
  }, [navigate, title])

  // 戻る操作やメニューで離れようとしたら確認し、離れるならそこまでの結果を出す
  const allowLeave = useSessionGuard({
    active: true,
    block: true,
    message: '模試を中断しますか？ ここまでの結果を表示します。',
    onConfirmLeave: () => (items.current.length ? finish('（中断）') : navigate('/', { replace: true })),
  })

  const advance = useCallback((choice: number | null) => {
    if (advancedFor.current === index) return
    advancedFor.current = index
    const timeMs = Math.round(Math.min(performance.now() - shownAt.current, limitMs))
    const correct = choice === q.answer
    items.current.push({ question: q, selected: choice, correct, timeMs, timedOut: choice === null })
    addAttempt({ id: q.id, correct, timeMs, mode: 'mock', selected: choice })
    if (index + 1 >= questions.length) return finish()
    shownAt.current = performance.now()
    setIndex(index + 1)
    setSelected(null)
    setNow(performance.now())
    window.scrollTo({ top: 0 })
  }, [finish, index, limitMs, q, questions.length])

  useEffect(() => {
    const t = setInterval(() => setNow(performance.now()), 200)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (remainMs <= 0) advance(selected)
  }, [remainMs, selected, advance])

  const quit = () => {
    if (!window.confirm('模試を中断しますか？ ここまでの結果を表示します。')) return
    allowLeave()
    if (items.current.length === 0) return navigate('/', { replace: true })
    finish('（中断）')
  }

  const barColor = ratio > 0.5 ? 'bg-emerald-500' : ratio > 0.2 ? 'bg-amber-400' : 'bg-rose-500'

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* 制限時間の表示。スマホは画面幅いっぱいの帯、広い画面は1行のカード（どちらもヘッダーの下に固定） */}
      <div className="sticky top-14 z-30 -mx-4 space-y-1.5 border-b border-slate-200 bg-slate-50/95 px-4 py-2 backdrop-blur sm:top-16 sm:-mx-6 sm:px-6 lg:top-20 lg:mx-0 lg:before:pointer-events-none lg:before:absolute lg:before:-inset-x-2 lg:before:-top-[calc(1rem-1px)] lg:before:h-[calc(1rem-1px)] lg:before:bg-slate-50 lg:before:content-[''] lg:flex lg:items-center lg:gap-4 lg:space-y-0 lg:rounded-2xl lg:border lg:bg-white/95 lg:px-5 lg:py-3 lg:shadow-sm">
        <div className="flex items-center gap-2 text-sm lg:contents lg:text-base">
          <button onClick={quit} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100" aria-label="中断"><X className="h-5 w-5" /></button>
          <span className="truncate font-medium lg:max-w-xs lg:shrink-0">{title}</span>
          <span className="ml-auto shrink-0 tabular-nums text-slate-500 lg:order-last lg:ml-0">{index + 1}/{questions.length}</span>
        </div>
        <div className="flex items-center gap-2 lg:flex-1 lg:gap-3">
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200 lg:h-3">
            <div className={`h-full transition-[width] duration-200 ease-linear ${barColor}`} style={{ width: `${ratio * 100}%` }} />
          </div>
          {ratio <= 0.2 && <AlertTriangle aria-hidden className="hidden h-5 w-5 shrink-0 text-rose-600 lg:block" />}
          <span className={`w-12 text-right text-sm font-bold tabular-nums lg:w-16 lg:text-lg ${ratio <= 0.2 ? 'text-rose-600' : 'text-slate-600'}`}>
            {Math.ceil(remainMs / 1000)}秒
          </span>
        </div>
        {ratio <= 0.2 && (
          <p className="flex items-center gap-1 text-xs text-rose-600 lg:sr-only"><AlertTriangle className="h-3.5 w-3.5" />まもなく時間切れです</p>
        )}
      </div>

      {/* stickyTop：ヘッダー 4rem（＋下線 1px）＋ 上の余白 2rem ＋ 制限時間のカード 3.375rem ＋ 間隔 1.5rem（本文の列の最初の位置） */}
      <QuestionView
        key={q.id}
        question={q}
        selected={selected}
        revealed={false}
        onSelect={setSelected}
        stickyTop="calc(10.875rem + 1px)"
        after={
          <div className="lg:space-y-3 lg:rounded-2xl lg:border lg:border-slate-200 lg:bg-white lg:p-5">
            <p className="hidden text-sm text-slate-500 lg:block">
              選んでいる解答：
              <span className="font-bold text-slate-800">{selected === null ? 'まだ選んでいません' : `${choiceLabel(selected)}　${q.choices[selected]}`}</span>
            </p>
            <button
              disabled={selected === null}
              onClick={() => advance(selected)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 font-bold text-white shadow hover:bg-indigo-700 disabled:bg-slate-300"
            >
              {index + 1 >= questions.length ? '解答して終了' : '解答して次へ'}<ArrowRight className="h-5 w-5" />
            </button>
            <p className="hidden text-xs leading-relaxed text-slate-400 lg:block">時間切れになると、選んでいる選択肢を解答として次へ進みます。前の問題には戻れません。</p>
          </div>
        }
      />
    </div>
  )
}
