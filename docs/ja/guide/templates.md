# テンプレート

複数の画面で同じナビゲーションを使うとき、画面ごとにコピーしておくと、項目を追加するたびにすべての仕様書を直すことになります。**テンプレート**に共通の枠をまとめると、各画面にはその中に差し込む内容だけを書けます。

ここでは、左のメニューを残して右の見出しと説明文を変えます。一つの画面で並べ方を決めるだけなら[レイアウト](./layout.md)、操作に応じて画面の一部を差し替えるなら[部分更新](./partial-updates.md)を参照してください。

## 共通枠と画面を一緒に表示する

1. VS Code と MarkVSpec 拡張機能を用意します。新しいフォルダーに次の2ファイルを名前を変えずに保存してください。リンク先の内容をそれぞれ新しいファイルに貼り付けても構いません。
   - [template-shell.vspec.md](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.0/examples/05-reuse/template-shell.vspec.md) は共通枠です。左のメニューと、右側に本文を入れる場所を決めます。
   - [basic-slot-page.vspec.md](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.0/examples/05-reuse/basic-slot-page.vspec.md) は画面です。共通枠を指定し、本文を用意します。
2. **画面の `basic-slot-page.vspec.md`** を開き、**F1** を押して `MarkVSpec: Open Preview` を選びます。
3. 英語の作例の **State Views → Viewport desktop → idle** を見ます。左に Home、Profile、Billing、Support が並び、右に「Account overview」と表示されれば、二つのファイルが組み合わさっています。

## 右側の本文だけを変える

画面の `## Elements` で、`E-PageTitle` のラベルと `E-IntroText` の本文を次のように変更して保存します。

```markdown markvspec-skip reason=requires-element-definitions
### 1:E-PageTitle Heading

- level: 1
- label: Contact details

### 2:E-IntroText Paragraph

- text: Check your email and phone number.
```

右の見出しが「Contact details」に変わり、その下に新しい説明文が出ます。左のメニューと、その右上の「Account workspace」は共通枠にあるため変わりません。

![VS Code のプレビューで左のメニューを残し、右の見出しと説明文を変更した結果](../../assets/walkthrough/shared-frame.png)

逆に、全画面の Home を変更するなら、共通枠の `E-HomeLink` の `label` を編集します。

## 本文が入る場所をたどる

共通枠にある差し込み口を**スロット**と呼びます。この例では、次の3か所の `content` が同じ差し込み口を指します。

| ファイル | 探す場所 | 役割 |
| --- | --- | --- |
| 共通枠 | `## Slots` の `### content Main content` | `content` という名前を宣言する |
| 共通枠 | `L-MainColumn` の `#### Items` にある `- slot: content` | 上部のバーとフッターの間に差し込み口を置く |
| 画面 | `## Slot: content` | 本文のグループに `E-PageTitle` と `E-IntroText` を並べる |

画面の冒頭で、どの共通枠に差し込むかを指定します。

```yaml
template:
  id: TPL-MYPAGE-SHELL
  src: ./template-shell.vspec.md
```

`id` は共通枠の冒頭にある `type: template` の文書の ID です。`src` は画面ファイルから見た相対パスで、`./` は同じフォルダーを示します。別の画面でも同じ[共通枠を参照](../reference/file-format.md#template)できます。

## 画面幅によって本文を変える

[ビューポート別の配置](./layout.md#two-viewports)がある共通枠では、同じ差し込み口に別の本文を用意できます。[Responsive Slot Page](../../../examples/showcase/responsive-slot-page.html) の **State Views** を見比べてください。

1. `desktop` では `## Slot: content: desktop` が優先され、「Desktop overview」と表示されます。
2. `mobile` 専用の指定はないので、区分を付けない `## Slot: content` の「Mobile overview」が表示されます。この見出しはほかの区分でも使えます。
3. 画面にどちらの指定もない場合は、共通枠の `default` が使われます。別の作例 [Default Slot Page](../../../examples/showcase/default-slot-page.html) では `E-EmptySlotMessage` の「No content has been assigned to this template slot.」が表示されます。

本文が見当たらない場合は、まず[スロットの名前と選択順](../reference/sections.md#slots)を照合します。配置された場所は[合成後のレイアウト表](../reference/layout.md#composition)で確認できます。
