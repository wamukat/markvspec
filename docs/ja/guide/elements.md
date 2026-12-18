# 要素

案内画面を申込画面に変えるとき、ボタンの文言だけ変えたい場合と、説明の上に移したい場合があります。文言は要素、位置は[レイアウト](./layout.md)で変えます。

## 見出しとボタンの文言を変える

[Hello Screen](../../../examples/editor/hello-screen.html) を開き、`## Elements` で次の2行を書き換えます。

英語の作例では、最初に「Hello MarkVSpec」と「Continue」が表示されます。

![変更前の英語の見出しと、説明文の下の Continue ボタン](../../assets/walkthrough/hello-default.png)

1. `E-Title` の `label` を `見学会のお申し込み` にします。見出しだけが変わります。
2. `E-ContinueButton` の `label` を `申し込む` にします。説明文の下に「申し込む」と表示されます。

![見出しが「見学会のお申し込み」に、ボタンが「申し込む」に変わり、英語の説明文はそのまま](../../assets/walkthrough/hello-labels-ja.png)

要素の ID と `action` はそのままです。ボタンの位置は[レイアウト](./layout.md)で変えられます。

Hello Screen では見出しにも `label` を使っています。新しく見出しを作るときは、次の例のように `level` と `text` を指定します。ボタンの名前には `label` を使います。

<div id="考え方"></div>

## 役割に合わせて要素の型を選ぶ

同じ「一つ選ぶ」操作でも、候補を並べて見比べたいか、閉じたときに場所を取らないようにしたいかで型を選びます。

| 画面で実現したいこと | 型 | 作例で見る場所 |
| --- | --- | --- |
| 候補をすべて並べて一つ選ぶ | `RadioGroup` | [プロフィール](../../../examples/showcase/profile-edit-rich.html) の `E-VisibilityRadio` で Private、Team、Public を比較 |
| 閉じた欄には選択中の値だけを見せる | `Select` | [本の予約](../../../examples/showcase/book.html) の `ready` で受取館の「中央館」を確認 |

