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
  /** 解説に添える図（ベン図・線分図など）。図が理解を助ける問題にだけ付ける */
  figures?: Figure[]
}

/**
 * 解説の図。画像ファイルは使わず、数値とラベルだけを持ち、画面で SVG・HTML として描く（機内モードでもそのまま出る）。
 *  - venn：ベン図（集合2つ・3つ）。regions のキーは入っている集合の記号（a・b・c の組合せ）、none はどれにも入らない部分
 *  - bar ：線分図。行ごとに全体を部分に分けて並べる（同じ図の行は同じ縮尺）
 */
export type Figure = VennFigure | BarFigure

export type VennRegion = 'a' | 'b' | 'c' | 'ab' | 'ac' | 'bc' | 'abc' | 'none'

export interface VennFigure {
  type: 'venn'
  /** 全体の名前（例：「来場者 100%」） */
  universe?: string
  /** 集合の名前（2つまたは3つ） */
  sets: [string, string] | [string, string, string]
  /** 各部分に書く値（例：「15%」「x人」）。書かない部分は空欄 */
  regions: Partial<Record<VennRegion, string>>
  /** 色を付けて目立たせる部分（答えの部分など） */
  highlight?: VennRegion[]
  caption?: string
}

export interface BarFigure {
  type: 'bar'
  rows: {
    label?: string
    /** 行の右に書く合計（例：「240人」） */
    total?: string
    parts: {
      /** 長さ（同じ図のすべての行で同じ縮尺） */
      value: number
      text: string
      /** accent：目立たせる部分 */
      tone?: 'accent' | 'muted'
      /** 進む向き（速さの図で、出発点から進む向きに矢印を付ける） */
      arrow?: 'right' | 'left'
    }[]
  }[]
  caption?: string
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
