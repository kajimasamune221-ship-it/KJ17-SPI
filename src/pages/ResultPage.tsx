import { Link, useLocation } from 'react-router-dom'
import type { Question } from '../lib/types'

export default function ResultPage() {
  const state = useLocation().state as { questions: Question[]; answers: number[] } | null
  if (!state) return <p className="py-10 text-center">結果がありません。<Link to="/" className="text-indigo-600 underline">ホームへ</Link></p>
  const correct = state.questions.filter((q, i) => state.answers[i] === q.answer).length
  return (
    <div className="space-y-4 text-center">
      <h1 className="text-xl font-bold">結果</h1>
      <p className="text-4xl font-bold">{correct} / {state.questions.length}</p>
      <Link to="/" className="inline-block text-indigo-600 underline">ホームへ戻る</Link>
    </div>
  )
}
