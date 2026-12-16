# Business Rules

<!-- markvspec-coverage:reference.page.rules -->

`## Business Rules` は business rule や画面固有の判断条件を書く section です。入力形式の validation、tool が出す diagnostics、実装コードの if 文とは分けて扱います。

権限、account status、plan 制約、在庫、日付の関係、複数 field の関係など、product meaning によって決まる条件を書く場所です。required、format、min、max のような入力値そのものの形はここに置きません。

## 書ける構文

```markdown markvspec-fragment section=business-rules
## Business Rules

### R-AccountLocked Locked account

- when: account.status is locked
- effect: disable E-SignInButton
- message: Account is locked.

### R-AccountRequiresMfa Account requires MFA

- when:
  - account.mfaRequired is true
  - device is not trusted
- effect: show E-MfaStep
- message: Additional verification is required.
```

### Rule Heading

Rule は `### R-* Name` の形で宣言します。

```markdown markvspec-fragment section=business-rules
### R-PasswordPolicy Password policy
```

### Common Properties

<!-- markvspec-generated:reference-rules:start -->
この block は `packages/core/src/grammar-definition.ts` から生成されます。手編集せず、grammar definition を更新して再生成してください。

#### Business Rule property

| Item | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | Business Rule property。 |
| `description` | `canonical` | 出力対象 | - | Business Rule property。 |
| `when` | `canonical` | 出力対象 | - | Business Rule property。 |
| `effect` | `canonical` | 出力対象 | - | Business Rule property。 |
| `message` | `canonical` | 出力対象 | - | Business Rule property。 |
| `messages` | `canonical` | 出力対象 | - | Business Rule property。 |
| `appliesTo` | `canonical` | 出力対象 | - | Business Rule property。 |
| `priority` | `canonical` | 出力対象 | - | Business Rule property。 |

#### Error Code property

| Item | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | Error Code property。 |
| `business rule` | `canonical` | 出力対象 | - | Error Code property。 |
| `target` | `canonical` | 出力対象 | - | Error Code property。 |
| `message` | `canonical` | 出力対象 | - | Error Code property。 |
| `display` | `canonical` | 出力対象 | - | Error Code property。 |
| `tone` | `canonical` | 出力対象 | - | Error Code property。 |
| `description` | `canonical` | 出力対象 | - | Error Code property。 |
<!-- markvspec-generated:reference-rules:end -->

## 小さな例

```markdown markvspec-fragment section=business-rules
### R-EmptyResult Empty search result

- when: search returns no items
- effect: show E-EmptyMessage
- message: No matching results.
```

![History And Errors の business rules preview](../../assets/vscode-previews/history-and-errors-vscode-preview.png)

## Action Result Cases

action result が business rule 違反を表す場合は、`business rule:` を
`case: business-rule-violation` の下に書きます。その他の case 名で
`business rule:` を使うと non-canonical として報告されます。

```markdown markvspec-skip reason=requires-rule-error-context
## Actions

### A-Submit Submit

#### P1: Process Submit request
- case: business-rule-violation
    - business rule: R-EmailMustBeUnique
    - error code: ERR-EMAIL-ALREADY-REGISTERED
    - display:
      - target: E-EmailInput.error
      - message: R-EmailMustBeUnique.messages
```

## Validator Diagnostics との違い

Validator Diagnostics は parser / validator が source の不足や矛盾を見つけて出す tool output です。`## Business Rules` は author が画面仕様として書く判断条件です。

## 注意点

- field の必須、format、range は [Validations](validations.md) に書きます。
- 単純な複数 field の比較は、`## Cross-field Validations` として [Validations](validations.md) に書きます。
- server response による error は [Actions](actions.md) の response `case:` と `display` に書きます。
- action の request/response 分岐は [Actions](actions.md) の `case:` に書きます。
- `## Business Rules` は人が読む仕様です。Validator Diagnostics の出力先ではありません。
- rule から element や action を参照するときは `E-*`、`A-*` などの stable ID を使います。
- CSS や implementation branch の詳細ではなく、画面仕様として意味のある条件を書きます。

## 関連ページ

- [Actions](actions.md)
- [Validations](validations.md)
- [IDs](ids.md)
- [Limitations](limitations.md)
- [Account Settings](../../../examples/showcase/history-and-errors.html)

## 名前付き判定結果

`### R-Fields Field policy` などのルール内で、説明やメッセージの後に `#### Results` を置きます。
通常は結果ごとに名前、型、入力を指定します。

```markdown markvspec-skip reason=requires-cross-section-context
#### Results

- 会員名区分: enum(required, optional, hidden)
  - from: ${model.profile.nameCode}
- 性別区分: enum(required, optional, hidden)
  - from: ${model.profile.genderCode}
- 確認可能: boolean
  - from: A reviewer has approved the profile.
```

同じ型の先頭2件は次の一括宣言に置き換えられます。各行で入力を指定するので、順序を逆にしても対応は変わりません。

```markdown markvspec-skip reason=requires-cross-section-context
#### Results

- each: enum(required, optional, hidden)
  - 性別区分: ${model.profile.genderCode}
  - 会員名区分: ${model.profile.nameCode}
```

型は `boolean` または異なる値を2個以上持つ `enum(...)` です。名前と列挙値に使えるのは Unicode の文字・数字、ハイフン、下線です。`each` は結果名に使えません。
個別指定には `from` が1個、一括指定には名前と入力の組が1個以上必要です。

Layout の `visible when: ${rule.会員名区分} != hidden` と Validations の `when: ${rule.会員名区分} = required` は同じ結果を参照します。Elements と Actions でも同じ記法です。
参照にルール ID は含めません。別ルールに同じ結果名を宣言した場合や、一括展開後の重複、未定義の `${rule.未登録}` はエラーです。
Template・Partial はそれぞれの文書内で解決します。Results 表には入力、定義ルール、定義行と使用行を表示します。
この宣言だけでは判定を算出しません。自然文はそのまま残り、未算出は未評価として表示されます。

[匿名の比較例](../../../examples/showcase/rule-results.html)

## Inputs、式、対応表

[判定例](../../../examples/showcase/decisions.html) の `#### Inputs` は任意です。`hasErrors: ${model.profile.errors}` のように取得済みの model または entry に名前を付け、同じルールの Results で `${input.hasErrors}` と読みます。別名による I/O や有効期間の延長はありません。

`from` は真偽値、状態名、二重引用符の文字列、整数、null、名前空間付き参照を扱います。括弧、等値 `=` と不等値 `!=`、NOT、AND、OR の順です。比較右辺で裸名を定数として使えるのは左辺の宣言済み列挙値に限ります。文字列は二重引用符で囲み、局所別名は右辺でも `${input.hasErrors}` と書きます。左から短絡評価し、型違い、未供給、未知の値、循環、自然文は必要になった時点で未評価理由を返します。null は明示値です。`map:` は型付き JSON 定数ごとに1行で結果を対応付けます。例は `"0": required` です。

`evaluate` に `{"phase":"initial","query":"restoreInput=true","state":"editing","model":{"profile":{"errors":false}}}` を渡すと復元判定は true です。display（既定）や confirm で再評価する際に入口は読めません。状態と phase は独立です。結果と表示条件、検証条件は同じスナップショットを読みます。
