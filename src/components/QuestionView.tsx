import { useState } from 'react'
import { Check, ChevronDown, ChevronUp, Lightbulb, X } from 'lucide-react'
import { findCategory } from '../data/categories'
import type { Question } from '../lib/types'
import RichText from './RichText'

const LABELS = 'ABCDEFGHIJ'

export function DifficultyBadge({ level }: { level: 1 | 2 | 3 }) {
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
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
}

/** 本文・設問・選択肢の表示。採点後は正答と選んだ選択肢を色分けする */
export default function QuestionView({ question: q, selected, revealed, onSelect }: Props) {
  const cat = findCategory(q.field, q.category)
  const [passageOpen, setPassageOpen] = useState(true)
  const longPassage = (q.passage?.length ?? 0) > 400

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span className="font-medium text-indigo-700">{cat?.name ?? q.category}</span>
        <DifficultyBadge level={q.difficulty} />
      </div>

      {q.passage && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-[15px]">
          {longPassage && (
            <button onClick={() => setPassageOpen(!passageOpen)} className="mb-2 flex items-center gap-1 text-xs font-medium text-slate-500">
              {passageOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              本文を{passageOpen ? 'たたむ' : 'ひらく'}
            </button>
          )}
          {passageOpen && <RichText text={q.passage} />}
        </div>
      )}

      <RichText text={q.stem} className="text-[15px] font-medium" />

      <ul className="space-y-2">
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
                className={`flex w-full items-start gap-3 rounded-xl border-2 p-3 text-left text-[15px] transition ${tone}`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    revealed && isAnswer ? 'bg-emerald-500 text-white' : revealed && isSelected ? 'bg-rose-400 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {revealed && isAnswer ? <Check className="h-4 w-4" /> : revealed && isSelected ? <X className="h-4 w-4" /> : LABELS[i]}
                </span>
                <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{c}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** 正誤・解説・時短テクの表示 */
export function Explanation({ question: q, selected, timedOut = false }: { question: Question; selected: number | null; timedOut?: boolean }) {
  const correct = selected === q.answer
  return (
    <div className="animate-fade-in space-y-3">
      <div className={`flex flex-wrap items-center gap-2 rounded-xl px-4 py-3 font-bold ${correct ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
        {correct ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
        {correct ? '正解！' : timedOut ? '時間切れ' : '不正解'}
        <span className="ml-auto text-sm font-medium">正答：{LABELS[q.answer]}　{q.choices[q.answer]}</span>
      </div>
      <section className="rounded-xl border border-slate-200 bg-white p-4 text-[15px]">
        <h3 className="mb-2 text-sm font-bold text-slate-500">解説</h3>
        <RichText text={q.explanation} />
      </section>
      {q.tips && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-[15px]">
          <h3 className="mb-2 flex items-center gap-1 text-sm font-bold text-amber-700"><Lightbulb className="h-4 w-4" />時短テク</h3>
          <RichText text={q.tips} />
        </section>
      )}
    </div>
  )
}
