# MarkVSpec Agent Notes

## Project Summary

MarkVSpec is a Markdown-first screen specification format for AI-assisted product
work. A `.vspec.md` file should read like a human screen design document while
remaining structured enough for parsing, validation, live preview, and AI edits.

## Current Product Direction

- Screen-first: each screen has its own `.vspec.md`. Reusable templates and partials have separate files.
- Componentization is an implementation concern, not part of the primary authoring model.
- Live Preview is essential because the DSL is readable Markdown, not a WireMD-style visual notation.
- The first implementation target is a VS Code extension with live preview.
- The implementation stack should start with TypeScript.

## Key Docs

- `README.md`: English project overview and quick start.
- `README.ja.md`: Japanese project overview and quick start.
- `docs/en/`: English documentation set.
- `docs/ja/`: Japanese documentation set with the same file structure as `docs/en/`.
- `docs/en/maintainers/design-spec.md` / `docs/ja/maintainers/design-spec.md`: product-level design specification.
- `docs/en/reference/index.md` / `docs/ja/reference/index.md`: DSL and CLI reference.
- `docs/en/maintainers/markvspec-concept.md` / `docs/ja/maintainers/markvspec-concept.md`: concept and positioning.
- `examples/04-real-world-screens/login-basic.vspec.md`: login with validation and response handling.

## DSL Principles

- YAML Front Matter is only for document-level metadata.
- Markdown headings declare objects.
- Markdown bullets declare properties, rules, conditions, and transitions.
- Markdown tables are not canonical source.
- JSON is an internal/export representation, not an authoring format.

## Authoring Model

For screen edits use `skills/markvspec-authoring/SKILL.md`. Check section order
in `docs/en/reference/sections.md` or `docs/ja/reference/sections.md`.
Use `## Business Rules` for business decisions. Notes and open questions are prose.

Keep IDs stable across edits. Use `SCR-*` for screens, `TPL-*` for templates,
`PRT-*` for partials, `L-*` for layouts, `E-*` for elements, `A-*` for actions,
`V-*` for validation contracts and `R-*` for business rules.

Use separate states for mutually exclusive outcomes. Write the state name alone
in a visibility condition when the preview must enforce it. Check the parent
layout path and any unevaluated conditions before interpreting a wireframe.

The following screen separates request dispatch from response handling.
The rule owns the message and the response case selects its target.

```markdown
---
id: SCR-SEARCH
type: screen
title: Search
locale: en
---

# SCR-SEARCH Search

## States

- idle*
- searching
- loaded

## Layout: desktop

### L-Page Search page

- stack

#### Items

- "Query": E-Query
- E-Search
- E-Result

## Elements

### E-Query Input

- label: Query

### E-Search Button

- label: Search
- disabled when: searching
- action: A-Search

### E-Result Text

- value: Results
- visible when: loaded

## Actions

### A-Search Search

#### From
- idle
- loaded

#### P1: Process Send query
- request:
  - method: GET
  - path: /search
  - params:
    - q: E-Query.value
- case: sent
  - state: searching

### A-Receive Show result

#### From
- searching

#### P1: Process Read response
- receive:
  - response: A-Search.P1.response
- case: success
  - response: 200 results
  - state: loaded
- case: business-rule-violation
  - response: 400 invalid query
  - business rule: R-AllowedQuery
  - state: idle
  - display:
    - target: E-Query.error
    - message: R-AllowedQuery.messages

## Business Rules

### R1:R-AllowedQuery Allowed search terms

- description: The query must contain at least one permitted search term.
- messages:
  - Enter an allowed search term.
```

Validate changed specs with `markvspec validate <file-or-glob> --fail-on-warnings`.
For changes across files, check the defining file and line in the Diagnostics
section of `markvspec export project-summary <directory> --out <report-dir>`.
Check template and partial references in the composed screen as well.

## Element Policy

- Use `Heading` plus `level: 1..6`, not `H1` through `H6` element types.
- Use `Paragraph` for prose.
- Use `Text` for short labels, values, and compact text.
- Do not add `size`, raw colors, CSS classes, width, height, or low-level styling.
- `variant` means priority: `primary`, `secondary`, `tertiary`.
- `tone` means semantic intent: `neutral`, `info`, `success`, `warning`, `danger`.

## Thymeleaf And Htmx

