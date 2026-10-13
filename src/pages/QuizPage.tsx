import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { loadCategories, pickQuestions } from '../lib/questions'
import type { Field, Question } from '../lib/types'

export default function QuizPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])

  useEffect(() => {
    const field = params.get('field') as Field
    const cats = (params.get('cats') ?? '').split(',').filter(Boolean)
    const n = Number(params.get('n') ?? 10)
    loadCategories(field, cats).then((pool) => setQuestions(pickQuestions(pool, n)))
  }, [params])

  if (!questions) return <p className="py-10 text-center text-slate-500">読み込み中…</p>
  if (questions.length === 0) return <p className="py-10 text-center text-slate-500">問題がありません。</p>
  const q = questions[index]

  const choose = (i: number) => {
    const next = [...answers, i]
    setAnswers(next)
    if (index + 1 < questions.length) setIndex(index + 1)
    else navigate('/result', { state: { questions, answers: next } })
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">{index + 1} / {questions.length}</p>
      {q.passage && <div className="whitespace-pre-wrap rounded-xl bg-white p-4 text-sm">{q.passage}</div>}
      <p className="whitespace-pre-wrap font-medium">{q.stem}</p>
      <ul className="space-y-2">
        {q.choices.map((c, i) => (
          <li key={i}>
            <button onClick={() => choose(i)} className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left">{c}</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
