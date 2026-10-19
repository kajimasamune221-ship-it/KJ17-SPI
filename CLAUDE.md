# KJ17-SPI プロジェクト憲章

SPI（適性検査）の問題を、オフラインでもブラウザで練習できる Web アプリ。
以後の作業はすべてこの憲章に従う。

## 1. 目的と前提

- 対象：就職活動で SPI（テストセンター・WEB テスティング・ペーパーテスト）を受ける人
- サーバー・ログイン不要。学習記録は端末の localStorage にだけ保存する
- **初回アクセス後は機内モード（飛行機の中など Wi-Fi・電波なし）でも全機能が動くこと**（PWA・全問題データをプリキャッシュ）。
  外部リソース（Web フォント・CDN・解析タグ）は使わない。実行時に通信が必要になる機能は足さない。詳細は `docs/deploy.md` の「機内モード」
- スマホ優先のレスポンシブ UI。UI 文言はすべて日本語
- **画面を左右に分けない**（オーナーの指示）。どの幅でも上から下への縦1列が基本で、問題集（数学のチャート式など）と同じ並びにする：
  本文 → 設問 → 選択肢（横長のバー）→ 解答後は選択肢の場所を「解説／選択肢」のタブにする。2 カラム・サイドバー・カードを横に並べる grid は使わず、
  一覧は横長のバーを縦に積む。横に並べてよいのは 1 行に収まる小さな部品（ボタン・チップ・数字のタイル・バーの中の文字）だけ。
  例外（オーナーの指示）：入門編の「★1〜★3 の解き方」のタブは考え方の伝授なので、選択肢を短いタイルにして2つずつ横に並べ（枠の幅いっぱいに。右に余白を残さない）、
  すぐ下に解き方を出す（スマホの半分の幅で1行に収まらない選択肢のときは、スマホでは1列）。
  広い画面では幅・文字・余白を大きくしてよいが、並び方はスマホと同じ（練習・模試・結果は読みやすい幅 `max-w-4xl` の 1 列を中央に置く）
- 公開先：**https://kj17-spi.kajims.com/**（サブドメイン直下。自前 VPS のエッジ Caddy の配下に、このアプリの Caddy コンテナを置く）。
  **本番デプロイは許可済み**。本番の更新は `npm run release`（検査・本番ビルドの結果を `release` ブランチへ 1 コミットで push）→
  VPS の自動更新コンテナ（`deploy/vps/`）が約 5 分以内に取り込む。`release` ブランチは自動生成なので、手で編集・push しない。
  VPS の初回セットアップ（`./deploy/vps/setup.sh`）はオーナーが VPS で行う（このセッションからは VPS に届かない）。配信設計と手順は `docs/deploy.md`
- 本番のビルドは `BASE_PATH` 既定の `/` で行う（サブドメイン直下なのでサブパス指定は不要）。`BASE_PATH` によるサブパス対応は将来の移設用に残し、E2E でも両方を確かめ続ける

## 2. 技術スタック

- React 18 + TypeScript + Vite
- Tailwind CSS v4（`@tailwindcss/vite`。設定ファイルは置かず `src/index.css` の `@theme` で調整）
- vite-plugin-pwa（`registerType: 'autoUpdate'`、問題データも含めてプリキャッシュ）
- react-router-dom（データルーター `createBrowserRouter`。解答中に画面を離れるときの確認に `useBlocker` を使うため。`basename` は `import.meta.env.BASE_URL` から決める。SPA フォールバックは `deploy/Caddyfile`）
- 画面・コードでルート直下の絶対パス（`/favicon.svg` など）を直書きしない。`import.meta.env.BASE_URL` を前に付ける
- 検査スクリプトは `tsx` で実行（`scripts/`）

## 3. ディレクトリ

