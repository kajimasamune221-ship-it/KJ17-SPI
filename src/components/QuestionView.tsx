import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Check, ChevronDown, ChevronUp, Lightbulb, X } from 'lucide-react'
import { findCategory } from '../data/categories'
import type { Question } from '../lib/types'
import FigureView from './Figure'
import RichText from './RichText'
import { useMediaQuery } from '../lib/useMediaQuery'

const LABELS = 'ABCDEFGHIJ'

/** 組問（同じ groupId）で次の問題へ進んだとき、広い画面の本文の読みかけの位置を保つ */
const passageScroll = new Map<string, number>()

/** 選択肢の記号（A〜J） */
export function choiceLabel(index: number): string {
  return LABELS[index]
}

export function DifficultyBadge({ level }: { level: 1 | 2 | 3 }) {
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 lg:px-2.5 lg:text-xs">
      難易度 {'★'.repeat(level)}{'☆'.repeat(3 - level)}
    </span>
  )
}

interface Props {
  question: Question
  selected: number | null
  /** true のとき正誤と正答を表示する */
  revealed: boolean
  onSelect?: (index: number) => void
  /**
   * 採点後に出す解説。広い画面の本文の無い問題は右の列に出す。
   * それ以外（本文のある問題・スマホ）は選択肢と同じ場所に「解説／選択肢」のタブで切り替えて出す（スクロールを減らすため）
   */
  after?: ReactNode
  /** after のあとに常に出すもの（「次の問題へ」のボタンなど）。タブの切り替えに関係なく見せる */
  footer?: ReactNode
  /** 広い画面で、本文の無い問題の右の列に after が無いときに出す案内（解答前の「ここに解説が出ます」など） */
  sideHint?: ReactNode
  /**
   * 電卓など。広い画面でだけ、右の列に置く（スマホ・タブレットでは各画面が別に固定表示する）。
   * 本文のある問題は選択肢・after の下、本文の無い問題は解答前は列の先頭・解答後は解説の下（解説を先に読めるように）
   */
  tools?: ReactNode
  /**
   * 広い画面で本文の列を画面に固定するときの上端（CSS の長さ）。渡さなければ固定しない。
   * 本文の列の最初の位置（ヘッダー・進み具合の表示の下）と同じ値にすると、スクロールしても本文が動かず、
   * 本文の枠の下端も最初から画面に収まる。枠の下の余白（4rem）は Layout のメインの下の余白（lg:pb-16）と同じにして、
   * いちばん下までスクロールしたときに本文が押し上げられないようにする
   */
  stickyTop?: string
}

/**
 * 本文・設問・選択肢の表示。採点後は正答と選んだ選択肢を色分けする。
 *
 * スマホ・タブレットでは縦1列（本文 → 設問 → 選択肢 → after）。
 * 広い画面（lg 以上）では2列にする：
 *  - 本文（長文・表・組問）のある問題：左に本文（画面に固定し、長ければ本文だけスクロール）、右に設問・選択肢・after
 *  - 本文の無い問題：左に設問・選択肢、右に after（解説など）と tools（電卓）。解答してもスクロールせずに解説が読める
 * 縦の間隔は flex の gap でとる（広い画面だけで出す要素が、スマホの間隔を変えないように）
 */
