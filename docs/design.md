# 設計

Daygrid（旧名 Habit Stamps）の要件、設計判断、構成、開発の決まり、未決事項。使い方は `README.md`、公開の手順は `.claude/skills/release/SKILL.md`、コミュニティの審査は `docs/community-review.md` にあります。

## 目的と要件

ユーザー（i-whammy）の依頼:

- 習慣化したいTodoが実際に実施されたかを可視化する
- Daily notes上で入力した記録を、特定のページでヒートマップのように確認できる
- 極力MarkdownとYAMLの標準機能を使い、Dataviewに依存する箇所（集計、表示など）は最小限にする
- 表示は「条件を満たしたか否か」の2値でよい
- 既製品は使わず新しく作る。最小限のプロジェクト、テスト基盤、公開の順に進める（2026-12-27に決定）

## 設計判断と理由

| 判断 | 理由 |
| --- | --- |
| 本文のチェックボックスとYAMLプロパティの両方を読む | はい・いいえの習慣はTodoとして書くのが自然で、歩数や時刻はプロパティが合う。どちらも標準機能 |
| 両方に記録があれば、どちらかが実施なら実施とする | 優先順位を覚えずに済む |
| Dataviewなど他のプラグインに依存しない | Obsidianの公開API（metadataCache）だけで読めるため |
| 習慣の定義は設定画面ではなくコードブロックのYAMLに書く | ノートを見れば定義が分かり、プラグインを外しても残る。ページごとに変えられる |
| 条件は `min` / `max` / `is` で書く | `>= 8000` はYAMLの特殊記号と衝突し、引用符が必要になる |
| 時刻は分に直して比べる | 「7時までに起きる」を `max: 07:00` で書けるようにするため |
| 「未実施」と「記録なし」は同じ色で、ツールチップでだけ区別する | 要件が2値のため |
| プラグインはノートに書き込まない | 最小限にするため。データを壊す心配もない |
| 保存場所は `daily-notes.json` を読む | 非公開APIを使わずに、コアプラグインの設定に従える |
| コードブロックにし、Basesのビューにしない | Basesは本文のチェックボックスを読めないと理解している（公式の資料での確認はしていない） |
| srcを4層に分け、層の決まりをESLintで検査する | ユーザーの指定。検査は、続きを別の環境で進めても崩れないようにするため |
| E2EはWebdriverIO（wdio-obsidian-service） | Obsidianの入手、起動、保管庫の準備を任せられる。**仮の選択**で、Playwrightにするかはユーザーが未決定 |
| 名前を `Daygrid`、IDとコードブロック名を `daygrid` に変える | ユーザーが2026-12-28に決定（0.3.0から）。旧名は `Habit Stamps`（`habit-stamps`）。IDは登録後に変えられないので、新しいプラグインとして申請した。CSSのクラス名と変数名もそろえた |
| 文字は大きさを指定せずノートの本文に合わせ、マスは `em` で書く（年は1em、月は1.25em）。入りきらない日は横スクロール | ユーザーが実機のPCで小さく感じたため（2026-12-28、0.3.1）。Obsidianの文字サイズの設定にも追従する |
| 横スクロールの位置は、`ResizeObserver` とObsidianの `onNodeInserted` の両方で、ブロックが画面に置かれるたびに合わせ直す | Obsidianはブロックを画面に置く前に描き、遠くにある間は外すことがある。外れている間は位置を計算できず、位置も失われる。`ResizeObserver` だけでは、画面が描き直される前に外れて戻ったことに気づけない（0.3.2の不具合） |
| 読む人がスクロールした位置は、`scroll` イベントの直後ではなく `requestAnimationFrame` で記録する | 戻った直後のブロックは先頭（一番古い日）にあり、その位置を「読む人が動かした位置」と誤って記録しないため |
| 実施した日数と連続日数は数えず、表示もしない | ユーザーが不要と判断（2026-12-28。日数は0.3.1、連続日数は0.3.2で削除） |
| ライセンス0BSD、作者名i-whammy | 既存のプラグインJournal Createrに合わせた |
| 新しい版が `main` に入ると、テストのあと公開まで自動で進む。確認は `main` に入れる前に、画面画像を見たユーザーのOKで行う | ユーザーが2026-12-28に決定（それまでは下書きまで自動、公開は手動）。公開ボタンを押す手間をなくし、人の確認は残すため |
| パッケージ管理はpnpm。版は `package.json` の `packageManager` に固定する | ユーザーの依頼（2026-12-29）でnpmから移した。依存の版は移行の前後で同じで、`main.js` も1バイトも変わらない |

## 構成

ユーザーの指定（2026-12-27）による4層です。Obsidianに依存する箇所を減らし、`domain` と `usecase` をVitestだけでテストできるようにしています。

