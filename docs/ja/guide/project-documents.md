# プロジェクト文書

ダッシュボードから設定画面への遷移をたどり、レビューに必要なファイルがそろっているか確認します。[プロジェクトの作例](../../../examples/project/account-project.html)で、ファイルと出力例を読めます。

プロジェクト索引（`.vspec.project.md`）は、まとめて確認する画面や共通枠を指定するファイルです。手元で試すときは、先に[作例一式](#コピーできる例)を用意してください。空のフォルダーに `account-project.vspec.project.md` だけを置くと、画面2件と共通枠1件の参照先が見つかりません。

| 確認したいこと | 使う機能 | 見る場所 |
| --- | --- | --- |
| ダッシュボードから設定に進めるか | プロジェクト索引を `MarkVSpec: Open Preview` で開く | 遷移図の矢印と遷移表の **A1 Open settings** |
| レビュー対象の画面、テンプレート、参照する部分画面がそろっているか | 索引を指定して `export document-list` を実行 | `document-list.md` のファイル一覧 |
| 画面間の遷移や参照の問題をまとめて調べたい | `export project-summary` を実行 | `project-summary.md` の **Transitions** と **Diagnostics** |

[出力例](#文書一覧を出力する)では、同じ範囲を比べるために両コマンドに索引を渡します。`export project-summary` にディレクトリを渡すと、その中のファイルを自動で集めるため、索引にない画面も調べられます。

## コピーできる例

単一画面用のブラウザエディターでは複数のファイルを参照できません。手元で試すときはリポジトリの [`examples/07-project-documents`](https://github.com/wamukat/markvspec/tree/main/examples/07-project-documents) をフォルダーごと用意し、次の構成を保ちます。

- `account-project.vspec.project.md` の冒頭で、共通枠は `templates`、対象の画面は `screens` に列挙します。それぞれ `id` と索引からの相対パス `path` を指定します。
- `screens/` に `account-dashboard.vspec.md` と `account-settings.vspec.md` を置きます。
- `templates/account-shell.vspec.md` は共通の枠組みです。
- `partials/account-summary.partial.vspec.md` は `references.partials` から参照される部分画面です。

索引の `SCR-ACCOUNT-DASHBOARD` と画面ファイルの `template.id` が同じ共通枠 `TPL-ACCOUNT-SHELL` を指すか確認します。枠が違う場合は、まず画面ファイルの `template.src` をたどります。[索引の記入例と優先順](../reference/file-format.md#プロジェクトファイル)も参照してください。

## プロジェクトをプレビューする

VS Code に MarkVSpec 拡張を入れ、`account-project.vspec.project.md` を開いて `MarkVSpec: Open Preview` を実行します。

1. タイトルと注記を読み、画面一覧に2件、テンプレート一覧に1件あることを確認します。
2. 遷移図で **Account Dashboard** から **Account Settings** への矢印をたどります。
3. 遷移表で **A1 Open settings** を探し、診断欄に参照先のエラーがないか確認します。

英語のプロジェクト作例では、上の矢印が設定画面へ向かいます。遷移表の先頭行の **Target** は `SCR-ACCOUNT-SETTINGS` です。個別の画面の配置を確認するときは、その画面の `.vspec.md` を開きます。

![A1 Open settings は Account Dashboard から Account Settings へ向かう](../../assets/walkthrough/account-flow.png)

![遷移表の先頭行は A1 Open settings の selected で設定画面に移動する](../../assets/walkthrough/account-actions.png)

遷移を共有するには索引から VS Code の `MarkVSpec: Export Static HTML` を実行します。画面本文も一緒に渡すには `MarkVSpec: Export PDF` を選びます。[出力別の収録範囲](../reference/file-format.md#project-outputs)で CLI との違いを確認できます。

## 文書一覧を出力する

Node.js 22 以上と npm を用意します。作例の `account-project.vspec.project.md` があるフォルダーでターミナルを開き、次のコマンドを実行します。

```bash
npx @markvspec/cli@latest export document-list account-project.vspec.project.md --out markvspec-docs
npx @markvspec/cli@latest export project-summary account-project.vspec.project.md --out markvspec-docs
```

`markvspec-docs` にできた2つのファイルを使い分けます。

- **レビュー範囲を確かめる**ときは `document-list.md` を開きます。画面2件とテンプレート1件に加えて、参照先の部分画面 `PRT-ACCOUNT-SUMMARY` も載ります。
- **遷移を調べる**ときは `project-summary.md` を開きます。`Transitions` の `A-OpenSettings` 行で、`idle` の `selected` が設定画面につながります。問題があれば `Diagnostics` を開きます。

### 遷移の診断から修正する行を探す

`File` にファイル名があれば、そのファイルの `Line` に示された行を開きます。`File` が `-` のときは、次のように遷移元から探せます。

1. コピーした `screens/account-dashboard.vspec.md` の `A-OpenSettings` で `navigate: SCR-ACCOUNT-SETTINGS` を `navigate: SCR-MISSING` に変え、索引から `project-summary` を再出力します。
2. コマンドは失敗しますが、出力された `project-summary.md` の **Diagnostics** に遷移元の `SCR-ACCOUNT-DASHBOARD` と操作 `A-OpenSettings` が出ます。
3. **Screens** で遷移元の ID を探します。`File` にある `screens/account-dashboard.vspec.md` を開き、診断の `Line` と操作 ID で `navigate` の行を確認します。
4. 遷移先を `SCR-ACCOUNT-SETTINGS` に戻し、同じコマンドで診断が消えたことを確認します。

## URL で指定した遷移先を確認する

例の `A-OpenSettings` は `navigate: SCR-ACCOUNT-SETTINGS` で画面を指定しています。
仮に `navigate: /account/settings?tab=profile#name` と書いても、プロジェクト内で
`route: /account/settings` に一致する画面が1つなら、遷移図では同じ画面につながります。
[CLI](../reference/cli.md) の `export project-summary` では遷移表の `Target` に画面 ID、
`Navigate` に元の指定が残ります。
候補が複数ある場合は[遷移先の照合規則](../reference/actions.md#navigation)を確認します。

照合するのは単一の `/` で始まるパスです。両側のクエリとフラグメントを除き、
大文字・小文字や末尾の `/` まで一致する必要があります。`/members/42` から
`/members/:memberId` を推測しません。完全な URL、`//` で始まる URL、一致しないパスは
外部扱いです。候補が複数ある場合も外部扱いとなり、警告に候補 ID が出ます。
意図した画面が分かっている場合は、その `SCR-*` を指定します。

## 関連ページ

- [プレビュー](../start/preview.md)
- [CLI](../reference/cli.md)
- [ファイル形式](../reference/file-format.md)
