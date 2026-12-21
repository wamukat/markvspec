# ページの担当範囲を確認する

現行の日本語版は [公開目次別の課題表](current-ja.tsv) を使う。`page` ごとに `goal` と `action` を主目的、`start` を前提、`check` と `trap` を確認結果・誤認、`next` を次の判断として、別作業の詳細をどこへ案内するかも決める。目次にない旧パスは移行確認に限り、旧版の下表で現行ページの過不足を判定しない。

旧版の比較では、書き始める前に [利用者と目的](full/users.json) と下表を組み合わせ、版、ページ名、種別、読者、前提、必須の問い、扱わない話題と移動先を固定する。日英で同じ行を使う。GitHub の README とサイトの入口は別に扱う。新規ページは公開前に追加し、翻訳待ちは片言語の初回評価とする。

共通入口とルートの README は A（未導入で体験先を選ぶ）、examples/README は A（近い例を選ぶ）、05-reuse は B（手元で一式を開く）、07-project-documents は D（複数画面を点検する）の索引として評価する。表の問いに答え、参照先でその作業を開始できれば入口の役割を果たす。

[片言語の課題](full/unpaired.json)は日英比較と分け、当該版と当該言語だけで初回評価する。最初に読者・目的・前提だけを伝え、見出しと初読の記録後に設問を渡す。解答基準は進行役が保持する。回答・根拠・必要情報・余分な情報・順序・未解決事項は各役が独立して残す。機能対応表の lookup_ja は日本語のみ lookup に優先する。翻訳後は両言語の課題と対応表に統合し、片言語一覧と scripts/docs-pending-translations.mjs から外す。

## 判定の順序

1. 進行役が版を固定し、[見出しの抽出](headings.md)でコード例を除く。製品開発に携わっていない独立した二人に、題名と読者の作業だけを示す。各自が必ず答えたい問いと、何ができれば作業を終えられるかを先に書いて固定する。導入や本文はまだ見せない。再試験でも、回答を確定するまで下の既知の事例、正答、採点表、指摘履歴、他の人の回答を渡さない。
2. 親から一段ずつ見せる。各見出しについて対象、操作、どの問いに答えるかを記録する。親の範囲から外れるものは逸脱、対象が決まらないものは保留。次の段や本文を見せる前に保存する。
3. 導入から末尾まで、節と段落ごとに、表や注記も含めて「最初のどの問いに対して、何を判断できるか」を記録する。導入での予告だけで問いを増やさない。保留を適合に変えるには、対象の指定値や適用条件など、判断の根拠となる箇所を行番号で示す。
4. 作業に必要な前提や参照先の案内と、別の作業を完了するための手順を分ける。後者が最初のどの問いにも答えないなら、その部分は逸脱とする。作例や ID が説明なしに替わる箇所も行番号で記録し、元の作例で答えられなくなった問いを欠落として残す。移動した手順は旧アンカーと新しい経路を実際に開き、作業を再現する。詳説を他ページに置く場合も判断に必要な結論と参照先を残す。
5. 版ごとに「ページ／見出しの経路／対象と操作／必須の問い／該当行／逸脱／欠落／移動先と再現結果」を保存し、編集前後の増減を比較する。初回判断は上書きしない。曖昧なものは第三者が根拠を確認する。逸脱・欠落・保留を予告や別問の得点で相殺しない。

## 既知の事例で再試験する

| 読んでいるページ | 試す内容 | 期待する判断 |
| --- | --- | --- |
| 外部入力と設定 | 辞書を探すディレクトリと優先順 | 適合。指定の適用範囲を判断できる |
| 外部入力と設定 | PDF 用ブラウザの導入手順 | 逸脱。出力手順へ移し、設定からリンクする |
| ID | マーカーを表と図の照合に使う理由 | 適合。付ける番号と参照 ID の違いを判断できる |
| ログイン手順 | 入力漏れの確認中に、説明なく別画面の送信キーを使う | 逸脱と欠落。元の画面のまま確認できる例へ戻す |
| レイアウト | 「その他」の下で親の表示条件を説明 | 見出しは保留。本文が正しくても対象が分かる題名へ直す |

## 目的ごとの境界

パスは docs/ja と docs/en からの相対名。右列は左の作業を終えた後の別作業であり、必要な場合だけ案内する。

