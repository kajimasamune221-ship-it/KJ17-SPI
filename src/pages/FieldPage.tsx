import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { FIELDS, categoriesOf, fieldInfo } from '../data/categories'
import { hasCategory } from '../lib/questions'
import type { Field } from '../lib/types'

export default function FieldPage() {
  const { field } = useParams()
  const navigate = useNavigate()
  if (!FIELDS.some((f) => f.id === field)) return <p>分野が見つかりません。</p>
  const f = fieldInfo(field as Field)
  const cats = categoriesOf(f.id)

  return (
    <div className="space-y-4">
      <Link to="/" className="inline-flex items-center gap-1 text-sm text-slate-500"><ArrowLeft className="h-4 w-4" />ホーム</Link>
      <h1 className="text-xl font-bold">{f.name}</h1>
      <ul className="space-y-2">
        {cats.map((c) => (
          <li key={c.id}>
            <button
              disabled={!hasCategory(f.id, c.id)}
              onClick={() => navigate(`/quiz?field=${f.id}&cats=${c.id}&n=10`)}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left disabled:opacity-50"
            >
              <span className="block font-bold">{c.name}</span>
              <span className="block text-xs text-slate-500">{c.description}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
