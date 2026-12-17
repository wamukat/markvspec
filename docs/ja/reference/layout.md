# Layout

<!-- markvspec-coverage:reference.page.layout -->

要素が見当たらないときは、[ビューポート](#viewport)、[配置先](#items)、[親の条件](#conditions)を順に確認します。並べ替えは[ボタンを移す実習](../guide/layout.md#ボタンを説明文の上に移す)で試せます。

## Viewport

`## Layout: mobile` や `## Layout: desktop` と書きます。末尾の名前で配置を区別します。CSS のブレークポイントは設定されません。プレビューは指定に一致するビューポートを選び、一致しなければ原稿で最初にグループがあるものを選びます。`mobile`、`desktop` の順に定義して `tablet` を指定すると `mobile` を表示します。

`## Layout` だけでも節として認識されますが、`layout.missingViewport` の警告が出ます。配下の正しい形式のグループ見出しごとに `layout.groupIgnoredWithoutViewport` が出て、次の節までのグループとその項目はすべて無視されます。節見出しにビューポートを補ってください。

## Groups

`### L1:L-LoginForm Login form` の `L1` は省略できるプレビュー用マーカーです。`Items` からは `L-LoginForm` で参照します。[ID とマーカー](ids.md#マーカー付き見出し)も参照してください。

- `### L-Form` は意味のある領域です。表示・無効化の条件、操作の対象、[部分画面の配置先](../guide/partial-updates.md)には `L-*` を使います。
- `### P-NameFields` は配置専用です。枠やマーカーは表示されず、マーカーを指定すると警告が出ます。部分画面の配置先や操作の対象にすること、`visible when`、`hidden when`、`disabled when`、`enabled when` を付けることはエラーです。[2項目を横に並べる例](../guide/layout.md#見た目だけを整える-p--パネル)を参照してください。

## Items

配置モードと属性は `#### Items` の前に書き、その下に子の ID を表示順に字下げせず並べます。入れ子にするには同じビューポートの下位グループを参照します。

```markdown markvspec-skip reason=requires-element-definitions
## Layout: mobile

### L-Form

- stack
- gap: sm

#### Items

- "Email": E-Email
- L-Actions

### L-Actions

- row
- align: center
- justify: end

#### Items

- E-Save
```

| 項目 | 意味 |
| --- | --- |
| `- E-Save` | 要素を ID で配置します。 |
| `- "Email": E-Email` | この配置にラベルを添えます。対象は `E-*` のみです。 |
| `- L-Actions`、`- P-NameFields` | グループやパネルは ID だけで配置します。`- "Actions": L-Actions` で警告が出たら `- L-Actions` に直します。 |
| `- slot: content` | テンプレートに画面の内容を入れるスロットを名前で指定します。 |

`- Save` だけでは `layout.unsupportedItemsEntry` の警告が出ます。`#### Items` の下に `- E-Save` と書き、要素を定義してください。参照先の欠落はエラーです。描画時に `L-A → L-B → L-A` と循環すると、再訪した箇所に `Layout cycle skipped: L-A` と表示されます。親に戻る参照を外してください。

同じ要素の配置は1か所を推奨します。複数の配置が表示される場合、状態別ビューは親の表示条件の組み合わせごとに行を分けます。[配置による表示条件の読み方](../guide/layout.md#配置による表示条件の読み方)を参照してください。

## Modes

配置モードは単独の箇条書きで1つ指定します。省略時は `stack` です。`- carousel` など未知のモードでは `Unknown layout kind` の警告が出ます。次のいずれかに直します。

| 指定 | 標準プレビューの並び |
| --- | --- |
| `- stack` | 上から下へ縦並び |
| `- row` | 必要に応じて折り返す横並び |
| `- grid` | ラベルと入力欄などを並べる2列 |
| `- inline` | 行内に収まるコンパクトな横並び |

## Properties

次の値は標準プレビューが表示に反映するものです。検証でこれらの値だけに制限するわけではありません。たとえば `gap: huge` は検証を通っても対応する間隔がありません。

| 属性 | 値と効果 |
| --- | --- |
| `gap` | `xs`、`sm`、`md`、`lg`、`xl` の順に子の間隔が広がります。 |
| `align` | `start`、`center`、`end`、`stretch` で並びに直交する方向を揃えます。`row` の `align: center` は上下中央です。 |
| `justify` | `center`、`end`、`between`、`around` で並びに沿って余白を配分します。`row` の `justify: end` は行末寄せです。 |
| `overlay` | `area` は配置の基準となる親領域、`screen` はビューポートに重ねます。 |
| `variant` | `navigation` を `stack` に指定すると、対応する `gap` の指定がない場合に `sm` の間隔になります。 |
| `columns` | 属性として認識しますが、`columns: 3` と書いても標準の `grid` は2列です。 |
| `purpose`、`description` | 意図を説明します。配置は変わりません。 |

[属性の一覧](grammar.md#layout-metadata-properties)にないキーは情報レベルの診断が出て、値は保持されます。

## Conditions

通常のワイヤーフレームでは、要素に至るまでの各グループの条件を確認します。例では画面に `editing`、`saving`、`closed` の3状態を宣言しています。

```markdown markvspec-skip reason=requires-layout-context
### L-Form

- visible when: editing
- visible when: saving
- hidden when: closed
- disabled when: saving

#### Items

- L-Actions

### L-Actions

- enabled when: editing
- enabled when: saving

#### Items

- E-Save
```

- **表示**　同じグループの `visible when` はどれか1つが成立すれば表示対象です。`hidden when` が1つでも成立すると非表示が優先されます。親が隠れると子自身が表示条件を満たしても描画されません。`closed` ではボタンも消えます。
- **有効・無効**　評価できる `enabled when` があれば、そのどれか1つの成立が必要です。`disabled when` の成立が優先されます。`editing` では要素側が許せばボタンは有効です。`saving` では `L-Actions` の有効条件が成立しても親の無効化を解除できません。
- **強調**　`selected when` の成立で枠の色が変わり、`active when` の成立で内側に線が付きます。表示・有効化の判定は変わりません。

`visible when: user has permission` のように評価できない自由文は、他の制約がなければ表示したままです。同じ自由文では `hidden when` や `disabled when` は成立せず、`enabled when` の判定からも除外されます。確実に試すには `saving` など宣言した[状態](../guide/states.md)の名前を使います。
