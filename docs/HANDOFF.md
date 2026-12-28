# 引き継ぎ資料: Daygrid（旧名 Habit Stamps）

2026年12月28日時点。どの環境（Claudeのプロジェクト、Claude Code、手元のエディタ）でも、このフォルダだけで続きを始められるように書いています。

## 目的と要件

ユーザー（i-whammy）の依頼:

- 習慣化したいTodoが実際に実施されたかを可視化する
- Daily notes上で入力した記録を、特定のページでヒートマップのように確認できる
- 極力MarkdownとYAMLの標準機能を使い、Dataviewに依存する箇所（集計、表示など）は最小限にする
- 表示は「条件を満たしたか否か」の2値でよい
- 既製品は使わず新しく作る。最小限のプロジェクト、テスト基盤、公開の順に進める（2026-12-27に決定）
- 開発は最終的にClaude projectへ移す

## 現状

- 名前の変更: ユーザーの依頼（2026-12-28）で、名前を **Daygrid**、IDとコードブロック名を `daygrid` に変えた（0.3.0）。ブランチ `rename-to-daygrid` にあり、`main` には入れていない。先に「Daygridとして出す前に決めること」を読むこと
- 公開中: **Habit Stamps 0.2.1**（ID `habit-stamps`）。コミュニティの審査は通過し、Obsidianから入れられる（`https://community.obsidian.md/plugins/habit-stamps`）
- 動くもの: 月の一覧、1年の表示、条件付きの判定、ノートの変更の自動反映、日を押すとノートを開く、設定画面、日英の文言
- テスト: 単体116件（Vitest）。E2E 12件を、Obsidian 1.16.2、1.6.7（最低対応版）、1.16.2のモバイル擬似表示で実行し、すべて通過
- **未検証:** 実機のスマートフォン、WindowsとmacOS、数千件のノートがある保管庫での速さ
- リポジトリ: `i-whammy/obsidian-habit-heatmap-plugin`（公開）。ユーザーは `obsidian-daygrid-plugin` にしたいと希望しているが、まだ変えていない（「Daygridとして出す前に決めること」と「公開でつまずいた点」を参照）
- 審査に残る指摘: 保管庫の全ファイルの一覧を読む、という1件。Daily notesを探すのに必要で、直す対象ではない

## 使い方の要点

Daily note:

```markdown
---
歩数: 8200
起床: 06:40
---
- [x] 読書
- [ ] ストレッチ
```

見たいページ:

````markdown
```daygrid
view: month
habits:
  - 読書
  - ストレッチ
  - name: 8,000歩
    property: 歩数
    min: 8000
  - name: 7時までに起きる
    property: 起床
    max: 07:00
```
````

全項目は `README.md` にあります。

## 設計判断と理由

| 判断 | 理由 |
| --- | --- |
| 本文のチェックボックスとYAMLプロパティの両方を読む | はい・いいえの習慣はTodoとして書くのが自然で、歩数や時刻はプロパティが合う。どちらも標準機能 |
| 両方に記録があれば、どちらかが実施なら実施とする | 優先順位を覚えずに済む |
| Dataviewは使わない | Obsidianの公開API（metadataCache）だけで読めるため |
| 習慣の定義は設定画面ではなくコードブロックのYAMLに書く | ノートを見れば定義が分かり、プラグインを外しても残る。ページごとに変えられる |
| 条件は `min` / `max` / `is` で書く | `>= 8000` はYAMLの特殊記号と衝突し、引用符が必要になる |
| 時刻は分に直して比べる | 「7時までに起きる」を `max: 07:00` で書けるようにするため |
| 「未実施」と「記録なし」は同じ色で、ツールチップでだけ区別する | 要件が2値のため |
| 今日が未実施でも連続日数は切らない | 一日の途中で0に見えるのを避けるため |
| プラグインはノートに書き込まない | 最小限にするため。データを壊す心配もない |
| 保存場所は `daily-notes.json` を読む | 非公開APIを使わずに、コアプラグインの設定に従える |
| コードブロックにし、Basesのビューにしない | Basesは本文のチェックボックスを読めないと理解している（公式の資料での確認はしていない） |
| srcを4層に分け、層の決まりをESLintで検査する | ユーザーの指定。検査は、続きを別の環境で進めても崩れないようにするため |
| E2EはWebdriverIO（wdio-obsidian-service） | Obsidianの入手、起動、保管庫の準備を任せられる。**仮の選択**で、Playwrightにするかはユーザーが未決定 |
| 名前は `Habit Stamps`、IDとコードブロック名は `habit-stamps` | ユーザーが2026-12-27に決定。最初の `habit-heatmap` は別の作者のプラグインが使用中で、ブロック名も同じだった。IDは登録後に変えられない |
| 名前を `Daygrid`、IDとコードブロック名を `daygrid` に変える | ユーザーが2026-12-28に決定。新しいプラグインとして申請する予定。CSSのクラス名と変数名もそろえた |
| ライセンス0BSD、作者名i-whammy、リリースは下書きで作る | 既存のプラグインJournal Createrに合わせた |
| 新しい版が `main` に入ると下書きまで自動、公開は手動 | ユーザーが2026-12-27に決定。公開するとすぐ審査と配布に進むため、最後に人が確かめる |

