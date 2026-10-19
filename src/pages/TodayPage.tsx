import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, BookOpen, CalendarCheck, Calculator as CalcIcon, Check, Flame, GraduationCap, Home, Play, RotateCcw, TrendingUp, X } from 'lucide-react'
import Calculator, { useCalculator } from '../components/Calculator'
import QuestionView, { choiceLabel } from '../components/QuestionView'
import { FIELDS, categoriesOf, fieldInfo, findCategory } from '../data/categories'
import { LEVEL_NAME, levelStars, type Level } from '../lib/adaptive'
import { addAttempt, getAttempts, parseQuestionId } from '../lib/history'
import { hasCategory, loadCategories, loadCategory } from '../lib/questions'
import { tutorialPathOf } from '../lib/tutorials'
import { setupToQuery, type AnswerItem } from '../lib/session'
import {
  TODAY_COUNTS, TODAY_FIELD_ORDER, completeToday, fieldCounts, isReviewAt, localDate, newTodayState, readTodayLog, readTodaySettings, readTodayState, recordAnswer, reviewAdvice, serveNext,
  streakDays, writeTodaySettings, writeTodayState, type TodaySettings, type TodayState, type UnitAdvice,
} from '../lib/today'
import type { Field, Question } from '../lib/types'
import { applyPendingUpdate, useHoldReload } from '../pwa'
import { Chip, Switch } from './FieldPage'
import { AnswerReview, LevelPath, formatDuration } from './ResultPage'

/**
 * 今日のテスト（/today）：1日1セット。苦手な単元を多めに、正誤で難しさを変えながら出し、終わったら復習すべき単元を出す。
 * 本番と同じく、解いている間は正解・不正解を出さない（全問を解き終わってから、結果でまとめて見せる）。
 * 途中でやめても、同じ日のうちならここから続きを解ける（状態は端末に保存）
 */
export default function TodayPage() {
  const [state, setState] = useState<TodayState | null>(() => readTodayState())
  const again = (settings: TodaySettings) => {
    const s = newTodayState(settings, getAttempts(), hasCategory)
    writeTodayState(s)
    setState(s)
  }
  if (state && !state.done) return <TodayRunner initial={state} onDone={setState} />
  if (state?.done) return <TodayResult state={state} onAgain={() => again(state.settings)} />
  return <TodayStart onStart={(s) => setState(s)} />
}

const WEEK = ['日', '月', '火', '水', '木', '金', '土']

function dateLabel(d = new Date()): string {
  return `${d.getMonth() + 1}月${d.getDate()}日（${WEEK[d.getDay()]}）`
}

