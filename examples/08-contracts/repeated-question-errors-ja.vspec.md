---
id: SCR-QUESTIONNAIRE-RESTORE-JA
type: screen
title: 質問票の回答の復元
route: /questionnaire/entry
locale: ja
---

# SCR-QUESTIONNAIRE-RESTORE-JA 質問票の回答の復元

「reordered-after-error」と「all-questions-returned」を切り替えると、再取得した質問の表示順や件数が変わっても、保持した質問IDに対応する回答欄にエラーが出ることを確認できます。入力送信では、質問ごとに未選択を含む全候補を送ります。

## States

- before-load+
- both*
- questions-only
- interests-only
- empty
- questions-error
- input-error
- definition-changed
- changed-questions
- changed-interests
- changed-empty
- fetch-error

## Layout: desktop

### L1:L-Page 質問票の入力フォーム

- stack

#### Items

- E-Title
- E-FetchError
- L-Form

### L2:L-Form 質問票の入力フォーム

- stack
- hidden when: fetch-error

#### Items

- E-VersionNotice
- E-Empty
- L-Question
- E-Interests
- L-Interest
- E-Review

### L3:L-Question 質問1件

- stack
- visible when: both
- visible when: questions-only
- visible when: questions-error
- visible when: input-error
- visible when: definition-changed
- visible when: changed-questions
- repeat:
  - src: ${data.questionList}

#### Items

- E-QuestionText
- E-Required
- E-Answer

### L4:L-Interest 興味・関心1件

- stack
- visible when: both
- visible when: interests-only
- visible when: input-error
- visible when: definition-changed
- visible when: changed-interests
- repeat:
  - src: ${data.interestList}

#### Items

- E-InterestCheckbox

## Layout: mobile

### L1:L-Page 質問票の入力フォーム

- stack

#### Items

- E-Title
- E-FetchError
- L-Form

### L2:L-Form 質問票の入力フォーム

- stack
- hidden when: fetch-error

#### Items

- E-VersionNotice
- E-Empty
- L-Question
- E-Interests
- L-Interest
- E-Review

### L3:L-Question 質問1件

- stack
- visible when: both
- visible when: questions-only
- visible when: questions-error
- visible when: input-error
- visible when: definition-changed
- visible when: changed-questions
- repeat:
  - src: ${data.questionList}

#### Items

- E-QuestionText
- E-Required
- E-Answer

### L4:L-Interest 興味・関心1件

- stack
- visible when: both
- visible when: interests-only
- visible when: input-error
- visible when: definition-changed
- visible when: changed-interests
- repeat:
  - src: ${data.interestList}

#### Items

- E-InterestCheckbox

## Elements

### E-Title Heading

- level: 1
- label: 質問票の回答の復元

### E-FetchError Paragraph

- text: 質問票を読み込めませんでした。再度お試しください。
- tone: danger
- visible when: fetch-error

### E-VersionNotice Paragraph

- text: 質問票の定義が変更されました。新しい質問をご確認ください。
- tone: warning
- visible when: definition-changed
- visible when: changed-questions
- visible when: changed-interests
- visible when: changed-empty

### E-Empty Text

- value: 回答できる質問や興味・関心はありません。
- visible when: empty
- visible when: changed-empty

### E-QuestionText Text

- text: ${row.questionContent}

### E-Required Badge

- label: 必須
- visible when: ${row.hissuKbn} = "1"

### E-Answer ChoiceGroup

- multiple when: ${row.multiSelect}
- options:
  - src: ${row.answerOptions}
  - label: answerContent
  - value: answerId
  - selected: defaultSelected

### E-Interests Heading

- level: 2
- label: 興味・関心
- visible when: both
- visible when: interests-only
- visible when: input-error
- visible when: definition-changed
- visible when: changed-interests

### E-InterestCheckbox Checkbox

- label: ${row.attrName}
- checked: ${row.selected}

### E-Review Button

- label: 確認する
- variant: primary
- action: A-Review
- disabled when: empty
- disabled when: changed-empty

## Events

- page.load: A-Load

## Actions

### A1:A-Load 質問票を開く

#### From

- before-load

#### P1: Process 質問と興味・関心を取得する

- request:
  - method: GET
  - path: /questionnaire/entry
