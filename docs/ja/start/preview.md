# プレビュー

VS Code で Markdown とプレビューを並べて画面を確認します。[最初の画面](./first-screen.md)で変えたボタンの文言を確認し、プレビューから見出しの編集箇所に戻ってみましょう。

## 開く

<div id="step-1-ソースを開く"></div>

<div id="step-2-コマンドパレットを開く"></div>

<div id="step-3-プレビューコマンドを実行する"></div>

VS Code で `hello.vspec.md` を開き、**F1** でコマンドパレットを開きます。`MarkVSpec: Open Preview` を選びます。

![コマンドパレットで MarkVSpec: Open Preview を選択](../../assets/walkthrough/open-command.png)

右側の **状態ビュー → mobile → idle** で「Hello MarkVSpec」の下にあるボタンを見ます。左側で `label` を「Next」に変えると、右側も「Next」になります。変更前なら「Continue」です。

![左の label と右のボタンがどちらも Next](../../assets/walkthrough/next-ja.png)

変わらない場合は保存して `MarkVSpec: Refresh Preview` を実行します。

<div id="プレビューから原稿へ戻る"></div>

## プレビューから編集箇所に戻る

見出しを直すには、ワイヤーフレームの下の **画面要素サマリー** を探します。

![番号/ID 列の先頭にある E-Title](../../assets/walkthrough/jump-ja.png)

状態別表示の要素表で `E-Title` にポインターを合わせます。「ダブルクリックまたは Enter でソースへ移動」と表示されたら、ダブルクリックするか、フォーカスを合わせて Enter を押します。ファイルの `### E-Title Heading` が選択されます。

![左側で見出しの定義が選択され、その下に label がある](../../assets/walkthrough/heading.png)

状態遷移図の見出しなど、移動の案内がない場所や「ソース位置を利用できません」と出る場所からは移動できません。VS Code の「問題」パネルで診断を選び、対象ファイルの該当行を開きます。診断がなければ、ファイルで ID を検索します。

## 見る場所

- ソースの見出しがプレビューのセクションになる。
- レイアウトグループはワイヤーフレームのまとまりとして表示される。
- 要素は種類、`label`、`variant`、`tone` などの意味情報として表示される。
- アクションはトリガー、処理、ケースの流れとして表示される。

## プレビューで確認する判断

プレビューは細かな見た目を確認するための画面ではありません。次のような仕様上の抜けや誤解を見つけるために使います。

- 画面の主要な要素が `Elements` にそろっているか。
- `Layout` の `Items` が、読み手に伝わる順番になっているか。
- `variant: primary` のアクションが画面の主操作として妥当か。
- `tone: danger` や `tone: warning` が、状態やメッセージの意図と合っているか。
- アクションの `#### From`、`#### Pn: Process ...`、`case:` が、状態遷移として読めるか。

文言や構造を変えたら、保存してプレビューを見直します。Markdown の差分とプレビューの見え方を
セットで確認すると、レビュー担当者が仕様変更を追いやすくなります。

## 警告の確認を試す（任意）

ここからは練習用の `hello.vspec.md` で警告を出し、修正して元に戻します。

### 警告の場所を確認する

試しに `## Layout: mobile` を `## Layout` に変えて保存します。上部のオレンジ色の数字が警告の件数です。

![警告が2件あるときのツールバー](../../assets/walkthrough/warnings-ja.png)

エラーや警告があるときは、プレビュー上部の件数をクリックします。該当箇所が強調されていれば、最初の箇所までスクロールします。エラーに `Line` ボタンがあれば、クリックしてその行を開けます。配置表の行からは親のレイアウトに戻ることがあるので、参照先の ID も確認します。

### 修正候補を確認する

診断のある行でクイック フィックスを開きます。この例では画面幅の区分（viewport）が必要だと警告されます。他に区分の指定がないため、手で `## Layout: mobile` に戻します。

保存すると警告の件数が消えます。

![区分を戻した後の警告がないツールバー](../../assets/walkthrough/restored-ja.png)

候補が出ないときは[クイック フィックスの対象と条件](../reference/vscode.md#quick-fixes)を確認します。

## プレビューが期待通りでないとき

- 画面に出ない要素は、`Layout` の `Items` から参照されているか確認する。
- ボタンの意図が見えない場合は、`action: A-*` と `## Actions` の ID が一致しているか確認する。
- 状態依存の表示は、`visible when`、`disabled when`、状態名の綴りを確認する。
- 構文が曖昧な場合は [リファレンス](../reference/index.md) で正確な書き方を確認する。

## プロジェクトプレビュー

プロジェクトプレビューは、まとめて確認したい画面とテンプレートを
`.vspec.project.md` に明示的に列挙している場合に使います。このファイルがプロジェクトの索引です。作業フォルダー内のほかの `.vspec.md` は自動では追加されません。

[索引の書き方](../reference/file-format.md#プロジェクトファイル)を確認するか、次の作例で遷移をたどります。

<div id="account-preview"></div>

### ダッシュボードから設定画面への遷移を確かめる

1. [作例のフォルダー構成](../guide/project-documents.md#コピーできる例)に沿って、`examples/07-project-documents` をフォルダーごと用意します。[索引ファイル](https://github.com/wamukat/markvspec/blob/main/examples/07-project-documents/account-project.vspec.project.md)だけを空のフォルダーに置くと、画面2件と共通枠1件を読み込めません。索引と同じ階層に `screens/`、`templates/`、部分画面のある `partials/` を置き、中のファイル名と位置を保ちます。
2. VS Code で `account-project.vspec.project.md` を開き、**F1** で `MarkVSpec: Open Preview` を選びます。
3. 画面が2件、テンプレートが1件あり、参照先のエラーがないことを確認します。遷移図で **Account Dashboard** から **Account Settings** への矢印をたどり、遷移表の **A1 Open settings** の行で行き先が `SCR-ACCOUNT-SETTINGS` か確認します。

プロジェクトプレビューには次が表示されます。

- プロジェクトの ID、タイトル、冒頭の説明。
- `## Notes` などの節に書いたメモ。
- テンプレートの一覧と読み込み状況。
- 画面の一覧。各画面の ID、タイトル、ルート、ファイルのパスを確認できます。
- 各画面の `navigate:` から作る画面遷移図。
- アクション、遷移元の状態、処理結果、遷移先の種類と画面 ID や URL などを示す遷移表。
- ファイルの欠落、画面 ID の重複、ルートの競合、遷移先の不明といった問題の診断結果。

個別の画面を詳しく見るには、その画面の `.vspec.md` を開きます。状態ごとのワイヤーフレームや、要素とアクションの詳細を確認できます。

索引外の画面も含めて調べる場合は [CLI の `export project-summary`](../reference/cli.md#プロジェクトサマリ出力) でフォルダーを指定します。出力は `project-summary.md` です。

<div id="vs-code-commands"></div>

<div id="vs-code-コマンド"></div>

<div id="format-structure"></div>

<div id="整形前後の空白を比べる"></div>

## 次

- [表示の更新とファイルの整形を使い分ける](../reference/vscode.md#vs-code-commands)　[整形前後の空白](../reference/vscode.md#format-structure)も確認できます。
- [設計書を共有する](./export.md)　[プロジェクトの共有範囲](../reference/vscode.md#project-outputs)を選びます。