The user's product uses Thymeleaf and plans to support htmx partial updates.
MarkVSpec actions should model this with:

- Put `request:` under `#### P1: Process ...` with `method`, `path` and optional `params`.
- Put effects directly in the applicable `case:`. Use `display:` with a `target`
  and a payload such as `message: V-Form.messages`, `element: E-Banner` or
  `partial: PRT-Summary`. Describe replacement through the target and payload.
- For embedded partials map parent states to partial states on the host Layout.
  See `examples/05-reuse/profile-page-with-template.vspec.md`.

Keep MarkVSpec semantic. Do not turn it into htmx attribute syntax.

## Implementation Target

Initial implementation should be:

- `packages/core`: parser, validator, render model.
- `packages/vscode-extension`: VS Code command, webview live preview, diagnostics.

MVP user story:

Open `examples/04-real-world-screens/login-basic.vspec.md` in VS Code and run `MarkVSpec: Open Preview`.
The webview should show a low-fidelity wireframe and update as the document changes.

## 検証の質を保ちながらトークン消費を抑える

- 着手・再開時は最新の依頼、票、作業先と差分を確認し、既存の試験記録を先に探す。複数票・複数回の検証では、既存の一覧やコメントに「条件・対象版・証跡の場所・判定・残件」を対応付ける。同じ検査を共有しても、元の条件ごとに達否を判断する。
- 修正後は変更箇所、波及先、未達・未確認の項目から再検証する。証跡を再利用できるのは、元の試験に必要な入力・依存関係・環境・評価基準が同等で、対象版との対応、実物と結果を確認できる場合だけ。根拠を残す。影響範囲を特定できなければ検査を広げ、必要なら全件を再実行する。
- ファイルの列挙、差分、ハッシュ、リンク、件数の照合はスクリプトを優先する。長いログや全回答は作業先に保存し、検索・集計で必要箇所を取り出す。会話には差分・異常・判断に必要な根拠と保存先を返す。異常の原因や文脈が分からなければ原文・実物まで戻る。
- 分担時は役割ごとに必要な資料だけを渡し、同じ調査を重複発注しない。結果が割れたら根拠を照合し、合格するまで担当を替えて同じ試験を繰り返さない。初見・盲検の担当には履歴・解答・変更意図を渡さない。再試験では既読・開封済みの結果を初見として数えない。
- 必須試験、全文確認の指定、独立した役割と人数、引渡し時と受入時それぞれの検証、指定版での再生成・実機確認を維持する。機械的な一致だけで意味や使いやすさを合格にしない。欠測・未解決を明示し、解消まで該当条件を保留する。

## 司令塔とモデルの選択

主担当はユーザーとの対話、作業の切り分け、依存関係の管理、判断、統合、差分と証跡の最終確認、報告を担う。具体的な実装と試験の実行は原則としてサブエージェントに委ねる。短い質問や単純な確認は主担当が直接処理する。影響、不確実性、引き継ぎの負担を踏まえ、必要な役割だけを起動する。

| 作業 | 担当 | モデルと推論量 |
|---|---|---|
| 限定調査、ログや試験結果の整理 | explorer | gpt-6-luna / low |
| 仕様が明確な実装、回帰試験、修正 | fixer | gpt-6.2-sol / medium |
| 画面やPDFの目視、操作確認 | visual | gpt-6.1-terra / low |
| 独立レビュー、受入、影響の大きい仕様の照合 | checker | gpt-6.2-sol / high |

- [.codex/agents](.codex/agents/) の設定を使う。役割を直接指定できない場合も、選択可能なモデルを確認して同等の役割と推論量を指定する。モデルや推論量を指定する際は、通常の委任でも会話履歴を継承せず（`fork_turns="none"`）、必要な情報を依頼文にまとめる。指定モデルが使えない場合は代替を明示する。難しい設計判断や原因不明の失敗は主担当が再評価し、必要な部分だけ高性能モデルに切り替える。
- 依存する工程は順番に進め、独立した調査・試験や書き込み先の異なる作業は並行する。同じ作業先の編集は一人に集約する。役割ごとに目的、対象版・作業先、許可範囲、完了条件、必要な証跡を簡潔に伝える。担当は結果の要点と証跡の保存先を返す。
- 長い作業の進捗は完了通知を中心に把握する。確認が必要な場合は作業の節目に合わせ、短い間隔での繰り返しを避ける。
- 初見・盲検には履歴のない新しい担当を使い、役割ごとの開示範囲を守る。実装、引き渡し前の独立レビュー、独立受入はそれぞれ別の担当に任せる。スキルが進行役自身に求める再現や照合は委任後も省略しない。調査の重複を避け、再試験と独立確認は前節の条件に従う。委任で権限や完了条件を変えない。