| ページ | 必ず答える問い | 詳説を別にする話題と担当 |
| --- | --- | --- |
| README | 体験・執筆・受領のどこから入るか | 記法一覧は reference/index |
| concepts/index | 何を仕様に残し、どこから実装で決めるか | 操作手順は start/index |
| examples/index | 似た作例を開き、どこを変えて結果を見るか | 全型の比較は reference/elements |
| start/index | どう作成・保存して最初の図を見るか | 配布は start/export |
| start/first-screen | どこを書き換え、図と処理の何を確認するか | 全構文は reference/grammar |
| start/preview | 変更を確認し、警告箇所に戻れるか | コマンド一覧は reference/vscode |
| start/export | 拡張で一画面をどこに出力し何を確認するか | 一括出力は recipes/pdf-export |
| guide/index | どの作業から始め、同じ画面をどう発展させるか | 型一覧は reference/elements |
| guide/markdown-model | 見出しと箇条書きは図の何を変えるか | 文法規則は reference/grammar |
| guide/document-structure | 説明やコメントをどの位置に書くか | URL 受信は guide/screen-data |
| guide/templates | 共通枠と差し替える内容をどう合成するか | 再取得は guide/partial-updates |
| guide/layout | 配置と親子の順をどう変えるか | 属性の全値は reference/layout |
| guide/elements | 表示内容をどこで変え、型をどう選ぶか | 旧式の変換は guide/migration |
| guide/states | いつ操作を許し、どの状態で止めるか | 通信の定義は guide/actions |
| guide/actions | 何回送信し、いつ止め、何で再開するか | 遷移構文は reference/actions |
| guide/validation | 何を必須とし、どこに何を表示するか | 業務判定の全属性は reference/rules |
| guide/scenarios | 同じ状態の表示差をどう再現するか | 条件の限界は reference/limitations |
| guide/partial-updates | 更新先と内容をどう決めるか | 工程の全指定は reference/actions |
| guide/project-documents | どの一式を開き、一覧と遷移で何を調べるか | 全オプションは reference/cli |
| guide/screen-data | 何を受信し、いつまで参照できるか | 全節の順は reference/sections |
| guide/history | どう追記し出力のどこを照合するか | 版の移行は guide/migration |
| guide/migration | どの症状をどう直して差を確認するか | 初回導入は start/index |
| recipes/index | 欲しい結果からどの手順を選ぶか | 全作例は examples/index |
| recipes/login-form | 送信先、成功先と失敗表示をどう確認するか | 業務規則の全項目は reference/rules |
| recipes/loading-error | 初回・再試行・空・失敗をどう見分けるか | 部分の再取得は recipes/server-partial-update |
| recipes/server-partial-update | どこから取得し、どの領域だけを更新するか | 親子の全制約は reference/layout |
| recipes/pdf-export | 環境を準備し、検証後にどれを配るか | 企画文書の診断は reference/cli |
| reference/index | 疑問からどの記法に進むか | 作例の表示失敗は examples/index |
| reference/file-format | ファイルの種類と冒頭に何を書くか | 初期状態は reference/sections |
| reference/ids | 識別子とマーカーをどう使い分けるか | 図表の読み方は reference/output |
| reference/sections | 節の順と参照の有効範囲は何か | 工程の詳細は reference/actions |
| reference/layout | 配置と親の条件はどう効くか | 合成後の履歴は reference/output |
| reference/elements | 型の見本、値、制約と実際の反映範囲は何か | PDF 属性表は reference/output |
| reference/actions | 操作・工程・分岐・送受信をどこに書くか | 値の保存は guide/screen-data |
| reference/validations | 検証対象、条件、失敗理由をどう指定するか | 違反時の判断は reference/rules |
| reference/rules | 業務判断とエラー表示をどう関連付けるか | 通信全般は reference/actions |
| reference/history | 既定列、独自列、採用される日付は何か | 更新手順は guide/history |
| reference/grammar | 記号、構文、警告の境界は何か | 操作例は guide/actions |
| reference/vscode | ファイルを変えるコマンドはどれか、どこから診断に戻るか | CLI の指定は reference/cli |
| reference/cli | 入力とオプション、出力と終了値は何か | 辞書の優先順は reference/configuration |
| reference/configuration | どの値をどこで指定し、どこまで効くか | PDF 環境は recipes/pdf-export |
| reference/output | 図と表から何を読み取れるか | 出力準備は recipes/pdf-export |
| reference/limitations | 何が反映されず、何を別に確認するか | 記法一覧は reference/grammar |
| ルート README.md と README.ja.md | どんな製品をどう試すか | 実習は start/first-screen |
| docs-site/src/pages/index.astro | 使う言語と最初の体験を選べるか | 詳説は concepts/index |
| packages/vscode-extension/README.md | 拡張を入れて最初の図を確認できるか | 外部 CLI の評価は reference/cli |
| examples/README.md | 作例の場所と開き方は何か | 記法は reference/index |
| examples/05-reuse/README.md | どの親と部品を一緒に開くか | 取得手順は guide/partial-updates |
| examples/07-project-documents/README.md | どの一式で一覧と遷移を確認するか | 集計の全指定は reference/cli |
