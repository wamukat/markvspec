---
id: SCR-LANTERN-OBSERVATORY-JA
type: screen
title: 望遠鏡の観測枠を予約
locale: ja
---

# SCR-LANTERN-OBSERVATORY-JA 望遠鏡の観測枠を予約

架空の灯峰天文台で、来館者は望遠鏡の観測枠を選ぶ。観測計画を表示するときにドームで観測できるかを判定する。
その後に状況が変わることがあるため、予約を記録する前にもう一度判定する。

## States

- schedule*
- plan
- reserved
- session-error
- schedule-error

## Layout: desktop

### L1:L-Session 望遠鏡の観測枠

- stack

#### Items

- E-Title
- E-Plan
- E-Reserve
- E-Reserved
- E-SessionError
- E-Recheck
- E-ScheduleError

## Elements

### E-Title Heading

- level: 1
- label: 灯峰天文台

### E-Plan Button

- label: 観測条件を確認
- visible when: schedule
- action: A-Plan

### E-Reserve Button

- label: この観測枠を予約
- visible when: plan
- action: A-Reserve

### E-Reserved Paragraph

- text: 望遠鏡の観測枠を予約しました。
- visible when: reserved

### E-SessionError Banner

- tone: danger
- text: この枠は予約できませんでした。観測条件をもう一度確認してください。
- visible when: session-error

### E-Recheck Button

- label: この枠を再確認
- visible when: session-error
- action: A-Plan

### E-ScheduleError Banner

- tone: danger
- text: この観測枠は取り消されました。別の枠を選んでください。
- visible when: schedule-error

## Actions

### A3:A-Plan 観測条件を確認する

#### From

- schedule
- session-error

#### P1: Process 選択した観測枠を読み取る

- case: selected
  - description: 一覧で選んだ行、または再確認する観測枠のキーを読み取る。
  - continue

#### P2: Process 観測計画を要求する

- request:
  - method: GET
  - path: /observatory/sessions/plan
- check: R-DomeReadiness
  - when: 天文台のセンサーから新しい観測データを受け取った後。
  - passed: 選択した枠の観測計画を表示する。
  - violation: 最初に違反した観測条件を応答に含める。
- case: sent
  - continue

#### P3: Process 観測計画の応答を表示する

- receive:
  - response: A-Plan.P2.response
- case: success
  - description: 観測計画を表示し、予約に進めるようにする。
  - state: plan
  - stop
- case: failure
  - includes violation: R-DomeReadiness
  - description: 観測枠が残っていれば、その枠に失敗理由を表示する。観測条件の違反またはセンサーデータの欠落（SIGNAL）が理由になり得る。
  - state: session-error
  - stop
- case: removed
  - includes violation: R-DomeReadiness
  - description: 判定中に観測枠が取り消された場合は、日程の変更を表示する。応答には観測条件の違反が含まれることもある。
  - state: schedule-error
  - stop

### A5:A-Reserve 観測枠を予約する

#### From

- plan

#### P1: Process 予約を要求する

- request:
  - method: POST
  - path: /observatory/sessions/reserve
- case: live
  - description: ドームのセンサーから新しい観測データを取得する。取得できなければ SIGNAL を返す。
  - check: R-DomeReadiness
    - when: 新しい観測データが届いた後、予約を記録する前。
    - passed: ドーム制御装置が観測を許可している間に予約を記録する。
    - violation: 最初に違反した観測条件を返し、観測枠は予約可能なままにする。
  - continue
- case: paused
  - description: 職員がその夜の観測を中止していた場合は、センサーを確認せず PAUSE を返す。
  - continue

#### P2: Process 予約の応答を表示する

- receive:
  - response: A-Reserve.P1.response
- case: success
  - description: 望遠鏡の観測枠を予約できたことを表示する。
  - state: reserved
  - stop
- case: failure
  - includes violation: R-DomeReadiness
  - description: 予約できなかった枠を表示する。センサーデータの欠落時は SIGNAL を返す。判定通過後、予約を記録する前にカバーがロックされると、制御装置から SHUTTER が返ることがある。この応答とカバーの判定違反では、どちらも COVER を表示する。職員による観測中止（PAUSE）もここで扱う。
  - state: session-error
  - stop

## Preview Scenarios

### plan-session-error

- state: session-error
- cases:
  - A-Plan.P3.failure

### plan-schedule-error

- state: schedule-error
- cases:
  - A-Plan.P3.removed

### reservation-session-error

- state: session-error
- cases:
  - A-Reserve.P2.failure

## Business Rules

### R4:R-DomeReadiness ドームの観測可否

- description: 観測枠に割り当てられたドームのセンサーデータで判定する。
- first violation:
  - R-Wind
  - R-Twilight
  - R-Cover
- effect: 最初に違反したルールのメッセージコードを観測不可の理由として使う。

### R5:R-Wind 強風

- when: 過去1分間に記録した最大瞬間風速が秒速12メートル以上。
- message: GUST

### R6:R-Twilight 空が明るすぎる

- when: 観測開始時に太陽の高度がマイナス8度より高い。
- message: GLOW

### R7:R-Cover 保護カバーがロック中

- when: センサーが引き続き保護カバーのロックを検知している。
- message: COVER