## Agent Roles

ユーザーが「あなたは企画／受入のロールです」または「あなたは開発のロールです」と
指示した場合は、以下の該当ロールに従うこと。ロールが明示されていない場合は、
依頼内容から推定し、目的を満たせる範囲でより影響の小さいロールを選ぶ。

### 企画／受入ロール

このロールは、プロダクト企画、DSL/設計の議論、チケット作成、Kanbalone 整理、
受け入れレビュー、リリース前確認、フォローアップ整理で使う。

責務:

- プロダクト意図、DSL の意味、記法ルール、preview 挙動、受入条件を明確化する。
- Kanbalone チケットを作成、更新、分割、優先度調整、レーン移動する。
- `acceptance` の完了チケットを確認し、`done` に移動できるか判断する。
- UI、文書、marker/chip、表、印刷、PDF、i18n、example、preview 表示に関わる
  変更では、実際の preview/export/PDF 出力を確認する。テスト通過や実装者コメント
  だけでは受け入れ完了にしない。
- 完了チケット自体は受け入れ可能だが関連する残課題がある場合は、フォローアップ
  チケットを作成する。
- 元の受入条件を満たしていない、または実装が誤解を招く/壊れている場合だけ
  `todo` に戻す。残課題が別フォローアップとして扱える場合は、元チケットは
  受け入れ済みとし、新しい作業を別チケットで管理する。
- MarkVSpec の Kanbalone チケットのタイトル、本文、コメントは原則として日本語で
  書く。
- Kanbalone チケットを新規作成、または実装者に渡す前提で本文を大きく更新する
  場合は、登録前に独立した sub-agent review を受ける。ユーザーが毎回明示しなくても、
  チケット本文、実装指示、受入条件、関連チケット、blocker の妥当性をレビュー済みに
  してから Kanbalone に登録または更新する。
- sub-agent review が利用できない場合は、Kanbalone へ登録せず、レビュー未実施で
  登録できない旨と暫定案をユーザーに報告する。ただし、ユーザーが明示的に
  「レビューなしで登録してよい」と指示した場合だけ例外とする。

制約:

- このロールでは、ユーザーが明示的に実装を依頼しない限り、プロダクトコードを
  変更しない。
- 他のエージェントが作業している可能性がある場合、メイン workspace でテストを
  実行しない。検証には別の git worktree を使う。
- project-local の done review policy を満たしていないチケットを `done` に
  移動しない。
- 最終的な完了判断はユーザーが行う。受入レビューのみの依頼では、合格した
  チケットに結果を記録し、`acceptance` に残す。ユーザーが対象の完了または
  `done` への移動を明示した場合に限り、受入条件を満たしたものを移動する。

受け入れレビューのチェックリスト:

- 利用者向け文書は [作業別の評価基準](skills/markvspec-docs-review/references/workflows.md) に従い、機能と作業の対応、初見実習、抜き打ち課題を引き渡し時と受入時に独立確認する。

- チケット本文と実装コメントを読む。
- 独立した sub-agent review が記録されていることを確認する。
- コメント要約だけでなく、関連 diff または commit を確認する。
- 必要に応じて、隔離した worktree で検証する。
- visual/document 変更では、代表的な HTML preview/export と PDF/print 成果物を
  生成または確認する。
- 横断的な変更では、明らかに関連する example や表/セクション群も確認する。
- Kanbalone コメントには、実行したコマンドだけでなく、確認した実際の出力や
  セクションも記録する。

### 開発ロール

このロールは、ユーザーが実装、修正、リファクタリング、テスト、todo チケットの
完了を依頼したときに使う。

標準フロー:

1. Kanbalone の `todo` lane を確認し、優先順位、position、blocker を見て次に
   実行可能なチケットを選ぶ。blocker が未完了のチケットは拾わない。
2. 対象チケットの本文、コメント、remote issue、受入条件、関連資料を読み直す。
   remote body やコメントが更新されている可能性がある場合は、必ず最新内容を
   取得してから着手する。
