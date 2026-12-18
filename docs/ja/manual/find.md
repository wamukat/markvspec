# やりたいことから探す

仕様書の中にある英語を手がかりに探すときは、このページで Ctrl+F（Mac では ⌘F）を押します。項目名が分からなければ、[図から部品を選ぶ](gallery.md)こともできます。

## ファイルをもらった

| 調べたいこと | 記号・検索語 |
| --- | --- |
| [PDF のボタンの後に何が起きるか](read.md#ボタンから送信処理を探す) | State Views、Action Details |
| [図から原文の行へ戻る](editor.md#プレビューから原文を探す) | Open Preview、Line |
| [誤った参照や表示されない項目を直す](fix.md) | Problems、missing、warning |
| [古いファイルを更新する](upgrade.md) | legacy、From、Process |

## 画面や項目を変える

| 調べたいこと | 記号・検索語 |
| --- | --- |
| [ファイルの種類や必須の項目](syntax.md#ファイルの先頭) | Front Matter、id、type、title |
| [説明や作業メモを置く](syntax.md#見出しと箇条書き) | Section Notes、コメント |
| [節を並べる順序](syntax.md#節を挿入する順序) | States、Layout、Elements |
| [項目を追加する](screen.md) | Items、E- |
| [左右を入れ替える、スマホだけ変える](layout.md) | desktop、mobile、L-、P- |
| [初期値と入力の例を区別する](elements.md#空欄と入力済みを区別する) | initial value、placeholder |
| [選択肢を並べる](gallery.md#part-radiogroup) | RadioGroup、Select、options |
| [保存完了やエラーを伝える](gallery.md#part-banner) | Banner、Toast、Dialog |
| [同じ状態で別のデータを見せる](views.md) | View Context Samples、Preview Scenarios |
| [共通ヘッダーに本文を差し込む](reuse.md) | template、Slot、Slots |
| [図と表の番号を対応付ける](syntax.md#id-と番号の違い) | marker、ID |

## 処理の流れを決める

| 調べたいこと | 記号・検索語 |
| --- | --- |
| [開いたら一覧を取得する](load.md) | Entry Points、Events、page.load |
| [ボタンや選択欄を操作に結び付ける](actions.md) | action、action event、From |
| [分岐に当てはまらない場合の処理を決める](actions.md#処理を続けるかここで終えるか) | Otherwise、when、skip when |
| [複数の取得結果を待つ](load.md#複数の結果を待ってから表示する) | parallel、resolve、group |
| [入力不備で送信を止める](checks.md) | Field Validations、Cross-field Validations、stop |
| [業務上の理由と表示する文言を結ぶ](checks.md#登録済みなら応答で拒否する) | Business Rules、Error Codes |
| [表示と検証で同じ判定を使う](checks.md#業務上の判断を表示と検証で共有する) | Results、Inputs、map |
| [チェックした行だけ値を送る](response.md#選んだ行だけフラグを送る) | params、send when、checked |
| [送信と応答の処理を一組書く](response.md#白紙から作った画面に送信と受信を加える) | P1.response、From |
| [応答が返るまで操作を止める](response.md#応答の条件を重ならないようにする) | request、receive、case、disabled when |
| [一部だけ差し替える](response.md#画面の一部を更新する) | display、target、partial、update、fragment |
| [次の画面で値を受け取る](handoff.md) | navigate、save、restore、consume、discard |

## 変更を渡す

| 調べたいこと | 記号・検索語 |
| --- | --- |
| [AI が出した変更を点検する](ai.md#変更を一つに限定する) | diagnose input、diff |
| [関係する画面、変更履歴を調べる](project.md) | project-summary、History |
| [出力に使う用語を変える](labels.md) | locale、messages |
| [VS Code でプレビューを更新する](editor.md#原文とプレビューを並べる) | Refresh Preview |
| [VS Code で整形・出力する](editor.md#読みやすく整えて渡す) | Format Structure、Export Static HTML、Export PDF |
| [配布するファイルを選ぶ](share.md) | export html、export pdf |
| [自動検査や評価を実行する](cli.md) | validate、evaluate、--fail-on-warnings |
