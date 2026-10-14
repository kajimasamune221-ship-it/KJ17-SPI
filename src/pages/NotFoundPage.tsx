import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <div className="py-16 text-center sm:py-24">
      <Compass className="mx-auto mb-4 hidden h-12 w-12 text-slate-300 sm:block" />
      <p className="text-lg font-bold sm:text-2xl">ページが見つかりません</p>
      <p className="mt-2 hidden text-slate-500 sm:block">URL が変わったか、削除されたページです。</p>
      <Link to="/" className="mt-4 inline-block text-indigo-600 underline sm:mt-6">ホームへ戻る</Link>
    </div>
  )
}