```
src/
  lib/types.ts               問題・分野・カテゴリの型
  lib/questions.ts           問題データの読み込み・出題の抽選
  lib/tutorials.ts           入門編の読み込み
  lib/history.ts             学習記録（localStorage）・エクスポート／インポート
  data/categories.ts         分野・カテゴリの定義（id は JSON のファイル名と一致）
  data/questions/<field>/<category>.json   問題データ
  data/tutorials/<field>/<category>.json   入門編（章ごとの考え方・例題・手順つきの解き方）
  pages/                     画面（ホーム／分野選択／出題／結果／模試／学習記録／入門編〈LearnPage.tsx〉）
  components/                共通部品（電卓・本文表示・解説の図〈Figure.tsx〉など）
  data/taxonomy/<field>/<category>.json    出題パターンの定義と各問の割り当て（npm run diversity で使う）
public/og-image.png          共有カード（OGP）の画像（1200×630）。ひな形は scripts/share/og-image.html
schema/question.schema.json  問題データの JSON Schema
schema/tutorial.schema.json  入門編の JSON Schema（図は question.schema.json の定義を使う）
scripts/validate.ts          npm run validate
scripts/verify-lib.ts        検算ヘルパー
scripts/verify-<category>.ts 非言語の検算（カテゴリごと）
scripts/tutorials/verify-<category>.ts 非言語の入門編の例題の検算（verify-lib.ts の verifyTutorial）
scripts/verify-all.ts        npm run verify
scripts/check-figures.ts     npm run check:figures（解説の図を実際の画面で調べる。先に build）
docs/research.md             出題形式の調査記録（URL）
docs/deploy.md               kajims.com 向けの配信設計・ローカル確認・本番に出す手順（VPS）・運用
docs/share/                  URL 配布キット（正式 URL・LINE 用 URL・紹介文・QR コード・A4 チラシ）
deploy/Caddyfile             コンテナ内 Caddy（キャッシュ規則・CSP・SPA フォールバック）。release ブランチに同梱される
deploy/edge-site.caddy       エッジ Caddy に足す kj17-spi.kajims.com のサイト設定（setup.sh が足す）
deploy/vps/                  本番の自動更新コンテナ（Dockerfile・compose.yml・bin/kj17-*・setup.sh）。VPS で setup.sh を実行して使う
scripts/release.sh           npm run release（前提の確認 → check・E2E → 本番ビルド → release ブランチへ push）
scripts/rehearse-vps.sh      npm run rehearse:vps（VPS の構成を docker で再現して、公開と自動更新を確かめる）
scripts/share/generate.ts    配布素材（og-image・QR コード・チラシ）を作り直して検査する（npx tsx scripts/share/generate.ts [og|qr|flyer]）
Dockerfile / compose*.yml    ビルド → Caddy 配信のコンテナ（ローカル確認用。compose.prod.yml は手動配信の予備）
e2e/                         Playwright の E2E テスト（オフライン動作を含む）
```

## 4. 問題データ（最重要）

### 4.1 著作権と出典
- 対策サイト・書籍は「出題形式・頻出パターン・難易度感」の参考にだけ使う
- 問題文・数値・選択肢を、そのまま、または一部改変して転載することは**禁止**。すべてオリジナルで作る
- 調査に使った URL は `docs/research.md` に記録する（問題文は書き写さない）
- 他プロジェクト（EGL など）の問題データも流用しない

