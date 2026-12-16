# 互換性と既存の設計書の移行

更新前に、対象の設計書と参照先、現在の診断、比較用の HTML を保存します。
同じ設計書を新旧のツールで比較すれば、記法の変更とツールの版ずれを切り分けられます。

## 変更の影響を判断する

| 区分 | 既存の設計書で確認すること |
| --- | --- |
| 互換 | 既存の正式な記法が同じ意味で読め、必要な表示・遷移と検証結果を維持できる。例は、省略時の挙動が変わらない任意項目の追加。 |
| 警告の追加 | 出力できても、`--fail-on-warnings` を使う CI が失敗する可能性がある。該当行が出力に反映されているかも確認する。 |
| 破壊的変更 | 必須項目の追加や記法の削除で従来の入力が通らない。または、受理されても状態・処理・表示の意味が変わる。 |

[リリースノート](https://github.com/wamukat/markvspec/releases)を対象版ごとに読み、
変更対象、影響する版、推奨する代替記法、移行例、廃止予定の明記を確認します。
非推奨は新規記述で避ける判断、警告は実際の入力に対する診断です。
警告だけで廃止時期は決まりません。廃止かどうかは対象版の告知と
[文法](../reference/grammar.md)を照合し、実際の出力でも確認します。
診断のために認識されるだけの旧記法もあります。ここでは一律の猶予期間や将来の対応版を定めません。

チームで更新を案内するときは、代替記法で同じ結果を再現できるかを先に確認します。
利用箇所が残る間は、警告が出た行と修正例を共有します。旧記法の利用を終える判断は、
対象文書の厳格な検証と表示比較を終え、切り戻せる版を記録した後に行います。

## 使っている版を記録する

以下はプロジェクトで選んだ [CLI](../reference/cli.md) を `markvspec` として実行する例です。

```bash
markvspec --version
code --list-extensions --show-versions
```

- **CLI** はローカルと CI の両方で、実行したコマンドと表示された版を控えます。
  `@latest` の再取得で比較対象が変わらないよう、検証中は版を固定します。
- **VS Code** は一覧の `wamukat.markvspec@版番号` を探します。リモート環境や別のプロファイルでは、
  実際に開いたウィンドウの拡張機能ビューでも有効な版を確認します。
- **作成支援スキル** `markvspec-authoring` に独立した版番号がない場合は、取得元と
  取得時のコミット SHA を記録します。取得元のチェックアウトでは `git rev-parse HEAD`
  で確認できます。コピー済みのスキルは `SKILL.md` と `references/` をそのコミットの
  `skills/markvspec-authoring/` と比較します。取得履歴がない場合は対応版を未確認とします。

同じ番号でも開発中のビルドと配布版に差がある場合は、ビルド元の SHA も記録します。
リリースごとの案内に対応の記載がなければ、次の例と実際の設計書で組み合わせを検証します。

## 旧 Action を移行する

### 1. 比較用の画面を作る

次が移行後の全文です。空の作業用フォルダーに `review.vspec.md` として保存します。

```markdown markvspec
---
id: SCR-REVIEW
type: screen
title: Review
locale: en
---

# SCR-REVIEW Review

## States

- idle*
- ready

## Layout: desktop

### L-Main Main

- stack

#### Items

- E-Prepare
- E-Result

## Elements

### E-Prepare Button

- label: Prepare
- action: A-Prepare
- visible when: idle

### E-Result Text

- value: Ready for review
- visible when: ready

## Actions

### A-Prepare Prepare

#### From
- idle

#### P1: Process Prepare review
- case: success
  - state: ready
```

### 2. 変更前の診断を再現する

上のファイルの `#### From` から末尾までを、次の旧記法に置き換えます。

```markdown markvspec-skip reason=noncanonical-example
- From
  - idle
- Process P1: Prepare review
  - case: success
    - state: ready
```

```bash
markvspec validate review.vspec.md
markvspec validate review.vspec.md --fail-on-warnings
```

この例では43行目の `legacy list-based From syntax` と45行目の
`legacy list-based Process syntax` が警告になります。エラー0件、警告2件で、
通常の終了コードは0、厳格な検証では1です。ボタンが見えていても、旧記法の
開始状態や処理が読み取られたとは限りません。

### 3. 見出しに直して結果を比較する

`- From` を `#### From` に、`- Process P1: Prepare review` を
`#### P1: Process Prepare review` に戻します。`- idle` と `- case: success` を
行頭に移し、`- state: ready` はそのケースの子として2字下げます。
ボタンの `action: A-Prepare` と処理の番号は維持します。[アクション](./actions.md)も参照してください。

```bash
markvspec validate review.vspec.md --fail-on-warnings
markvspec export html review.vspec.md --out review-html
```

厳格な検証でエラー0件、警告0件、終了コード0を確認します。VS Code の
`MarkVSpec: Open Preview` と `review-html/review.html` で次を比較します。

- **State Views** で `idle` のワイヤーフレームには「Prepare」ボタン、`ready` には
  「Ready for review」だけが表示されます。
- **Action Details** で `E-Prepare.click`、開始状態 `idle`、処理 `P1` と `success` を確認します。
  **State Transitions** には `idle` から `ready` への遷移が載ります。

## 版が混在しているときの復旧

1. 同じ保存済みファイルと参照先を使い、CLI とプレビューの最初の差を記録します。
   例は通って実ファイルだけが失敗する場合は、Template、Partial、設定の差も確認します。
2. CLI と拡張で結果が違う場合は、動作確認済みの組み合わせを基準に、片方ずつ版を揃えます。
   拡張を切り替えたらウィンドウを再読み込みし、別の出力先に HTML を再生成します。
   AI の作成した箇所だけ旧記法なら、読み込まれたスキルと同梱例の SHA を確認します。
3. 解消しない場合は変更差分を保全し、以前動いた CLI、拡張、スキルと設計書の組み合わせを
   別の作業場所で復元します。厳格な検証と表示比較をやり直してから移行を再開します。
   問題を報告する場合は、匿名化した最小例、版と SHA、診断行、期待した表示と実際の差を添えます。
