# 共通部分を一度だけ書く

一画面だけの配置はその画面の `Layout` に書きます。複数画面でナビゲーションをそろえるときは、テンプレートに外枠をまとめます。外枠の中で一部分だけを更新する場合は、[会員ページの実習](#プロフィールを部分仕様に分ける)に進んでください。

## 二つのファイルで外枠を試す

空の `small` フォルダーに [template-shell.vspec.md](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/template-shell.vspec.md) と [basic-slot-page.vspec.md](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/basic-slot-page.vspec.md) を「Download raw file」で元の名前のまま保存します。

1. VS Code で `basic-slot-page.vspec.md` を開き、コマンドパレットから `MarkVSpec: Open Preview` を実行します。`State Views` の `idle` で、ナビゲーションの `Home` と本文の `Account overview` を探します。
2. 同じファイルで `E-PageTitle` の `- label: Account overview` を `- label: My activity` に変えて保存します。外枠の `Home` から `Support` までと `Account workspace` が残り、本文の見出しだけが変わります。下は変更後の英語の HTML 出力です。図を選ぶと拡大できます。

![外枠のナビゲーションと Account workspace の下に、本文の見出し My activity がある](../../assets/walkthrough/reuse-slot.png)

外枠が出なければ画面先頭の `template` の `src` と `id` を、本文が出なければ画面の `## Slot: content` と外枠の `slot: content` の名前を照合します。

<div id="プロフィールを部分仕様に分ける"></div>

## プロフィールを部分仕様に分けた三つの原文を用意する

ここからは `small` を使いません。会員ページの外枠は複数画面で使い、プロフィールだけを読み直せるようにします。次の三つを保存したら、VS Code の拡張機能だけで[氏名を直して合成結果を確認](#氏名を直して合成結果を確認する)できます。

空の `account` フォルダーを作り、リンク先の「Download raw file」で次の三つを同じ名前のまま保存します。

| 保存する原文 | ここで決めること |
| --- | --- |
| [template-shell.vspec.md](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/template-shell.vspec.md) | 全画面のナビゲーション、上部の見出し、本文の位置 |
| [profile-page-with-template.vspec.md](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/profile-page-with-template.vspec.md) | 会員画面の本文、プロフィールの表示場所、再取得の操作 |
| [profile-summary.partial.vspec.md](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/profile-summary.partial.vspec.md) | プロフィール内の氏名、役割、メール、読込エラー |

同じ外枠を使う二画面をまとめて確認する場合は、[二画面の原文をそろえて変更の影響を調べる](project.md#集計する範囲を決める)手順に進めます。

## 外枠に本文を差し込む

まず `template-shell.vspec.md` を開きます。先頭の `type: template` と `id: TPL-MYPAGE-SHELL` がこの外枠を識別します。`L-MainColumn` の `Items` で、上部とフッターの間に名前付きの差し込み場所を置いています。

```markdown markvspec-skip reason=requires-cross-section-context
#### Items

- L-TopBar
- slot: content
- E-Footer
```

同じファイルの `## Slots` でその場所の扱いを決めます。

```markdown markvspec-skip reason=requires-cross-section-context
## Slots

### content Main content

- required
- default: E-EmptySlotMessage
```

`required` は内容が必要という指定です。この例は画面が本文を渡さないときに使う要素も `default` で指定しています。[本文を省いた画面](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/default-slot-page.vspec.md)では `No content has been assigned to this template slot.` が表示されます。

次に `profile-page-with-template.vspec.md` の先頭を見ます。

```yaml
template:
  id: TPL-MYPAGE-SHELL
  src: ./template-shell.vspec.md
references:
  partials:
    PRT-PROFILE-SUMMARY: ./profile-summary.partial.vspec.md
```

`template.src` はこの画面から外枠ファイルへの相対パスです。本文側の `## Slot: content` の下に配置を書くと、外枠の `slot: content` の位置にその配置が入ります。名前は `content` でそろえます。

幅別の外枠では、共通の `## Slot: content` を置いた上で `## Slot: content: desktop` を追加すると、desktop のときだけ専用の本文を使えます。

<div id="別の作例で幅ごとの本文を確認する"></div>

### 別の作例を HTML に出力し、幅ごとの図を見比べる

VS Code だけで会員ページを試す場合は、[氏名を直して合成結果を確認する](#氏名を直して合成結果を確認する)に進みます。幅ごとの図も比べる場合は、`account` と `responsive` を並べる共通の親フォルダーを作業場所にします。ローカルに [CLI を用意](share.md#cli-を用意する)する場合は、この親フォルダーに入れます。

`account` の隣に空の `responsive` フォルダーを作ります。[幅別の外枠](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/responsive-template-shell.vspec.md)と[本文の切り替え例](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/responsive-slot-page.vspec.md)を「Download raw file」でそれぞれ `responsive-template-shell.vspec.md`、`responsive-slot-page.vspec.md` として `responsive` に保存します。共通の親フォルダーで次を実行します。ローカルに導入した場合は、そこで `npx markvspec --version` で導入時と同じ版を確認し、`npx markvspec` で出力します。

```bash
markvspec export html responsive/responsive-slot-page.vspec.md --out widths
```

`widths/responsive-slot-page.html` の幅別の図を見比べます。`desktop` には「Desktop overview」と「Open settings」、`mobile` には「Mobile overview」が出ます。片方の本文が意図と違うときは、その幅を指定した本文、幅を省いた本文、外枠の `default` の順に探します。

画面で与えた値が共通枠の条件に届かないときは、[値を宣言したファイル](../reference/sections.md#参照式の定義元と使用範囲)を調べます。同名でも二つのファイルの値は独立しています。

<div id="画面の一部を読み直す"></div>

## プロフィールの状態と再取得後の更新先を指定する

ここからは会員ページに戻ります。端末は `account` の一つ上のまま、`account/profile-page-with-template.vspec.md` を開きます。

`references.partials` が部分仕様の ID とファイルを結び付けます。`type: partial` のファイルにも独自の `States`、`Layout`、`Elements` があります。親画面は `L-ProfileContent` の `Items` に `L-ProfileSummaryHost` を置き、その配置でどの状態を見せるか決めています。

```markdown markvspec-skip reason=requires-cross-section-context
### L2:L-ProfileSummaryHost Profile summary host

- stack
- partial:
  - id: PRT-PROFILE-SUMMARY
  - states:
    - idle: loaded
    - fetching: fetching
    - fetch-error: fetch-error
```

左が親画面、右が部分仕様の状態です。親が操作待ちの `idle` なら、プロフィールは取得済みの `loaded` です。`fetch-error` では部分仕様の `E-ProfileError` と、親画面の `E-RefreshErrorBanner` がそれぞれ表示対象になります。

親と子の対応を省いたときにどの状態が出るかは[部分画面の状態の選択順](../reference/layout.md#partial-host)で調べます。同じ箇所に、部分仕様をさらに埋め込むときの相対パスの基準と循環の診断もあります。

再取得に成功したときの更新先は、親の `A-HandleProfileSummaryResponse` の `success` にあります。

```markdown markvspec-skip reason=requires-cross-section-context
- case: success
  - response: 200 partial HTML
  - state: idle
  - display:
    - target: L-ProfileSummaryHost
    - partial: PRT-PROFILE-SUMMARY
  - stop
```

ここで `target` は親の配置、`partial` はそこに入る内容です。部分仕様側では `partial.render` から `A-BuildProfileSummary` をたどると内容を組み立てる処理を読めます。送信と応答の書き分けは[送信から応答までを追う](response.md)で扱います。

## 氏名を直して合成結果を確認する

1. VS Code で `account/profile-page-with-template.vspec.md` を開き、コマンドパレットで `MarkVSpec: Open Preview` を実行します。`State Views` の `idle` で、外枠の `Account workspace` とプロフィールの `Jane Doe` を確認し、プレビューを閉じます。
2. `account/profile-summary.partial.vspec.md` を開き、`E-ProfileName` の `- sample: Jane Doe` だけを `- sample: Aki Mori` に変えて保存します。
3. 親画面の `profile-page-with-template.vspec.md` に戻り、もう一度 `MarkVSpec: Open Preview` を実行します。`idle` で `Account workspace` が残り、氏名が `Aki Mori` に変われば成功です。

続いて `State Views` の `fetch-error` で次の二つを確認します。下の図は同じ状態の英語の HTML 出力です。

| 図の中の文言 | 見当たらないときに確認する定義 |
| --- | --- |
| `Profile summary could not be loaded.` | 部分仕様の `E-ProfileError`。親からの状態の対応が `fetch-error: fetch-error` か確認 |
| `Profile summary could not be refreshed.` | 親画面の `E-RefreshErrorBanner`。`L-ProfileContent` の `Items` にあるか確認 |

![fetch-error で Aki Mori の下に部分仕様のエラー、Refresh profile の下に親画面のエラーが並ぶ](../../assets/walkthrough/reuse-error.png)

親画面の原文で `L-ProfileSummaryHost` の `states` を読みます。親の `idle`、`fetching`、`fetch-error` に対して部分仕様は順に `loaded`、`fetching`、`fetch-error` です。英語のプレビューや HTML の `State Views` で親の状態を順に開くと、三つの図すべてに `Aki Mori` が残り、最後の図だけに二つのエラーが加わります。`Refresh profile` を押して通信する必要はありません。

どちらも表示条件は `visible when: fetch-error` です。片方だけ出ていれば、欠けている側のファイルで条件を確認します。

外枠しか見えないときは `slot` の名前、部分だけがないときは親の `Items`、`partials` のパスと ID、左右の状態名を順に照合します。他の画面の確認が必要なら[変更の影響を調べる](project.md)へ進みます。

共通の見出しも変えるには、プレビューを閉じて `account/template-shell.vspec.md` の `E-SectionTitle` で `- label: Account workspace` を `- label: Member workspace` に変えて保存します。手順3と同じ親画面を開き直すと、`Aki Mori` を残したまま見出しが `Member workspace` に変わります。次の実習に進む前に見出しを元に戻して保存してください。

<details>
<summary>変更前後の HTML を残す場合</summary>

[CLI](share.md) で比較用のファイルを保存できます。上の実習を済ませた場合は氏名を `Jane Doe` に戻して保存します。`account` の一つ上で次を実行し、変更前の HTML を `--out before` で残します。

```bash
markvspec validate account --fail-on-warnings
markvspec export html account/profile-page-with-template.vspec.md --out before
```

`before/profile-page-with-template.html` の目次から `State Views` に進みます。静的な HTML では状態ごとの図が縦に並びます。初期状態の見出し `State: idle initial` の下で、`Account workspace` と `Jane Doe` を同じ画面で探します。

`account/profile-summary.partial.vspec.md` の `E-ProfileName` の `- sample: Jane Doe` だけを `- sample: Aki Mori` に変更し、保存します。今度は出力先だけを `--out after` に変えます。

```bash
markvspec validate account --fail-on-warnings
markvspec export html account/profile-page-with-template.vspec.md --out after
```

`after/profile-page-with-template.html` で外枠は同じまま、氏名が `Aki Mori` になれば成功です。`State: fetch-error` の図も[上の手順](#氏名を直して合成結果を確認する)と同じ文言で照合します。

</details>