[選択欄の見本](../reference/elements.md#gallery-choice)で形を比べられます。試しに[予約の完成例](../../../examples/editor/book.html)の `### E-Branch Select` を `### E-Branch RadioGroup` に変えてみてください。`ready` で「中央館」と「北館」が並び、「中央館」が選ばれていれば成功です。`Items` の `E-Branch` は変更しません。

通知も、画面のどこに、いつまで出すかで選びます。[Display Updates](../../../examples/showcase/display-effects.html) の Markdown で、次の二つのシナリオから `cases` が指す処理をたどります。

- **入力ミスを直す間も案内を残す。** `idle-layout-element` では `Banner` の `E-FormBanner` に表示先 `L-MessageArea` を指定します。
- **保存完了を一時的に知らせる。** `idle-toast` では `Toast` の `E-SavedToast` を表示先の指定なしで呼び出します。`placement: top-right` は「Draft saved.」を右上に出す指定です。`duration: short` は短時間の表示を意図した指定です。実際に消えるまでの時間はアプリで確認します。

ブラウザの作例と CLI の静的 HTML では、図に「Message area」の枠だけが残り、通知が見えない場合があります。**Display Content Spec** で `E-FormBanner` の `text` と `E-SavedToast` の `message` を確認してください。この例の通知を変えるには `message` を編集します。[新しい通知で使う `text`](../reference/elements.md#textlabelvalue) を追記しても、元の文言が優先されます。

[通知の見本](../reference/elements.md#gallery-feedback)と[すべての型の見本](../reference/elements.md#gallery)も参照してください。

<div id="最小例"></div>

同じボタンでも、主な操作かどうかは `variant`、警告や危険などの意味は `tone` で伝えます。具体的な色やフォントは実装で決めます。配色が変わっても操作の優先度が伝わるようにするためです。

## 例：ログイン画面の見出しとボタンを定義する

```markdown markvspec-skip reason=requires-action-definitions
## Elements

### E-Title Heading

- level: 1
- text: Sign in

### E-SignInButton Button

- label: Sign in
- variant: primary
- action: A-SubmitLogin
```

この例では、見出しと主ボタンだけを書いています。`action` でボタンとアクションをつなぐと、画面上の操作と `Actions` セクションの処理を対応させられます。

<div id="よくある書き方"></div>

## 要素の属性と検証ルールを書き分ける

- 見出しは `Heading` と `level: 1..6` を使う。
- 短いラベルや値は `Text` を使う。
- `variant` は優先度、`tone` は意味上の意図として使う。
- 入力欄のラベル（`label`）、入力例（`placeholder`）、種類（`type`）、初期値（`initial value`）、最小値（`min`）と最大値（`max`）は要素に指定する。
- 検証ルールとエラーメッセージは `## Field Validations` に分ける。
- `Button` や `Link` には、必要に応じて `action: A-*` を付ける。
- 警告、エラー、成功などの意味は生の色指定ではなく `tone` で表す。
- `H1`、`H2` のような要素の種類は使わず、`Heading` と `level` で表す。

<div id="080-で表示値を指定する"></div>

## ラベルと表示値をデータから指定する

表示する言葉をデータから取るときは、参照の先頭を見ます。`model` は画面で使う値です。`Screen Data` で項目と取得元を確認します。`rule` は業務上の判定結果です。`Business Rules` の `Results` で同じ名前を探します。

[Decisions](../../../examples/showcase/decisions.html) の `E-Name` では `label: ${model.profile.caption}` が項目名、`value: ${model.profile.name}` が入力欄の値です。`E-Message` の本文は `text: ${rule.notice}` です。ラベルだけ変えたい場合は `Screen Data` の `profile` にある `caption` をたどり、登録時の応答で項目名を確認します。入力値の `name` は変えません。

- `value` の参照を評価できない場合は、`initial value` を初期表示に使えます。
- 値全体を一つの参照式にします。由来が明らかな場合は `source` を省略できます。翻訳や整形の指定は残します。
- `sample` は表示例です。入力の未供給を補う既定値には使えません。
- `value` だけでは編集後の値は送信されません。[Actions](./actions.md) に送信先とパラメーターを書きます。

[表示プロパティの仕様](../reference/elements.md)

## 仕様表に説明を残す

たとえば `E-SignInButton` に `- description: 入力内容を送信して認証を開始する` を
追加しても、ボタンの表示は `Sign in` のままです。VS Code プレビュー、HTML、PDF では、
該当する状態別ビューでマーカーまたは ID を探します。

| 記述先 | `description` の掲載先 |
| --- | --- |
| 要素 `E-*` | 「画面要素サマリー」の「説明」 |
| [レイアウト](./layout.md) `L-*` | 「レイアウト」の「概要」 |

入力欄の必須指定や条件は「入力フォーム仕様」、ラベルや表示値は「表示内容仕様」で確認します。
後続の状態で説明が省略されている場合は、最初に掲載された状態を参照してください。

## 例: 入力とエラーバナー

```markdown markvspec-skip reason=requires-action-definitions
## Elements

### E-EmailInput Input

- label: Email
- placeholder: name@example.com
- type: email
- input rule:
  - type: email

### E-ErrorBanner Banner

- tone: danger
- text: Email address is required.
- visible when: auth-error

### E-SubmitButton Button

- label: Continue
- variant: primary
- action: A-Submit
```

`E-EmailInput` 直下の `type: email` は入力欄の種類です。`input rule` の下の `type: email` は、入力フォーム仕様の制約欄（英語では **Constraints**）に表示する補足です。これだけでは検証の実行条件やエラー文言は決まりません。空欄や形式を判定するには [`## Field Validations`](./validation.md#クライアント単項目チェック) に条件と文言を書きます。

この例では `E-ErrorBanner` 自身の `text` が文言を決め、`visible when: auth-error` が表示する状態を決めます。検証結果を受けて文言を出す場合は、[送信操作の分岐](./validation.md#クライアント複合項目チェック)で表示先とメッセージを指定します。

## 次に読むもの

- [型別の属性](../reference/elements.md#common-types)と[表示内容仕様の読み方](../reference/elements.md#display-content-spec)

- [既存の `src` を移行するときの判断](./migration.md#display-source)
- [アクション](./actions.md)
- [バリデーション](./validation.md)
- [Source Kind Metadata](../../../examples/showcase/source-kind-metadata.html)
- [リファレンス](../reference/index.md)
