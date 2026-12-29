# Daygrid（Obsidianプラグイン）

作業の内容に合わせて、先に読むこと。

- コード、見た目、テスト、設定ファイル、GitHub Actionsを変える: `docs/design.md`（要件、設計判断、構成、開発の決まり、未決事項）。決まりは必ず守る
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
