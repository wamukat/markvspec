---
id: SCR-NOTICE-ROW-NAVIGATION
type: screen
title: 押した行からお知らせを開く
locale: ja
---

# SCR-NOTICE-ROW-NAVIGATION 押した行からお知らせを開く

「新店情報」という同じタイトルのお知らせが2件あります。再取得を待つ一覧で、1件目を開くと ID 7、2件目を開くとその行の外部 URL を使います。

## States

- loaded*
- panel-loading
- empty
- panel-error

## Layout: mobile

### L1:L-Page お知らせ一覧

- stack

#### Items

- E-Title
- L-Notice
- E-NextPage
- E-Loading
- E-Empty
- E-PanelError

### L2:L-Notice お知らせ1件

- row
- visible when: loaded
- visible when: panel-loading
- repeat:
  - src: ${view.noticeList.items}

#### Items

- E-PublishedAt
- E-NoticeType
- E-BulletinLink

## Elements

### E-Title Heading

- level: 1
- label: お知らせ一覧

### E-PublishedAt Text

- text: ${row.publishedAt}

### E-NoticeType Badge

- label: ${row.category}

### E-BulletinLink Link

- label: ${row.title}
- action: A-ReadBulletin

### E-NextPage Link

- label: 次のページ
- href: /notices?page=2
- visible when: loaded
- visible when: panel-loading

### E-Loading Text

- text: お知らせを更新中…
- visible when: panel-loading

### E-Empty Text

- text: お知らせはありません。
- visible when: empty

### E-PanelError Banner

- tone: danger
- text: お知らせを取得できませんでした。
- visible when: panel-error

## Actions

### A3:A-ReadBulletin お知らせタイトルリンクを開く

#### From

- loaded
- panel-loading

#### P1: Process お知らせの遷移先を判定

- row from: E-BulletinLink
- case: internal-detail
  - description: 元の URL が /news なら、正規化後の外部 URL はありません。ID 7 は同じタブの /demo/bulletins/view?7 で開きます。クエリには値だけを置きます。
  - navigate: /demo/bulletins/view?{noticeId}
  - params:
    - noticeId: ${row.noticeId}
  - stop
- case: external-url
  - description: ID 8 の元の URL が //example.com/news なら、正規化済みの ${row.noticeUrl} を別タブの https://example.com/news で開きます。元の一覧は状態を保ちます。
  - stop

## Preview Scenarios

### loaded

- samples:
  - L-Notice:
    - rows:
      - row:
        - noticeId: 7
        - title: 新店情報
        - category: お知らせ
        - publishedAt: 2026-08-10
        - noticeUrl: ""
      - row:
        - noticeId: 8
        - title: 新店情報
        - category: お知らせ
        - publishedAt: 2026-08-11
        - noticeUrl: https://example.com/news

### panel-loading

- samples:
  - L-Notice:
    - rows:
      - row:
        - noticeId: 7
        - title: 新店情報
        - category: お知らせ
        - publishedAt: 2026-08-10
        - noticeUrl: ""
      - row:
        - noticeId: 8
        - title: 新店情報
        - category: お知らせ
        - publishedAt: 2026-08-11
        - noticeUrl: https://example.com/news

### loading-without-previous-rows

直前の一覧がないまま応答を待っています。開けるお知らせリンクはありません。

- state: panel-loading
- samples:
  - L-Notice:
    - rows: []

## Business Rules

### R1:R-NoticeUrl 外部 URL の正規化

- description: 前後の空白を除きます。example.com/news のようにスキームがないホスト付き URL には https:// を、// で始まる URL には https: を補います。ホストのある有効な HTTP(S) URL だけを外部扱いにし、それ以外は内部詳細を開きます。

## Notes

タイトルのクリックと Enter は、押した時点で表示中の行を使います。旧行の ID 7 を開いた後に ID 8 を含む応答が届いても、先の操作では ID 7 を使います。ページ送りはお知らせ行から独立しています。