## 近い既製品（2026-12-27に各説明ページで確認、動作は未確認）

- **Dashy**（`dashsidian`）: YAMLのみなら要件をほぼ満たす。本文のチェックボックスを読むという記載はない
- **Streakwise**: 本文も読める。無料版は1ブロック1習慣。最低量の条件は有料版で、日本では販売対象外
- **Heatmap Tracker**: コードブロックはDataviewが必要。BasesのビューならDataviewは不要

## Daygridとして出す前に決めること

IDは登録後に変えられないため、`daygrid` は公開中の `habit-stamps` とは別のプラグインになる。

- **置き場所:** 新しいリポジトリ `obsidian-daygrid-plugin` を作るのがよい。フォーラムの報告（topic 114435、2026年5月）では、登録済みのリポジトリのIDを変えると審査が「IDの不一致」で失敗し、登録をアーカイブしても、同じリポジトリからの再申請は「An entry already exists for this repository」で拒否された。運営が登録を削除して解決している。今のリポジトリの改名でこれを避けられるかは分からない
- **Habit Stampsの扱い:** 残すか、アーカイブするか。アーカイブすると一覧から外れ、新しく入れられなくなる
- **このリポジトリの `main` に入れない:** 上の報告のとおり、公開中の `habit-stamps` の審査が失敗する見込みがある。0.3.0の下書きリリースも自動でできる
- **IDの空き:** 2026-12-28に `https://community.obsidian.md/plugins/daygrid` は404だった。審査中や予約済みのIDは、申請するまで分からない

## 未決事項

どれもユーザーの判断待ちで、急ぐものはありません。

1. 実機のスマートフォンで試し、見え方と操作を確かめる
2. E2Eの道具: WebdriverIOのままでよいか
3. 平日だけなど、曜日を限った習慣を扱うか
4. ヒートマップを押して記録できるようにするか（今はノートを開くだけ）

## 構成

ユーザーの指定（2026-12-27）による4層です。Obsidianに依存する箇所を減らし、`domain` と `usecase` をVitestだけでテストできるようにしています。

```
src/main.ts    入口。driverを作り、handlerに渡す
src/handler/   Obsidianからの操作（ブロックの描画、クリック、コマンド、設定画面）を受け、usecaseを呼ぶ。画面への描画と文言もここ
src/usecase/   処理の流れ。外から呼ぶ関数をexportし、driverは引数で受け取る
src/domain/    型とドメインロジック。Obsidianにも他の層にも依存しない
src/driver/    Obsidianへの操作（ノートの読み取り、日付の解釈、設定の保存など）を抽象化した型と、その実装
test/unit/     Vitest。domainとusecaseのexportされた関数だけを対象にする
test/e2e/      実際のObsidianでのテスト。handlerとdriverはここで確かめる
test/make-demo-vault.mjs  見本の保管庫を作る（E2Eでも使う）
```

依存の向きは `handler → usecase → domain` と `usecase → driver` です。

| 層 | importできないもの（ESLintで検査） |
| --- | --- |
| domain | `obsidian`、usecase、handler、driver |
| usecase | `obsidian`、handler |
| driver | usecase、handler |
| handler | driver |

- usecaseに補助関数が欲しくなったら、まずdomainに置けないかを考える
- usecaseはdriverの型だけをimportし、実物は引数で受け取る。テストでは `test/unit/usecase/fake-drivers.ts` のメモリ上の保管庫を渡す
- 画面への描画はdriverではなくhandlerに置いた。usecaseが描く内容をすべてデータで返し、handlerはそれを画面に置くだけにするため

## ビルドとテスト

Node.js 22で確認しました。

