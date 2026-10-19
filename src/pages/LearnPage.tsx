import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, GraduationCap, Layers, Lightbulb, Play, RotateCcw, Settings2, X } from 'lucide-react'
import FigureView from '../components/Figure'
import QuestionView, { choiceLabel } from '../components/QuestionView'
import RichText from '../components/RichText'
import { CATEGORIES, FIELDS, categoriesOf, fieldInfo, findCategory } from '../data/categories'
import { levelStars } from '../lib/adaptive'
import { setupToQuery } from '../lib/session'
import { hasTutorial, loadTutorial } from '../lib/tutorials'
import type { Field, Figure, Question, Tutorial, TutorialExample, TutorialLevel } from '../lib/types'
import NotFoundPage from './NotFoundPage'

const FIELD_COLOR: Record<Field, string> = {
  higengo: 'bg-indigo-600',
  gengo: 'bg-emerald-600',
  english: 'bg-sky-600',
  kozo: 'bg-amber-500',
}

/** 入門編の一覧（/learn）。分野ごとに、章（カテゴリ）を横長のバーで縦に並べる */
export function LearnIndexPage() {
  const { hash } = useLocation()
  // 分野選択の画面から「#higengo」付きで来たら、その分野の見出しまで送る
  useEffect(() => {
    const id = decodeURIComponent(hash.replace(/^#/, ''))
    if (id) document.getElementById(`learn-${id}`)?.scrollIntoView({ block: 'start' })
  }, [hash])

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 lg:space-y-8">
      <section>
        <h1 className="flex items-center gap-2 text-xl font-bold lg:text-3xl"><GraduationCap className="h-6 w-6 text-indigo-600 lg:h-8 lg:w-8" />入門編</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 lg:text-base">
          はじめて SPI の勉強をする人のために、章（カテゴリ）ごとの<strong>考え方</strong>を、例題を解きながら一歩ずつ説明します。
          読み終えたら、その章のやさしい問題を解いて確かめましょう。
        </p>
        <p className="mt-2 text-xs text-slate-500 lg:text-sm">迷ったら、非言語の「推論」「割合と比」、言語の「二語の関係」から始めるのがおすすめです。</p>
      </section>

      {FIELDS.map((f) => (
        <section key={f.id} id={`learn-${f.id}`} className="scroll-mt-20 space-y-2 lg:scroll-mt-24 lg:space-y-3">
          <h2 className="flex items-center gap-2 font-bold lg:text-xl">
            <span className={`flex h-7 w-7 items-center justify-center rounded-lg text-sm text-white lg:h-8 lg:w-8 ${FIELD_COLOR[f.id]}`}>{f.short}</span>
            {f.name}
          </h2>
          <ul className="grid gap-2 lg:gap-3">
            {categoriesOf(f.id).map((c, i) => {
              const ready = hasTutorial(f.id, c.id)
              const inner = (
                <>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600 lg:h-8 lg:w-8 lg:text-sm">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold lg:text-lg">{c.name}</span>
                    <span className="block text-xs text-slate-500 lg:mt-0.5 lg:text-sm">{c.description}</span>
                  </span>
                  {ready ? <ChevronRight className="h-5 w-5 shrink-0 text-slate-300" /> : <span className="shrink-0 text-xs text-slate-400">準備中</span>}
                </>
              )
              const cls = 'flex w-full items-center gap-3 rounded-xl border-2 bg-white p-3 text-left lg:gap-5 lg:rounded-2xl lg:px-6 lg:py-4'
              return (
                <li key={c.id}>
                  {ready ? (
                    <Link to={`/learn/${f.id}/${c.id}`} className={`${cls} border-slate-200 transition hover:border-indigo-300 lg:hover:shadow-md lg:hover:shadow-indigo-50`}>{inner}</Link>
                  ) : (
                    <div aria-disabled className={`${cls} border-slate-100 opacity-60`}>{inner}</div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}

/** 入門編の1章（/learn/:field/:category） */
export function TutorialPage() {
  const params = useParams()
  const field = params.field as Field
  const cat = FIELDS.some((f) => f.id === field) ? findCategory(field, params.category ?? '') : undefined
  const [tutorial, setTutorial] = useState<Tutorial | null | undefined>(undefined)
  const [loadError, setLoadError] = useState(false)
  // 「考え方」と「★1〜★3 の解き方」のタブ（?tab=levels。章を変えると考え方に戻る）
  const [search, setSearch] = useSearchParams()
  const tabsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!cat) return
    let alive = true
    setTutorial(undefined)
    setLoadError(false)
    loadTutorial(cat.field, cat.id).then(
      (t) => alive && setTutorial(t),
      () => alive && setLoadError(true),
    )
    window.scrollTo({ top: 0 })
    return () => { alive = false }
  }, [cat])

  if (!cat) return <NotFoundPage />
  if (loadError) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-sm text-rose-700">
        <p>入門編を読み込めませんでした。通信状態を確認してください。</p>
        <button onClick={() => window.location.reload()} className="mt-2 rounded-lg bg-rose-500 px-4 py-2 font-bold text-white">再読み込みする</button>
      </div>
    )
  }
  if (tutorial === undefined) return <p className="py-10 text-center text-sm text-slate-400">読み込み中…</p>
  if (tutorial === null) return <NotFoundPage />

  const info = fieldInfo(cat.field)
  const order = CATEGORIES.filter((c) => hasTutorial(c.field, c.id))
  const at = order.findIndex((c) => c.field === cat.field && c.id === cat.id)
  const prev = at > 0 ? order[at - 1] : undefined
  const next = at >= 0 && at < order.length - 1 ? order[at + 1] : undefined
  const practiceUrl = (level: 1 | 2 | 3) => `/quiz?${setupToQuery({ field: cat.field, categories: [cat.id], difficulties: [level], count: 5, calculator: false, adaptive: false, fresh: true })}`
  const tryUrl = practiceUrl(1)
  const tab: Tab = search.get('tab') === 'levels' && tutorial.levels ? 'levels' : 'lessons'
  const openTab = (t: Tab) => {
    setSearch(t === 'levels' ? { tab: 'levels' } : {}, { replace: true })
    // タブの列が画面の上に隠れていたら、タブの頭まで戻す
    const el = tabsRef.current
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' })
  }
  let exampleNo = 0

  return (
    <article className="mx-auto w-full max-w-4xl space-y-6 lg:space-y-8">
      <div className="space-y-4">
        <Link to={`/learn#${cat.field}`} className="inline-flex items-center gap-1 text-sm text-slate-500 transition-colors hover:text-slate-800"><ArrowLeft className="h-4 w-4" />入門編</Link>
        <div>
          <p className="flex items-center gap-2 text-xs font-medium text-slate-500 lg:text-sm">
            <span className={`rounded-md px-2 py-0.5 text-white ${FIELD_COLOR[cat.field]}`}>{info.name}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-indigo-700"><GraduationCap className="h-3.5 w-3.5" />入門編</span>
          </p>
          <h1 className="mt-2 text-2xl font-bold lg:text-4xl">{cat.name}の考え方</h1>
        </div>
        <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50 p-4 lg:p-6">
          <p className="mb-1 text-xs font-bold text-indigo-700 lg:text-sm">ひとことで言うと</p>
          <RichText text={tutorial.lead} className="text-base font-bold leading-relaxed text-indigo-950 lg:text-xl" />
        </div>
      </div>

      {tutorial.levels && (
        <div ref={tabsRef} role="tablist" aria-label="入門編の内容" className="flex scroll-mt-20 gap-1 rounded-xl bg-slate-100 p-1 lg:scroll-mt-24 lg:rounded-2xl lg:p-1.5">
          {TABS.map(([t, label]) => (
            <button
              key={t}
              role="tab"
              id={`learn-tab-${t}`}
              aria-selected={tab === t}
              aria-controls={`learn-panel-${t}`}
              onClick={() => openTab(t)}
              className={`flex-1 rounded-lg py-2.5 text-sm font-bold transition lg:rounded-xl lg:py-3 lg:text-base ${tab === t ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {tab === 'levels' && tutorial.levels ? (
        <div role="tabpanel" id="learn-panel-levels" aria-labelledby="learn-tab-levels" className="space-y-8 lg:space-y-10">
          <section aria-labelledby="levels">
            <h2 id="levels" className="flex items-center gap-2 text-lg font-bold lg:text-2xl"><Layers className="h-5 w-5 text-indigo-600 lg:h-6 lg:w-6" />★1〜★3 の解き方</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-slate-600 lg:text-base">
              練習・模試の問題は、やさしい順に<strong className="text-slate-800">★1（基本）・★2（標準）・★3（応用）</strong>の3段階です。
              {cat.name}の問題が段階ごとにどう難しくなり、それをどう解くのかを、1問ずつ見ていきましょう。
            </p>
          </section>
          {tutorial.levels.map((lv) => (
            <LevelGuide key={lv.example.id} level={lv} field={cat.field} practiceUrl={practiceUrl(lv.level)} />
          ))}
          <button onClick={() => openTab('lessons')} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-600 transition hover:border-slate-400 lg:text-base">
            <BookOpen className="h-4 w-4" />考え方を読みなおす
          </button>
        </div>
      ) : (
        <div role={tutorial.levels ? 'tabpanel' : undefined} id="learn-panel-lessons" aria-labelledby={tutorial.levels ? 'learn-tab-lessons' : undefined} className="space-y-6 lg:space-y-8">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 lg:p-6">
            <h2 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-600 lg:text-base"><BookOpen className="h-4 w-4" />本番ではこう出る</h2>
            <RichText text={tutorial.about} wrapTables className="text-[15px] leading-relaxed lg:text-base" />
          </section>

          {tutorial.lessons.map((lesson, i) => {
            const example = lesson.example
            if (example) exampleNo += 1
            return (
              <section key={i} aria-labelledby={`lesson-${i}`} className="space-y-4 border-t border-slate-200 pt-6 lg:pt-8">
                <div>
                  <p className="text-xs font-bold text-indigo-600 lg:text-sm">考え方 {i + 1}</p>
                  <h2 id={`lesson-${i}`} className="mt-1 text-lg font-bold lg:text-2xl">{lesson.title}</h2>
                </div>
                <LessonBody body={lesson.body} figures={lesson.figures} />
                {example && <ExampleBlock key={example.id} example={example} label={`例題 ${exampleNo}`} field={cat.field} category={cat.id} />}
              </section>
            )
          })}

          <section className="space-y-3 border-t border-slate-200 pt-6 lg:pt-8">
            <h2 className="flex items-center gap-2 text-lg font-bold lg:text-2xl"><AlertTriangle className="h-5 w-5 text-rose-500 lg:h-6 lg:w-6" />よくあるまちがい</h2>
            <ul className="space-y-2">
              {tutorial.pitfalls.map((p, i) => (
                <li key={i} className="flex gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[15px] leading-relaxed text-rose-950 lg:rounded-2xl lg:px-5 lg:py-4 lg:text-base">
                  <X className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
                  <RichText text={p} wrapTables />
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 lg:p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold text-emerald-900 lg:text-2xl"><CheckCircle2 className="h-5 w-5 lg:h-6 lg:w-6" />まとめ</h2>
            <ul className="space-y-2">
              {tutorial.summary.map((s, i) => (
                <li key={i} className="flex gap-2.5 text-[15px] leading-relaxed text-emerald-950 lg:text-base">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <RichText text={s} wrapTables />
                </li>
              ))}
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-slate-600 lg:text-base">読んだら、問題を解いて確かめよう</h2>
            <Link to={tryUrl} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3.5 font-bold text-white shadow-lg transition hover:bg-indigo-700 lg:py-4 lg:text-lg lg:shadow-indigo-200">
              <Play className="h-5 w-5" />{cat.name}のやさしい問題を5問解く
            </Link>
            {tutorial.levels && (
              <button onClick={() => openTab('levels')} className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-indigo-200 bg-white py-3 text-sm font-bold text-indigo-700 transition hover:border-indigo-300 lg:text-base">
                <Layers className="h-4 w-4" />★1〜★3 の解き方を見る
              </button>
            )}
            <Link to={`/field/${cat.field}`} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-600 transition hover:border-slate-400 lg:text-base">
              <Settings2 className="h-4 w-4" />難易度・問題数を選んで練習する（{info.name}）
            </Link>
          </section>
        </div>
      )}

      {(prev || next) && (
        <nav aria-label="ほかの章" className="space-y-2 border-t border-slate-200 pt-6">
          {next && <ChapterLink to={next} label="次の章" icon="next" />}
          {prev && <ChapterLink to={prev} label="前の章" icon="prev" />}
        </nav>
      )}
    </article>
  )
}

/**
 * 考え方の本文と図。図は、本文の中で「下の図」「下のようになります」と書いた段落のすぐ下に置く
 * （図の前に、何の図かを読めるように）。そういう段落が無ければ本文の後ろ
 */
function LessonBody({ body, figures }: { body: string; figures?: Figure[] }) {
  const text = (t: string) => <RichText text={t} wrapTables boxes className="text-[15px] leading-relaxed lg:text-[17px]" />
  if (!figures) return text(body)
  const sections = body.split(/\n{2,}/)
  const at = sections.findIndex((p) => /下の図|下のようにな/.test(p))
  if (at < 0 || at === sections.length - 1) return <>{text(body)}<Figures figures={figures} /></>
  return <>{text(sections.slice(0, at + 1).join('\n\n'))}<Figures figures={figures} />{text(sections.slice(at + 1).join('\n\n'))}</>
}

function ChapterLink({ to, label, icon }: { to: { field: Field; id: string; name: string }; label: string; icon: 'next' | 'prev' }) {
  return (
    <Link to={`/learn/${to.field}/${to.id}`} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-indigo-300 lg:rounded-2xl lg:px-5 lg:py-4">
      {icon === 'prev' ? <ArrowLeft className="h-5 w-5 shrink-0 text-slate-400" /> : <ArrowRight className="h-5 w-5 shrink-0 text-indigo-500" />}
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-slate-500">{label}（{fieldInfo(to.field).name}）</span>
        <span className="block font-bold lg:text-lg">{to.name}の考え方</span>
      </span>
    </Link>
  )
}

function Figures({ figures }: { figures: Figure[] }) {
  return (
    <div className="space-y-4 rounded-xl bg-slate-50 p-3 lg:rounded-2xl lg:p-4">
      {figures.map((f, i) => <FigureView key={i} figure={f} />)}
    </div>
  )
}

/** 難易度の呼び名（分野選択の難易度のチップと同じ） */
const LEVEL_LABEL = { 1: '基本', 2: '標準', 3: '応用' } as const

/** 入門編のタブ */
type Tab = 'lessons' | 'levels'
const TABS: [Tab, string][] = [['lessons', '考え方'], ['levels', '★1〜★3 の解き方']]

/** 文字の幅（全角を2、半角を1）。選択肢を2列に並べるかを決める */
function textWidth(text: string): number {
  return [...text].reduce((n, ch) => n + (/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/.test(ch) ? 2 : 1), 0)
}

/**
 * ★1〜★3 の解き方の1段階：どこが難しくなるか → 問題（選択肢は短いタイルを2つずつ横に並べる）→ すぐ下に手順つきの解き方 → その難しさの5問練習。
 * 考え方の伝授なので、解き方は選ぶ前から出しておく。選択肢は選べて、選ぶと正誤と正答の印が出る（正答は選ぶまで出さない。オーナーの指示）。
 * 選択肢がスマホの半分の幅で1行に収まらないときは、スマホでは1列にする（広い画面はいつも2列で、枠の幅いっぱいに並べる）
 */
function LevelGuide({ level: lv, field, practiceUrl }: { level: TutorialLevel; field: Field; practiceUrl: string }) {
  const ex = lv.example
  // スマホの半分の幅で1行に収まらない選択肢（全角10字より長い）があれば、スマホでは1列（2列だと折り返して、となりのタイルに余白ができる）
  const longChoices = Math.max(...ex.choices.map(textWidth)) > 20
  const english = field === 'english'
  // 選んだ選択肢（選ぶまで正答は出さない。解き方は最初から下に出しておく）
  const [selected, setSelected] = useState<number | null>(null)
  const revealed = selected !== null
  return (
    <section data-testid={`level-${lv.level}`} aria-labelledby={`level-${lv.level}-title`} className="space-y-3">
      <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 lg:p-4">
        <span className="shrink-0 text-lg tracking-tight text-amber-500 lg:text-xl" aria-label={`難しさ ${lv.level}`}>{levelStars(lv.level)}</span>
        <div className="min-w-0">
          <h3 id={`level-${lv.level}-title`} className="font-bold text-amber-950 lg:text-lg">★{lv.level}（{LEVEL_LABEL[lv.level]}）の問題</h3>
          <RichText text={lv.about} className="mt-0.5 text-[15px] leading-relaxed text-amber-950 lg:text-base" />
        </div>
      </div>
      <div className="space-y-4 rounded-2xl border-2 border-indigo-100 bg-white p-4 shadow-sm lg:p-6">
        <p className="text-sm font-bold lg:text-base"><span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-white">★{lv.level} の例題</span></p>
        {ex.passage && (
          <section aria-label="本文" lang={english ? 'en' : undefined} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[15px] lg:rounded-2xl lg:px-6 lg:py-5 lg:text-base">
            <RichText text={ex.passage} className={english ? 'hyphens-auto text-justify' : ''} />
          </section>
        )}
        <RichText text={ex.stem} className="text-[15px] font-medium lg:text-lg" />
        <ul aria-label="選択肢" className={`grid gap-2 ${longChoices ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-2'}`}>
          {ex.choices.map((c, i) => {
            const correct = revealed && i === ex.answer
            const wrong = revealed && i === selected && !correct
            return (
              <li key={i}>
                <button
                  onClick={() => setSelected(i)}
                  disabled={revealed}
                  data-correct={correct || undefined}
                  className={`flex h-full w-full items-start gap-2 rounded-lg border px-2.5 py-1.5 text-left text-sm transition lg:rounded-xl lg:px-3.5 lg:py-2 lg:text-[15px] [&_p]:leading-snug ${
                    correct ? 'border-emerald-400 bg-emerald-50 font-bold text-emerald-900'
                      : wrong ? 'border-rose-300 bg-rose-50 text-rose-900'
                        : revealed ? 'border-slate-200 bg-white text-slate-400'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40'
                  }`}
                >
                  <span className={`mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${correct ? 'bg-emerald-500 text-white' : wrong ? 'bg-rose-400 text-white' : 'bg-slate-100 text-slate-500'}`}>{choiceLabel(i)}</span>
                  <RichText text={c} className="min-w-0 flex-1" />
                  {correct && <span className="shrink-0 rounded bg-emerald-500 px-1 text-[11px] font-bold text-white">正答</span>}
                </button>
              </li>
            )
          })}
        </ul>
        {revealed ? (
          <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl px-3 py-2 text-sm font-bold lg:text-base ${selected === ex.answer ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
            {selected === ex.answer ? <Check className="h-4 w-4" /> : <Lightbulb className="h-4 w-4" />}
            {selected === ex.answer ? '正解！' : `おしい！ 正答は ${choiceLabel(ex.answer)} です`}
            <button onClick={() => setSelected(null)} className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-slate-500 underline-offset-2 hover:underline lg:text-sm">
              <RotateCcw className="h-3.5 w-3.5" />選びなおす
            </button>
          </p>
        ) : (
          <p className="text-xs text-slate-500 lg:text-sm">選ぶと正解かどうかがわかります。解き方は下にあります。</p>
        )}
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <h4 className="flex items-center gap-1.5 text-sm font-bold text-indigo-700 lg:text-base"><Lightbulb className="h-4 w-4" />解き方</h4>
          {ex.figures && <Figures figures={ex.figures} />}
          <ol className="space-y-2">
            {ex.steps.map((step, i) => (
              <li key={i} className="rounded-xl border border-slate-200 bg-white p-3 lg:rounded-2xl lg:px-5 lg:py-4">
                <p className="mb-1 text-xs font-bold text-indigo-600 lg:text-sm">手順 {i + 1}</p>
                <RichText text={step} wrapTables className="text-[15px] leading-relaxed lg:text-base" />
              </li>
            ))}
          </ol>
          {ex.point && (
            <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-[15px] lg:rounded-2xl lg:p-5 lg:text-base">
              <h5 className="mb-1 flex items-center gap-1 text-sm font-bold text-amber-700"><Lightbulb className="h-4 w-4" />ここがポイント</h5>
              <RichText text={ex.point} wrapTables />
            </section>
          )}
        </div>
      </div>
      <Link to={practiceUrl} className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white py-2.5 text-sm font-bold text-indigo-700 transition hover:border-indigo-300 lg:text-base">
        <Play className="h-4 w-4" />★{lv.level}の問題を5問解く
      </Link>
    </section>
  )
}

/**
 * 例題。練習と同じ問題の表示（設問 → 選択肢のバー）で解いてもらい、選ぶと「解説／選択肢」のタブで手順つきの解き方を出す。
 * 学習記録には残さない（何度でも解き直せる）
 */
function ExampleBlock({ example: ex, label, field, category }: { example: TutorialExample; label: string; field: Field; category: string }) {
  const [selected, setSelected] = useState<number | null>(null)
  const [round, setRound] = useState(0)
  const question: Question = {
    id: ex.id,
    field,
    category,
    difficulty: 1,
    passage: ex.passage,
    stem: ex.stem,
    choices: ex.choices,
    answer: ex.answer,
    explanation: '',
  }
  const revealed = selected !== null
  return (
    <div className="rounded-2xl border-2 border-indigo-100 bg-white p-4 shadow-sm lg:p-6">
      <QuestionView
        key={round}
        question={question}
        selected={selected}
        revealed={revealed}
        onSelect={setSelected}
        heading={
          <p className="flex items-center gap-2 text-sm font-bold text-indigo-700 lg:text-base">
            <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-white">{label}</span>
            <span className="text-xs font-medium text-slate-500 lg:text-sm">選択肢を選ぶと、解き方が出ます</span>
          </p>
        }
        after={revealed && <ExampleSolution example={ex} selected={selected} />}
        footer={
          revealed && (
            <button
              onClick={() => { setSelected(null); setRound((r) => r + 1) }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white py-3 text-sm font-bold text-slate-600 hover:border-slate-400 lg:text-base"
            >
              <RotateCcw className="h-4 w-4" />もう一度解く
            </button>
          )
        }
      />
    </div>
  )
}

function ExampleSolution({ example: ex, selected }: { example: TutorialExample; selected: number | null }) {
  const correct = selected === ex.answer
  return (
    <div className="animate-fade-in space-y-3">
      <div className={`flex flex-wrap items-center gap-2 rounded-xl px-4 py-3 font-bold lg:rounded-2xl lg:px-5 lg:py-3.5 lg:text-lg ${correct ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
        {correct ? <Check className="h-5 w-5" /> : <Lightbulb className="h-5 w-5" />}
        {correct ? '正解！' : 'おしい！ 解き方を見てみよう'}
        <span className="ml-auto text-sm font-medium lg:text-base">正答：{choiceLabel(ex.answer)}　{ex.choices[ex.answer]}</span>
      </div>
      {ex.figures && <Figures figures={ex.figures} />}
      <ol className="space-y-2">
        {ex.steps.map((s, i) => (
          <li key={i} className="rounded-xl border border-slate-200 bg-white p-3 lg:rounded-2xl lg:px-5 lg:py-4">
            <p className="mb-1 text-xs font-bold text-indigo-600 lg:text-sm">手順 {i + 1}</p>
            <RichText text={s} wrapTables className="text-[15px] leading-relaxed lg:text-base" />
          </li>
        ))}
      </ol>
      {ex.point && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-[15px] lg:rounded-2xl lg:p-5 lg:text-base">
          <h3 className="mb-1 flex items-center gap-1 text-sm font-bold text-amber-700"><Lightbulb className="h-4 w-4" />ここがポイント</h3>
          <RichText text={ex.point} wrapTables />
        </section>
      )}
    </div>
  )
}
