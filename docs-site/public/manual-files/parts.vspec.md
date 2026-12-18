---
id: SCR-PARTS
type: screen
title: 申込画面の部品
locale: ja
---

# SCR-PARTS 申込画面の部品

## States

- ready*

## Layout: desktop

### L-Page 部品

- stack

#### Items

- E-RadioGroup
- E-Select
- E-CheckboxGroup
- E-MultiSelect
- E-Checkbox
- E-Switch
- E-Input
- E-Textarea
- E-NumberInput
- E-DateInput
- E-DatePicker
- E-TimeInput
- E-FileInput
- E-FileUpload
- E-Button
- E-Link
- E-ActionMenu
- E-Spinner
- E-Banner
- E-Toast
- E-Badge
- E-Dialog
- E-Tooltip
- E-Popover
- E-Tabs
- E-Accordion
- E-Disclosure
- E-Heading
- E-Text
- E-Paragraph
- E-Image
- E-Icon
- E-Divider
- E-List
- E-Table

### L-Plan Plan

- stack

#### Items

- E-Text

### L-Pay Pay

- stack

#### Items

- E-Text

### L-Gift Gift

- stack

#### Items

- E-Text

### L-Note Note

- stack

#### Items

- E-Text

### L-Detail Detail

- stack

#### Items

- E-Text

## Elements

### E-RadioGroup RadioGroup

- initial value: 月払い
- options:
  - 月払い
  - 年払い

### E-Select Select

- initial value: 年払い
- options:
  - 月払い
  - 年払い

### E-CheckboxGroup CheckboxGroup

- initial value: メール
- options:
  - メール
  - アプリ

### E-MultiSelect MultiSelect

- initial value: 入門
- options:
  - 入門
  - 応用
  - 実践

### E-Checkbox Checkbox

- label: 規約に同意する

### E-Switch Switch

- label: 自動更新
- initial value: true

### E-Input Input

- type: email
- placeholder: name@example.com

### E-Textarea Textarea

- rows: 3
- placeholder: ご要望

### E-NumberInput NumberInput

- min: 1
- max: 10
- step: 1
- initial value: 2

### E-DateInput DateInput

- min: 2026-01-01
- initial value: 2026-04-01

### E-DatePicker DatePicker

- initial value: 2026-04-01

### E-TimeInput TimeInput

- initial value: 09:30

### E-FileInput FileInput

- accept: .pdf

### E-FileUpload FileUpload

- accept: .png
- multiple

### E-Button Button

- label: 申込内容を直す
- variant: primary
- action: A-Edit

### E-Link Link

- label: 利用条件
- href: https://example.com/terms

### E-ActionMenu ActionMenu

- label: 操作
- open when: ready
- items:
  - 編集
    - action: A-Edit

### E-Spinner Spinner

- label: 送信中

### E-Banner Banner

- tone: warning
- text: メールを確認してください

### E-Toast Toast

- text: 保存しました
- duration: short
- placement: top-right

### E-Badge Badge

- text: 受付済み
- tone: success

### E-Dialog Dialog

- title: 申込内容の確認
- content: 年払いで申し込みます。
- actions: E-Button

### E-Tooltip Tooltip

- anchor: E-Input
- placement: top
- text: 連絡先を入力

### E-Popover Popover

- anchor: E-Button
- placement: bottom-start
- text: 申込後も変更できます

### E-Tabs Tabs

- items:
  - 契約
    - panel: L-Plan
    - active when: ready
  - 支払い
    - panel: L-Pay

### E-Accordion Accordion

- items:
  - 特典
    - panel: L-Gift
    - open when: ready
  - 注意
    - panel: L-Note

### E-Disclosure Disclosure

- label: 内訳
- panel: L-Detail
- open when: ready

### E-Heading Heading

- level: 2
- text: 申込内容

### E-Text Text

- text: 年間プラン

### E-Paragraph Paragraph

- text: 申込内容を確認し、間違いがあれば前の画面で修正してください。

### E-Image Image

- src: plan.png
- alt: プランの比較図

### E-Icon Icon

- name: user-round
- label: 契約者

### E-Divider Divider

### E-List List

- items: 本人確認, 連絡先の確認

### E-Table Table

- source: data
- Columns:
  - plan: プラン
  - fee: 月額
- sample rows:
  - row:
    - plan: 入門
    - fee: 500
  - row:
    - plan: 応用
    - fee: 800

## Actions

### A-Edit 編集

#### From
- ready

#### P1: Process 内容を表示
- case: success
  - state: ready