```bash
npm install
npm run lint && npm test && npm run build
xvfb-run -a npm run test:e2e   # 画面のある環境では xvfb-run は不要
```

- E2Eは初回にObsidian本体を `.obsidian-cache/` へダウンロードします。このフォルダはコミットしないでください
- 画面画像は `test/output/` にできます
- wdio-obsidian-service 3.5.0の `resetVault()` は、変更された日本語のノートを文字化けさせて戻します。テストでは使わず、変えたファイルを書き戻しています

## Claude projectへの移し方

1. Claude projectに、このリポジトリを読ませる。GitHubとつなげないときは `CLAUDE.md`、`README.md`、`docs/HANDOFF.md` と `src/`、`test/` を入れる
2. プロジェクトの指示に、次の文を入れる

```text
Obsidianプラグイン「Daygrid」（旧名 Habit Stamps）の開発を続けるプロジェクトです。
作業の前に CLAUDE.md と docs/HANDOFF.md を読み、決まりごとと設計判断に従ってください。
変更したら npm run lint、npm test、npm run test:e2e を通してください。
版を上げて main に送ると下書きリリースができます。公開は私が行います。
プラグインのIDとコードブロック名は変えないでください。
```

コードを動かしてテストまで行うなら、リポジトリをClaude Codeで開くのが確実です。

## 公開でつまずいた点

| 起きたこと | 原因と対応 |
| --- | --- |
| 最初のID `habit-heatmap` で申請できなかった | 別の作者が使用中だった。GitHubの一覧だけを見て、空いていると誤って判断していた。調べ方は次の節 |
| 審査が「could not be completed」で止まった | リポジトリを `obsidian-habit-stamps-plugin` に改名していた間だけ起き、元の名前に戻すと通った。登録が申請時の名前のままだったのが原因と見ている（運営には確認していない）。フォーラムには、今は新しいリリースの確認時に登録側のURLも更新されるという報告がある |
| 審査で型の警告が出た | 審査は `esModuleInterop` を有効にして型を調べるため、`moment()` が警告になる。同じ設定をこちらの `tsconfig.json` にも入れ、Lintで先に見つかるようにした |
| 公開したリリースにファイルが付いていなかった | 下書きを編集せず、新しいリリースを作っていた。手動の実行で足せる |

公開後に変えられるもの: 表示名は `manifest.json` の `name` を変えて新しい版を出せば変わる。IDは変えられない。コードブロック名を変えると、使っている人のノートが動かなくなる。

## IDの空きの調べ方

`https://community.obsidian.md/plugins/<ID>` を開き、404なら公開中の登録はありません。obsidian-releasesの `community-plugins.json` とコミュニティの検索には載らない登録があり、`habit-heatmap` もその1つでした。審査中や予約済みのIDは、申請するまで分かりません。

## 公開の手順

1. `CHANGELOG.md` に新しい版の節を書き、`npm version patch --no-git-tag-version` で版を上げて `main` にpushする
2. テストのあと、下書きのリリースが自動でできる（ワークフロー **Release Obsidian plugin**）。説明文には `CHANGELOG.md` のその版の節が入る（節がないと失敗する）
3. **できた下書きを編集して**公開する（新しいリリースを別に作らない）。タグ（`v` は付けない）はこのとき付く。公開はユーザー本人が行う
4. コミュニティの審査は、版を上げたリリースを公開すると自動で動く。0.2.1では公開から4分以内に始まり、10分ほどで通過した

自動で下書きを作るのは、`manifest.json` の版のリリースがまだないときだけです。

| 状態 | `main` へのpush | 手動の実行、タグのpush |
| --- | --- | --- |
| その版のリリースがない | 下書きを作る | 下書きを作る |
| 同じ版の下書きがある | 何もしない | 何もしない |
| 公開済みで、ファイルがそろっている | 何もしない | 何もしない |
| 公開済みで、ファイルが足りない | 何もしない | 足りないファイルを足す（コードがタグと同じ場合だけ） |

- 下書きができたあとにコードを直しても、下書きの中身は変わらない。版を上げるか、下書きを削除してからpushする
- 判定は `.github/release-needed.sh`。予備の手動実行は **Actions → Release Obsidian plugin → Run workflow**
- 審査が途中で止まったら、コミュニティの管理画面の **Review branch** で試しの審査ができる。公式の説明にある **Request review** は、2026-12-27の時点で画面になかった
- Claudeのクラウド環境からは、タグのpushもリリースの編集もできない（HTTP 403）
