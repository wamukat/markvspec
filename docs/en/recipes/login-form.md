# Login Form

<div id="when-to-use"></div>

Save the full **Markdown source** from [Login](../../../examples/showcase/login-basic.html) as `login.vspec.md` in VS Code. Keep a clean copy for comparison. The form submits an email address and password and shows feedback above the fields when something goes wrong.

## Target Result

The screen starts in `idle` and waits for a response in `authenticating`. A successful response takes the user to `SCR-HOME`. After a failure the user can try again in `idle`.

In the English example, find **Message area** above the fields in the **mobile** form. This is where errors appear.

![Idle form with Sign in below the email and password fields](../../assets/walkthrough/login-idle.png)

<div id="minimal-shape"></div>

<div id="authoring-notes"></div>

## Adapt the request and feedback

1. Follow `E-SignInButton` to `A-SubmitLogin`. Step `P1` reads `V-LoginForm.result` and stops if either input is missing.
2. In `P2`, change `POST /login` to `POST /sign-in` by editing only `path`. This excerpt shows the request. Update the references in `params` if you rename the fields.

```markdown markvspec-skip reason=requires-actions-context
- request:
  - method: POST
  - path: /login
  - params:
    - email: E-EmailInput.value
    - password: E-PasswordInput.value
    - rememberMe: E-RememberMe.value
```

3. In `A-HandleLoginResponse`, change the `200` destination from `navigate: SCR-HOME` to `navigate: SCR-DASHBOARD`. For `401`, change the `text` of `E-AuthErrorBanner` to “Check your email and password, then try again.” Save the file.

## Verify

Run `MarkVSpec: Open Preview` and check **Action Details** before reading the wireframes.

- `A-SubmitLogin.P2` must send `POST /sign-in`. If you still see `/login`, edit the request path.
- `A-HandleLoginResponse` reads `A-SubmitLogin.P2.response`. Check `success` for `200` and `SCR-DASHBOARD`. If `SCR-HOME` remains, correct `navigate` in this case. A standalone copy describes the destination. To verify that it exists, include the matching dashboard in your [project](../guide/project-documents.md).
- For `failure` (`401`), verify `idle` and the pair `L-MessageArea` / `E-AuthErrorBanner`. Changing only the banner can leave both the old request and destination intact.

![In the HTML export, the 200 authenticated case of A2.P1 now leads to SCR-DASHBOARD](../../assets/walkthrough/login-success-en.png)

Compare these scenarios in **State Views**. Read the wording in **Display Content Spec** for each view. Previewing a scenario sends no login request.

- `idle-validation-error` shows `E-ValidationMessage` for missing input.
- `idle-request-error` shows `E-RequestErrorBanner` when sending fails.
- `idle-auth-error` shows your updated `E-AuthErrorBanner` when authentication fails.

For `idle-service-error`, check `E-ServiceErrorBanner` for a server error or timeout. Only the 401 banner should have changed. In the mobile wireframe the revised message appears above Email. Compare it with the `E-AuthErrorBanner` row in **Display Content Spec**.

![The 401 error now says Check your email and password, then try again above the email field](../../assets/walkthrough/login-banner-en.png)

![The updated E-AuthErrorBanner asks the user to try again](../../assets/walkthrough/login-retry.png)

## Common Pitfalls

The `sent` case only confirms dispatch. Read the authentication result from `A-SubmitLogin.P2.response`. See [Single Field Validation](../../../examples/showcase/single-field-validation.html) for feedback on an individual input. Put account restrictions and other policy decisions in `## Business Rules`.

<div id="related-example"></div>

## Related Reference

- [Actions Guide](../guide/actions.md)
- [Validation Guide](../guide/validation.md)
- [Elements Reference](../reference/elements.md)
- [Validations Reference](../reference/validations.md)
- [Actions Reference](../reference/actions.md)
- [Business Rules Reference](../reference/rules.md)