- case: sent
  - description: 認証済み会員の現在の質問と興味・関心を1回取得する。正常取得時に、会員セッションの保持定義を置き換える。R2 に従って表示行を整え、入力エラーから戻ったときは R3 に従って保持入力を ID で復元する。
  - continue

#### P2: Process 取得結果を復元して表示する

- receive:
  - response: A-Load.P1.response
- case: both
  - response: 200 OK
  - description: 両一覧に項目があり、項目エラーもない。
  - state: both
  - stop
- case: questions-only
  - response: 200 OK
  - description: 質問だけがあり、項目エラーもない。
  - state: questions-only
  - stop
- case: interests-only
  - response: 200 OK
  - description: 興味・関心だけがあり、項目エラーもない。
  - state: interests-only
  - stop
- case: no-items
  - response: 200 OK
  - description: 両一覧が空のため、確認ボタンを無効にする。
  - state: empty
  - stop
- case: questions-error
  - response: 400 必須回答なし
  - description: 質問だけの再取得に成功した。回答を復元し、保持した項目エラーを質問 ID が一致する回答欄の直下に表示する。
  - state: questions-error
  - display:
    - target: E-Answer.error
    - message: V-RequiredQuestion.messages
    - match by: questionId
  - stop
- case: input-error
  - response: 400 必須回答なし
  - description: 両一覧の再取得に成功した。回答と興味・関心を ID で復元し、保持した項目エラーを質問 ID が一致する回答欄の直下に表示する。
  - state: input-error
  - display:
    - target: E-Answer.error
    - message: V-RequiredQuestion.messages
    - match by: questionId
  - stop
- case: questions-removed-interests-remain
  - response: 400 必須回答なし
  - description: 再取得に成功したが質問がすべて消え、興味・関心だけが残った。確認ボタンは操作できる。保持した違反キーに対応する回答欄はない。
  - state: interests-only
  - display:
    - target: E-Answer.error
    - message: V-RequiredQuestion.messages
    - match by: questionId
  - stop
- case: questions-removed-no-items
  - response: 400 必須回答なし
  - description: 再取得に成功したが両一覧は空になった。確認ボタンを無効にする。保持した違反キーに対応する回答欄はない。
  - state: empty
  - display:
    - target: E-Answer.error
    - message: V-RequiredQuestion.messages
    - match by: questionId
  - stop
- case: definition-changed
  - response: 200 OK
  - description: 定義変更後の最初の入力 GET で案内を消費し、現在の一覧を初期選択で表示する。両一覧に項目がある。
  - state: definition-changed
  - stop
- case: changed-questions
  - response: 200 OK
  - description: 同じ案内を一度消費する。質問だけがあり、初期選択を使う。
  - state: changed-questions
  - stop
- case: changed-interests
  - response: 200 OK
  - description: 同じ案内を一度消費する。興味・関心だけがあり、初期選択を使う。
  - state: changed-interests
  - stop
- case: changed-empty
  - response: 200 OK
  - description: 同じ案内を一度消費する。両一覧が空のため、確認ボタンを無効にする。
  - state: changed-empty
  - stop
- case: fetch-failed
  - response: 4xx / 5xx
  - description: 取得障害の HTTP ステータスを返す。画面タイトルと取得エラーを表示し、入力フォームを隠す。
  - state: fetch-error
  - stop

### A5:A-Review 確認用の回答を送る

#### From

- both
- questions-only
- interests-only
- questions-error
- input-error
- definition-changed
- changed-questions
- changed-interests

#### P1: Process フォームの入力内容を送信する

- request:
  - method: POST
  - path: /questionnaire/entry
  - params:
    - definitionVersion: 入力 GET で受け取った定義の版
    - questionList[].questionId: 質問の ID
    - questionList[].questionContent: 同じ ID の質問文
    - questionList[].answerOptions[].answerId: 未選択を含む同じ質問の全候補の ID
    - questionList[].answerOptions[].answerContent: 同じ候補の表示名
    - questionList[].chosenOptionIds: E-Answer.value
    - interestList[].attrId: 未チェックの行を含む全属性の ID
    - interestList[].attrName: 同じ属性の表示名
    - interestList[].interestFlg: "1"
      - send when: E-InterestCheckbox.checked
- case: missing-definition
  - description: 保持定義がなければ、送信入力を保存せず、案内を追加せずに入力 GET へ戻る。
  - navigate: /questionnaire/entry
  - stop
