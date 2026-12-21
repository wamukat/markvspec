# 並び方と画面幅を変える

[申込フォーム](screen.md)の `apply.vspec.md` を使います。日付欄を追加した場合はそのまま残せます。広い画面ではメールとプランのラベルを左、入力欄を右にそろえ、狭い画面ではラベルを入力欄の上に移します。

## 二つの配置で同じ項目を使う

`## Layout: desktop` から `## Elements` の直前までを次で置き換えます。すでに項目や処理を追加した場合は、次の例と手元の配置を見比べ、両方の幅に追加分を残してください。

- 日付欄があれば、それぞれの `L-Fields` の `Items` の表示したい位置に `- "利用開始日": E-Start` を入れます。
- [送信と受信](response.md)を加えてあれば、両方の `L-Form` の `- stack` の下に `- disabled when: submitting` を残します。
- [料金の内訳](elements.md)まで作ってあれば、`L-Form` の `Items` に追加した項目と、そこから使う `L-Prices` の定義も両方の幅に残します。

```markdown markvspec-skip reason=requires-cross-section-context
## Layout: desktop

### L-Form 申込欄

- stack
- gap: md

#### Items

- E-Title
- L-Fields
- E-Apply

### L-Fields 契約情報

- grid
- gap: sm

#### Items

- "メールアドレス": E-Email
- "プラン": E-Plan

## Layout: mobile

### L-Form 申込欄

- stack
- gap: md

#### Items

- E-Title
- L-Fields
- E-Apply

### L-Fields 契約情報

- stack
- gap: sm

#### Items

- "メールアドレス": E-Email
- "プラン": E-Plan
```

保存前に、追加済みの指定が両方にあるか確かめます。日付欄は `L-Fields` の `E-Start`、送信中の無効化は `L-Form` の `disabled when`、料金の内訳は `L-Prices` の参照と定義を探してください。

[プレビュー](editor.md)の「状態ビュー」で `desktop` と `mobile` の図を見比べます。`desktop` では入力欄の左端がそろい、`mobile` では「メールアドレス」の下にメール欄、その下に「プラン」が続きます。ウィンドウを縮めなくても、両方の配置を確認できます。図の幅は `desktop` が 960 px、`mobile` が 390 px です。この数値は配置を自動で切り替える境界ではありません。[独自の名前を使ったときの図の幅](../reference/layout.md#viewport)も確認できます。

追加の項目がない上の例では、`L-Form` は縦に三つの子を持ちます。中央の `L-Fields` だけがさらに子を持ち、ここで入力欄の並びを変えました。`###` の深さは親子で共通です。親の `#### Items` に子の ID を書くことでつながります。

例えば、両方の幅で「プラン」をメール欄の上に移すには、それぞれの `L-Fields` で `- "プラン": E-Plan` の行を移します。`## Elements` の定義は一つのままです。

## 並べ方を選ぶ

配置の種類を省くと `stack` になります。`Items` で `"メールアドレス": E-Email` のようにラベルを添えられるのは要素だけです。入力欄のまとまりを移すときは `- L-Fields` の行を動かします。まとまりの上に「契約情報」と表示するには、その中の先頭に見出し用の要素を置きます。

| 目的 | 配置 | 図で確認すること |
| --- | --- | --- |
| 入力欄を一つずつ読む | `stack` | 上から下に並び、ラベルが欄の上に来る |
| 送信と取消のボタンを並べる | `row` | 左から右に並び、入りきらなければ折り返す |
| 項目名と値の位置をそろえる | `grid` | `"項目名": E-…` が左のラベルと右の値に分かれる |
| 短い値と単位を続けて見せる | `inline` | 内容の幅に合わせて横にまとまる |

`grid` のプレビューはラベルと値の二列です。`columns: 3` を記しても三等分の図にはなりません。例えば三つの値を横に置くには、`row` の下に三つの `E-` を並べてみてください。

### 間隔と位置を調整する

配置の種類を書いた次の行から `#### Items` の手前に指定します。例えば左右に離したい二つのボタンなら、親に次を使います。

```markdown markvspec-skip reason=requires-cross-section-context
- row
- justify: between
- align: center
- gap: sm
```

- `justify` は並ぶ方向の位置です。`row` なら左右、`stack` なら上下です。`center` は中央、`end` は末尾、`between` は項目間、`around` は各項目の両側に余白を配ります。空きが小さければ差も小さくなります。
- `align` はそれと直交する方向です。`start`、`center`、`end`、`stretch` で先頭、中央、末尾、引き伸ばしを指定します。
- `gap` は小さい順に `xs`、`sm`、`md`、`lg`、`xl` です。同じ値でも入れ子の深さで図の間隔は変わります。入力欄自体の長さは[要素の幅](elements.md#入力欄の幅)で調整します。
- 囲みを目立たせるなら `variant: card`、処理中の表示などを重ねるなら `overlay: area`（領域）または `overlay: screen`（画面）を重ねる側の配置に指定します。重ねる期間は `visible when` で絞ります。

<div id="親だけに条件を書く"></div>

## 画面幅ごとに親を選び、無効化と非表示の範囲を決める

**送信処理がある場合**は、両方の幅で `idle` のときだけ入力欄と「申し込む」が有効になり、`submitting` ではどちらも無効になることを確認します。条件の範囲を試すには、プロジェクトの外にファイルをコピーし、コピーの両方の `L-Form` から一時的に `disabled when` を外します。

**送信処理がない場合**は、`## States` の `- idle*` の下に `- submitting` を追加します。

どちらの場合も、両方の幅の `L-Fields` に `- disabled when: submitting` を `#### Items` の手前で加えます。`submitting` の図では日付を追加した場合は日付欄も含めて、すべての入力欄が無効になります。「申し込む」は `L-Fields` の外にあるため、親からこの制限を受けません。ボタンも含めて止めるには条件を `L-Form` に移します。

同じ行を `- hidden when: submitting` に変えると、そのまとまり全体が消えます。子に `visible when: submitting` と書いても隠れた親の中には表示されません。[複数条件の判定](views.md)も確認できます。

コピーで試した場合は、両方の `L-Form` に無効化の条件がある元のファイルに戻ります。送信処理がない場合は、各幅の `L-Fields` と `L-Form` を見直し、今回加えた `disabled when` または `hidden when` と、`States` に追加した `- submitting` を外します。

## 配置を参照するときの注意

- 子の配置は同じ幅の中で定義します。`mobile` から `desktop` だけにある `L-Fields` は呼び出せません。共通の `E-` は `Elements` に一度だけ定義します。同じ配置に番号を付ける場合は幅をまたいで番号と ID をそろえます。
- 単に横に並べるためのまとまりには `### P-Names 氏名` のように `P-` を使えます。親の `Items` に `- P-Names` を置きます。番号、条件、部分仕様の埋め込み、処理の表示先が必要なら `L-` を選びます。
- タブで切り替える中身は [`panel` から参照](elements.md)します。通常の `Items` にも置くとそちらが優先されます。エラーの表示場所だけ確保したいときは、`- stack` を持つ空の `L-MessageArea` を親の `Items` に置き、[処理結果の表示先](response.md)にします。

一つの幅を指定して表示するときに、指定した名前が見つからないと、原文で最初に配置が定義された幅が使われます。例えば上の例で `tablet` を指定すると `desktop` が選ばれます。

片方の図だけで項目が消えたら、その幅の最上位から `Items` をたどります。各段の `visible when` と `hidden when`、最後に要素自身の条件を読みます。親を子から参照し直すと循環するので、目的の要素まで一方向にたどれる形にします。
