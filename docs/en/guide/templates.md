# Templates

If you copy a shared header or menu into several screens, adding one link means editing every file. Put the shared frame in a **template** and let each screen supply its own content.

Here you’ll keep the menu on the left and change the heading and paragraph on the right. For a single screen, see [Layout](./layout.md). To replace part of a screen in response to an action, see [Partial updates](./partial-updates.md).

## Preview the frame and screen together

1. With VS Code and the MarkVSpec extension installed, save both files in a new folder. Keep the filenames shown here. You can also copy each link’s contents into a new file.
   - [template-shell.vspec.md](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.4/examples/05-reuse/template-shell.vspec.md) defines the shared frame, including the left menu and a space for content on the right.
   - [basic-slot-page.vspec.md](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.4/examples/05-reuse/basic-slot-page.vspec.md) selects the frame and supplies the screen content.
2. Open the **screen file, `basic-slot-page.vspec.md`**. Press **F1** and choose `MarkVSpec: Open Preview`.
3. Under **State Views → Viewport desktop → idle**, look for Home, Profile, Billing and Support on the left and “Account overview” on the right. Seeing both confirms the files are combined.

## Change only the screen content

In the screen’s `## Elements`, change the label of `E-PageTitle` and the text of `E-IntroText` as shown. Save the file.

```markdown markvspec-skip reason=requires-element-definitions
### 1:E-PageTitle Heading

- level: 1
- label: Contact details

### 2:E-IntroText Paragraph

- text: Check your email and phone number.
```

“Contact details” appears above the new paragraph. The left menu and the “Account workspace” heading stay the same because they belong to the template.

![The VS Code preview keeps the left menu and shows Contact details and the new paragraph on the right](../../assets/walkthrough/shared-frame.png)

To rename Home on every screen that uses this template, edit the `label` of `E-HomeLink` in the template instead.

## Trace where the content goes

A **slot** is a place in the shared frame that a screen can fill. All three occurrences of `content` below refer to the same slot.

| File | Look for | Purpose |
| --- | --- | --- |
| Template | `### content Main content` under `## Slots` | Declare a slot named `content` |
| Template | `- slot: content` in the `#### Items` of `L-MainColumn` | Place it between the top bar and footer |
| Screen | `## Slot: content` | Arrange `E-PageTitle` and `E-IntroText` in the group that fills the slot |

The screen selects the template in its front matter.

```yaml
template:
  id: TPL-MYPAGE-SHELL
  src: ./template-shell.vspec.md
```

The `id` must match the ID in the file with `type: template`. The `src` path is relative to the screen file. Here `./` means the same folder. Other screens can [reference the same template](../reference/file-format.md#template).

## Vary the content by viewport

If the frame has [multiple layouts](./layout.md#two-viewports), you can supply different content for the same slot. Compare the **State Views** in [Responsive Slot Page](../../../examples/showcase/responsive-slot-page.html).

1. For `desktop`, `## Slot: content: desktop` takes precedence. You see “Desktop overview”.
2. With no section specific to `mobile`, the screen uses `## Slot: content` and shows “Mobile overview”. This section can also serve other viewports.
3. If neither section supplies content, the template can provide a `default`. In [Default Slot Page](../../../examples/showcase/default-slot-page.html), `E-EmptySlotMessage` displays “No content has been assigned to this template slot.”

To verify both layouts locally, create a separate `responsive` folder. Use **Download raw file** for [responsive-template-shell.vspec.md](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/responsive-template-shell.vspec.md) and [responsive-slot-page.vspec.md](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/responsive-slot-page.vspec.md). Keep both filenames. Preview the screen file or use the [CLI](../reference/cli.md) from the parent of `responsive`.

```bash
markvspec export html responsive/responsive-slot-page.vspec.md --out widths
```

In `widths/responsive-slot-page.html`, look for “Open settings” alongside the desktop heading. Keep these files separate from your original two-file example.

If content is missing, check the [slot names and selection order](../reference/sections.md#slots), then find the group in the [composed layout table](../reference/layout.md#composition).
