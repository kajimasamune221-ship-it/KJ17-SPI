export type Field = 'gengo' | 'higengo' | 'english' | 'kozo'

export interface Question {
  id: string // 例: "hg-suiron-001"
  field: Field
  category: string
  difficulty: 1 | 2 | 3
  passage?: string // 組問・長文の共通本文
  groupId?: string // 組問のグループ
  stem: string
  choices: string[]
  answer: number // 0始まりindex
  explanation: string
  tips?: string
}

export interface CategoryInfo {
  id: string
  field: Field
  name: string
  description: string
}

export interface FieldInfo {
  id: Field
  name: string
  short: string
  description: string
}
