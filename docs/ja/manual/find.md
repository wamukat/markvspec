# 目的・用語から探す

やりたい作業が決まっているときは目次から作業を選びます。仕様書にある英語の意味を調べるときは、このページで Ctrl+F（Mac では ⌘F）を押します。スマートフォンではブラウザーのメニューから「ページ内検索」を選び、探す語を入力します。項目名が分からなければ、[図から部品を選ぶ](gallery.md)こともできます。

記法の意味、指定できる値、制約を確認するには[リファレンス](../reference/index.md)を開いてください。

[利用条件と原文の扱い](adoption.md)を確認するには、導入前の案内を開きます。

| 探す語 | 書き方 |
| --- | --- |
| `label`、`text`、`Paragraph` | [画面に出る文言と説明文](structure.md#画面の文言だけを変える) |
| Entity Lead | [項目の箇条書きの前に書く説明](structure.md#説明の置き場所と用語) |
| Entity Notes | [項目の箇条書きの後に書く、その項目の補足](structure.md#説明の置き場所と用語) |
| `source` | [表示する値の取得元](../reference/elements.md#表示参照) |
| `gap` | [配置と間隔](../reference/layout.md) |
| Format Structure | [原文の整形](../reference/vscode.md) |

<div id="設計を始める前に"></div>

## 設計前に企画資料を診断する

| 調べたいこと | 記号・検索語 |
| --- | --- |
| [企画資料に足りない情報を調べる](cli.md#設計前の資料に足りない情報を探す) | diagnose input |

<div id="ファイルをもらった"></div>

## ファイルを読む・移行する

| 調べたいこと | 記号・検索語 |
| --- | --- |
| [文書構造と説明の書き分け](structure.md) | 見出し、Section Notes、作業メモ |
| [PDF のボタンの後に何が起きるか](read.md) | State Views、Action Details |
| [誤った参照や表示されない項目を直す](fix.md) | Problems、missing、warning |
| [旧版の仕様書を移行する](upgrade.md) | legacy、From、Process |

## 画面や項目を変える

| 調べたいこと | 記号・検索語 |
| --- | --- |
| [ファイルの種類や必須の項目](syntax.md#ファイルの先頭) | Front Matter、id、type、title |
| [説明や作業メモを置く](syntax.md#見出しと箇条書き) | Section Notes、コメント |
| [節を並べる順序](syntax.md#節を挿入する順序) | States、Layout、Elements |
| [既存の画面に項目を追加する](screen.md#利用開始日を加える) | Items、E- |
| [左右を入れ替える、スマホだけ変える](layout.md) | desktop、mobile、L-、P- |
| [入力欄を読み取り専用にする](../reference/elements.md#readonly) | readonly、disabled when |
| [初期値と入力の例を区別する](elements.md#空欄と入力済みを区別する) | initial value、placeholder |
| [選択肢を並べる](gallery.md#part-radiogroup) | RadioGroup、Select、options |
| [保存完了やエラーを伝える](gallery.md#part-banner) | Banner、Toast、Dialog |
| [同じ状態で別のデータを見せる](views.md) | View Context Samples、Preview Scenarios |
| [共通ヘッダーに本文を差し込む](reuse.md) | template、Slot、Slots |
| [図と表の番号を対応付ける](syntax.md#id-と番号の違い) | marker、ID |

## 処理の流れを決める

| 調べたいこと | 記号・検索語 |
| --- | --- |
| [URL から受け取ったページ番号を保存し、次の取得に使う](load.md#page-request) | Entry Points、target、Screen Data |
| [開いたら一覧を取得する](load.md) | Entry Points、Events、page.load |
| [ボタンや選択欄を操作に結び付ける](actions.md) | action、action event、From |
| [分岐に当てはまらない場合の処理を決める](actions.md#処理を続けるかここで終えるか) | Otherwise、when、skip when |
| [複数の取得結果を待つ](load.md#複数の結果を待ってから表示する) | parallel、resolve、group |
| [入力不備で送信を止める](checks.md) | Field Validations、Cross-field Validations、stop |
| [業務上の理由と表示する文言を結ぶ](checks.md#登録済みなら応答で拒否する) | Business Rules、Error Codes |
| [業務ルールに適用先と優先度を記録する](../reference/rules.md) | appliesTo、priority |
| [表示と検証で同じ判定を使う](checks.md#業務上の判断を表示と検証で共有する) | Results、Inputs、map |
| [全行の ID と名前を送り、選択行だけフラグを加える](response.md#全行の-id-と名前に選択行だけフラグを加える) | params、send when、checked |
| [送信と応答の処理を一組書く](response.md#白紙から作った画面に送信と受信を加える) | P1.response、From |
| [応答が返るまで操作を止める](response.md#白紙から作った画面に送信と受信を加える) | request、receive、case、disabled when |
| [一部だけ差し替える](response.md#画面の一部を更新する) | display、target、partial、update、fragment |
| [次の画面で値を受け取る](handoff.md) | navigate、save、restore、consume、discard |

## VS Code で編集・確認する

| 調べたいこと | 記号・検索語 |
| --- | --- |
| [拡張機能をインストールする](editor.md) | VS Code、MarkVSpec |
| [診断から書き間違いを直す](editor.md#一つの書き間違いで診断が二つ出たら) | 問題、Problems |
| [図から原文の行へ戻る](editor.md#プレビューから原文を探す) | Open Preview、Line |
| [VS Code でプレビューを更新する](editor.md#違う画面や古い文言が見えるとき) | Refresh Preview |
| [VS Code で整形・出力する](editor.md#読みやすく整えて渡す) | Format Structure、Export Static HTML、Export PDF |

## 変更を渡す

| 調べたいこと | 記号・検索語 |
| --- | --- |
| [AI が出した変更を点検する](ai.md#変更を一つに限定する) | diff |
| [画面一覧から変更の影響を調べる](project.md) | project-summary、Screens |
| [配布文書の一覧を作る](project.md#配布する順序と対象を固定する) | document-list、プロジェクト索引 |
| [変更履歴を記入する](../reference/history.md#標準の列で記録する) | History、Reason、Changes |
| [出力に使う用語を変える](labels.md) | locale、messages |
| [配布するファイルを選ぶ](share.md) | export html、export pdf |
| [自動検査や評価を実行する](cli.md) | validate、evaluate、`--fail-on-warnings` |