export default function QuestionView({ question: q, selected, revealed, onSelect, after, footer, sideHint, tools, stickyTop }: Props) {
  const cat = findCategory(q.field, q.category)
  const [passageOpen, setPassageOpen] = useState(true)
  const longPassage = (q.passage?.length ?? 0) > 400
  const sticky = !!stickyTop

  // 採点後は、解説を選択肢の下に積まず「解説／選択肢」のタブで切り替える（最初は解説）。
  // 広い画面の本文の無い問題だけは、解説を右の列に並べるのでタブにしない
  const wide = useMediaQuery('(min-width: 1024px)')
  const tabbed = revealed && !!after && (!!q.passage || !wide)
  const [tab, setTab] = useState<'explanation' | 'choices'>('explanation')
  const tabsRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // 解答した直後（練習）は、下のほうの選択肢を押していても解説の頭が見えるところまで戻す
    if (tabbed && onSelect) tabsRef.current?.scrollIntoView({ block: 'nearest' })
  }, [tabbed, onSelect])

  // 広い画面で本文の枠より本文が長いとき、下に続きがあることを示す（枠の下端で文が切れて見えるだけにならないように）
  const scroller = useRef<HTMLElement>(null)
  const [moreBelow, setMoreBelow] = useState(false)
  const measure = useCallback(() => {
    const el = scroller.current
    if (!el) return
    setMoreBelow(el.scrollHeight - el.scrollTop - el.clientHeight > 8)
    if (q.groupId) passageScroll.set(q.groupId, el.scrollTop)
  }, [q.groupId])
  useLayoutEffect(() => {
    const el = scroller.current
    const saved = q.groupId ? passageScroll.get(q.groupId) : undefined
    if (el && saved) el.scrollTop = saved
  }, [q.groupId])
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [measure])

  const choices = (
    <ul className="space-y-2 lg:space-y-2.5">
      {q.choices.map((c, i) => {
        const isAnswer = i === q.answer
        const isSelected = i === selected
        let tone = 'border-slate-200 bg-white hover:border-indigo-300'
        if (revealed && isAnswer) tone = 'border-emerald-500 bg-emerald-50'
        else if (revealed && isSelected) tone = 'border-rose-400 bg-rose-50'
        else if (revealed) tone = 'border-slate-200 bg-white opacity-70'
        else if (isSelected) tone = 'border-indigo-500 bg-indigo-50'
        return (
          <li key={i}>
            <button
              disabled={revealed || !onSelect}
              aria-pressed={isSelected}
              aria-label={`${LABELS[i]}：${c}${revealed && isAnswer ? '（正答）' : ''}`}
              onClick={() => onSelect?.(i)}
              className={`flex w-full items-start gap-3 rounded-xl border-2 p-3 text-left text-[15px] transition lg:px-4 lg:py-3.5 lg:text-base ${tone}`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold lg:h-7 lg:w-7 lg:text-sm ${
                  revealed && isAnswer ? 'bg-emerald-500 text-white' : revealed && isSelected ? 'bg-rose-400 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {revealed && isAnswer ? <Check className="h-4 w-4" /> : revealed && isSelected ? <X className="h-4 w-4" /> : LABELS[i]}
              </span>
              <span className="min-w-0 flex-1 whitespace-pre-wrap break-words lg:pt-0.5">{c}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
  const toolsWide = tools && <div className="hidden shrink-0 lg:block">{tools}</div>

  const tabbedArea = tabbed && (
    <>
      <div ref={tabsRef} role="tablist" aria-label="解答後の表示" className="flex scroll-mt-20 gap-1 rounded-xl bg-slate-100 p-1 lg:scroll-mt-24 lg:rounded-2xl lg:p-1.5">
        {(['explanation', 'choices'] as const).map((t) => (
          <button
            key={t}
            role="tab"
            id={`qv-tab-${t}`}
            aria-selected={tab === t}
            aria-controls={`qv-panel-${t}`}
            onClick={() => setTab(t)}
            className={`flex-1 rounded-lg py-2 text-sm font-bold transition lg:rounded-xl lg:py-2.5 lg:text-base ${tab === t ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            {t === 'explanation' ? '解説' : '選択肢'}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`qv-panel-${tab}`} aria-labelledby={`qv-tab-${tab}`}>
        {tab === 'explanation' ? after : choices}
      </div>
    </>
  )

  return (
    <div
      className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-10 lg:gap-y-4 xl:gap-x-12"
      style={sticky ? ({ '--qv-top': stickyTop } as CSSProperties) : undefined}
    >
      {/* カテゴリ・難易度は設問の列の上（本文のある問題は右、無い問題は左）。本文の列を上から始められるように */}
      <div className={`flex flex-wrap items-center gap-2 text-xs text-slate-500 lg:row-start-1 lg:text-sm ${q.passage ? 'lg:col-start-2' : 'lg:col-start-1'}`}>
        <span className="font-medium text-indigo-700">{cat?.name ?? q.category}</span>
        <DifficultyBadge level={q.difficulty} />
      </div>

      {q.passage ? (
        <>
          <div
            className={`lg:relative lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:flex lg:flex-col ${
              sticky ? 'lg:sticky lg:top-[var(--qv-top)] lg:max-h-[calc(100dvh-var(--qv-top)-4rem)]' : ''
            }`}
          >
            <section
              ref={scroller}
              onScroll={measure}
              aria-label="本文"
              tabIndex={sticky ? 0 : undefined}
              className="rounded-xl border border-slate-200 bg-white p-4 text-[15px] lg:min-h-0 lg:overflow-y-auto lg:rounded-2xl lg:p-6 lg:text-base"
            >
              {longPassage && (
                <button onClick={() => setPassageOpen(!passageOpen)} className="mb-2 flex items-center gap-1 text-xs font-medium text-slate-500 lg:hidden">
                  {passageOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  本文を{passageOpen ? 'たたむ' : 'ひらく'}
                </button>
              )}
              {/* 広い画面では本文を横に並べて常に見せるので、たたむのはスマホ・タブレットだけ */}
              <div className={passageOpen ? '' : 'hidden lg:block'}>
                <RichText text={q.passage} />
              </div>
            </section>
            {moreBelow && (
              <div aria-hidden className="pointer-events-none absolute inset-x-px bottom-px hidden h-14 items-end justify-center rounded-b-2xl bg-linear-to-t from-white via-white/90 to-transparent pb-2 text-xs font-medium text-slate-500 lg:flex">
                続きは本文の枠の中でスクロール ↓
              </div>
            )}
          </div>
          <div className="flex flex-col gap-4 lg:col-start-2 lg:row-start-2 lg:gap-5">
            <RichText text={q.stem} className="text-[15px] font-medium lg:text-base" />
            {tabbed ? tabbedArea : <>{choices}{after}</>}
            {footer}
            {toolsWide}
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-4 lg:col-start-1 lg:row-start-2 lg:gap-5">
            <RichText text={q.stem} className="text-[15px] font-medium lg:text-lg" />
            {tabbed ? <>{tabbedArea}{footer}</> : choices}
          </div>
          {tabbed ? null : after ? (
            <div className="flex flex-col gap-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
              {after}
              {footer}
              {toolsWide}
            </div>
          ) : (
            // 解答前の右の列は広い画面だけ（スマホでは何も置かない。空の要素で間隔が変わらないよう列ごと隠す）
            (tools || sideHint) && (
              <div className="hidden lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex lg:flex-col lg:gap-4">
                {tools}
                {sideHint}
              </div>
            )
          )}
        </>
      )}
    </div>
  )
}

/** 正誤・解説・時短テクの表示 */
export function Explanation({ question: q, selected, timedOut = false }: { question: Question; selected: number | null; timedOut?: boolean }) {
  const correct = selected === q.answer
  return (
    <div className="animate-fade-in space-y-3">
      <div className={`flex flex-wrap items-center gap-2 rounded-xl px-4 py-3 font-bold lg:rounded-2xl lg:px-5 lg:py-3.5 lg:text-lg ${correct ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
        {correct ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
        {correct ? '正解！' : timedOut ? '時間切れ' : '不正解'}
        <span className="ml-auto text-sm font-medium lg:text-base">正答：{LABELS[q.answer]}　{q.choices[q.answer]}</span>
      </div>
      <section className="rounded-xl border border-slate-200 bg-white p-4 text-[15px] lg:rounded-2xl lg:p-5 lg:text-base">
        <h3 className="mb-2 text-sm font-bold text-slate-500">解説</h3>
        {/* 図（ベン図・線分図など）があれば、文章の解説の前に置く */}
        {q.figures && (
          <div className="mb-4 space-y-4 rounded-xl bg-slate-50 p-3 lg:p-4">
            {q.figures.map((f, i) => <FigureView key={i} figure={f} />)}
          </div>
        )}
        <RichText text={q.explanation} />
      </section>
      {q.tips && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-[15px] lg:rounded-2xl lg:p-5 lg:text-base">
          <h3 className="mb-2 flex items-center gap-1 text-sm font-bold text-amber-700"><Lightbulb className="h-4 w-4" />時短テク</h3>
          <RichText text={q.tips} />
        </section>
      )}
    </div>
  )
}
