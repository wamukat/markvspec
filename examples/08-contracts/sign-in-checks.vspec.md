---
id: SCR-SIGN-IN-CHECKS
type: screen
title: Sign-in checks
route: /demo/sign-in
locale: en
---

# SCR-SIGN-IN-CHECKS Sign-in checks

Trace the POST in A2.P1, the server checks in A2.P2, and the error display after the GET in A1.P1.

## States

- before-load+
- ready*
- input-error
- id-error
- password-error
- authentication-error

## Layout: desktop

### L1:L-SignIn Sign-in form

- stack

#### Items

- E-Title
- E-InputSummary
- E-AuthenticationError
- "Login ID": E-LoginId
- E-LoginIdError
- "Password": E-Password
- E-PasswordError
- E-Submit

## Elements

### E-Title Heading

- level: 1
- label: Sign in

### E-InputSummary Text

- text: Check the indicated fields.
- tone: danger
- visible when: input-error
- visible when: id-error
- visible when: password-error

### E-AuthenticationError Text

- text: Sign-in failed.
- tone: danger
- visible when: authentication-error

### E-LoginId Input

- label: Login ID
- type: text

### E-LoginIdError Text

- source: data
- src: ${model.loginIdError}
- tone: danger
- visible when: input-error
- visible when: id-error

### E-Password Input

- label: Password
- type: password
- input rule:
  - max length: 32
- description: Apply a browser input limit of 32 characters (HTML maxlength).

### E-PasswordError Text

- source: data
- src: ${model.passwordError}
- tone: danger
- visible when: input-error
- visible when: password-error

### E-Submit Button

- label: Sign in
- variant: primary
- action: A-SubmitLogin

## Events

- page.load: A-LoadSignIn

## Actions

### A1:A-LoadSignIn Show sign-in form

#### From
- before-load

#### P1: Process Load sign-in form

On the GET, read and remove any saved input errors. Restore the normalized login ID and leave the password field empty.

- request:
  - method: GET
  - path: /demo/sign-in
- case: input-error
  - description: HTTP 200. Both fields failed. Show one summary in E-InputSummary and each field's saved message in E-LoginIdError and E-PasswordError.
  - state: input-error
  - stop
- case: id-error
  - description: HTTP 200. Only the login ID failed. Show the summary and E-LoginIdError.
  - state: id-error
  - stop
- case: password-error
  - description: HTTP 200. Only the password failed. Show the summary and E-PasswordError.
  - state: password-error
  - stop
- case: ready
  - description: HTTP 200. Show the form when there are no saved input errors.
  - state: ready
  - stop

### A2:A-SubmitLogin Sign in

#### From
- ready
- input-error
- id-error
- password-error
- authentication-error

#### P1: Process Send sign-in request

- request:
  - method: POST
  - path: /demo/sign-in
  - params:
    - loginId: E-LoginId.value
    - password: E-Password.value
- case: sent
  - continue

#### P2: Process Check inputs and authenticate

- server:
  - After receiving the POST, replace missing values with empty strings. Trim characters at or below U+0020 from both ends of both values before checking them.
  - Authenticate only if both fields pass their checks.
- validations for field: E-LoginId
  - first violation:
    - V-LoginIdRequired
    - V-LoginIdFormat
    - V-LoginIdLength
- validations for field: E-Password
  - first violation:
    - V-PasswordRequired
    - V-PasswordFormat
    - V-PasswordLength
- case: validation-error
  - description: If either field fails, save the summary, each field's first error, and the normalized login ID. Leave the password unsaved. Skip authentication and return HTTP 302. A1 displays the saved errors after the redirected GET.
  - navigate: /demo/sign-in
  - stop
- case: authentication-error
  - description: Both inputs passed, but authentication failed. Show E-AuthenticationError.
  - state: authentication-error
  - stop
- case: success
  - description: Authentication succeeded. Go to the signed-in home page.
  - navigate: /demo/home
  - stop

## Preview Scenarios

### both-fields-blank

- state: input-error
- cases:
  - A-LoadSignIn.P1.input-error
- samples:
  - E-LoginIdError: Enter your login ID.
  - E-PasswordError: Enter your password.

## Field Validations

### V1:V-LoginIdRequired Login ID required

- target: loginId
- run: server
- when: After trimming the received value in A2.P2.
- check: Reject an empty value or a value containing only whitespace, including U+3000.
- rules:
  - The trimmed login ID is blank
    - error code: E0015
    - message: Enter your login ID.

### V2:V-LoginIdFormat Login ID character set

- target: loginId
- run: server
- check: Allow only characters from U+0021 to U+007E. Reject an internal space.
- rules:
  - A character is outside the allowed range
    - error code: E0011
    - message: Use ASCII letters, digits, or punctuation in the login ID.

### V3:V-LoginIdLength Login ID length

- target: loginId
- run: server
- check: Allow up to 255 characters.
- rules:
  - The login ID is longer than 255 characters
    - error code: E0003
    - message: Enter a login ID of at most 255 characters.

### V4:V-PasswordRequired Password required

- target: password
- run: server
- when: After trimming the received value in A2.P2.
- check: Reject an empty value or a value containing only whitespace, including U+3000.
- rules:
  - The trimmed password is blank
    - error code: E0015
    - message: Enter your password.

### V5:V-PasswordFormat Password character set

- target: password
- run: server
- check: Allow only characters from U+0021 to U+007E.
- rules:
  - A character is outside the allowed range
    - error code: E0011
    - message: Use ASCII letters, digits, or punctuation in the password.

### V6:V-PasswordLength Password length

- target: password
- run: server
- when: After the POST reaches A2.P2, including a direct POST.
- check: Allow up to 32 characters.
- rules:
  - The password is longer than 32 characters
    - error code: E0003
    - message: Enter a password of at most 32 characters.