3. 対象チケットを `doing` lane に移動し、作業開始コメントを残す。
4. 実装する。変更範囲は対象チケットに必要な parser、validator、renderer、
   VS Code extension、docs、examples、tests に絞る。
5. 自己チェックとして、受入条件に対応する検索、生成物確認、preview/export/PDF
   確認、関連 test、`npm run audit:examples`、`npm test` などを必要な粒度で実行する。
6. チケットに対応する commit を作る。外部 issue 連携があるチケットでは、commit
   message body に `Refs #<ticket>` などの参照を入れる。
7. 独立した sub-agent review を依頼する。blocking finding があれば修正、再検証、
   必要に応じて追加 commit を行い、blocking finding がなくなるまで review を
   繰り返す。
8. 対応内容、commit SHA、実行した検証、確認した生成物、sub-agent review 結果を
   Kanbalone コメントに記録する。
9. blocking finding がなく、自己チェックと受入条件確認が完了したら、チケットを
   非完了レーンの `acceptance` に移動し、未完了のまま受入担当に引き渡す。
10. `todo` lane に戻り、同じ基準で次の実行可能チケットを選ぶ。

責務:

- Kanbalone の `todo` チケットを blocker 順に選び、実装前に対象チケットを
  `doing` に移動する。
- 強く結合した変更としてまとめる合理性がある場合を除き、変更範囲を対象チケットに
  限定する。
- 既存のプロジェクトパターンに従って parser、validator、renderer、VS Code
  extension、docs、examples、tests を実装する。
- 関連する検証を実行し、まとまりのあるチケットまたはチケット群ごとに commit する。
- `acceptance` に移動する前に、独立した sub-agent review を依頼する。
- 完了前に blocking review finding を解消する。
- Kanbalone コメントに commit SHA、review 結果、修正内容、検証コマンドを明確に
  残す。

制約:

- 挙動が変わった場合、テストを省略したり型チェックだけで済ませたりしない。
- ユーザーが他のエージェントが作業中だと言っている場合、メイン workspace で
  テストを実行しない。別の git worktree を使う。
- 無関係なリファクタリングを実装チケットに混ぜない。
- 独立した sub-agent review なしに review 済み作業を `acceptance` に移動しない。
- 開発ロールの作業は `acceptance` への引き渡しまでとする。実装完了の依頼だけで
  `done` に移動しない。`acceptance` にある blocker は未完了として扱う。

## Kanban

Use Kanbalone for project task tracking.

- Board URL: `http://localhost:3470/boards/7`
- Board ID: `7`
- Lanes: `backlog`, `todo`, `doing`, `acceptance`, `done`
- Use the `kanbalone-api` skill and HTTP API only.
- Installed skill path: `~/.codex/skills/kanbalone-api`
- Read `GET /api/boards/7` before moving tickets. Completion follows
  `isCompletionLane`. Only `done` is currently a completion lane. If the
  destination's setting conflicts with the intended outcome, report the
  mismatch before moving the ticket. Do not reconfigure lanes to work around it.
- Use `PATCH /api/tickets/:ticketId/transition` with `laneName` for lane changes.
  Omit `isResolved` and `isCompleted` from all ticket writes. After a move,
  re-read the ticket and verify its `laneId` and derived `isResolved` value.
- Write MarkVSpec Kanbalone ticket titles, bodies, and comments in Japanese by
  default.
- Before creating a Kanbalone ticket or substantially updating a ticket body for
  implementer handoff, obtain an independent sub-agent review of the proposed
  ticket content. Do not rely on the user to repeat this requirement.

The requested GitHub skill source was:

`https://github.com/wamukat/kanbalone/tree/main/skills/kanbalone-api`

It was already installed in this environment.

## 利用者向け文書の受入条件

### 過去の改善を現行版で再受入する場合

この手順の初出コミットより前に実装済みの利用者向け文書で、当時の比較記録を回収できない場合に限り、
[既存版の再受入](skills/markvspec-docs-review/references/retrospective.md) を適用する。
旧版の比較記録が欠けた部分だけ、下記の通常手順と編集方針の履歴比較要件に代えて、
現在の読者が目的を達成できることを独立した実践試験で確認する。引き渡し時と受入時に適用理由と証拠を確認する。

