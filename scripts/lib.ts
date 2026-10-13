import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Field, Question } from '../src/lib/types.ts'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
export const QUESTIONS_DIR = join(ROOT, 'src/data/questions')

export interface QuestionFile {
  field: Field
  category: string
  path: string
  questions: Question[]
}

export function questionPath(field: Field, category: string): string {
  return join(QUESTIONS_DIR, field, `${category}.json`)
}

export function loadFile(field: Field, category: string): QuestionFile {
  const path = questionPath(field, category)
  return { field, category, path, questions: JSON.parse(readFileSync(path, 'utf8')) as Question[] }
}

/** src/data/questions 以下の JSON をすべて読む */
export function loadAll(): QuestionFile[] {
  const out: QuestionFile[] = []
  if (!existsSync(QUESTIONS_DIR)) return out
  for (const field of readdirSync(QUESTIONS_DIR).sort()) {
    const dir = join(QUESTIONS_DIR, field)
    if (!statSync(dir).isDirectory()) continue // .DS_Store などは無視する
    for (const name of readdirSync(dir).sort()) {
      if (!name.endsWith('.json') || !statSync(join(dir, name)).isFile()) continue
      const category = name.replace(/\.json$/, '')
      out.push({
        field: field as Field,
        category,
        path: join(dir, name),
        questions: JSON.parse(readFileSync(join(dir, name), 'utf8')),
      })
    }
  }
  return out
}
