import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Calculator, Check, ChevronRight, GraduationCap, Play, Sparkles, TrendingUp } from 'lucide-react'
import { FIELDS, categoriesOf, fieldInfo } from '../data/categories'
import { loadCategories } from '../lib/questions'
import { setupToQuery, type PracticeSetup } from '../lib/session'
import { readJSON, writeJSON } from '../lib/storage'
import type { Field, Question } from '../lib/types'

const COUNTS = [5, 10, 20, 0] // 0 = 全問
const SETTINGS_KEY = 'spi.practice-settings'

type Saved = Partial<Record<Field, Omit<PracticeSetup, 'field'>>>

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
        active ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-indigo-300'
      }`}
    >
      {children}
    </button>
  )
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition ${checked ? 'bg-indigo-600' : 'bg-slate-300'}`}
    >
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  )
}

export default function FieldPage() {
  const { field: param } = useParams()
  const valid = FIELDS.some((f) => f.id === param)
  if (!valid) return <p className="py-10 text-center">分野が見つかりません。<Link to="/" className="text-indigo-600 underline">ホームへ</Link></p>
  // 分野を切り替えたら設定を読み直すよう key で作り直す
  return <FieldSetup key={param} field={param as Field} />
}

function FieldSetup({ field }: { field: Field }) {
  const navigate = useNavigate()
  const info = fieldInfo(field)
  const cats = categoriesOf(field)

  const saved = readJSON<Saved>(SETTINGS_KEY, {})[field]
  const [pool, setPool] = useState<Question[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [selectedCats, setSelectedCats] = useState<string[]>(saved?.categories ?? [])
  const [difficulties, setDifficulties] = useState<(1 | 2 | 3)[]>(saved?.difficulties ?? [1, 2, 3])
  const [count, setCount] = useState(saved?.count ?? 10)
  // 既定は電卓オフ（テストセンター想定）。WEB テスティング対策では電卓オンにする
  const [calculator, setCalculator] = useState(saved?.calculator ?? false)
  // 本番（テストセンター・WEB）と同じく、正誤に合わせて難しさを上下させる
  const [adaptive, setAdaptive] = useState(saved?.adaptive ?? false)
  const [fresh, setFresh] = useState(saved?.fresh ?? false)

  useEffect(() => {
    let alive = true
    setLoadError(false)
    loadCategories(field, categoriesOf(field).map((c) => c.id))
      .then((qs) => alive && setPool(qs))
      .catch(() => alive && setLoadError(true))
    return () => { alive = false }
  }, [field])

  const countOf = useMemo(() => {
    const m = new Map<string, number>()
    for (const q of pool ?? []) if (difficulties.includes(q.difficulty)) m.set(q.category, (m.get(q.category) ?? 0) + 1)
    return m
  }, [pool, difficulties])

  const available = cats.filter((c) => (pool ?? []).some((q) => q.category === c.id))
  const activeCats = selectedCats.filter((id) => available.some((c) => c.id === id))
  const matching = activeCats.reduce((sum, id) => sum + (countOf.get(id) ?? 0), 0)
  const allSelected = available.length > 0 && activeCats.length === available.length

  const toggleCat = (id: string) => setSelectedCats((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))
  const toggleDiff = (d: 1 | 2 | 3) =>
    setDifficulties((cur) => (cur.includes(d) ? (cur.length > 1 ? cur.filter((x) => x !== d) : cur) : [...cur, d].sort()))

  const start = () => {
    const setup: PracticeSetup = { field, categories: activeCats, difficulties, count, calculator, adaptive, fresh }
    const all = readJSON<Saved>(SETTINGS_KEY, {})
    writeJSON(SETTINGS_KEY, { ...all, [field]: { categories: activeCats, difficulties, count, calculator, adaptive, fresh } })
    navigate(`/quiz?${setupToQuery(setup)}`)
  }

  // どの幅でも縦1列：カテゴリ（横長のバー） → 出題の設定 → 開始ボタン。
  // 広い画面では出題の設定を1枚のカードにまとめ（中も難易度 → 出題数 → 電卓と上から下に並べる）、開始ボタンの帯を画面の下に固定する（カテゴリを選びながら押せるように）。
  // スマホ・タブレットは今までどおり縦に並べ、開始ボタンを画面の下に固定する（設定のカードは display: contents で溶かす）
  return (
    <div className="space-y-5 lg:space-y-8">
      <div className="space-y-5 lg:space-y-6">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-slate-500 transition-colors hover:text-slate-800"><ArrowLeft className="h-4 w-4" />ホーム</Link>
        <div>
          <h1 className="text-xl font-bold lg:text-3xl">{info.name}の練習</h1>
          <p className="mt-1 text-sm text-slate-500 lg:mt-2 lg:text-base">{info.description}</p>
          <Link to={`/learn#${field}`} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100 lg:text-sm">
            <GraduationCap className="h-4 w-4" />はじめての人は、入門編で考え方を読む<ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <section className="space-y-2 lg:space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-600 lg:text-base">カテゴリ</h2>
            <button onClick={() => setSelectedCats(allSelected ? [] : available.map((c) => c.id))} className="text-xs font-medium text-indigo-600 lg:text-sm">
              {allSelected ? 'すべて外す' : 'すべて選ぶ'}
            </button>
          </div>
          {loadError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-sm text-rose-700">
              <p>問題を読み込めませんでした。通信状態を確認してください。</p>
              {/* 失敗した import() はブラウザが覚えていて同じページでは読み直せないので、ページごと読み込み直す */}
              <button onClick={() => window.location.reload()} className="mt-2 rounded-lg bg-rose-500 px-4 py-2 font-bold text-white">再読み込みする</button>
            </div>
          ) : pool === null ? (
            <p className="py-6 text-center text-sm text-slate-400">読み込み中…</p>
          ) : (
            // EGL の章の一覧と同じ横長のバー。広い画面では説明を1行に収めて、どのバーも同じ高さにする
            <ul className="grid gap-2 lg:gap-3">
              {cats.map((c) => {
                const has = available.some((a) => a.id === c.id)
                const on = activeCats.includes(c.id)
                return (
                  <li key={c.id} className="flex">
                    <button
                      disabled={!has}
                      aria-pressed={on}
                      onClick={() => toggleCat(c.id)}
                      className={`flex w-full items-start gap-3 rounded-xl border-2 p-3 text-left transition disabled:opacity-40 lg:items-center lg:gap-5 lg:rounded-2xl lg:px-6 lg:py-4 ${
                        on ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-white lg:hover:border-indigo-300 lg:hover:shadow-md lg:hover:shadow-indigo-50'
                      }`}
                    >
                      <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border lg:mt-0 lg:h-6 lg:w-6 lg:rounded-md ${on ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white'}`}>
                        {on && <Check className="h-3.5 w-3.5 lg:h-4 lg:w-4" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="font-bold lg:text-lg">{c.name}</span>
                          <span className="shrink-0 text-xs text-slate-400 lg:text-sm">{has ? `${countOf.get(c.id) ?? 0}問` : '準備中'}</span>
                        </span>
                        <span className="block text-xs text-slate-500 lg:mt-0.5 lg:truncate lg:text-sm">{c.description}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      <section aria-label="出題の設定" className="contents space-y-5 lg:block lg:space-y-6 lg:rounded-2xl lg:border lg:border-slate-200 lg:bg-white lg:p-6 lg:shadow-sm">
        <h2 className="hidden text-base font-bold lg:block">出題の設定</h2>
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-600">難易度</h2>
          <div className="flex flex-wrap gap-2">
            {([1, 2, 3] as const).map((d) => (
              <Chip key={d} active={difficulties.includes(d)} onClick={() => toggleDiff(d)}>
                {'★'.repeat(d)} {['', '基本', '標準', '応用'][d]}
              </Chip>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-600">出題数</h2>
          <div className="flex flex-wrap gap-2">
            {COUNTS.map((n) => (
              <Chip key={n} active={count === n} onClick={() => setCount(n)}>{n === 0 ? '全問' : `${n}問`}</Chip>
            ))}
          </div>
        </section>

        <section className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 lg:bg-slate-50 lg:px-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 shrink-0 text-slate-500" />
            <div>
              <p className="text-sm font-bold">正誤で難しさを上下する</p>
              <p className="text-xs text-slate-500">正解すると次は難しく、間違えるとやさしく（選んだ難易度の中で。本番と同じ考え方）</p>
            </div>
          </div>
          <Switch checked={adaptive} onChange={setAdaptive} label="正誤で難しさを上下する" />
        </section>

        <section className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 lg:bg-slate-50 lg:px-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 shrink-0 text-slate-500" />
            <div>
              <p className="text-sm font-bold">まだ解いていない問題から出す</p>
              <p className="text-xs text-slate-500">解いたことのない問題を先に。なくなったら、前に解いたのが古い問題から</p>
            </div>
          </div>
          <Switch checked={fresh} onChange={setFresh} label="まだ解いていない問題から出す" />
        </section>

        <section className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 lg:bg-slate-50 lg:px-4">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 shrink-0 text-slate-500" />
            <div>
              <p className="text-sm font-bold">電卓を使う</p>
              <p className="text-xs text-slate-500">テストセンターは電卓不可・WEBテスティングは使用可</p>
            </div>
          </div>
          <Switch checked={calculator} onChange={setCalculator} label="電卓を使う" />
        </section>
      </section>

      <div className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 sm:bottom-[calc(1rem+env(safe-area-inset-bottom))] lg:bottom-6 lg:flex lg:items-center lg:justify-between lg:gap-6 lg:rounded-2xl lg:border lg:border-slate-200 lg:bg-white/95 lg:p-4 lg:pl-6 lg:shadow-lg lg:backdrop-blur">
        <p className="mb-3 hidden text-sm text-slate-500 lg:mb-0 lg:block">
          {matching === 0 ? 'カテゴリを1つ以上選んでください。' : <>該当 <span className="font-bold text-slate-700">{matching}</span>問から{count === 0 ? 'すべて' : ` ${Math.min(count, matching)}問`}を出題します。</>}
        </p>
        <button
          disabled={matching === 0}
          onClick={start}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 font-bold text-white shadow-lg transition hover:bg-indigo-700 disabled:bg-slate-300 disabled:shadow-none lg:w-auto lg:shrink-0 lg:px-10 lg:shadow-indigo-200"
        >
          <Play className="h-5 w-5" />
          {matching === 0 ? 'カテゴリを選んでください' : `${count === 0 ? matching : Math.min(count, matching)}問を解く（該当 ${matching}問）`}
        </button>
      </div>
    </div>
  )
}