- case: definition-changed
  - description: 保持定義があれば空定義の判定より先に V3 を行う。版が未指定・空・不一致なら、保持入力と項目エラーを削除し、一度だけ表示する案内を保持して入力 GET へ戻る。
  - navigate: /questionnaire/entry
  - stop
- case: empty-definition
  - description: V3 を通過しても保持定義に質問も属性 ID もなければ、送信入力を保存せず、案内を追加せずに入力 GET へ戻る。
  - navigate: /questionnaire/entry
  - stop
- case: sent
  - description: V3 を通過し保持定義に項目があれば、R1 の定義を適用した入力を保持して V2 を実行する。
  - continue

#### P2: Process サーバーの検査結果を反映する

- case: required-violation
  - description: 未回答の必須質問すべての ID とメッセージを保持し、HTTP 302 で入力 GET に戻る。入力 GET は両一覧を1回取得し、再取得に成功して項目エラーが残っていれば HTTP 400 を返す。
  - navigate: /questionnaire/entry
  - stop
- case: valid
  - description: 定義外の送信行を除いたあと空になった場合も、入力を確認 GET 用に保持する。確認 GET は保持入力を使い、一覧取得は省く。登録は確認画面の別操作で行う。
  - navigate: /questionnaire/review
  - stop

## Preview Scenarios

### both

- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q1
        - questionContent: よく利用する時間帯
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: D
            - answerContent: 午後
            - defaultSelected: false
          - row:
            - answerId: E
            - answerContent: 夕方
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: 主な移動手段
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: false
      - row:
        - questionId: Q3
        - questionContent: 利用する施設
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C1
            - answerContent: 体育館
            - defaultSelected: true
          - row:
            - answerId: C2
            - answerContent: 体育館
            - defaultSelected: true
          - row:
            - answerId: C3
            - answerContent: 図書館
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I1
        - attrName: 写真
        - selected: false
      - row:
        - attrId: I2
        - attrName: 園芸
        - selected: true

### questions-error

- samples:
  - V-RequiredQuestion:
    - rows:
      - row:
        - questionId: Q1
      - row:
        - questionId: Q2

### reordered-after-error

- state: questions-error
- cases:
  - A-Load.P2.questions-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q3
        - questionContent: 利用する施設
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C1
            - answerContent: 体育館
            - defaultSelected: false
          - row:
            - answerId: C2
            - answerContent: 体育館
            - defaultSelected: false
          - row:
            - answerId: C3
            - answerContent: 図書館
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: 主な移動手段
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: false

### all-questions-returned

- state: questions-error
- cases:
  - A-Load.P2.questions-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q3
        - questionContent: 利用する施設
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C1
            - answerContent: 体育館
            - defaultSelected: false
          - row:
            - answerId: C2
            - answerContent: 体育館
            - defaultSelected: false
          - row:
            - answerId: C3
            - answerContent: 図書館
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: 主な移動手段
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: false
      - row:
        - questionId: Q1
        - questionContent: よく利用する時間帯
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: D
            - answerContent: 午後
            - defaultSelected: false
          - row:
            - answerId: E
            - answerContent: 夕方
            - defaultSelected: false

### duplicate-question-after-error

- state: questions-error
- cases:
  - A-Load.P2.questions-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q3
        - questionContent: 利用する施設
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C1
            - answerContent: 体育館
            - defaultSelected: false
          - row:
            - answerId: C2
            - answerContent: 体育館
            - defaultSelected: false
          - row:
            - answerId: C3
            - answerContent: 図書館
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: 主な移動手段
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: 主な移動手段（再掲）
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: false

### both-lists-after-error

- state: input-error
- cases:
  - A-Load.P2.input-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q3
        - questionContent: 利用する施設
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C1
            - answerContent: 体育館
            - defaultSelected: false
          - row:
            - answerId: C2
            - answerContent: 体育館
            - defaultSelected: false
          - row:
            - answerId: C3
            - answerContent: 図書館
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: 主な移動手段
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I1
        - attrName: 写真
        - selected: false
      - row:
        - attrId: I2
        - attrName: 園芸
        - selected: true
  - V-RequiredQuestion:
    - rows:
      - row:
        - questionId: Q1
      - row:
        - questionId: Q2

### questions-removed-interests-remain

- state: interests-only
- cases:
  - A-Load.P2.questions-removed-interests-remain
