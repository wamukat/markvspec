---
id: SCR-NOTICE-ROW-NAVIGATION
type: screen
title: Open a notice from its row
locale: en
---

# SCR-NOTICE-ROW-NAVIGATION Open a notice from its row

The two notices share the title New opening. In the list awaiting a refresh, opening the first notice uses ID 7 and opening the second uses its external URL.

## States

- loaded*
- panel-loading
- empty
- panel-error

## Layout: mobile

### L1:L-Page Notices

- stack

#### Items

- E-Title
- L-Notice
- E-NextPage
- E-Loading
- E-Empty
- E-PanelError

### L2:L-Notice One notice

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
- label: Notices

### E-PublishedAt Text

- text: ${row.publishedAt}

### E-NoticeType Badge

- label: ${row.category}

### E-BulletinLink Link

- label: ${row.title}
- action: A-ReadBulletin

### E-NextPage Link

- label: Next page
- href: /notices?page=2
- visible when: loaded
- visible when: panel-loading

### E-Loading Text

- text: Refreshing notices…
- visible when: panel-loading

### E-Empty Text

- text: There are no notices.
- visible when: empty

### E-PanelError Banner

- tone: danger
- text: Notices could not be loaded.
- visible when: panel-error

## Actions

### A3:A-ReadBulletin Open the notice title link

#### From

- loaded
- panel-loading

#### P1: Process Choose the notice destination

- row from: E-BulletinLink
- case: internal-detail
  - description: When the original URL is /news, normalization leaves no external URL. Open /demo/bulletins/view?7 in the same tab for ID 7. The query contains the value alone.
  - navigate: /demo/bulletins/view?{noticeId}
  - params:
    - noticeId: ${row.noticeId}
  - stop
- case: external-url
  - description: When the original URL for ID 8 is //example.com/news, open the normalized ${row.noticeUrl}, https://example.com/news, in a new tab. The original list keeps its state.
  - stop

## Preview Scenarios

### loaded

- samples:
  - L-Notice:
    - rows:
      - row:
        - noticeId: 7
        - title: New opening
        - category: Announcement
        - publishedAt: 2026-08-10
        - noticeUrl: ""
      - row:
        - noticeId: 8
        - title: New opening
        - category: Announcement
        - publishedAt: 2026-08-11
        - noticeUrl: https://example.com/news

### panel-loading

- samples:
  - L-Notice:
    - rows:
      - row:
        - noticeId: 7
        - title: New opening
        - category: Announcement
        - publishedAt: 2026-08-10
        - noticeUrl: ""
      - row:
        - noticeId: 8
        - title: New opening
        - category: Announcement
        - publishedAt: 2026-08-11
        - noticeUrl: https://example.com/news

### loading-without-previous-rows

Without previous rows, the pending response has no notice link to open.

- state: panel-loading
- samples:
  - L-Notice:
    - rows: []

## Business Rules

### R1:R-NoticeUrl Normalize the external URL

- description: Trim surrounding whitespace. Prefix https:// for a host without a scheme, such as example.com/news. Prefix https: for URLs beginning with //. Only a valid HTTP(S) URL with a host is external. For other input, use the internal notice detail.

## Notes

Clicking a title or pressing Enter uses the row visible at activation. If a newer response containing ID 8 arrives after the old row with ID 7 was opened, that operation still uses ID 7. Paging is independent of the notice row.
