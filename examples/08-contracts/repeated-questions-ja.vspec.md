---
id: SCR-REPEATED-QUESTIONS-JA
type: screen
title: 質問と興味・関心
locale: ja
---

# SCR-REPEATED-QUESTIONS-JA 質問と興味・関心

表示例を切り替えると、質問数、選択方式、復元後の選択を比較できます。表示例には整形済みのデータを指定します。

## States

- both*
- questions-only
- interests-only
- empty

## Layout: desktop

### L1:L-Page 設定フォーム

- stack

#### Items

- E-Title
- E-Empty
- L-Question
- E-Interests
- L-Interest
- E-Review

### L2:L-Question 質問1件

- stack
- visible when: both
- visible when: questions-only
- repeat:
  - src: ${data.questionList}
- description: 質問一覧は設定データの取得結果をもとに整形する。保持入力から戻った場合は復元ルールを適用する。必須印と保持する質問定義に同じ必須区分を使う。

#### Items

- E-QuestionText
- E-RequiredBadge
- E-Answer

### L3:L-Interest 興味・関心1件

- stack
- visible when: both
- visible when: interests-only
- repeat:
  - src: ${data.interestList}
- description: 興味・関心は同じ取得結果に含まれる別の一覧を整形し、復元時は保持選択を適用する。

#### Items

- E-InterestCheckbox

## Elements

### E-Title Heading

- level: 1
- label: 質問と興味・関心

### E-Empty Text

- text: 回答できる質問や興味・関心はありません。
- visible when: empty

### E-QuestionText Text

- text: ${row.questionContent}

### E-RequiredBadge Badge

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

### E-InterestCheckbox Checkbox

- label: ${row.attrName}
- checked: ${row.selected}

### E-Review Button

- label: 確認する
- variant: primary
- disabled when: empty

## Form Groups

### F-Preferences 質問と興味・関心

- fields:
  - E-Answer
  - E-InterestCheckbox

## Preview Scenarios

### questions-one

- state: questions-only
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q-TRAVEL
        - questionContent: 主な移動手段
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: 自転車
            - defaultSelected: false
  - L-Interest:
    - rows: []

### questions-two-single

- state: questions-only
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q-TRAVEL
        - questionContent: 主な移動手段
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: 自転車
            - defaultSelected: false
      - row:
        - questionId: Q-TIME
        - questionContent: 利用しやすい時間帯
        - hissuKbn: "0"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 午前
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: 午後
            - defaultSelected: false
  - L-Interest:
    - rows: []

### questions-mixed

- state: questions-only
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q-TRAVEL
        - questionContent: 主な移動手段
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: 自転車
            - defaultSelected: false
      - row:
        - questionId: Q-FACILITIES
        - questionContent: 利用する施設
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 体育館
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: 図書館
            - defaultSelected: false
          - row:
            - answerId: C
            - answerContent: 図書館
            - defaultSelected: true
          - row:
            - answerId: D
            - answerContent: プール
            - defaultSelected: false
          - row:
            - answerId: E
            - answerContent: 会議室
            - defaultSelected: false
  - L-Interest:
    - rows: []

### interests-example

- state: interests-only
- samples:
  - L-Question:
    - rows: []
  - L-Interest:
    - rows:
      - row:
        - attrId: I-GARDEN
        - attrName: 園芸
        - selected: false
      - row:
        - attrId: I-PHOTO
        - attrName: 写真
        - selected: true

### both-lists

- state: both
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q-TRAVEL
        - questionContent: 主な移動手段
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 徒歩
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: 自転車
            - defaultSelected: false
      - row:
        - questionId: Q-FACILITIES
        - questionContent: 利用する施設
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 体育館
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: 図書館
            - defaultSelected: false
          - row:
            - answerId: C
            - answerContent: 図書館
            - defaultSelected: true
          - row:
            - answerId: D
            - answerContent: プール
            - defaultSelected: false
          - row:
            - answerId: E
            - answerContent: 会議室
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I-GARDEN
        - attrName: 園芸
        - selected: false
      - row:
        - attrId: I-PHOTO
        - attrName: 写真
        - selected: true

### none

- state: empty
- samples:
  - L-Question:
    - rows: []
  - L-Interest:
    - rows: []

### restored

- state: both
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q-FACILITIES
        - questionContent: 利用する施設
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C
            - answerContent: 図書館
            - defaultSelected: false
          - row:
            - answerId: A
            - answerContent: 体育館
            - defaultSelected: false
          - row:
            - answerId: B
            - answerContent: 図書館
            - defaultSelected: false
          - row:
            - answerId: F
            - answerContent: スタジオ
            - defaultSelected: false
          - row:
            - answerId: D
            - answerContent: プール
            - defaultSelected: false
      - row:
        - questionId: Q-NEWS
        - questionContent: お知らせの頻度
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 月1回
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: 3か月ごと
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I-PHOTO
        - attrName: 写真
        - selected: false
      - row:
        - attrId: I-MUSIC
        - attrName: 音楽
        - selected: true

### unknown-values

- state: both
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q-DRAFT
        - questionContent: 希望する活動
        - hissuKbn: 1
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: 読書
          - row:
            - answerId: B
            - answerContent: 散歩
            - defaultSelected: false
      - row:
        - questionId: Q-NO-OPTIONS
        - questionContent: 今後の活動
        - hissuKbn: "0"
        - multiSelect: false
        - answerOptions: []
  - L-Interest:
    - rows:
      - row:
        - attrId: I-GARDEN
        - attrName: 園芸
      - row:
        - attrId: I-PHOTO
        - attrName: 写真
        - selected: false

### unspecified-lists

- state: both
- samples:
  - E-Title: 質問と興味・関心

## Business Rules

### R1:R-PrepareRows 一覧を画面表示用に整形する

- description: 候補IDと候補名が両方とも空白の候補を除く。質問IDと質問文が両方とも空白で候補も残らない質問を除く。属性IDと属性名が両方とも空白の興味・関心を除く。
- description: 入力区分が文字列の "1" の場合は複数選択とし、それ以外は単一選択とする。必須区分が文字列の "1" の場合は必須とする。
- description: 候補の初期値は選択フラグが "1" または大文字小文字を問わず "true" の場合に選択済みとする。興味・関心はフラグが "1" の場合だけ選択済みとする。

### R2:R-RestoreInput ID で保持選択を復元する

- description: 既存の質問では同じ質問IDの保持回答IDで初期選択を置き換える。全解除は全解除のままにする。既存質問に追加された候補は、そのIDが保持回答になければ未選択とする。新しい質問IDは初期選択を使う。同じIDの保持入力が重なれば最後の値を使う。
- description: 既存の興味・関心には同じ属性IDの保持選択または解除を反映する。新しい属性IDは初期値を使う。

## Notes

`restored` では施設の回答を全解除した。候補は並べ替えられ、会議室は削除され、スタジオは未選択で追加された。移動手段の質問は削除され、お知らせの質問は初期選択付きで追加された。写真は保持入力で解除され、園芸は削除され、音楽は初期選択付きで追加された。

「確認する」は `empty` 状態だけで無効とする。必須印は質問定義を表す。確認操作後の送信と検査は、送信の仕様で定める。