```
src/main.ts    入口。driverを作り、handlerに渡す
src/handler/   Obsidianからの操作（ブロックの描画、クリック、コマンド、設定画面）を受け、usecaseを呼ぶ。画面への描画と文言もここ
src/usecase/   処理の流れ。外から呼ぶ関数をexportし、driverは引数で受け取る
src/usecase/port/  usecaseが外に求める操作（ノートの読み取り、日付の解釈、設定の保存など）を抽象化した型。driverがこれを実装する
src/domain/    型とドメインロジック。Obsidianにも他の層にも依存しない
src/driver/    usecase/portの型の、Obsidianを使った実装。`create…` 関数で作る
test/unit/     Vitest。domainとusecaseのexportされた関数だけを対象にする
test/e2e/      実際のObsidianでのテスト。handlerとdriverはここで確かめる
test/make-demo-vault.mjs  見本の保管庫を作る（E2Eでも使う）
```

依存の向きは `handler → usecase → domain` と `driver → usecase/port → domain` です。usecaseは外側の層（handler、driver）を知りません。`obsidian` をimportしてよいのは handler、driver、`main.ts` だけです。

| 層 | 同じ層のほかにimportしてよいもの（`pnpm run lint` で検査） |
| --- | --- |
| domain | なし |
| usecase（portを含む） | domain |
| driver | domain、usecase/port、`obsidian` |
| handler | domain、usecase、`main.ts`、`obsidian` |

表にないものは、外部のパッケージも含めてすべて禁止です。増やすときは `eslint.config.mts` の `layer(...)` の許可リストとこの表の両方に足します。

- usecaseに補助関数が欲しくなったら、まずdomainに置けないかを考える
- usecaseがimportしてよい層はdomainだけ。driverは `src/usecase/port/` の型で表し、実物は引数で受け取る（ユーザーの指定、2026-12-31）。テストでは `test/unit/usecase/fake-drivers.ts` のメモリ上の保管庫を渡す
- 画面への描画はdriverではなくhandlerに置いた。usecaseが描く内容をすべてデータで返し、handlerはそれを画面に置くだけにするため

## 開発の決まり

- 単体テストはVitestで、domainとusecaseのexportされた関数だけを対象にする。handlerとdriverはE2Eで確かめる
- 日付は `YYYY-MM-DD` の文字列で扱う（時差で日がずれないようにするため）
- 画面の文言は `src/handler/messages.ts` に日本語と英語の両方を書く
- Lintは `strictTypeChecked` と `switch-exhaustiveness-check` を、ルールを緩めるオプションなしで使う（ユーザーの指定、2026-12-31）。`@typescript-eslint/no-misused-promises` だけは、Obsidianの `then()` を誤検出しない `obsidianmd/no-misused-promises` が代わりをするためオフ
- `package.json` の `build` は本番ビルド専用にする（公式の自動審査が実行するため）
- `tsconfig.json` の `esModuleInterop` は外さない。コミュニティの審査がこの設定で型を調べるため。`moment()` は呼べない型になるので、`moment.utc()` などの関数を使う
- GitHub Actionsの `uses` は、タグではなくcommit hash（40桁）で指定し、後ろに `# v6.1.0` のように版を書く。タグは後から別のコードに付け替えられるため

## ビルドとテストの注意

コマンドは `CLAUDE.md` にあります。

- 依存を足してインストールスクリプトの確認で止まったら、`pnpm-workspace.yaml` の `allowBuilds` に `true` か `false` で書く
- `.npmrc` は `pnpm version` がタグに `v` を付けないようにするためのもの。`pnpm-workspace.yaml` の `tagVersionPrefix` では効かなかった（pnpm 12.31.0）
- E2Eは初回にObsidian本体を `.obsidian-cache/` へダウンロードします。このフォルダはコミットしないでください
- `minAppVersion` を変えたら `test:e2e` の earliest も自動で変わる
- 画面画像は `test/output/` にできます
- wdio-obsidian-service 3.5.0の `resetVault()` は、変更された日本語のノートを文字化けさせて戻します。テストでは使わず、変えたファイルを書き戻しています

## 未決事項

どれもユーザーの判断待ちで、急ぐものはありません。

1. 実機のスマートフォンで試し、見え方と操作を確かめる
2. E2Eの道具: WebdriverIOのままでよいか
3. 平日だけなど、曜日を限った習慣を扱うか
4. ヒートマップを押して記録できるようにするか（今はノートを開くだけ）
5. 公開中のHabit Stampsを残すか、アーカイブするか。アーカイブすると一覧から外れ、新しく入れられなくなる

**未検証:** 実機のスマートフォン、WindowsとmacOS、数千件のノートがある保管庫での速さ
