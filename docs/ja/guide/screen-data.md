# 画面データ

値をどこに書くかは、誰がいつ使うかで決めます。

| 用途 | 宣言する場所 | 参照例 |
| --- | --- | --- |
| 画面内で複数の操作が使う検索条件 | `## Screen Data` | `${model.検索条件.ページ番号}` |
| 登録操作にまとめたい入力値 | その操作の `#### Data` | `${model.登録入力.mailAddressPc}` |
| 表示だけに使うタブの選択 | `## View Context` | `${view.selectedTab}` |
| 初回処理だけで使う受信値 | `## Entry Points` の `params` に型を指定 | `${entry.restoreInput}` |

[一覧画面（Listing）](../../../examples/showcase/listing.html)で、`/listing?page=3` へのアクセスを想定し、ページ番号の受信先をたどります。作例ページの URL を書き換えても、受信処理は実行されません。

## URL からページ番号を受け取る

Listing の Front Matter には `route: /listing` があります。[`## Entry Points`](../reference/actions.md#entry-points) の `### GET route` に、画面を開いたときに受け取る値を書きます。`params` から、使う期間が違う 2 項目を抜き出しました。

```markdown markvspec-skip reason=requires-cross-section-context
## Entry Points

### GET route

- params:
  - page:
    - target: ${model.検索条件.ページ番号}
    - on missing: 1
    - validation: V-Page
    - replace:
      - 0: 1
  - restoreInput:
    - type: boolean
    - on missing: false
```

- **後でも使うページ番号**は、`page` の `target` で渡し先を指定します。`/listing` のように `page` を省くと、`on missing: 1` が適用されます。`?page=` のように値が空の場合は検証エラーです。
- **初回だけ使うフラグ**は、`restoreInput` に `type: boolean` を指定します。省略時は `false` です。`${entry.restoreInput}` を読めるのは受信時と初回処理中だけです。

`?page=0` では、`V-Page` が入力値として 0 を許し、`replace` が 1 に置き換えます。このため、最終検査の「1 以上」を満たします。[受信検証と補完の順序](../reference/actions.md#receiving-parameters)も確認してください。

## ページ番号を検索条件に渡す

`target` の `${model.検索条件.ページ番号}` に対応する項目を `## Screen Data` に宣言します。

```markdown markvspec-skip reason=requires-cross-section-context
## Screen Data

- 検索条件: object
  - source: GET route
  - scope: Listing
  - fields:
    - ページ番号: integer
    - 順序: string
    - 利用状態: string
```

`fields` の `ページ番号: integer` が受け取る値の型を決めます。`source: GET route` は取得元、`scope: Listing` はその値を使う範囲を示します。

**宣言だけでは値は入りません。** 受信に成功すると、`target` の指定に従って検索条件のページ番号に 3 が入ります。後の処理でも同じ `${model.検索条件.ページ番号}` で参照できます。画面を閉じた後まで値を保存する仕組みは、この宣言には含まれません。

### 受信結果を CLI で確かめる

Listing の Markdown を `listing.vspec.md`、入力を `{"query":"page=3"}` と書いたファイルを `input.json` として同じフォルダーに保存します。Node.js 22 以上と npm で次を実行します。

```bash
npx @markvspec/cli@0.9.0 evaluate listing.vspec.md input.json
```

`input.model.検索条件.ページ番号` は 3 です。`query` の値を `page=0` に変えて再実行すると 1、`page=` では `status` が `invalid` になり、ページ番号は返りません。[評価用の入力と結果](../reference/cli.md#評価)も参照してください。

### 後の操作でページ番号を読む

別の作例 [Catalog](../../../examples/showcase/catalog.html) では、初回表示後に `A-Content` が `GET /content` を要求します。`P1` の `request` → `params` にある `page: ${model.検索条件.ページ番号}` が検索条件を読む箇所です。ここを `page: ${entry.restoreInput}` に変えると、初回応答を過ぎているため、検証で `Ambiguous or unavailable entry value restoreInput` というエラーになります。

## 操作に必要な値と表示だけに使う値を分ける

複数の操作で共有する値は [`## Screen Data`](../reference/actions.md#screen-data) にまとめます。特定の操作で使う値は、その操作の近くに宣言できます。

[登録画面（Registration）](../../../examples/showcase/screen-data.html)では、`## Actions` の `A-Send` 直下にある [`#### Data`](../reference/actions.md#action-data) に `登録入力` を宣言し、送信時に `${model.登録入力.mailAddressPc}` を読みます。登録入力を使う範囲は `scope: ready` で示します。宣言を `## Screen Data` に移しても、参照方法と有効範囲は変わりません。

一方、表示するタブの選択だけを記録する場合は、[`## View Context`](../reference/sections.md#view-context) に `selectedTab` を宣言し、表示条件から `${view.selectedTab}` を参照します。 [View Context Samples](../reference/sections.md#view-context-samples) で選択を切り替えたときの表示を比較できます。

画面に必要な節だけを[節の推奨順と参照範囲](../reference/sections.md)に沿って追加してください。[業務判定](./validation.md)は `## Business Rules`、通信や画面間の値の受け渡しは [Actions](./actions.md) に書きます。
