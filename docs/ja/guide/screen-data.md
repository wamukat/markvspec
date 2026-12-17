# 画面データ

[一覧画面（Listing）](../../../examples/showcase/listing.html)を `/listing?page=3` で開き、後の操作でも 3 ページ目を参照できるようにします。まず URL からページ番号を受け取り、次にその値を画面の検索条件に渡します。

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

## 操作に必要な値と表示だけに使う値を分ける

複数の操作で共有する値は [`## Screen Data`](../reference/actions.md#screen-data) にまとめます。特定の操作で使う値は、その操作の近くに宣言できます。

[登録画面（Registration）](../../../examples/showcase/screen-data.html)では、`## Actions` の `A-Send` 直下にある [`#### Data`](../reference/actions.md#action-data) に `登録入力` を宣言し、送信時に `${model.登録入力.mailAddressPc}` を読みます。登録入力を使う範囲は `scope: ready` で示します。宣言を `## Screen Data` に移しても、参照方法と有効範囲は変わりません。

一方、表示するタブの選択だけを記録する場合は、[`## View Context`](../reference/sections.md#view-context) に `selectedTab` を宣言し、表示条件から `${view.selectedTab}` を参照します。 [View Context Samples](../reference/sections.md#view-context-samples) で選択を切り替えたときの表示を比較できます。

画面に必要な節だけを[節の推奨順と参照範囲](../reference/sections.md)に沿って追加してください。[業務判定](./validation.md)は `## Business Rules`、通信や画面間の値の受け渡しは [Actions](./actions.md) に書きます。