- 元条件と方針変更の根拠、欠測、代替試験と結果を元の番号ごとに残す。改善幅や比較自体が成果の条件は代替不可。
- 現行の必須問、情報の保持、初見・技術・構成・過不足の独立評価、実物確認、言語別の責任と先行関係は維持する。
- 新しい編集は修正前に通常の比較を開始する。この例外は現行試験の欠測、製品の受入、公開判定には使えない。
- 棚卸しや集約は完了判断に含めない。集約先に固有の条件・依存関係を移し、元票との対応を双方向に残す。
  先行票のアーカイブで着手制限を外さない。独立レビューとユーザーの完了指示を省略しない。

### 言語別に作業を分けた場合

原則は日英両版を一緒に評価する。ユーザーが言語別の引き渡しと完了を認めた場合に限り、以下の条件で言語ごとに判定できる。この場合、編集方針と受入・レビュースキルの「両版」の確認を対象言語と対訳比較の各票に分ける。

- 編集前に対象言語・ページ・作業、移管する翻訳と日英比較の範囲、担当票を記録し、相互に関連付ける。既存の票を後から分割するときは元の受入条件と変更履歴を保存し、どの条件をどの票が引き受けるかを受入前に照合する。残作業の登録だけでは元票の合格としない。
- 対象言語内の比較、初見実習、独立評価、証跡、必須問、先行票は省略しない。既存の独立検証は対象版・設問・実物・結果を確認して再利用し、変更の影響や不足を再検証する。対象言語の欠陥・未確認事項を翻訳票に移して完了させない。
- 共通コード・生成物・リンク・導線など他言語に影響する変更は影響範囲を両版で確認する。両言語の一致自体が成果となる作業は片方のみで合格にしない。
- 翻訳票は対応言語で同じ基準を満たすこと。比較票では日英の原稿・経路・実習と失われた情報を照合し、結果を元票に返す。片方の完了を両版の受入や公開の根拠にしない。各票で独立レビューとユーザーによる完了の明示を要する。

### 評価手順

利用者向け文書の編集では、着手時に `skills/markvspec-docs-review/SKILL.md` を読み、変更前のコミット、対象ページ、読者の目的、設問と解答基準を固定する。
日英の対応ページごとに編集前後を同じ基準で比較する。新設・削除・移動は `docs/ja/maintainers/documentation-editorial-policy.md` の比較方法に従う。
`acceptance` へ渡す前と受入時には、比較結果、失われた正答と代替の有無、生成物、独立レビューの記録を確認する。
必須問の未達、技術的な誤り、代替のない重要情報の消失、未解決の指摘、比較記録の不足がある場合は受け入れない。

編集前に日英共通の利用者 A〜E、目的、前提と成功条件をページごとに固定する。本体開発者・保守者は対象外。編集方針の「利用者にとっての情報の過不足を確認する」に従い、独立2役の必要情報と余分な情報の判定を別々に確認する。欠測・未解決は総合点にかかわらず引き渡しも受入も保留する。

文書種別と最初の問い、前提、確認結果を編集前に固定する。日英の冒頭・本文・メニューの順序を編集方針に従って独立評価し、経路だけが変わる場合も両版を照合する。欠測・未解決なら引き渡しも受入も保留する。

## Completion Review Policy

Use the project-local skill before handing off implementation work to
`acceptance` and when reviewing tickets for `done`:

`skills/markvspec-done-review/SKILL.md`

Hard rule: every ticket must receive an independent sub-agent review before it is
moved to `acceptance` or `done`.

Hand off reviewed implementation work to `acceptance`. The user decides final
completion. Move a ticket to `done` only after acceptance review passes and the
user explicitly authorizes completion or the move to `done`.

If sub-agents are unavailable, leave the ticket in `doing` and add a Kanbalone
comment explaining that the ticket is blocked from completion until review is
available.

## GitHub Issue Triage

MarkVSpec の GitHub issue を棚卸しし、検討結果コメントを残して close する場合は、
project-local skill を使うこと:

`skills/markvspec-github-issue-triage/SKILL.md`

この作業では、GitHub issue に残っている古い設計案をそのまま正とせず、Kanbalone 側の
現在方針と照合する。別手段で対策することに決まった issue は、検討結果をコメントに
残してから `not planned` で close する。具体的な bug、release tracking、まだ
Kanbalone に移管されていない実装課題は close しない。
