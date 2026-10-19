import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, ChevronUp, Lightbulb, X } from 'lucide-react'
import { findCategory } from '../data/categories'
import type { Question } from '../lib/types'
import FigureView from './Figure'
import RichText from './RichText'

const LABELS = 'ABCDEFGHIJ'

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
   * 選択肢の下に出すもの。採点後（revealed）の解説は、選択肢と同じ場所に「解説／選択肢」のタブで切り替えて出す
   * （解説を選択肢の下に積まず、別のタブにする）。採点前（模試の「解答して次へ」など）は選択肢のすぐ下に出す
   */
  after?: ReactNode
  /** after のあとに常に出すもの（「次の問題へ」のボタンなど）。タブの切り替えに関係なく見せる */
  footer?: ReactNode
  /** 電卓など。広い画面でだけ、いちばん下に置く（スマホ・タブレットでは各画面が別に固定表示する） */
  tools?: ReactNode
  /** いちばん上の行（ふつうはカテゴリ名と難易度）。入門編の例題では「例題1」などに差し替える */
  heading?: ReactNode
}

/**
 * 本文・設問・選択肢の表示。採点後は正答と選んだ選択肢を色分けする。
 *
 * どの幅でも上から下への縦1列（問題集と同じ並び）：カテゴリ・難易度 → 本文（長文・表・組問） → 設問 → 選択肢（横長のバー）。
 * 採点後は選択肢の場所が「解説／選択肢」のタブになる。左右に分けて並べることはしない（読みにくいので）
 */
export default function QuestionView({ question: q, selected, revealed, onSelect, after, footer, tools, heading }: Props) {
  const cat = findCategory(q.field, q.category)
  const [passageOpen, setPassageOpen] = useState(true)
  const longPassage = (q.passage?.length ?? 0) > 400
  const english = q.field === 'english'

  // 採点後は、解説を選択肢の下に積まず「解説／選択肢」のタブで切り替える（最初は解説）
  const tabbed = revealed && !!after
  const [tab, setTab] = useState<'explanation' | 'choices'>('explanation')
  const tabsRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // 解答した直後（練習）は、下のほうの選択肢を押していても解説の頭が見えるところまで戻す
    if (tabbed && onSelect) tabsRef.current?.scrollIntoView({ block: 'nearest' })
  }, [tabbed, onSelect])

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
              className={`flex w-full items-start gap-3 rounded-xl border-2 p-3 text-left text-[15px] transition lg:gap-4 lg:px-5 lg:py-4 lg:text-base ${tone}`}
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

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      {heading ?? (
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 lg:text-sm">
          <span className="font-medium text-indigo-700">{cat?.name ?? q.category}</span>
          <DifficultyBadge level={q.difficulty} />
        </div>
      )}

      {q.passage && (
        // 英語の本文は、英文の本と同じく両端揃えにする（lang="en" で英語の単語の途中での改行〈ハイフン〉を使い、行の中のすき間を広げすぎない）
        <section aria-label="本文" lang={english ? 'en' : undefined} className="rounded-xl border border-slate-200 bg-white p-4 text-[15px] lg:rounded-2xl lg:px-7 lg:py-6 lg:text-base">
          {longPassage && (
            <button onClick={() => setPassageOpen(!passageOpen)} className="mb-2 flex items-center gap-1 text-xs font-medium text-slate-500 lg:text-sm">
              {passageOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              本文を{passageOpen ? 'たたむ' : 'ひらく'}
            </button>
          )}
          {passageOpen && <RichText text={q.passage} className={english ? 'hyphens-auto text-justify' : ''} />}
        </section>
      )}

      <RichText text={q.stem} className="text-[15px] font-medium lg:text-lg" />

      {tabbed ? (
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
      ) : (
        <>
          {choices}
          {after}
        </>
      )}
      {footer}
      {tools && <div className="hidden lg:block lg:w-80">{tools}</div>}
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
