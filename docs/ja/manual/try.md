# 見本のボタン名を変える

申込フォームの「Submit」を「申し込む」に変えてみましょう。JavaScript が有効なブラウザーがあれば、アプリをインストールせずに試せます。

1. [Form Submit Flow をブラウザーで編集する](../../../examples/editor/form-submit-flow.html)を開きます。
2. プレビューに「Submit request」という見出しと、Email、Plan、Submit が順に並んでいることを確かめます。

![変更前。Plan の下のボタンは Submit](../../assets/manual/before.png)

3. 原文を下にスクロールして、`## Elements` の中の `### 4:E-SubmitButton Button` を探します。その下の `- label: Submit` の最後の一語だけを変えます。変更後は次のようになります。

```markdown markvspec-skip reason=requires-cross-section-context
### 4:E-SubmitButton Button

- label: 申し込む
- variant: primary
- action: A-SubmitRequest
```

4. 入力を終えて少し待ちます。プレビューのボタンが「申し込む」に変わり、見出しが「Submit request」のままなら成功です。`0 errors · 0 warnings` も確認します。

![変更後。見出しはそのままで、ボタンは「申し込む」](../../assets/manual/after.png)

`label` はボタンに表示する文字です。押したときの処理は `action` の行で指定します。変更前と同じ `A-SubmitRequest` なので、引き続き `## Actions` にある `### A1:A-SubmitRequest Submit request` の処理を指しています。プレビューのボタンを押しても申込データは送信されません。

## 編集した原文を残す

ページを離れる前に **Download** を押します。保存した `form-submit-flow.vspec.md` をテキストエディターで開き、`- label: 申し込む` を探してみてください。これで手元に編集後の仕様が残ります。

**Copy** でも原文全体をコピーできます。コピーできずに原文が選択されたら、Ctrl+C（Mac では ⌘C）でコピーし、新しいファイルに貼り付けて同じ名前で保存します。

編集内容はブラウザーに自動保存されません。**Reset** を押すかページを再読み込みすると元の見本に戻ります。同じ URL を相手に送っても、編集したボタン名は伝わりません。

## うまくいかないとき

- 読み込みに失敗したら、接続を確認して **Retry** を押します。
- 見出しが変わったら、`E-Title` の `label` を `Submit request` に戻し、`E-SubmitButton` のほうを編集します。
- `Preview paused` と出たら、プレビュー下の行番号付きの診断を押します。原文の該当箇所が選択されるので、上の例と比べます。特に `label:` の後ろの半角スペースと、`action` のつづりを確認してください。

保存したファイルは [VS Code で続きを書く](editor.md)手順で開けます。送信に失敗したときの表示を知りたい方は、[仕様書から操作の結果を読み取る](read.md)へ進んでください。
