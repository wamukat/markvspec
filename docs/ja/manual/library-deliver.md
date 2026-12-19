# 3　検索と予約を一冊にまとめる

[蔵書検索と予約](library-search.md)の二画面を仕上げて、受け手がどこを見ればよいか確かめます。この部からでも始められます。

## 13　広い画面だけ横に並べる

書名欄と検索ボタンをまとめた `L-Search` の並べ方を、縦の `stack` から横の `row` に変え、図を更新してください。

<div data-book-step="13"></div>

広い画面では書名欄の右に、狭い画面では下に「蔵書を検索」があります。変えたのは広い画面の配置だけです。

<details>
<summary>二つの配置を原文で見比べる</summary>

[検索画面](../../../docs-site/public/manual-files/library/13/search.vspec.md)の `## Layout: desktop` は `L-Search` の中に書名欄とボタンを並べます。`## Layout: mobile` では縦に並べたままです。

</details>

## 14　館名を一か所で変える

どちらの画面にも同じ館名を出すために、共通の外枠を用意しました。「市立図書館」を「星空市立図書館」に変えて図を更新します。

<div data-book-step="14"></div>

検索画面では書名欄の上、予約画面では「銀河鉄道の夜」の上に、新しい館名が出ます。

<details>
<summary>共通の外枠を原文で見る</summary>

[外枠](../../../docs-site/public/manual-files/library/14/frame.vspec.md)の `slot: main` に、[検索](../../../docs-site/public/manual-files/library/14/search.vspec.md)と[予約](../../../docs-site/public/manual-files/library/14/book.vspec.md)それぞれの `## Slot: main` の内容が入ります。

</details>

## 15　AI の変更案を確かめる

「選んだ受取館で予約することが伝わるように、予約ボタンの名前だけを変えて」と頼んだとします。次は変更案の例です。ここで AI への送信は行いません。

```diff
-- label: この本を予約
+- label: この受取館で予約する
```

変更案の「この受取館で予約する」を選び、図を更新してください。

<div data-book-step="15"></div>

手順14の予約画面と見比べましょう。ボタン名だけが変わり、館名、書名、受取館はそのままです。実際に依頼するときは[原文の差分を確認する手順](ai.md)も使ってください。

## 16　受け手の目で PDF を読む

[検索と予約の仕様書を開く（PDF、約7 MB）](../../../docs-site/public/manual-files/library/16/library.pdf)

目次で「蔵書検索」の後に「本の予約」があることを確認します。次に、同じ本の予約画面で、どの状態なら予約を始められるかを図から判断します。ページ番号は PDF ビューアーの表示です。

1. 15ページの検索結果と47ページの予約画面で、書名は同じですか。
2. 47、50、59ページのうち、予約ボタンを押せるのはどれですか。

<details>
<summary>答えを確認する</summary>

どちらも「銀河鉄道の夜」です。検索結果の番号は `42` です。予約ボタンを押せるのは47ページだけです。50ページは予約中でボタンが無効、59ページは予約上限に達しているのでボタンがなく、代わりに理由が出ています。

</details>

これで、読みたい本を探して予約するまでの仕様を、二画面にわたって確認できました。

<details>
<summary>自分の環境で同じ PDF を作る</summary>

[CLI を用意](share.md#cli-を用意する)し、次の原文を同じフォルダーにリンク先の名前で保存します。

- [search.vspec.md](../../../docs-site/public/manual-files/library/16/search.vspec.md)
- [book.vspec.md](../../../docs-site/public/manual-files/library/16/book.vspec.md)
- [frame.vspec.md](../../../docs-site/public/manual-files/library/16/frame.vspec.md)
- [library.vspec.project.md](../../../docs-site/public/manual-files/library/16/library.vspec.project.md)

索引の `screens` に検索、予約の順で二画面を並べています。保存したフォルダーで次のコマンドを実行します。

```bash
markvspec validate library.vspec.project.md --fail-on-warnings
markvspec export pdf library.vspec.project.md --out review
```

検査結果がエラー・警告ともに0件であることを確認し、`review/library.project.pdf` を開きます。実行環境でページがずれた場合は目次と状態名の `found`、`ready`、`waiting`、`limited` を使って探してください。

</details>
