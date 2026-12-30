// Shared by the Japanese grammar and the task-specific property tables.
export const grammarItemNotesJa = {
  "element.common-property": {
    marker: "図と仕様表で同じ要素を探すための目印。",
    label: "入力欄の名前やボタンの文言。例 `label: 予約`",
    "label src": "ラベルの取得元。",
    "placeholder src": "未入力時に表示する案内の取得元。",
    description: "画面要素サマリーの説明欄に載せる文章。",
    help: "利用者に操作や入力の方法を説明する文言。",
    "help src": "操作や入力の説明の取得元。",
    hint: "入力時の短い手がかり。",
    message: "通知の文言。Toast では空でない値が text より優先。",
    "message src": "通知文の取得元。",
    sample: "表示を確認するための見本の値。",
    source: "要素全体で使う取得元の種類。例 `source: data`。参照式は `value` などに書きます。",
    purpose: "この要素を置く目的。",
    text: "読み取り専用の表示文。例 `text: 保存しました`",
    value: "入力値やデータへの参照。例 `value: ${model.profile.name}`",
    src: "画像などの参照先。例 `src: cover.png`",
    format: "表示に使う書式。指定した書式が図で再現されるとは限りません。",
    "initial value": "入力前の初期値。例 `initial value: 本館`",
    required: "必須項目であることを示す指定。検証の条件と文言は別に定義。",
    readonly: "利用者が値を編集できない項目。",
    optional: "入力を省略できる項目。",
    "visible when": "表示する条件。例 `visible when: done`",
    "hidden when": "隠す条件。例 `hidden when: done`",
    "disabled when": "表示したまま操作を止める条件。例 `disabled when: waiting`",
    validation: "要素に関係する検証の指定。",
    "input rule": "入力仕様表に載せる制約。例として下位に `max length: 40` を記述。",
    "error text": "入力エラーの説明文。",
    action: "起動する操作の ID。例 `action: A-Reserve`",
    "action event": "操作を起動するきっかけ。例 `action event: change`"
  },
  "form-group.property": {
    marker: "グループの目印。例 `marker: F1`",
    description: "グループの説明。",
    purpose: "入力欄をまとめる目的。",
    fields: "グループに含める入力欄の ID の一覧。",
    submit: "送信時の操作。例 `submit: A-Submit`"
  },
  "view-context.property": {
    type: "表示用の値の型。真偽値なら `boolean`、選択肢なら `enum`。",
    scope: "テンプレートで `scope: shared` を書くと、そのテンプレートを使う画面から値を参照できます。",
    values: "候補の一覧。既定値の末尾に `*` を付けます。"
  },
  "preview-scenario.property": {
    state: "表示する状態の名前。例 `state: idle`",
    model: "シナリオで参照するモデル。",
    view: "View Context Samples で定義したサンプルの名前。",
    route: "パスの引数やフラグメントの例。",
    samples: "要素や繰り返し行に表示するサンプル値。",
    before: "このシナリオを指定した状態やシナリオの前に表示します。",
    cases: "表示する結果の参照。例 `A-SubmitLogin.P1.invalid`",
    template: "共通枠の選択。下の `scenario:` にテンプレートの追加シナリオ名を書きます。",
    partials: "配置先の Layout ID ごとに部分画面を選択します。ID の下の `scenario:` に部分画面の追加シナリオ名を書きます。"
  },
  "validation.property": {
    marker: "検証の目印。例 `marker: V1`",
    description: "検査する内容の説明。",
    target: "検証対象の入力欄、フォームグループ、受信値。例 `target: E-EmailInput`",
    scope: "検証の範囲は節から決まります。明記すると警告が出ます。",
    run: "検査場所。検証定義の直下に `client` または `server` を1回指定できます。省略は未指定です。空値、不明な値、複数値、重複はエラーです。",
    inputs: "複合検証で比較する入力欄の ID の一覧。",
    rules: "この検証に含めるルールの一覧。",
    constraints: "入力値が満たす制約。例 `required`、`email`",
    check: "検査する条件。例 `check: digits, final 1..100`",
    when: "検査を行う条件。例 `when: confirm AND ${rule.field} = required`",
    message: "検証に失敗したときの文言。",
    messages: "検証に失敗したときの文言の一覧。`V-SubmitRequest.messages` のように参照します。",
    "error code": "Error Codes に定義したコードの ID。"
  },
  "business-rule.property": {
    marker: "業務ルールの目印。例 `marker: R1`",
    description: "判断の内容。例 `description: A registered email cannot be reused.`",
    appliesTo: "適用先の記録。例 `appliesTo: E-Name`",
    priority: "優先度の記録。例 `priority: high`",
    when: "条件。例 `when: account.status is locked`",
    effect: "結果。例 `effect: disable E-SignInButton`",
    message: "文言。例 `message: Account is locked.`",
    messages: "文言の一覧。値があれば `message` より優先。"
  },
  "error-code.property": {
    marker: "エラーコードの目印。例 `ER1`",
    "business rule": "必須。違反したルール。例 `business rule: R-EmailMustBeUnique`",
    target: "必須。表示先。例 `target: E-EmailInput.error`",
    message: "必須。エラーコード一覧に記載する文言。",
    display: "必須。表示方法。例 `display: inline`",
    tone: "文言が示す意味。例 `tone: danger`",
    description: "原因や対処方法などの説明。"
  },
  "element.tab-item.property": {
    panel: "選択したときに表示する領域。例 `panel: L-ProfilePanel`",
    action: "選択時に呼ぶ操作の ID。",
    "active when": "このタブを選択中にする条件。"
  },
  "element.accordion-item.property": {
    panel: "展開する領域。例 `panel: L-SavedFiltersPanel`",
    action: "開閉時に呼ぶ操作の ID。",
    "open when": "この項目を開いて表示する条件。"
  },
  "element.action-menu-item.property": {
    action: "選択時に呼ぶ操作の ID。",
    tone: "操作の意味。例 `tone: danger`",
    "disabled when": "この項目を選択できなくする条件。"
  },
  "element.display-value-property": {
    value: "表示する値。", label: "入力欄やボタンの名前。", placeholder: "未入力時に表示する記入例。",
    text: "表示する本文。", message: "利用者に伝えるメッセージ。", hint: "入力方法などの補足。",
    href: "リンクの移動先。", src: "画像などの参照先。", alt: "画像を説明する代替テキスト。"
  },
  "element.display-value-metadata": {
    kind: "固定文言やデータ参照など、値の種類。", source: "値の取得元。", format: "日付などの表示書式。"
  },
  "history-field.property": {
    label: "履歴の列名。例 `label: Ticket`",
    required: "各版に記入が必要なら `true`。",
    type: "文字列なら `string`、日付を検査する場合は `date`。"
  }
};