### 4.2 型
```ts
export type Field = 'gengo' | 'higengo' | 'english' | 'kozo'
export interface Question {
  id: string              // "<接頭辞>-<category>-NNN"。接頭辞は gg / hg / en / kz
  field: Field
  category: string        // ファイル名と一致
  difficulty: 1 | 2 | 3
  passage?: string        // 組問・長文・表の共通本文
  groupId?: string        // 組問のグループ（同じ groupId は同じ passage）
  stem: string
  choices: string[]       // 2〜10個
  answer: number          // 0 始まり index
  explanation: string
  tips?: string
  figures?: Figure[]      // 解説の図（下の「図解」）
}
```
- 推論の「ア・イ・ウのどれが正しいか」形式など特殊な選択肢も `choices` で表現する（例：「アだけ」「アとイの両方」）
- 表は `passage` に Markdown の表（`| 見出し | ... |`）で書く。画面側で表として描画する
- 本文・解説の改行は `\n`。空行（`\n\n`）で段落を分ける
- **図解**：図が理解を助ける問題には `figures` を付ける（型は `src/lib/types.ts` の `Figure`、描画は `src/components/Figure.tsx`）。
  画像ファイルは使わず、数値とラベルだけを持たせて画面で描く（機内モードでも出る）。ベン図（`venn`：集合）・線分図（`bar`：割合・損益・速さ・仕事算・分割払いなど）・樹形図（`tree`：場合の数・確率）・
  数直線（`line`：推論の範囲・順位・差）・お金の流れ（`flow`：代金精算）・勝敗表（`league`：総当たり戦の星取表）・
  表（`table`：推論の場合分けの候補・対応表・席の並び・発言の真偽。条件に合わない行は `muted`〈取り消し線〉、答えの行は `accent`）。
  推論は場合分け・対応づけで解く問題には勝敗表か表を付ける。表の読み取り・割引・言語・英語・構造的把握には付けていない。
  文章だけで十分な問題（語句・英文・長文など）には付けない。図の数は解説の計算と一致させる（`npm run validate` がベン図の合計・数直線の範囲・樹形図の深さ・お金の流れの人・勝敗表の○×の向き・表の列数と幅を検査する）。
  図を足したら `npm run build` → `npm run check:figures`（図のある全問と、入門編の図のある章〈例題を全部解いて解き方の図も出す〉を 390px と 1440px の画面に出し、はみ出し・図の中の横スクロール・線分図の細い区切りでの3行以上の折り返しを調べる。
  引数に id やカテゴリを渡すとそれだけ）で確かめる。validate の幅の見積もりは目安で、樹形図などは実際の表示でしか分からない

### 4.3 品質基準
1. 全問に **正答・解説・（速解法があれば）時短テク** を付ける
2. 解説は解法手順を省略しない。非言語は式と計算過程を示す
3. 誤答選択肢は典型的なミス（単位の取り違え・条件の見落とし・割合の基準の取り違えなど）から作る
4. 各カテゴリ 20 問以上、難易度 1〜3 を混ぜる（目安：難1 が 3〜4 割、難2 が 4 割、難3 が 2〜3 割）
5. 非言語の数値問題は `scripts/verify-<category>.ts` で正答を**問題文の条件から計算し直して**検算する。
   選択肢のうち計算結果に一致するものがちょうど 1 つで、それが `answer` であることを確かめる。検算に通らない問題は修正する
6. 数値の選択肢は「1,200円」「3/8」「45%」のように、数値と単位をはっきり書く（分数は `a/b`）
7. **出題の種類を偏らせない**。カテゴリごとに出題パターン（例：推論なら順位・位置・内訳・発言の正誤・勝敗・整数…、
   形式の違い〈5択／ア・イの正誤の組合せ〉もパターンとして扱う）を `src/data/taxonomy/<field>/<category>.json` に定義し、
   全問をどれかに割り当てる。`npm run diversity` で次を検査し、通らないものは足さない
   - パターンは4種類以上・どのパターンも使う・1つのパターンが上限（25% と 1.6÷種類数 の大きい方）を超えない
   - 正答の位置が偏らない（1つの位置が35%以下）・難易度の比率（難1 25〜45%／難2 30〜50%／難3 15〜35%）
   - 似すぎた問題（文面の類似度 0.75 超、非言語は同じ数値の組み合わせで類似度 0.5 超）が無い