- samples:
  - L-Question:
    - rows: []
  - L-Interest:
    - rows:
      - row:
        - attrId: I1
        - attrName: 写真
        - selected: false
      - row:
        - attrId: I2
        - attrName: 園芸
        - selected: true
  - V-RequiredQuestion:
    - rows:
      - row:
        - questionId: Q1
      - row:
        - questionId: Q2

### questions-removed-no-items

- state: empty
- cases:
  - A-Load.P2.questions-removed-no-items
- samples:
  - L-Question:
    - rows: []
  - L-Interest:
    - rows: []
  - V-RequiredQuestion:
    - rows:
      - row:
        - questionId: Q1
      - row:
        - questionId: Q2

### violation-keys-unspecified

- state: input-error
- cases:
  - A-Load.P2.input-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q2
        - questionContent: 主な移動手段
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I1
        - attrName: 写真
        - selected: false
      - row:
        - attrId: I2
        - attrName: 園芸
        - selected: true

### no-violation-keys

- state: input-error
- cases:
  - A-Load.P2.input-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q2
        - questionContent: 主な移動手段
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I1
        - attrName: 写真
        - selected: false
      - row:
        - attrId: I2
        - attrName: 園芸
        - selected: true
  - V-RequiredQuestion:
    - rows: []

### display-rows-unspecified

- state: questions-error
- cases:
  - A-Load.P2.questions-error

### selection-mode-unspecified

- state: questions-error
- cases:
  - A-Load.P2.questions-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q2
        - questionContent: 主な移動手段
        - hissuKbn: "1"
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: false

### empty-selection-vs-empty-id

- state: questions-only
- cases:
  - A-Load.P2.questions-only
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q4
        - questionContent: 空文字 ID を選択
        - hissuKbn: "0"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: ""
            - answerContent: 指定なし
            - defaultSelected: true
      - row:
        - questionId: Q5
        - questionContent: 選択なし
        - hissuKbn: "0"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: ""
            - answerContent: 指定なし
            - defaultSelected: false

### changed-after-other-tab

- state: definition-changed
- cases:
  - A-Load.P2.definition-changed
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q1
        - questionContent: よく利用する時間帯
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: D
            - answerContent: 午後
            - defaultSelected: false
          - row:
            - answerId: E
            - answerContent: 夕方
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: 主な移動手段
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: false
      - row:
        - questionId: Q3
        - questionContent: 利用する施設
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C1
            - answerContent: 体育館
            - defaultSelected: true
          - row:
            - answerId: C2
            - answerContent: 体育館
            - defaultSelected: true
          - row:
            - answerId: C3
            - answerContent: 図書館
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I1
        - attrName: 写真
        - selected: false
      - row:
        - attrId: I2
        - attrName: 園芸
        - selected: true

### changed-no-items

- state: changed-empty
- cases:
  - A-Load.P2.changed-empty
- samples:
  - L-Question:
    - rows: []
  - L-Interest:
    - rows: []

### reload-failed

- state: fetch-error
- cases:
  - A-Load.P2.fetch-failed

## Validations

### V2:V-RequiredQuestion 必須質問の回答確認

- target: E-Answer
- run: server
- when: 入力 POST で V3 を通過し、保持定義に項目がある。
- check: 保持定義にある必須質問すべてに回答があること。
- rules:
  - 空白でない質問 ID を持つ保持質問を使う。同じ ID が複数あれば先頭定義の必須区分を採る。保持定義にない送信行を除く。
  - 送信されなかった必須質問は未回答とする。
  - 同じ質問で送信された候補 ID に含まれる選択 ID だけを回答とする。この検査の候補一覧は送信内容から取る。
  - 未回答の必須質問の ID を全件記録する。任意の空欄は許容する。
- messages:
  - この質問に回答してください。

### V3:V-DefinitionVersion 質問票の定義の版

- target: definitionVersion
- run: server
- when: 保持定義がある。空定義の判定と V2 より前に行う。
- check: 送信された版が指定され、空でなく、保持定義の版と一致すること。

## Business Rules

### R1:R-RetainedDefinition 採用する定義

- description: 会員 ID は認証済みセッションから取得する。正常な入力 GET で質問 ID・質問文・必須区分と属性 ID を保持する。保持定義から空白 ID を除く。ID のない表示行があっても、必須判定には保持した質問定義を使う。
- description: 質問 ID・質問文・必須区分と属性 ID を順序付きで使って版を求める。候補の ID・表示名と選択内容の変更は版に影響しない。

