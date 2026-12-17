# Login Form

<div id="when-to-use"></div>

Copy the source from [Login](../../../examples/showcase/login-basic.html). The form submits an email address and password and shows feedback above the fields when something goes wrong.

## Target Result

The screen starts in `idle` and waits for a response in `authenticating`. A successful response takes the user to `SCR-HOME`. After a failure the user can try again in `idle`.

In the English example, find **Message area** above the fields in the **mobile** form. This is where errors appear.

![Idle form with Sign in below the email and password fields](../../assets/walkthrough/login-idle.png)

<div id="minimal-shape"></div>

<div id="authoring-notes"></div>

## Adapt the request and feedback

1. Follow `E-SignInButton` to `A-SubmitLogin`. Step `P1` reads `V-LoginForm.result` and stops if either input is missing.
2. Adapt `POST /login` in `P2` to your endpoint. This excerpt shows the request. Update the references in `params` if you rename the fields.

```markdown markvspec-skip reason=requires-actions-context
- request:
  - method: POST
  - path: /login
  - params:
    - email: E-EmailInput.value
    - password: E-PasswordInput.value
    - rememberMe: E-RememberMe.value
```

3. Change the `200` destination in `A-HandleLoginResponse`. For a `401` response, edit the `text` of `E-AuthErrorBanner` in `L-MessageArea`.

## Verify

Compare these scenarios in **State Views**. Read the wording in **Display Content Spec** for each view. Previewing a scenario sends no login request.

- `idle-validation-error` shows `E-ValidationMessage` for missing input.
- `idle-request-error` shows `E-RequestErrorBanner` when sending fails.
- `idle-auth-error` shows your updated `E-AuthErrorBanner` when authentication fails.

For example, set `text` to “Check your email and password, then try again.” and save. Even if the wireframe just says “Message area”, the following row in **Display Content Spec** shows the change.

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