8. 問題を足すときは既存の問題と題材・数値・場面を変える（数値だけ変えた焼き直しは不可）
9. 二語の関係の選択肢（ア〜ウの対・（　）の語も）には、示された二語の語・それを含む語・その一部の語・同じ字の並び（漢字を含む2字以上）を持つ語を使わない（オーナーの指示。本番と同じく、選択肢はすべて別の語の組）。
   同じ語・同じ並びを2つの選択肢に出さない。同じ語の組（向きが逆も）を、ほかの問題・入門編の例題で使わない。
   見た目の形で正解がわからないようにする（組の中で2語が同じ字を持つ形や、示された二語と同じ書き方の型〈漢字だけ・ひらがな：漢字 など〉を、正解だけが持つ／正解だけが持たない、にしない）。
   どれも `npm run validate` が検査する。問題を足したら、正答を伏せて解き直す検査（正答と食い違わない・ほかに正解と言える選択肢が無い）も行う

### 4.4 カテゴリ
カテゴリ一覧は `src/data/categories.ts` が正。追加・変更したらここと `docs/research.md` も更新する。

### 4.5 入門編（チュートリアル）
- 章（カテゴリ）ごとに 1 ファイル（`src/data/tutorials/<field>/<category>.json`、型は `src/lib/types.ts` の `Tutorial`）。**全カテゴリに用意する**（無いと `npm run validate` が警告）
- 読者は「超初心者」（SPI も中学数学もほぼ忘れている人）。文は短く、むずかしい言葉は出てきたその場で言いかえ、身近な例から入って式・決まりにまとめる
- 構成：ひとことで言うと（lead）→〔考え方のタブ〕本番ではこう出る（about）→ 考え方 3〜5 個（lessons。やさしい順）→ よくあるまちがい → まとめ ／〔★1〜★3 の解き方のタブ〕★1〜★3 の問題（levels）。考え方の例題は章全体で 2〜4 問
- ★1〜★3 の問題（`levels`。オーナーの指示）：練習の難易度 1〜3 と同じ物差しで、その章の ★1・★2・★3 の例題を1問ずつ（id は `tut-<接頭辞>-<category>-l1`〜`l3`）。
  `about` にその段階の特徴（★1 に比べて何が増えるか）を具体的に書き、★2・★3 は最初の手順で「むずかしいところ」と「使う考え方（番号）」を言う。
  難しさは問題データの同じ難易度の問題に合わせる。作ったら正答を伏せて解き直す検査も行う。
  画面では章のページを「考え方」と「★1〜★3 の解き方」（`?tab=levels`）のタブに分ける。解き方のタブは考え方の伝授なので、
  選択肢は短いタイルを2つずつ並べて選べるようにし（正答は選ぶまで出さない）、手順つきの解き方は選ぶ前からすぐ下に出し、その難易度の5問練習へつなぐ
- 例題はオリジナルの類題（問題データ・対策サイト・書籍の題材や数値を使わない）。SPI と同じ形式で、手順（steps）は 1 手順 1 つのこと・計算を省略しない。point で誤答の 1 つがどのミスから出るかを説明する
- 非言語の例題は `scripts/tutorials/verify-<category>.ts` で条件から計算し直して検算する（`npm run verify` が実行する）。図は問題データと同じ型・同じ検査
- 例題は学習記録に残さない。章の最後から、その章の難易度 1 の問題 5 問の練習へつなぐ

## 5. 機能

- 今日のテスト（`/today`）：1日1セット（10／20／30問・分野を選べる）。本番と同じく言語 → 非言語の順。苦手な単元・まだ解いていない単元を多めに、
  前にまちがえた問題も10問に1問まで混ぜる。正誤で難しさを上下させる（下の適応型）。途中の状態は端末に保存し、同じ日のうちなら続きから解ける。
  本番と同じく、解いている間は正解・不正解・解説・難しさを出さない（選んで「解答して次へ」。オーナーの指示）。全問を解き終わってから、結果に答え合わせ（解答の振り返り・解説）を出す。
  終わると「復習すべき単元」（今日まちがえた単元と、前から正答率が低い単元。入門編・5問練習・解き直しへのリンク）と、続けた日数を出す（`src/lib/today.ts`）
