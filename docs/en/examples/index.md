# Examples

Choose a screen in the [example catalog](../../../examples/) to see the source beside the generated specification. Find an element ID in the source, then check **State Views** to see when it appears. If rendering fails, follow the diagnostics and source links.

[Edit in the browser](#edit-in-the-browser) to try a wording change or [copy the files](#how-to-copy-an-example) for a multi-file project.

## Choose By Task

| Task | Start With | Use When |
| --- | --- | --- |
| Beginner | [Hello Screen](../../../examples/showcase/hello-screen.html) | You want the smallest file that opens in preview. |
| Form and validation | [Login](../../../examples/showcase/login-basic.html) | You need required fields, submit, response cases, and error messages. |
| Loading / empty / error | [Async Fetching](../../../examples/showcase/async-loading.html) | You need request states, empty results, and error display. |
| Partial update | [Profile Home](../../../examples/showcase/profile-page-with-template.html) | An action result updates a target region of the screen. |
| Menus | [Action Menu](../../../examples/showcase/action-menu.html) | Choose an action from a menu. |
| Tabs and notifications | [Tabs](../../../examples/showcase/tabs-settings.html) / [Toast](../../../examples/showcase/toast-feedback.html) | Compare tab changes and feedback after an action. |
| Reuse and templates | [Account Shell](../../../examples/showcase/template-shell.html) | Multiple screens share a shell or slot. |
| Project preview / document list | [Project Documents](../../../examples/project/account-project.html) | You need a `.vspec.project.md` source for project preview or `export document-list`. |

### Trace a value within a screen

In [Listing](../../../examples/showcase/listing.html), follow `page` from the URL through [Entry Points](../reference/actions.md#entry-points) to its target in [Screen Data](../reference/actions.md#screen-data). The [Screen Data guide](../guide/screen-data.md) compares that shared declaration with `Data` under an action in [Registration](../../../examples/showcase/screen-data.html).

<div id="screen-data-and-decisions-in-080"></div>

### Trace data across screens

Follow [enrollment](../../../examples/showcase/enroll.html), [review](../../../examples/showcase/review.html) and [receipt](../../../examples/showcase/receipt.html) to see when each screen saves and consumes data. [Catalog](../../../examples/showcase/catalog.html) separates the first response from a later request. See the [migration guide](../guide/migration.md) for existing documents.

## Edit in the browser

In the [Hello Screen viewer](../../../examples/showcase/hello-screen.html), look under `## Elements` in **Markdown source**. The heading has the ID `E-Title`.

![Markdown sets the E-Title label to Hello MarkVSpec](../../assets/walkthrough/showcase-markdown.png)

In **Dynamic Preview**, go to **State Views**. Below the `idle` wireframe, find **Display Content Spec**. Its `E-Title` row shows “Hello MarkVSpec”.

![The E-Title row pairs label with Hello MarkVSpec](../../assets/walkthrough/showcase-id.png)

To change that text, choose **Open editor** at the top of the example.

![Open editor is to the left of View on GitHub](../../assets/walkthrough/showcase-open.png)

[Open Hello Screen in the Online Live Editor](../../../examples/editor/hello-screen.html).
In **Markdown source**, change the `E-Title` label from `Hello MarkVSpec` to `Welcome`. Look for **Welcome** above the paragraph in **Live Preview**. The button still says **Continue**. To change the order separately, [move the button in Items](../guide/index.md#workshop).
Select a diagnostic location to jump to the affected line. The column marks
its first non-space character. Reset restores the original example.

Use Copy or Download to keep your changes. Edits live only on this page and
disappear on reload. Sharing the URL shares the original example.
If loading fails, use Retry.

Editing requires JavaScript. Source and showcase links remain available
without it. Use the editor for single-screen drafts and the
[VS Code extension](../start/index.md) for templates, partials, projects and HTML/PDF export.

<div id="recommended-order"></div>

## Compare related examples

Compare a missing address with a duplicate address in [Form Submit Flow](../../../examples/showcase/form-submit-flow.html). For filters, pagination and result updates in one screen, open [Search List](../../../examples/showcase/search-list.html).

## How To Copy An Example

- Copy the closest `.vspec.md` into your workspace.
- For project preview, copy the `.vspec.project.md` plus its listed screen,
  template, and partial files.
- Change the front matter `id`, `title` and `route`. Match the first Markdown heading to the new screen ID and title. For example, if the ID becomes `SCR-ENROLL` and the title becomes `Enroll`, use `# SCR-ENROLL Enroll`.
- Update references to the old ID in project files and other screens that navigate here. Search for the old ID again before exporting.
- Rename states, layout groups, elements, and actions to match your screen.
- Keep behavior semantic. Write what changes on the screen before adding framework-specific details.
- Open preview and check that states, actions, and messages are visible.

## Related Documentation

- [Start: First Screen](../start/first-screen.md)
- [Guide: Markdown Model](../guide/markdown-model.md)
- [Guide: Actions](../guide/actions.md)
- [Guide: Partial Updates](../guide/partial-updates.md)
- [Reference: File Format](../reference/file-format.md)
- [Recipes: Login Form](../recipes/login-form.md)
