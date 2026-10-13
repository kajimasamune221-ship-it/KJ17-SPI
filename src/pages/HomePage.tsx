import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { FIELDS, categoriesOf } from '../data/categories'

const FIELD_COLOR: Record<string, string> = {
  higengo: 'bg-indigo-600',
  gengo: 'bg-emerald-600',
  english: 'bg-sky-600',
  kozo: 'bg-amber-500',
}

export default function HomePage() {
  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-xl font-bold">分野を選んで練習</h1>
        <p className="mt-1 text-sm text-slate-500">オフラインでも使えます。学習記録はこの端末に保存されます。</p>
      </section>
      <ul className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <li key={f.id}>
            <Link
              to={`/field/${f.id}`}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-300"
            >
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg font-bold text-white ${FIELD_COLOR[f.id]}`}>
                {f.short}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{f.name}</span>
                <span className="block text-xs text-slate-500">{f.description}</span>
                <span className="mt-0.5 block text-xs text-slate-400">{categoriesOf(f.id).length}カテゴリ</span>
              </span>
              <ChevronRight className="h-5 w-5 text-slate-300" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