- 適応型（`src/lib/adaptive.ts`）：正解すると次は1段難しく、不正解だと1段やさしく（難易度1〜3。選んだ範囲の中で）。はじめはその分野の最近の正答率から決める。
  組問はまとめて出す。今日のテスト・模試（既定オン）・練習（スイッチ）で使い、結果に「難しさの移り変わり」を出す
- 練習モード：分野・カテゴリ・難易度・出題数を選んで出題。1 問ごとに即時採点して解説を表示。電卓のオン／オフ切替（テストセンターは電卓不可、WEB テスティングは可）。
  「正誤で難しさを上下する」「まだ解いていない問題から出す」で出す範囲・順を絞れる
- 模試モード：テストセンター形式。1 問ごとに制限時間があり、時間切れで自動的に次の問題へ。終了後に正答率・カテゴリ別成績・所要時間を表示
- 学習記録：解答履歴（問題 ID・正誤・解答時間・日時）を localStorage に保存。カテゴリ別正答率、間違えた問題だけの復習、JSON でエクスポート／インポート
- 入門編：章ごとの考え方を、例題（類題）を解きながら読む超初心者向けのページ（`/learn`）。ホーム・分野選択・結果（正答率 6 割未満のカテゴリ）から入れる

## 6. 作業ルール

- 機能単位で細かくコミットする。メッセージは英語の Conventional Commits（type は `feat` `fix` `docs` `chore` `refactor` `test` など標準のものだけ。問題データは `feat(data): ...`）
  - 例：`feat(practice): add instant grading`、`feat(data): add higengo sonneki questions`、`chore: configure pwa`
- 各 Phase の終わりに次をすべて実行し、通ってからコミット・push する
  - `npm run validate` / `npm run verify` / `npm run diversity` / `npm run build`（まとめて `npm run check`）
  - 画面・配信まわりを変えたら `npm run test:e2e`（ローカルで本番と同じ Caddy 規則・オフラインを確認）
- 変更が check（＋E2E）に通って main に push したら、`npm run release` で本番に出す（約 5 分で VPS に反映。`release` ブランチは手で触らない）
- `deploy/vps/`（VPS のコンテナ・更新スクリプト・setup.sh）・`deploy/Caddyfile`・`scripts/release.sh` を変えたら `npm run rehearse:vps` で確かめる。
  `deploy/vps/` の変更は自動では反映されないので、オーナーに VPS で `git pull` → `./deploy/vps/setup.sh` の再実行を頼む
- 共有カード（`vite.config.ts` の `shareMetaTags`・`scripts/share/og-image.html`）・QR コード・チラシ（`docs/share/flyer.html`）を変えたら
  `npx tsx scripts/share/generate.ts` で作り直し（IPAPGothic だけで描けていること・QR の読み取り一致・PDF のフォントを検査する）、生成物もコミットする
- 共有カード・チラシ・紹介文に問題数を書くときは「2,000問以上」まで（ちょうどの数は書かない）
- サブパスで公開するときは `BASE_PATH` と一緒に `SITE_URL`（公開 URL）も渡す。渡さないと og:url・og:image・canonical は出ない
- 報告には作成した問題数をカテゴリ別に載せる（`npm run validate` の集計表を使う）
- 日本語の文章では日本語の字形・用字を使う（中国語の簡体字・繁体字を混ぜない）。`index.html` は `lang="ja"`、フォントは日本語フォントを優先する

## 7. 実装フェーズ

- Phase 1：プロジェクト作成、PWA 設定、CLAUDE.md、GitHub 連携、画面骨格（ホーム／分野選択／出題／結果）
- Phase 2：Web 調査 → 非言語の問題データ作成 → 検算 → 練習モード
- Phase 3：言語・英語・構造的把握の問題データ作成、模試モード、学習記録
