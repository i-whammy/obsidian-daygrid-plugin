# Daygrid（Obsidianプラグイン）

作業の内容に合わせて、先に読むこと。

- コードや見た目を変える: `docs/design.md`（要件、設計判断、構成、未決事項）
- 版を上げる、公開する: `.claude/skills/release/SKILL.md`（`release` スキル）
- コミュニティの登録や審査を扱う: `docs/community-review.md`

## コマンド

- `pnpm install` のあと、`pnpm run lint` / `pnpm test` / `pnpm run build`
- `pnpm run test:e2e`: 実際のObsidianを自動でダウンロードして動かす。画面のない環境では `xvfb-run -a` を付ける
- 版を絞るとき: `OBSIDIAN_VERSIONS=latest/latest pnpm run test:e2e`

## 公開の決まり（必ず守る）

**版を上げたコードを `main` に入れると、テストのあと、確認なしで利用者に公開される。**

- 版を上げる変更は、ブランチにpushしてCIを通す。次に `test/output/` の画面画像をユーザーに見せ、OKの返事をもらってから `main` に入れる
- OKをもらったあとに、版に入る内容（コード、見た目、CHANGELOG）を変えたら、もう一度OKをもらう
- 版を上げる前に `release` スキルを読み、その手順に従う

## 決まりごと

- `src/` は handler → usecase → domain、usecase → driver の4層。importの決まりは `pnpm run lint` が検査する。詳しくは `docs/design.md` の「構成」
- `obsidian` をimportしてよいのは handler、driver、`main.ts` だけ
- usecaseに補助関数が欲しくなったら、まずdomainに置けないかを考える
- 単体テストはVitestで、domainとusecaseのexportされた関数だけを対象にする。handlerとdriverはE2Eで確かめる
- 日付は `YYYY-MM-DD` の文字列で扱う（時差で日がずれないようにするため）
- Dataviewなど他のプラグインに依存しない。ノートへの書き込みもしない
- 画面の文言は `src/handler/messages.ts` に日本語と英語の両方を書く
- `minAppVersion` を変えたら `test:e2e` の earliest も自動で変わる
- `package.json` の `build` は本番ビルド専用にする（公式の自動審査が実行するため）
- `tsconfig.json` の `esModuleInterop` は外さない。コミュニティの審査がこの設定で型を調べるため。`moment()` は呼べない型になるので、`moment.utc()` などの関数を使う
- GitHub Actionsの `uses` は、タグではなくcommit hash（40桁）で指定し、後ろに `# v6.1.0` のように版を書く。タグは後から別のコードに付け替えられるため