### R2:R-PrepareRows 表示と送信に使う行を整える

- description: ID と表示名がともに空白の候補を除く。質問 ID と質問文がともに空白で候補も残らない質問を除く。属性 ID と表示名がともに空白の興味・関心を除く。
- description: 入力区分が "1" のときに複数選択にする。必須区分が "1" のときに必須印を付ける。候補の初期選択はフラグが "1" または大文字小文字を問わず "true" のとき。興味・関心はフラグが "1" のときだけ初期選択する。

### R3:R-RestoreInput 保持入力を ID で復元する

- description: 既存の質問 ID の初期選択を、保持した候補 ID の集合で置き換える。全解除を復元する。既存の質問に加わった候補は、保持した ID に含まれなければ選択しない。新しい質問 ID には現在の初期選択を使う。保持入力で同じ ID が重複したら後の値を使う。
- description: 同じ属性 ID の選択と解除を保持入力から復元する。新しい属性 ID には現在の初期選択を使う。保持入力で同じ ID が重複したら後の値を使う。

## Notes

### 表示例の確認

送信時点では、必須の Q1 の行が未送信です。必須の Q2 は候補に A だけを送り、選択 ID は B なので未回答です。Q3 は任意で空欄を許容します。Q2 を A に修正しても Q1 の違反は残ります。Q1 にも有効な回答を送ると V2 を通過し、確認画面に進みます。

`reordered-after-error` の再取得結果は Q3、Q2 の順です。Q1 は表示先がなく、Q2 のラジオ選択肢の直下に文言が出ます。`all-questions-returned` の並びは Q3、Q2、Q1 で、2行目と3行目の両方に同じ文言が出ます。`duplicate-question-after-error` では Q2 の2行に出ます。`both-lists-after-error` では Q2 に表示され、興味・関心の選択と解除は属性 ID で復元されます。`questions-removed-interests-remain` と `questions-removed-no-items` を比べると、質問がすべて消えたときの確認ボタンの違いが分かります。`reload-failed` はフォームの代わりに取得エラーを表示します。

`violation-keys-unspecified` と `no-violation-keys` は、同じ Q2 の表示行で違反キーの未提示と明示0件を比較できます。`display-rows-unspecified` は違反キーだけを与えた例です。`selection-mode-unspecified` では候補を示し、選択方式を未提示にしています。各ケースで提示した情報は操作詳細から確認できます。

### HTTP 送信例

添字は質問と候補の親子関係を示します。Q3 の先頭2件は同じ名前でも ID が異なり、両方を選ぶと次の値を送ります。

```text
questionList[2].questionId = Q3
questionList[2].questionContent = 利用する施設
questionList[2].answerOptions[0].answerId = C1
questionList[2].answerOptions[0].answerContent = 体育館
questionList[2].answerOptions[1].answerId = C2
questionList[2].answerOptions[1].answerContent = 体育館
questionList[2].answerOptions[2].answerId = C3
questionList[2].answerOptions[2].answerContent = 図書館
questionList[2].chosenOptionIds = C1
questionList[2].chosenOptionIds = C2
```

Q3 を全解除すると、末尾2行の `chosenOptionIds` だけを省きます。原稿では同名キーを1回宣言します。単一選択で送る選択 ID は最大1件です。`empty-selection-vs-empty-id` の1問目は空文字 ID を選択しており、空値の `chosenOptionIds` を1件送ります。2問目は未選択のためキーを省きます。ここで示す違いは UI と HTTP 値までです。サーバーが空値1件を空リストに変換する場合もあります。

興味・関心を解除した行も `attrId` と `attrName` を送ります。その行の `interestFlg` は省きます。表示用の `selected` がチェック状態を表し、チェック行では `interestFlg=1` を送ります。

一覧の取得は入力 GET で行います。別タブ B が保持定義を更新したあとにタブ A が送信すると、タブ A は V3 で差し戻され、保持入力と項目エラーが削除されます。次の入力 GET で定義変更の案内を一度だけ表示します。表示行があっても空白 ID を除外した保持定義が空になることがあります。確認ボタンは表示行の有無で操作でき、送信後は保持定義と必須回答を検査します。
