# KJ17-SPI（SPI練習ドリル）

就職活動の適性検査 SPI の練習問題を、スマホやパソコンのブラウザで解ける学習アプリ。
一度開いておけば、機内モード（Wi-Fi・電波なし）でも全機能が動く。仕様は [CLAUDE.md](CLAUDE.md)。

**公開 URL：https://kj17-spi.kajims.com/**（自前 VPS。`npm run release` で約 5 分以内に反映。配信の設計と手順は [docs/deploy.md](docs/deploy.md)）

- サーバー・ログイン不要。学習記録は端末の localStorage にだけ保存する
- 初回表示後は機内モードでも全機能が動く（PWA。問題データをすべてプリキャッシュ。外部のフォント・CDN・解析タグは使わない）
- スマホ優先の縦1列の画面。UI 文言はすべて日本語

## 中身

| 項目 | 内容 |
| --- | --- |
| 分野 | 非言語・言語・英語・構造的把握の 4 分野 |
| カテゴリ | 28（推論・損益算・確率・二語の関係・長文読解・誤文訂正 など。一覧は `src/data/categories.ts`） |
| 問題 | 2,000問以上。全問に正答・解説つき（難易度は 3 段階。カテゴリ別の問題数は `npm run validate` の集計表に出る） |
| 入門編 | 全カテゴリに、考え方と手順つきの例題を載せた超初心者向けのページ |
| 解説の図 | ベン図・線分図・樹形図・数直線・勝敗表など。画像ファイルは使わず、数値とラベルから画面で描く |

- **今日のテスト**：1日1セット。苦手な単元・まだ解いていない単元を多めに出し、正誤で難しさを上下させる（適応型）
- **練習モード**：分野・カテゴリ・難易度・出題数を選び、1 問ごとに採点と解説
- **模試モード**：テストセンター形式。1 問ごとに制限時間があり、終了後に正答率・カテゴリ別成績・所要時間を出す
- **学習記録**：カテゴリ別の正答率、間違えた問題だけの復習、JSON での書き出し・読み込み

## 技術

- React 18 + TypeScript + Vite、Tailwind CSS v4、react-router-dom（データルーター）
- vite-plugin-pwa（Service Worker で全データをプリキャッシュ・自動更新）
- 検査スクリプト（`tsx`）と Playwright の E2E（オフライン動作を含む）
- 配信は Caddy。`release` ブランチにビルド結果だけを置き、VPS の自動更新コンテナが読み取り専用のデプロイキーで取りに行く（[docs/deploy.md](docs/deploy.md)）

### 問題データの検査

問題は JSON（`src/data/questions/<分野>/<カテゴリ>.json`）で管理し、コードと分けている。追加・修正のたびに次を通す。

| コマンド | 調べること |
| --- | --- |
| `npm run validate` | 型・ID・正答の番号・図の数値の整合など（JSON Schema は `schema/`） |
| `npm run verify` | 非言語の数値問題を、問題文の条件から計算し直して検算する（正答に一致する選択肢がちょうど 1 つであること） |
| `npm run diversity` | 出題パターンの偏り、正答の位置・難易度の比率、似すぎた問題が無いこと |
| `npm run check:figures` | 解説の図を実際の画面（390px・1440px）に出し、はみ出しや折り返しを調べる |

## 開発

```bash
npm install
npm run dev          # 開発サーバー
npm run check        # validate → verify → diversity → 本番ビルド
npm run test:e2e     # E2E（オフライン動作を含む）
npm run release      # 本番へ公開（main で実行）
```

## ディレクトリ

```
src/lib/          型・出題の抽選・適応型・学習記録（localStorage）
src/data/         分野とカテゴリの定義、問題データ、入門編、出題パターンの定義
src/pages/        画面（ホーム／分野選択／出題／結果／模試／学習記録／入門編）
src/components/   共通部品（電卓・本文表示・解説の図など）
schema/           問題データ・入門編の JSON Schema
scripts/          検査スクリプト、release、VPS 構成のリハーサル、配布素材の生成
deploy/           コンテナ内 Caddy の設定、VPS の自動更新コンテナ
docs/             出題形式の調査記録、配信の設計と手順、配布キット
e2e/              Playwright の E2E テスト
```

詳しい一覧と作業ルールは [CLAUDE.md](CLAUDE.md) にある。開発には Claude Code を使っている。

## 問題データについて

- 問題・解説はすべてオリジナル。対策サイトや書籍は、出題形式と難易度の参考にだけ使っている（調べた URL は [docs/research.md](docs/research.md)）
- SPI は株式会社リクルートマネジメントソリューションズの登録商標です。このアプリは同社とは関係のない非公式の練習用アプリです

## ライセンス

- ソースコード：MIT License
- 問題データ・解説・教材（`src/data/`、`docs/share/`、`public/og-image.png`）：権利留保。許可なく複製・転載・再配布することはできません

詳しくは [LICENSE](LICENSE) を参照。
