# アクション

Action は「操作したら何が起きるか」を書く場所です。

ボタンやリンクには `action: A-*` を付けます。`## Actions` には、そのアクションが状態を変えるのか、リクエストを送るのか、別画面へ移るのかを書きます。

旧記法の `- From` や `- Process P1` を見つけたら、[移行例](./migration.md)で修正前後の診断を比較できます。

## まずこれだけ

以下は要素と `## Actions` の抜粋です。完全な画面ファイルでは、`## States`、
`## Layout`、入力要素、バリデーション定義も同じ `.vspec.md` に置きます。

```markdown markvspec-skip reason=requires-state-action-definitions
### E-SubmitButton Button

- label: Submit
- action: A-SubmitRequest

## Actions

### A-SubmitRequest Submit request

#### From
- idle
#### P1: Process Check validation
- receive:
    - validation: V-SubmitRequest.result
- case: invalid
    - display:
      - target: E-EmailInput.error
      - message: V-SubmitRequest.messages
    - stop
#### P2: Process Submit subscription
- case: sent
    - state: submitting
```

プレビューでは、`Submit` ボタンと `A-SubmitRequest` のつながり、バリデーションエラーの表示差し替え、`idle` から `submitting` への変化を確認できます。

![Form Submit Flow のアクションプレビュー](../../assets/vscode-previews/form-submit-flow-vscode-preview.png)

## 書く判断

- ボタンからアクションを呼ぶ: 要素の `action: A-*`。
- 画面読み込みでアクションを呼ぶ: `## Events`。
- アクションが有効な状態を絞る: `From`。
- HTTP リクエストを書く: `#### Pn: Process ...` の `request:`。
- 結果で分岐する: `case:`。
- 表示を差し替える: `display`。
- 画面を移動する: `navigate`。

## よく使う形

以下はサーバー応答を受け取るアクションの抜粋です。`submitting` 状態、
`L-MessageArea`、`E-SubmitError` は同じ画面内で定義済みのものとして読んでください。

```markdown markvspec-skip reason=requires-actions-context
### A-HandleSubmitResponse Handle submit response

#### From
- submitting
#### P1: Process Handle server response
- receive:
    - response: A-SubmitRequest.P2.response
- case: success
    - navigate: SCR-THANK-YOU
- case: failure
    - state: idle
    - display:
      - target: L-MessageArea
      - element: E-SubmitError
```

ここで重要なのは、実装関数名ではなく「ユーザーに見える結果」が読めることです。

`A-SubmitRequest.P1.invalid` や成功トーストのようなアクション結果を名前付きプレビューケース
として固定したい場合は、[シナリオ](./scenarios.md) を使います。

## 遷移とエラーをどこに書くか

[フォーム送信例](../../../examples/showcase/form-submit-flow.html) の
`A-HandleSubmitResponse` の P1 から、登録成功とメールアドレス重複の分岐を抜粋します。
分岐ごとに結果を書き、判定の理由と表示文言は ID で参照します。

```markdown markvspec-skip reason=requires-actions-context
- case: success
  - response: 201 created
  - navigate: SCR-THANK-YOU
- case: business-rule-violation
  - response: 409 duplicate email
  - business rule: R-EmailMustBeUnique
  - error code: ERR-EMAIL-ALREADY-REGISTERED
  - state: idle
  - display:
    - target: E-EmailInput.error
    - message: R-EmailMustBeUnique.messages
```

| 変更したい内容 | 修正する箇所 |
| --- | --- |
| 成功後の行き先 | `success` の `navigate`。業務ルールに遷移先を転記しません。 |
| 重複とみなす条件 | Business Rules の `R-EmailMustBeUnique` に業務上の条件を書きます。応答の判別方法が変わるときは P1 の `response` も確認します。 |
| エラー文言 | 同じルールの `messages` を直します。表示処理は `R-EmailMustBeUnique.messages` を参照します。 |
| 表示場所 | `business-rule-violation` の `display.target`。入力欄に付ける場合は `E-EmailInput.error` です。 |

Error Codes の `ERR-EMAIL-ALREADY-REGISTERED` は、エラー一覧だけでも読めるように
`business rule` に加えて `message`、`target`、`display` を再掲します。
この例の一覧の文言と表示先は、ルールや処理から自動転記されません。文言・表示場所の変更時には一覧も更新します。

VS Code プレビュー、静的 HTML、PDF のワイヤーフレームで、次のシナリオを比較します。
メール欄の下に出る文言を確認してください。仕様表には他の結果も掲載されます。

| シナリオ | メール欄のエラー | 参照元 |
| --- | --- | --- |
| `idle-validation-error` | メールアドレスの入力が必須 | `A-SubmitRequest.P1.invalid` → `V-SubmitRequest.messages` |
| `idle-duplicate-email` | メールアドレスが登録済み | `A-HandleSubmitResponse.P1.business-rule-violation` → `R-EmailMustBeUnique.messages` |
| `idle`、`idle-submit-error`、`idle-submit-response-error` | どちらも表示しない | 入力欄へのメッセージ指定なし |

Action Details の `A-HandleSubmitResponse` → `409 duplicate email` で
`E-EmailInput.error` と `R-EmailMustBeUnique.messages` を確認し、
Error Codes で同じルールと対象を持つ ER1 の文言を読みます。
`cases` で参照する `A-HandleSubmitResponse.P1.business-rule-violation` は結果の指定です。
その指定から `navigate` の値を別の説明文に展開する記法はありません。

## 見る例

- [Form Submit Flow](../../../examples/showcase/form-submit-flow.html)
- [Display Updates](../../../examples/showcase/display-effects.html)
- [シナリオ](./scenarios.md)
- [アクションリファレンス](../reference/actions.md)
