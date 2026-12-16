# プロジェクト文書

複数画面をまとめてレビューしたい場合は project document を使います。project document は
レビュー範囲の screen と template を明示的に列挙する `.vspec.project.md` です。

project document は、次の3つの用途 で使います。

- Project preview: `.vspec.project.md` を VS Code で開き、`MarkVSpec: Open Preview`
  を実行する。
- Document list export: `export document-list` で screen、template、参照 partial の
  compact な Markdown inventory を出力する。
- `export project-summary` で操作、遷移、診断を Markdown に出力する。

## コピーできる例

リポジトリには project-level example があります。

- [Project Documents example](../../../examples/project/account-project.html)

この directory には次が含まれます。

- `account-project.vspec.project.md`: project index。
- `screens/account-dashboard.vspec.md` と `screens/account-settings.vspec.md`:
  project に列挙される screen。
- `templates/account-shell.vspec.md`: project に列挙される template。
- `partials/account-summary.partial.vspec.md`: `references.partials` から到達する partial。

## プロジェクトをプレビューする

`account-project.vspec.project.md` を開き、次を実行します。

```text
MarkVSpec: Open Preview
```

Project preview には project title、notes、screen list、template list、transition
graph、transition table、project-level diagnostics が表示されます。

## URL で指定した遷移先を確認する

例の `A-OpenSettings` は `navigate: SCR-ACCOUNT-SETTINGS` で画面を指定しています。
仮に `navigate: /account/settings?tab=profile#name` と書いても、プロジェクト内で
`route: /account/settings` に一致する画面が1つなら、遷移図では同じ画面につながります。
[CLI](../reference/cli.md) の `export project-summary` では遷移表の `Target` に画面 ID、
`Navigate` に元の指定が残ります。

照合するのは単一の `/` で始まるパスです。両側のクエリとフラグメントを除き、
大文字・小文字や末尾の `/` まで一致する必要があります。`/members/42` から
`/members/:memberId` を推測しません。完全な URL、`//` で始まる URL、一致しないパスは
外部扱いです。候補が複数ある場合も外部扱いとなり、警告に候補 ID が出ます。
意図した画面が分かっている場合は、その `SCR-*` を指定します。

## 文書一覧を出力する

このリポジトリを checkout した状態で、次を実行します。

```bash
npx @markvspec/cli@latest export document-list examples/07-project-documents/account-project.vspec.project.md --out markvspec-docs
```

出力は `markvspec-docs/document-list.md` です。

## 関連ページ

- [プレビュー](../start/preview.md)
- [CLI](../reference/cli.md)
- [ファイル形式](../reference/file-format.md)

