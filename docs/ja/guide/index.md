# ガイド

MarkVSpec では、画面の仕様を Markdown で書き、プレビューで確かめます。

<div id="reservation"></div>

- **まず図を変えてみる**　[見学会の申し込み](#workshop)ならブラウザだけで文言と並び順を変えられます。[送信中の二重操作を防ぐ](#submit-workshop)ところまで続けることもできます。
- **自分で一画面を仕上げる**　[本の予約の実習](../start/first-screen.md#reservation)では、選択欄を追加し、混雑で失敗したときに再試行できるようにして、相手に渡します。

<div id="読み方"></div>

<div id="詳細を引く"></div>

## 目的から探す

| やりたいこと | 読むページ |
| --- | --- |
| 最初のファイルを書く | [Markdown の基本](./markdown-model.md)・[文書構造](./document-structure.md) |
| 画面に項目を並べる | [レイアウト](./layout.md)・[要素](./elements.md) |
| 選択欄や通知の見た目を比べる | [目的から型を選ぶ](./elements.md#役割に合わせて要素の型を選ぶ)・[型別の見本](../reference/elements.md#gallery) |
| スマホと PC で並べ方を変える | [ビューポート別の配置](./layout.md#two-viewports) |
| 複数の画面でメニューを共通にする | [テンプレート](./templates.md) |
| 入力を確認して送信する | [バリデーション](./validation.md)・[アクション](./actions.md) |
| 画面を開いたときに一覧を読み込む | [初回の取得と再試行、0件と失敗の違い](../recipes/loading-error.md) |
| 操作に応じて表示を変える | [状態](./states.md)・[部分更新](./partial-updates.md) |
| URL のページ番号（`page`）を後で使う | [画面データ](./screen-data.md)・[一覧画面の作例](../../../examples/showcase/listing.html)で [`Entry Points`](../reference/actions.md#entry-points) → `target` → [`Screen Data`](../reference/actions.md#screen-data) を追う |
| 表示例や複数の画面を確認する | [シナリオ](./scenarios.md)・[プロジェクト文書](./project-documents.md) |
| 変更前に共通部分の影響を調べる | [参照元の画面を探す](#usage) |
| AI や同僚が変更した仕様を検証する | [依頼と差分を比べる](#review-changes) |
| 設計書を更新する | [更新履歴](./history.md)・[互換性と移行](./migration.md) |

記法を確認するなら、並べ方は [Layout](../reference/layout.md)、表示を切り替える条件は [States](../reference/sections.md#states) を開きます。同じ状態で見本を変えるには [View Context](../reference/sections.md#view-context) の値を [Preview Scenarios](../reference/sections.md#preview-scenarios) に渡します。

[作例を探す](../examples/index.md)　[記法を調べる](../reference/index.md)　[レシピを読む](../recipes/index.md)

<div id="workshop"></div>

<div id="まず覚えること"></div>

<div id="最小の流れ"></div>

## 見学会の申し込み画面を作る

完成すると、「申し込む」ボタンの下に参加費の案内が表示されます。

![「見学会のお申し込み」という見出しの下に「申し込む」ボタンがあり、その下に「参加費は無料です。」と表示された画面](../../assets/open-house-ja.png)

### 1. 見出しとボタンの文言を変える

[Online Live Editor で Hello Screen を開く](../../../examples/editor/hello-screen.html)と、画面仕様を記述した Markdown とプレビューが表示されます。

ファイルの `## Elements` を探します。ここで見出し、説明文、ボタンに表示する文字を指定します。

この作例の見出しには `label` があるので、その値を変更します。新しい見出しを追加するときは[`level` と `text`](./elements.md) を使います。

まず、`E-Title` の `- label: Hello MarkVSpec` を次のように書き換えます。

```markdown markvspec-skip reason=requires-elements-context
- label: 見学会のお申し込み
```

**Live Preview** で、見出しだけが変わり、ボタンはまだ「Continue」と表示されることを確認します。

![左の Markdown で E-Title の label に指定した「見学会のお申し込み」が右の見出しに反映される](../../assets/walkthrough/editor-title-ja.png)

続けて、説明文とボタンも書き換えます。

- `E-Lead` の説明文を `- text: 参加費は無料です。` にします。
- `E-ContinueButton` のボタン名を `- label: 申し込む` にします。

いまは「参加費は無料です。」がボタンの**上**にあります。完成例と同じ位置に移してみましょう。

### 2. 参加費の案内をボタンの下に移す

編集欄を上にスクロールして、`## Layout: mobile` の中にある `#### Items` を探してください。ここに並ぶ `E-Title` などの名前は、先ほど編集した要素の ID です。

`- E-Lead` の行を `- E-ContinueButton` の下に移します。

```markdown markvspec-skip reason=requires-element-definitions
#### Items

- E-Title
- E-ContinueButton
- E-Lead
```

「申し込む」ボタンの下に「参加費は無料です。」と表示されれば配置は完成です。ボタンを押したときに申し込みを送る処理は、まだ書いていません。

今回編集したのは、**何を表示するか**を決める `Elements` と、**どの順に並べるか**を決める `Layout` の `Items` です。

ページを閉じる前に **Download** で保存します。**Reset** は編集内容を消して最初の作例に戻します。ここまでで文言と配置の実習は完了です。

<div id="submit-workshop"></div>

### 続けて試す場合　送信中のボタンを無効にする

今の仕様では、ボタンの操作 `A-Continue` はすぐに `idle` に戻ります。これを「申し込む → 返事を待つ → 受付完了または再試行」に変えます。

`## States` の `- idle*` の下に3行足します。

```markdown markvspec-skip reason=requires-cross-section-context
- sending
- accepted
- error
```

`Items` の `- E-Lead` の下に `- E-Done` と `- E-Error` を追加します。`E-ContinueButton` の `- action: A-Continue` は残し、その直後からファイルの末尾までを次の内容に置き換えます。

```markdown markvspec-skip reason=requires-cross-section-context
- disabled when: sending
- hidden when: accepted

### E-Done Text

- text: 申し込みを受け付けました。
- visible when: accepted

### E-Error Text

- text: 送信できませんでした。もう一度お申し込みください。
- visible when: error

## Actions

### A1:A-Continue 申し込む

#### From
- idle
- error

#### P1: Process 申し込みを送る

- request:
  - method: POST
  - path: /applications
- case: sent
  - state: sending
- case: send-failed
  - state: error

### A-Receive 申し込み結果を表示する

#### From
- sending

#### P1: Process 応答を受け取る

- receive:
  - response: A-Continue.P1.response
- case: success
  - response: 201 created
  - state: accepted
- case: failure
  - response: 500 server error
  - state: error
```

ブラウザでは最初の状態を確認できます。**Download** で保存し、VS Code の MarkVSpec 拡張でそのファイルを開き、F1 から `MarkVSpec: Open Preview` を実行します。**State Views** で次の違いを見比べてください。初期表示に受付済みの案内がないことも確かめます。実際に申し込みは送信されません。

- `sending` ではボタンが無効になります。送信できても、応答を待つ間は受付済みとは限りません。
- `accepted` ではボタンが消え、受付の案内が出ます。
- `error` では失敗の案内と有効なボタンが出ます。`A-Continue` の `From` に `error` があるので、同じボタンで再試行できます。

一度 `- disabled when: sending` を外して、送信中にも押せる表示になることを確認してから元に戻します。失敗後は押し直せますが、成功時には同じ申し込みを繰り返さないようボタンを隠しています。

**Action Details** では、`A-Continue` の送信先が `POST /applications`、`sent` の次が `sending` であることを確認します。`A-Receive` が同じ送信の応答を読み、201 で `accepted`、500 で `error` になるところまで追ってください。送信直後に受付済みの案内が出たら、`E-Done` の条件を確認します。表示するのは `accepted` のときだけです。

<div id="080-で入力から表示までを追う"></div>
<div id="入力から表示までを追う"></div>

<div id="見て理解する"></div>

## 申し込み画面に機能を足すなら

- **名前欄を追加する**　[会員登録の作例](../../../examples/showcase/decisions.html)で、入力が任意のときに名前欄を表示し、空欄でも先に進める仕組みを確認できます。[表示と必須チェックの条件](./validation.md#表示と必須チェックに同じ判定を使う)を見比べてください。
- **申し込みを送信する**　[フォーム送信の作例](../../../examples/showcase/form-submit-flow.html)で、ボタンを押してから入力を検査し、結果を表示するまでを追えます。
- **送信中はボタンを無効にする**　[この画面での書き方](#submit-workshop)と、[ログイン画面の作例](../../../examples/showcase/login-basic.html)で、認証中にボタンを押せなくする方法を確認できます。

<details>
<summary>ほかの作例を目的から探す</summary>

- [最初の画面](../../../examples/showcase/hello-screen.html)・[読み込み中](../../../examples/showcase/async-loading.html)・[データの切り替え](../../../examples/showcase/scenario-samples.html)
- [部分更新](../../../examples/showcase/profile-page-with-template.html)・[更新履歴](../../../examples/showcase/history-and-errors.html)・[複数画面](../../../examples/project/account-project.html)
- [ページ番号の受け取り](../../../examples/showcase/listing.html)・[判定の共有](../../../examples/showcase/rule-results.html)
- [初回表示](../../../examples/showcase/catalog.html)・[行ごとの送信](../../../examples/showcase/preferences.html)
- [CLI で完了画面を評価する](../reference/cli.md)

</details>

<div id="usage"></div>

## 共通部分を使っている画面を探す

[共通枠と部分画面を使う作例](./partial-updates.md)で、プロフィールの概要を変更する前に利用箇所を調べてみましょう。

1. 画面と参照先を含むフォルダー全体で、部分画面の ID `PRT-PROFILE-SUMMARY` とファイル名 `profile-summary.partial.vspec.md` を検索します。定義、参照先の宣言、配置、更新する処理を区別してください。
2. `profile-page-with-template.vspec.md` で、どの場所に概要を置き、どの応答で差し替えるかを追います。共通枠を経由する場合は、その共通枠の ID を使う画面も探します。[プロジェクトの集計](./project-documents.md)にある関連文書の一覧だけでは、利用する画面をすべて特定できません。
3. 検索した範囲と画面を記録し、各画面を開きます。変更前後で同じ幅と状態を選び、更新した部分とその周囲を比べます。

<div id="review-changes"></div>

## AI や同僚に頼んだ変更を確かめる

たとえば「送信中だけボタンを押せなくする。成功後の行き先と権限の条件は保つ」と依頼するときは、変更する点と保つ点を分けて書きます。企画書から始めるなら [CLI の入力診断](../reference/cli.md#入力診断)で不足しそうな情報を先に洗い出せます。

1. 編集前のファイルを残し、変更後との差分を開きます。ボタンの無効化条件を探し、依頼していない権限条件の削除や遷移先の変更があれば戻します。
2. [状態ごとの表示](./states.md)で送信前・送信中・失敗後を比べます。未評価の条件は式と要件を照合し、図だけで権限の判定を済ませないでください。
3. [操作](./actions.md)の送信先と成功時の行き先を元の仕様と照合します。今回の版と理由を[更新履歴](./history.md)に残し、[設計書を出力](../start/export.md)します。

受け取った人は[図と処理の両方](../reference/output.md)を読み、疑問を「画面・状態・操作・期待した結果・資料で確認できたこと」に分けて返します。修正版では同じ条件で解消を確かめ、変更対象外の状態も確認します。
