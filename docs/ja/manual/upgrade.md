# ツール更新時に旧版の仕様書を移行する

拡張機能や CLI の更新後も以前の仕様書を使えるか、一画面で確かめます。画面の文言だけを直したい場合は[VS Code で編集する手順](editor.md)へ進んでください。

0.9.6 から 0.10.0 に更新する場合や、更新後に検査場所が「未指定」と表示される場合は、[省略していた検査場所を確認する](#validation-run-migration)へ進みます。

## 更新前の原文と出力を残す

比較する画面を選び、現在の出力とファイル一式を別のフォルダーに保存してください。ツールを更新してから全ファイルを一度に置換すると、記法の変更と仕様の変更を区別できなくなります。

## 比較する版をそろえる

拡張の版は VS Code の拡張機能一覧で、導入済み CLI は `markvspec --version` で確認します。最新版の取り寄せと手元の版の確認は別です。比較中は[CLI の版を指定](cli.md#同じ版を使う)します。旧版と更新版は別のフォルダーへ出力します。比較に使う旧版を用意するには、[以前の版で再現する](#以前の版で再現する)の手順を参照してください。

手元の CLI で [申込フォーム](screen.md)を検査するなら、`markvspec validate apply.vspec.md --fail-on-warnings` を実行し、警告が出た行も保存します。HTML を作れても警告が一つ増えれば、この検査は失敗します。

<details>
<summary>手元と CI で結果が異なる場合</summary>

両方で同じ原文を検証し、開いている VS Code の拡張と両方の CLI の版をそろえます。原文を変えずに再検査してください。AI が追加した行だけ古い書式なら、読み込ませた作例も確認します。

</details>

## 同じ原文で更新の影響を再現する

保存した原文で旧版と更新版の結果を比べます。検査場所の表示が変わった場合は、下の場所の比較へ直接進めます。

### 以前の版で再現する

更新後にだけ問題が出るか、保存しておいた原文一式で調べます。例えば 0.8.0 から 0.9.0 への更新なら、次のように確認します。

- **CLI**　`npx @markvspec/cli@0.8.0 --version` で旧版を確認し、`npx @markvspec/cli@0.8.0 validate apply.vspec.md --fail-on-warnings` を実行します。版の部分だけを `0.9.0` に替え、同じ診断が出るかを比べます。
- **HTML・PDF**　[配布用のファイルを作る手順](share.md#配布用のファイルを作る)で、入力ファイル名を `apply.vspec.md` に置き換えます。各コマンドの先頭の `markvspec` を `npx @markvspec/cli@0.8.0` に替え、`--out old` で出力します。次に `npx @markvspec/cli@0.9.0` と `--out new` で同じ原文を出力し、図や改ページを比べます。
- **VS Code 拡張**　[GitHub Releases の v0.8.0](https://github.com/wamukat/MarkVSpec/releases/tag/v0.8.0) の **Assets** から `markvspec-0.8.0.vsix` を取得し、拡張機能の「…」から **Install from VSIX...** で開きます。拡張機能一覧で版を再確認し、同じ原文をプレビューします。確認後は [v0.9.0](https://github.com/wamukat/MarkVSpec/releases/tag/v0.9.0) の `markvspec-0.9.0.vsix` で更新版に戻せます。

<details>
<summary>0.8.0 から 0.9.0 に上げるときの出力と送信項目</summary>

0.8.0 から 0.9.0 へ移る際は、同じ画面の状態比較表、遷移図、PDF の改ページを見比べてください。送信する項目に `questions[].options[].id` のような二重の繰り返しがあれば、[送信内容の評価](response.md)も確認します。検証を通った項目でも、評価時に二重の行を展開できないと `blocked` になり、要求は `ready: false` です。

</details>

<details>
<summary>AI の作成支援スキルも更新した場合</summary>

登録先と取得時のタグを確認します。タグの記録がなければ、[対象版から取得](ai.md#作成支援スキルを使う場合)した `markvspec-authoring` の `SKILL.md` と `references/` 一式を登録先と比較します。名前だけでは版を特定できません。違いがあれば手元の変更を別に保管し、以前使っていた版のフォルダー一式に登録を切り替えます。AI が読む作例のパスを確認し、生成した差分を同じ版の CLI で検査します。

</details>

<div id="validation-run-migration"></div>

### 省略していた検査場所を確認する

配布版の 0.9.6 では、単項目・複合の検証で `run` を省くと `client` が補われます。0.10.0 では、同じ原文の検査場所は未指定になり、HTML のルール欄には「未指定」と表示されます。クライアントで検査する意図を残すには `run: client` を明記します。

**更新前と更新先を比べます。** 編集前の原文と依存ファイルを、その原文から出力した旧 HTML と一緒に保管します。

1. 更新前に実際に使った CLI と更新先の CLI で、それぞれ `markvspec --version` を確認します。版番号が同じでもビルドが異なることがあります。作成元のコミット、または配布パッケージとその整合性ハッシュを記録します。
2. 両方の CLI で`validate` に `--fail-on-warnings` を付けて同じ原文を検証し、`export html` で新しい空のフォルダーに旧・新を分けて出力します。失敗したら比較を止め、原文と使用した CLI を確認します。
3. **検証**（Validation）で同じ検証を探し、**ルール**（Rules）欄の場所を比べます。場所の表示がない旧形式では **属性**（Properties）欄で `run` の有無と値を確認します。送信の有無は **アクション詳細**（Action Details）で判断します。`request` に進む条件と、その前に停止する条件をたどります。`sent` は送信したときの結果です。

**旧 CLI がない場合**は、更新先で同じ原文を検証・出力し、保存済みの旧 HTML と見比べられる項目だけを確認します。旧版の厳格検証は未実施と記録します。同じ原文に対応する旧出力も確認できなければ、更新による差かどうかは保留します。

検査の意図と Actions の工程を確認して、クライアントで行う検査には `run: client`、サーバーで行う検査には `run: server` を指定します。場所を決めていなければ省略します。原文を一括置換せず、各定義について判断します。

<details>
<summary>配布版 v0.9.6 と v0.10.0 で表示差を確かめる（任意）</summary>

Node.js 22 以上と npm を使います。以下のコマンドは npm の配布パッケージを版番号で指定します。最初の2行で 0.9.6 と 0.10.0 がこの順で表示されることを確認してください。

**同じ原文を比べます。** 新しい空のフォルダーに次の例を `location-check.vspec.md` として保存し、そのフォルダーでコマンドを実行してください。例の要求先は架空です。検証と HTML 出力はローカルで完結し、要求を送信しません。

```markdown markvspec
---
id: SCR-LOCATION-CHECK
type: screen
title: Location check
locale: en
---

# SCR-LOCATION-CHECK Location check

## States

- idle*
- submitting

## Layout: desktop

### L-Main Main

- stack

#### Items

- E-Name
- E-Send

## Elements

### E-Name Input

- label: Name

### E-Send Button

- label: Send
- action: A-Send

## Actions

### A-Send Send

#### From
- idle

#### P1: Process Check name
- receive:
  - validation: V-Name.result
- case: invalid
  - stop
- case: valid
  - continue

#### P2: Process Send example
- request:
  - method: POST
  - path: /example
  - params:
    - name: E-Name.value
- case: sent
  - state: submitting

## Field Validations

### V-Name Require name

- target: E-Name
- constraints:
  - required:
    - message: Enter a name.
```

```bash
npx @markvspec/cli@0.9.6 --version &&
  npx @markvspec/cli@0.10.0 --version &&
  npx @markvspec/cli@0.9.6 validate location-check.vspec.md --fail-on-warnings &&
  npx @markvspec/cli@0.10.0 validate location-check.vspec.md --fail-on-warnings &&
  npx @markvspec/cli@0.9.6 export html location-check.vspec.md --out old &&
  npx @markvspec/cli@0.10.0 export html location-check.vspec.md --out new
```

検証に失敗したら、出力を比較する前に診断、原文、CLI の版を確認してください。出力できたら `old/location-check.html` と `new/location-check.html` を開き、**Validation** で **Require name**（`V-Name`）を探します。0.9.6 では **Properties** の `run: client` を、0.10.0 では **Rules** の **Unspecified**（この例は英語表示）を確認します。

**Action Details** で `A-Send` をたどります。名前が空欄なら P1 の `invalid` で停止し、検査を通れば P1 から `POST /example` を定義した P2 に進みます。両方の出力で、停止する分岐と要求に進む分岐を照合します。`run` は検査を実行する場所を表します。どの条件で送信する設計かは `request` とそこまでの分岐で判断し、`sent` は送信したときの結果として読みます。この比較で確認するのは設計上の流れで、検査の実行や通信は発生しません。

</details>

<details>
<summary>公開 API と JSON を利用する場合</summary>

公開 API の `ValidationRunKind` は `"client" | "server"` です。`validationRun()` と `ValidationDomain.run()` は場所の省略時に `undefined` を返します。JSON の検証プロパティでは省略時に `run` キーがありません。`client` だけを想定して分岐している呼び出し側では、`server` と未指定のケースを扱います。

</details>

[指定の位置と値](../reference/validations.md#validation-run)を参照してください。更新後の原文に欄ごとの順序を加えるときは、[送信後の検査の作例](checks.md#submitted-field-checks)に戻って確認できます。

## 比較で見つかった症状から原文を直す

処理表や図に差が出たら、当てはまる症状の節を使います。検査場所だけの差は、前の節で各定義を確認します。

### 操作が処理表に出ない

`legacy list-based From syntax` や `legacy list-based Process syntax` は、以前の箇条書きを見出しに直す手がかりです。例えば `- From` の下の `idle` と `- Process P1: 送信` があれば、同じ操作の直下で次の形にします。

```markdown markvspec-skip reason=requires-actions-context
#### From
- idle

#### P1: Process 送信
```

工程名の下に元の処理を戻し、まとめ用の `cases:` にぶら下げず、各 `case:` の下に対応する結果を書きます。処理番号を変えると応答側の `A-Send.P1.response` なども変わります。[送信側と応答側](response.md)を一緒に確認してください。

ユーザーのクリックで始まる処理は該当する要素の `action` に結び付けます。ページを開いたときの処理は [Events](load.md) で確認します。

### 図から値が消えた

要素直下の `source` は値の種類です。例えば `source: data` はデータから得ることを示します。式をそこに書いて警告が出たら、何を表示する式か確認します。短い文字列を表示する `Text` なら `value`、画像の場所なら `Image` の `src` を調べます。各属性の下にある `source` や外部の式まで一括で置き換えないでください。

表や一覧に見本を載せたいときは、要素に `source: data` と [`sample rows`](elements.md) を書きます。特定の例だけ行を替えるときは、[シナリオ](views.md)の `samples` で要素 ID の下に `rows` を置きます。見本の行を変えてもデータの取得先は変わりません。

## 更新前と同じことを確かめる

| 変更の影響が出る場所 | 確認方法 |
| --- | --- |
| 初回の表示、一覧の追加取得 | [初回の処理](load.md)と再実行の起点を別々に追う。ゼロ件と失敗も比べる |
| 空欄や空白だけの値で結果が変わる | [URL の受信](load.md#開いた-url-から何を受け取るか)でキーなし（`on missing`）、空文字と全角空白だけ（`on blank`）を別々に試す。前後の空白は [`trim` と補完の順序](../reference/validations.md#entry-checks)も確かめる |
| 画面をまたぐ入力 | [受け渡し](handoff.md)で初回にデータがある場合とない場合を比較。受け取り後にデータが消え、再表示で前の値を使えるかを確認 |
| 欄ごとの送信条件 | [送信の指定](response.md)と、実際に含めるキーや値を照合 |
| 複数画面の共通部分 | [参照元を調べて](project.md)各画面と共通枠を合成した結果を比較 |

検証に通っても、行き先やメッセージが以前の合意と違う場合は配布を止めます。移行のための編集と、仕様そのものを変更する差分を分けると、片方だけを戻せます。
