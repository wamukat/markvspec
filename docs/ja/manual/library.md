# 1　本を一冊予約する

JavaScript を有効にしたブラウザーだけで始められます。

## 1　ボタン名を変える

下の入力欄で「予約」を「この本を予約」に変え、「図を更新」を押してください。

<div data-book-step="1"></div>

書名は「銀河鉄道の夜」のまま、ボタンだけが「この本を予約」に変わります。

<details>
<summary>手順1の原文を開く</summary>

[開始時の原文](../../../docs-site/public/manual-files/library/01/start/book.vspec.md) ・ [完成した原文](../../../docs-site/public/manual-files/library/01/book.vspec.md)

</details>

ここまでで、原文の `label` からボタン名が決まることを確認できました。

この先は手順ごとに見本を用意しました。前の入力は引き継ぎません。途中からでも、その手順だけ試せます。入力は保存されません。図は仕様の見本です。実際の予約は行いません。

## 2　受取館を選ぶ

受取館の選択欄を加えました。最初に選ばれる館を「北館」から「中央館」に変え、「図を更新」を押します。

<div data-book-step="2"></div>

受取館に「中央館」が出れば成功です。図の中の選択欄は操作できません。

<details>
<summary>手順2の原文を開く</summary>

[開始時の原文](../../../docs-site/public/manual-files/library/02/start/book.vspec.md) ・ [完成した原文](../../../docs-site/public/manual-files/library/02/book.vspec.md)

</details>

## 3　二重送信を防ぐ

返事を待つ状態を `waiting` と名付けました。この間、受取館は変更できないように設定済みです。予約ボタンを使えなくする条件に `waiting` と入力し、「図を更新」を押します。

<div data-book-step="3"></div>

「予約中です」が出て、受取館と予約ボタンが両方とも無効になります。

<details>
<summary>手順3の原文を開く</summary>

[開始時の原文](../../../docs-site/public/manual-files/library/03/start/book.vspec.md) ・ [完成した原文](../../../docs-site/public/manual-files/library/03/book.vspec.md)

</details>

## 4　受取館を送る

予約ボタンに送信処理を加えました。送る値に受取館の選択値 `E-Branch.value` を入力し、「送信内容を確認」を押します。

<div data-book-step="4"></div>

`branch: E-Branch.value` は、選んだ受取館を `branch` として送る指定です。ここには「中央館」などの実際の値に代わって、値の参照先が表示されます。送信後の状態は `waiting` です。

<details>
<summary>手順4の原文を開く</summary>

[開始時の原文](../../../docs-site/public/manual-files/library/04/start/book.vspec.md) ・ [完成した原文](../../../docs-site/public/manual-files/library/04/book.vspec.md)

</details>

## 5　受付が済んだらボタンを消す

成功の返事を受けた後の状態を `waiting` から `done` にして、「図を更新」を押します。

<div data-book-step="5"></div>

受付完了の文が出て、受取館と予約ボタンが消えます。

<details>
<summary>手順5の原文を開く</summary>

[開始時の原文](../../../docs-site/public/manual-files/library/05/start/book.vspec.md) ・ [完成した原文](../../../docs-site/public/manual-files/library/05/book.vspec.md)

</details>

## 6　混雑したら再試行する

混雑の返事を受けたら `failed` に移ります。ボタンが見えていても、予約操作を始められるのは今のところ `ready` だけです。開始状態に `failed` を追加し、「図を更新」を押します。

<div data-book-step="6"></div>

混雑の案内と、もう一度使える予約ボタンが一緒に出ます。操作の開始状態（From）には、最初の `ready` と再試行の `failed` が並びます。

<details>
<summary>手順6の原文を開く</summary>

[開始時の原文](../../../docs-site/public/manual-files/library/06/start/book.vspec.md) ・ [完成した原文](../../../docs-site/public/manual-files/library/06/book.vspec.md)

</details>

## 7　予約の仕様書を渡す

[完成した原文](../../../docs-site/public/manual-files/library/07/book.vspec.md)から作った仕様書を開きます。人に渡すときは HTML ファイルを保存して送れます。

<div data-book-export></div>

仕様書の「状態ビュー」で `waiting` と `failed` を見比べます。受け手に「どちらでもう一度予約できますか」と尋ねてみましょう。

<details>
<summary>答えを確認する</summary>

`failed` です。`waiting` ではボタンが無効です。「アクション詳細」で予約操作 `A-Reserve` の「遷移元」を見てください。ここが手順6の `From` です。予約を始められるのは `ready` と `failed` です。

</details>

一冊の予約画面はこれで完成です。[次は、読みたい本を探す画面を作ります](library-search.md)。
