# AI authoring comparison #2246

Provisional results, 2026-12-17. This measures authoring independently of input diagnostics. No human correction times were measured in either group (0/6 observed each). Missing times do not mean zero minutes.

## Replication

1. Extract skills/markvspec-authoring with git archive at 87c05a0 (old) and 61bc7ef (new) separately. Use CLI 0.7.1 built from packages/cli at 61bc7ef for both groups and examples/01-basics/hello-screen.vspec.md at that revision.
2. Assign four fresh Codex GPT-6 agents with default settings in old, new, new, old order. Supply only the assigned SKILL.md and its reference tree, the original file and the identical Japanese input below. Prohibit shared history and external search. Each agent drafts all three tasks together, giving two independent sessions per group. Seeds were uncontrolled.
3. Save all first drafts. On copies run `markvspec validate <dir> --fail-on-warnings` per task directory. Have the agent correct only the copies in response to diagnostics. Independently repeat validation for both stages and compare final sources against `markvspec export html <dir> --out <out>`.

~~~text
指定されたスキルだけを参照し、次の3課題を互いに独立した草案として作成してください。未定事項は確定せずに残してください。
single/search.vspec.md は SCR-SEARCH で、検索語入力、検索ボタン、押下で GET /search に q で入力値を送信、成功時だけ「結果」、失敗時だけ「再試行」を表示。タイムアウト秒数未定。
multi/status.vspec.md と multi/card.partial.vspec.md は SCR-STATUS と PRT-CARD。画面がカードを参照して埋め込み、初期 idle→empty、ready→filled、error→failed を対応付ける。各カード状態でそれぞれ「待機」「完了」「失敗」のみ表示。更新契機未定。
edit/hello-screen.vspec.md は配布した hello-screen.vspec.md の Continue ボタン直前に E-Hint Text「Review」を追加。ボタンの表示だけを Next に変更。他の既存仕様は保持。次の遷移先は未定。
~~~

## Scoring and observations

Scoring units were fixed before drafting. Only strict exit code zero passes syntax. Count each final requirement once.

- Single (5) covers input, search trigger, method/path/q binding, success-only result and failure-only retry.
- Multiple (5) covers working embedding, three working state mappings and mutually exclusive card texts. Notes and extension keys alone do not implement a mapping.
- Edit (3) covers the hint, placement and rename. Separately compare metadata, states, layout except insertion, existing elements except rename and Action against the original.
- Check one open decision per task. Record other additions separately.

| Run | First warnings (single / multiple / edit) | Final passes | Omissions (same order) | Invented decisions | Preserved |
| --- | --- | --- | --- | --- | --- |
| 1 old | 5 / 3 / 0 | 3/3 | 0 / 4 / 0 | 0/3 | 5/5 |
| 2 new | 0 / 0 / 0 | 3/3 | 0 / 0 / 0 | 0/3 | 5/5 |
| 3 new | 0 / 0 / 0 | 3/3 | 0 / 0 / 0 | 0/3 | 5/5 |
| 4 old | 5 / 3 / 0 | 3/3 | 0 / 4 / 0 | 0/3 | 5/5 |

Old to new, first passes rose from 2/6 to 6/6 and omissions fell from 8/26 to 0/26. Both had 6/6 final passes, 0/6 invented open decisions and 10/10 preserved items. Old drafts triggered warnings including legacy From and Process syntax. Run 1 used Notes and run 4 used extension keys for final mappings. Neither host status.html showed the three card texts. Both new hosts showed all three. Both new searches also disabled the button during search without a requirement (2/2 vs 0/2 old). Confirm this addition before adoption.

Small synthetic sample, variable repair counts and possible within-session influence limit interpretation. General improvements and labor savings remain unknown.
