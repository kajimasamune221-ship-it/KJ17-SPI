import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Field, Question, Tutorial, TutorialExample } from '../src/lib/types.ts'

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
export const QUESTIONS_DIR = join(ROOT, 'src/data/questions')
export const TUTORIALS_DIR = join(ROOT, 'src/data/tutorials')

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

export interface TutorialFile {
  field: Field
  category: string
  path: string
  tutorial: Tutorial
}

/** src/data/tutorials 以下の入門編（1 カテゴリ 1 ファイル）をすべて読む */
export function loadTutorials(): TutorialFile[] {
  const out: TutorialFile[] = []
  if (!existsSync(TUTORIALS_DIR)) return out
  for (const field of readdirSync(TUTORIALS_DIR).sort()) {
    const dir = join(TUTORIALS_DIR, field)
    if (!statSync(dir).isDirectory()) continue
    for (const name of readdirSync(dir).sort()) {
      if (!name.endsWith('.json') || !statSync(join(dir, name)).isFile()) continue
      out.push({ field: field as Field, category: name.replace(/\.json$/, ''), path: join(dir, name), tutorial: JSON.parse(readFileSync(join(dir, name), 'utf8')) })
    }
  }
  return out
}

/** 入門編の例題をすべて（説明の順に） */
/** 入門編のすべての例題（考え方の例題 → ★1〜★3 の問題の順） */
export function tutorialExamples(t: Tutorial): TutorialExample[] {
  return [...lessonExamples(t), ...(t.levels ?? []).map((l) => l.example)]
}

/** 考え方に付けた例題だけ（id は "tut-…-1" から順） */
export function lessonExamples(t: Tutorial): TutorialExample[] {
  return t.lessons.flatMap((l) => (l.example ? [l.example] : []))
}