/** 続けた日数と、この7日の記録（1日1マス。解いた日は正答率で色を付ける） */
function Streak() {
  const log = readTodayLog()
  const days = streakDays(log)
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return { d, entry: log[localDate(d)] }
  })
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 lg:p-5">
      <p className="flex items-center gap-2 font-bold">
        <Flame className={`h-5 w-5 ${days ? 'text-orange-500' : 'text-slate-300'}`} />
        {days ? <>{days}日つづけて解いています</> : '今日から始めましょう'}
      </p>
      <ol className="mt-3 flex gap-1.5" aria-label="この7日の記録">
        {week.map(({ d, entry }) => {
          const rate = entry && entry.count ? entry.correct / entry.count : null
          return (
            <li key={localDate(d)} className="flex flex-1 flex-col items-center gap-1">
              <span
                className={`flex h-9 w-full max-w-12 items-center justify-center rounded-lg text-[11px] font-bold tabular-nums ${
                  rate === null ? 'bg-slate-100 text-slate-300' : rate >= 0.8 ? 'bg-emerald-500 text-white' : rate >= 0.5 ? 'bg-amber-400 text-white' : 'bg-rose-400 text-white'
                }`}
                aria-label={`${dateLabel(d)}：${entry ? `${entry.count}問中${entry.correct}問正解` : '解いていない'}`}
              >
                {rate === null ? '' : `${Math.round(rate * 100)}`}
              </span>
              <span className="text-[10px] text-slate-400">{WEEK[d.getDay()]}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function TodayStart({ onStart }: { onStart: (s: TodayState) => void }) {
  const [settings, setSettings] = useState<TodaySettings>(readTodaySettings)
  const counts = fieldCounts(settings.fields, settings.count)
  const toggleField = (f: Field) =>
    setSettings((s) => ({ ...s, fields: s.fields.includes(f) ? (s.fields.length > 1 ? s.fields.filter((x) => x !== f) : s.fields) : FIELDS.map((x) => x.id).filter((x) => x === f || s.fields.includes(x)) }))

  const start = () => {
    writeTodaySettings(settings)
    const s = newTodayState(settings, getAttempts(), hasCategory)
    writeTodayState(s)
    onStart(s)
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 lg:space-y-6">
      <div>
        <p className="text-sm text-slate-500 lg:text-base">{dateLabel()}</p>
        <h1 className="mt-1 flex items-center gap-2 text-xl font-bold lg:text-3xl"><CalendarCheck className="h-6 w-6 text-indigo-600 lg:h-8 lg:w-8" />今日のテスト</h1>
        <ul className="mt-3 space-y-1 text-sm text-slate-600 lg:text-base">
          <li>・苦手な単元・まだ解いていない単元を多めに、前にまちがえた問題も少し混ぜて出します</li>
          <li>・正解すると次は難しく、まちがえるとやさしく（本番のテストセンターと同じ考え方）</li>
          <li>・本番と同じく、解いている間は正解・不正解を出しません。<strong>全問を解き終わってから</strong>、答え合わせと解説をまとめて見られます</li>
          <li>・終わると、今日の結果から<strong>復習すべき単元</strong>がわかります</li>
        </ul>
      </div>

      <Streak />

      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 lg:p-6">
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-600">問題数</h2>
          <div className="flex flex-wrap gap-2">
            {TODAY_COUNTS.map((n) => <Chip key={n} active={settings.count === n} onClick={() => setSettings((s) => ({ ...s, count: n }))}>{n}問</Chip>)}
          </div>
        </section>
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-600">出す分野</h2>
          <div className="flex flex-wrap gap-2">
            {FIELDS.map((f) => <Chip key={f.id} active={settings.fields.includes(f.id)} onClick={() => toggleField(f.id)}>{f.name}</Chip>)}
          </div>
          <p className="text-xs text-slate-500">
            {[...counts].map(([f, n]) => `${fieldInfo(f).name} ${n}問`).join('・')}（本番と同じく、言語 → 非言語の順）
          </p>
        </section>
        <section className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
          <div className="flex items-center gap-2">
            <CalcIcon className="h-5 w-5 shrink-0 text-slate-500" />
            <div>
              <p className="text-sm font-bold">電卓を使う</p>
              <p className="text-xs text-slate-500">テストセンターは電卓不可・WEBテスティングは使用可</p>
            </div>
          </div>
          <Switch checked={settings.calculator} onChange={(v) => setSettings((s) => ({ ...s, calculator: v }))} label="電卓を使う" />
        </section>
      </section>

      <button onClick={start} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 font-bold text-white shadow-lg hover:bg-indigo-700 lg:text-lg">
        <Play className="h-5 w-5" />今日の{settings.count}問を始める
      </button>
    </div>
  )
}

function TodayRunner({ initial, onDone }: { initial: TodayState; onDone: (s: TodayState) => void }) {
  const navigate = useNavigate()
  const [state, setState] = useState(initial)
  const [pools, setPools] = useState<Partial<Record<Field, Question[]>> | null>(null)
  const [question, setQuestion] = useState<Question | null>(null)
  // 選んでいる選択肢（「解答して次へ」を押すまでは何度でも選び直せる。正誤はここでは出さない）
  const [selected, setSelected] = useState<number | null>(null)
  const [loadError, setLoadError] = useState(false)
  const shownAt = useRef(performance.now())
  const calc = useCalculator()
  const calculator = state.settings.calculator

  useHoldReload(true)

  const finish = (s: TodayState) => onDone(completeToday(s))

  /** 次の問題を出す（無ければ終える） */
  const serve = (s: TodayState, p: Partial<Record<Field, Question[]>>) => {
    const r = s.items.length < s.slots.length ? serveNext(s, p, getAttempts()) : null
    if (!r) return finish(s)
    writeTodayState(r.state)
    setState(r.state)
    setQuestion(r.question)
    setSelected(null)
    shownAt.current = performance.now()
    window.scrollTo({ top: 0 })
  }

  useEffect(() => {
    let alive = true
    Promise.all(initial.settings.fields.map((f) => loadCategories(f, categoriesOf(f).map((c) => c.id)).then((qs) => [f, qs] as const)))
      .then((entries) => {
        if (!alive) return
        const p = Object.fromEntries(entries) as Partial<Record<Field, Question[]>>
        setPools(p)
        serve(initial, p)
      })
      .catch(() => alive && setLoadError(true))
    return () => { alive = false }
    // 最初に1回だけ読み込む
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loadError) return <p className="py-10 text-center text-rose-600">問題を読み込めませんでした。通信状態を確認して、<button onClick={() => window.location.reload()} className="underline">再読み込み</button>してください。</p>
  if (!pools || !question) return <p className="py-10 text-center text-slate-500">読み込み中…</p>

  const q = question
  const pos = state.items.length
  const total = state.slots.length
  const isLast = pos + 1 >= total
  const isReview = isReviewAt(state, pos, q.id)

  /** 選んだ答えで解答して、次の問題へ（次の難しさは、この正誤で裏で決める） */
  const submit = () => {
    if (selected === null) return
    const timeMs = Math.round(performance.now() - shownAt.current)
    const s = recordAnswer(state, q, selected, timeMs)
    addAttempt({ id: q.id, correct: selected === q.answer, timeMs, mode: 'today', selected })
    // 新しい版が届いていたら、ここで読み込み直す（解答と次の問題は保存済みなので、読み込み直すと次の問題から続く）
    if (s.items.length < s.slots.length) writeTodayState(s)
    if (s.items.length < s.slots.length && applyPendingUpdate()) return
    serve(s, pools)
  }

  const quit = () => {
    if (window.confirm('今日のテストを中断しますか？ 今日のうちなら、ここから続きを解けます。')) navigate('/')
  }

  // 本番と同じく、問題の難しさ・正解した数は解いている間は出さない（難しさの上下から正誤がわかってしまうため）
  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 lg:space-y-6">
      <div className="flex items-center gap-3 lg:gap-4">
        <button onClick={quit} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100" aria-label="中断"><X className="h-5 w-5" /></button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 lg:h-2.5">
          <div className="h-full bg-indigo-500 transition-all" style={{ width: `${(pos / total) * 100}%` }} />
        </div>
        <span className="text-sm tabular-nums text-slate-500 lg:text-base">{pos + 1}/{total}</span>
      </div>
      {isReview && (
        <p className="flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700"><RotateCcw className="h-4 w-4" />前にまちがえた問題の解き直し</p>
      )}

      <QuestionView
        key={q.id}
        question={q}
        selected={selected}
        revealed={false}
        onSelect={setSelected}
        heading={
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 lg:text-sm">
            <span data-testid="today-field" className="rounded-md bg-slate-100 px-2 py-0.5 font-bold text-slate-600">{fieldInfo(q.field).name}</span>
            <span className="font-medium text-indigo-700">{findCategory(q.field, q.category)?.name ?? q.category}</span>
          </div>
        }
        tools={calculator && <Calculator calc={calc} variant="docked" />}
        after={
          <div className="space-y-2 lg:space-y-3 lg:rounded-2xl lg:border lg:border-slate-200 lg:bg-white lg:p-5">
            <p className="hidden text-sm text-slate-500 lg:block">
              選んでいる解答：
              <span className="font-bold text-slate-800">{selected === null ? 'まだ選んでいません' : `${choiceLabel(selected)}　${q.choices[selected]}`}</span>
            </p>
            <button
              disabled={selected === null}
              onClick={submit}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 font-bold text-white shadow hover:bg-indigo-700 disabled:bg-slate-300"
            >
              {isLast ? '解答して結果を見る' : '解答して次へ'}<ArrowRight className="h-5 w-5" />
            </button>
            <p className="text-xs leading-relaxed text-slate-400">正解・不正解と解説は、全問を解き終わってからまとめて出ます。解答した問題には戻れません。</p>
          </div>
        }
      />

      {calculator && <Calculator calc={calc} variant="floating" />}
    </div>
  )
}

/** 結果の答え合わせに使う問題（今日解いた単元だけを読む） */
function useAnswered(items: TodayState['items']): AnswerItem[] | null {
  const [byId, setById] = useState<Map<string, Question> | null>(null)
  const key = items.map((it) => it.id).join(',')
  useEffect(() => {
    let alive = true
    const units = [...new Set(items.map((it) => {
      const p = parseQuestionId(it.id)
      return p ? `${p.field}/${p.category}` : ''
    }).filter(Boolean))]
    Promise.all(units.map((u) => {
      const [field, category] = u.split('/') as [Field, string]
      return loadCategory(field, category).catch(() => [] as Question[])
    })).then((lists) => alive && setById(new Map(lists.flat().map((q) => [q.id, q]))))
    return () => { alive = false }
    // 解いた問題が変わったときだけ読み直す
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  if (!byId) return null
  return items.flatMap((it) => {
    const question = byId.get(it.id)
    return question ? [{ question, selected: it.selected, correct: it.correct, timeMs: it.timeMs }] : []
  })
}

function practiceUrl(a: UnitAdvice): string {
  return `/quiz?${setupToQuery({ field: a.field, categories: [a.category], difficulties: [1, 2, 3], count: 5, calculator: false, adaptive: true, fresh: true })}`
}

function TodayResult({ state, onAgain }: { state: TodayState; onAgain: () => void }) {
  const navigate = useNavigate()
  const items = state.items
  const correct = items.filter((it) => it.correct).length
  const rate = items.length ? correct / items.length : 0
  const { review, strong } = reviewAdvice(items, getAttempts(), state.settings.fields)
  const wrongIds = items.filter((it) => !it.correct).map((it) => it.id)
  // 出した順（言語 → 非言語 → 英語 → 構造的把握）に並べる
  const fields = TODAY_FIELD_ORDER.filter((f) => items.some((it) => parseQuestionId(it.id)?.field === f))
  const answered = useAnswered(items)
  const reviewIds = new Set(items.filter((it) => it.review).map((it) => it.id))

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 lg:space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm lg:p-8">
        <p className="text-sm text-slate-500 lg:text-base">{dateLabel()}　今日のテスト</p>
        <p className="mt-2 text-5xl font-bold tabular-nums lg:text-6xl">{Math.round(rate * 100)}<span className="text-2xl lg:text-3xl">%</span></p>
        <p className="mt-1 text-slate-600 lg:mt-2 lg:text-lg">{items.length}問中 {correct}問正解・解いた時間 {formatDuration(state.activeMs)}</p>
        {fields.length > 0 && (
          <ul className="mx-auto mt-4 max-w-md space-y-1.5 border-t border-slate-100 pt-4 text-sm lg:text-base">
            {fields.map((f) => {
              const from = state.startLevels[f] ?? 2
              const to = (state.levels[f] ?? from) as Level
              return (
                <li key={f} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-slate-600"><TrendingUp className="h-4 w-4 text-slate-400" />{fieldInfo(f).name}の難しさ</span>
                  <span className="tabular-nums">
                    <span className="text-amber-500">{levelStars(from)}</span> → <span className="font-bold text-amber-500">{levelStars(to)}</span>
                    <span className="ml-1 text-xs text-slate-500">{LEVEL_NAME[to]}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {answered && answered.length > 0 && <LevelPath items={answered} fields={fields} summary={false} />}

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold lg:text-lg"><BookOpen className="h-5 w-5 text-rose-500" />復習すべき単元</h2>
        {review.length === 0 ? (
          <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">今日は全問正解でした。苦手な単元も見当たりません。明日もこの調子で。</p>
        ) : (
          <ol className="space-y-3">
            {review.map((a, i) => (
              <li key={`${a.field}/${a.category}`} className="rounded-2xl border border-slate-200 bg-white p-4 lg:p-5">
                <p className="flex items-baseline gap-2">
                  <span className="text-sm font-bold text-rose-500">{i + 1}</span>
                  <span className="font-bold lg:text-lg">{a.name}</span>
                  <span className="text-xs text-slate-500">{fieldInfo(a.field).name}</span>
                </p>
                <p className="mt-1 text-sm text-slate-600">{a.reason}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {tutorialPathOf(a.field, a.category) && (
                    <Link to={tutorialPathOf(a.field, a.category)!} className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 lg:text-sm">
                      <GraduationCap className="h-4 w-4" />入門編で考え方を読む
                    </Link>
                  )}
                  <Link to={practiceUrl(a)} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 lg:text-sm">
                    <Play className="h-4 w-4" />この単元を5問練習
                  </Link>
                  {a.wrongIds.length > 0 && (
                    <Link to={`/quiz?ids=${a.wrongIds.join(',')}${state.settings.calculator ? '&calc=1' : ''}`} className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 lg:text-sm">
                      <RotateCcw className="h-4 w-4" />今日まちがえた{a.wrongIds.length}問を解き直す
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
        {strong.length > 0 && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="flex items-center gap-1.5 font-bold"><Check className="h-4 w-4" />今日よくできた単元</p>
            <p className="mt-1">{strong.map((a) => `${a.name}（${a.todayCorrect}/${a.todayTotal}）`).join('・')}</p>
          </div>
        )}
      </section>

      {answered ? <AnswerReview items={answered} reviewIds={reviewIds} /> : <p className="text-center text-sm text-slate-500">答え合わせを読み込み中…</p>}

      <Streak />

      <div className="space-y-2">
        {wrongIds.length > 0 && (
          <button onClick={() => navigate(`/quiz?ids=${wrongIds.join(',')}${state.settings.calculator ? '&calc=1' : ''}`)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500 py-3 font-bold text-white hover:bg-rose-600">
            <RotateCcw className="h-4 w-4" />今日まちがえた{wrongIds.length}問をまとめて解き直す
          </button>
        )}
        <button onClick={onAgain} className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white py-3 font-bold text-indigo-700 hover:border-indigo-300">
          <Play className="h-4 w-4" />もう1セット解く（新しい問題で）
        </button>
        <Link to="/" className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 font-bold text-slate-600 hover:border-slate-400">
          <Home className="h-4 w-4" />ホームへ
        </Link>
      </div>
    </div>
  )
}
