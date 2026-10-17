import { categoriesOf } from '../data/categories'
import { loadCategories, pickQuestions } from './questions'
import type { Field, Question } from './types'

/**
 * 模試モード（テストセンター形式）の出題と制限時間。
 * テストセンターは1問ごとに制限時間があり、時間内に答えないと次の問題へ進む。
 * 本番の秒数は公開されていないので、分野・難易度から目安の秒数を決める。
 */
export interface MockPreset {
  id: string
  name: string
  description: string
  /** 出題する分野と問題数の割合（言語→非言語の順に出す） */
  parts: { field: Field; share: number }[]
}

export const MOCK_PRESETS: MockPreset[] = [
  { id: 'kiso', name: '能力検査（言語＋非言語）', description: 'テストセンターの基本の検査。言語のあとに非言語', parts: [{ field: 'gengo', share: 0.45 }, { field: 'higengo', share: 0.55 }] },
  { id: 'higengo', name: '非言語のみ', description: '推論・割合・確率などをまとめて', parts: [{ field: 'higengo', share: 1 }] },
  { id: 'gengo', name: '言語のみ', description: '語彙・文の構成・長文', parts: [{ field: 'gengo', share: 1 }] },
  { id: 'english', name: '英語', description: 'オプション検査（英語）', parts: [{ field: 'english', share: 1 }] },
  { id: 'kozo', name: '構造的把握', description: 'オプション検査（構造的把握力）', parts: [{ field: 'kozo', share: 1 }] },
]

export const MOCK_COUNTS = [10, 20, 30]

export const TIME_SCALES = [
  { id: 'short', name: '短め', factor: 0.75 },
  { id: 'normal', name: '標準', factor: 1 },
  { id: 'long', name: '長め', factor: 1.5 },
] as const

export type TimeScale = (typeof TIME_SCALES)[number]['id']

const BASE_SECONDS: Record<Field, [number, number, number]> = {
  higengo: [60, 90, 120],
  gengo: [25, 40, 55],
  english: [25, 35, 50],
  kozo: [90, 120, 150],
}

/** 1問の制限時間（秒）。組問の最初の1問には本文を読む時間を足す */
export function timeLimitOf(q: Question, firstOfPassage: boolean, scale: TimeScale): number {
  let sec = BASE_SECONDS[q.field][q.difficulty - 1]
  if (q.passage && q.category === 'chobun') sec += 20
  if (q.passage && firstOfPassage) sec += Math.min(120, Math.round(q.passage.length / (q.field === 'english' ? 8 : 15)))
  const factor = TIME_SCALES.find((t) => t.id === scale)?.factor ?? 1
  return Math.round((sec * factor) / 5) * 5
}

/**
 * 適応型の模試の段取り：何問目にどの分野を出すか（言語→非言語の順）と、分野ごとの問題。
 * 問題そのものは、解くたびに正誤に合わせて選ぶ（本番のテストセンターと同じ考え方）
 */
export interface MockPlan {
  fields: Field[]
  pools: Partial<Record<Field, Question[]>>
}

export async function buildMockPlan(preset: MockPreset, count: number): Promise<MockPlan> {
  const fields: Field[] = []
  const pools: MockPlan['pools'] = {}
  let remaining = count
  for (const [i, part] of preset.parts.entries()) {
    const n = i === preset.parts.length - 1 ? remaining : Math.round(count * part.share)
    remaining -= n
    pools[part.field] = await loadCategories(part.field, categoriesOf(part.field).map((c) => c.id))
    fields.push(...Array<Field>(n).fill(part.field))
  }
  return { fields, pools }
}

export async function buildMock(preset: MockPreset, count: number): Promise<Question[]> {
  const out: Question[] = []
  let remaining = count
  for (const [i, part] of preset.parts.entries()) {
    const n = i === preset.parts.length - 1 ? remaining : Math.round(count * part.share)
    remaining -= n
    const pool = await loadCategories(part.field, categoriesOf(part.field).map((c) => c.id))
    out.push(...pickQuestions(pool, n))
  }
  return out
}
