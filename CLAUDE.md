# Habit Stamps（Obsidianプラグイン）

要件、設計判断、未決事項は `docs/HANDOFF.md` にある。作業の前に読むこと。

## コマンド

- `npm install` のあと、`npm run lint` / `npm test` / `npm run build`
- `npm run test:e2e`: 実際のObsidianを自動でダウンロードして動かす。画面のない環境では `xvfb-run -a` を付ける
- 版を絞るとき: `OBSIDIAN_VERSIONS=latest/latest npm run test:e2e`

## 決まりごと

- `src/` は handler → usecase → domain、usecase → driver の4層。importの決まりは `npm run lint` が検査する。詳しくは `docs/HANDOFF.md` の「構成」
- `obsidian` をimportしてよいのは handler、driver、`main.ts` だけ
- usecaseに補助関数が欲しくなったら、まずdomainに置けないかを考える
- 単体テストはVitestで、domainとusecaseのexportされた関数だけを対象にする。handlerとdriverはE2Eで確かめる
- 日付は `YYYY-MM-DD` の文字列で扱う（時差で日がずれないようにするため）
- Dataviewなど他のプラグインに依存しない。ノートへの書き込みもしない
- 画面の文言は `src/handler/messages.ts` に日本語と英語の両方を書く
- `minAppVersion` を変えたら `test:e2e` の earliest も自動で変わる
- `package.json` の `build` は本番ビルド専用にする（公式の自動審査が実行するため）
- `tsconfig.json` の `esModuleInterop` は外さない。コミュニティの審査がこの設定で型を調べるため。`moment()` は呼べない型になるので、`moment.utc()` などの関数を使う
