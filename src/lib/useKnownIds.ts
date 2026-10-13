import { useEffect, useState } from 'react'
import { loadAllQuestions } from './questions'

/**
 * いまの問題データにある問題 ID の集合。読み込み中・失敗時は null。
 * 学習記録には、データの更新で消えた（番号が変わった）問題の ID が残りうるので、
 * 復習の対象を数えるときはこれで絞る。
 */
export function useKnownQuestionIds(): Set<string> | null {
  const [ids, setIds] = useState<Set<string> | null>(null)
  useEffect(() => {
    let alive = true
    loadAllQuestions()
      .then((qs) => alive && setIds(new Set(qs.map((q) => q.id))))
      .catch(() => { /* 読めなければ絞り込まずに表示する */ })
    return () => { alive = false }
  }, [])
  return ids
}
