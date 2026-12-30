---
id: SCR-LOGIN
type: screen
title: Login
route: /login
locale: en
---

# SCR-LOGIN Login

This example teaches a compact login flow that still has real behavior. Read the
responsive `## Layout`, required input `## Cross-field Validations`, form `## Actions`,
request parameters, response cases, disabled controls, and navigation; richer
profile fields and reusable templates are left to later examples.

Use the saved email and device preference for the initial form. If none are
available, start with a blank email and an unchecked box. Always start with
a blank password.

## States

- idle*
- authenticating
  - The login request was sent and the screen is waiting for the authentication response.

## Layout: mobile

### L1:L-Page Login page

- stack
- align: center
- gap: md

#### Items

- E-PageTitle
- E-LeadText
- L-MessageArea
- L-LoginForm

### L2:L-LoginForm Login form

- stack
- gap: md
- disabled when: authenticating

#### Items

- "Email": E-EmailInput
- "Password": E-PasswordInput
- E-RememberMe
- E-SignInButton
- L-AuthProgress

### L3:L-MessageArea Message area

- stack

### L7:L-AuthProgress Auth progress

- stack
- overlay: area
- visible when: authenticating

#### Items

- E-AuthSpinner

## Layout: desktop

### L1:L-Page Login page

- stack
- align: center
- gap: lg

#### Items

- E-PageTitle
- E-LeadText
- L-MessageArea
- L-LoginForm

### L2:L-LoginForm Login form

- stack
- gap: md
- disabled when: authenticating

#### Items

- "Email": E-EmailInput
- "Password": E-PasswordInput
- L-DesktopActions
- L-AuthProgress

### L8:L-DesktopActions Desktop actions

- row
- gap: md
- align: center

#### Items

- E-RememberMe
- E-ForgotPasswordLink
- E-SignInButton

### L3:L-MessageArea Message area

- stack

### L7:L-AuthProgress Auth progress

- stack
- overlay: area
- visible when: authenticating

#### Items

- E-AuthSpinner

## Elements

### 1:E-PageTitle Heading

- level: 1
- label: Login

### 2:E-LeadText Paragraph

- text: Sign in to continue.

### 3:E-EmailInput Input

- label: Email
- required: true
- source: data
- value: ${data.email}
- placeholder: user@example.com

### 4:E-ValidationMessage Text

- tone: danger
- text: Enter both email and password.

### 5:E-PasswordInput Input

- label: Password
- required: true
- type: password

### 6:E-RememberMe Checkbox

- label: Remember this device
- source: data
- value: ${data.rememberMe}

### 7:E-SignInButton Button

- label: Sign in
- variant: primary
- action: A-SubmitLogin

### 8:E-ForgotPasswordLink Link

- label: Forgot password?
- href: /password/reset
- action: A-ForgotPassword

### 9:E-AuthErrorBanner Banner

- tone: danger
- text: The email address or password is incorrect.

### 10:E-RequestErrorBanner Banner

- tone: danger
- text: The login request could not be sent.

### 11:E-AuthSpinner Spinner

- label: Signing in...
- visible when: authenticating

### 12:E-ServiceErrorBanner Banner

- tone: danger
- text: Sign-in is temporarily unavailable. Please try again.

## Form Groups

### F-LoginForm Login form

- marker: F1
- fields:
  - E-EmailInput
  - E-PasswordInput
  - E-RememberMe
- submit: A-SubmitLogin

## Actions

### A1:A-SubmitLogin Submit login

The button and form submit both run P1 even when a field is empty. Validate required fields and submit the current form values. This action does
not decide whether credentials are correct. Clear the previous error before
each attempt. If either field is empty, show the required-fields message.

#### From
- idle

The `sent` case means only that the browser submitted the request. Authentication
success or failure is handled by `A-HandleLoginResponse`.

#### P1: Process Check validation
- receive:
  - validation: V-LoginForm.result
- case: invalid
  - description: required field missing
  - display:
    - target: L-MessageArea
    - element: E-ValidationMessage
  - stop
- case: valid
  - description: all required fields are valid
  - continue

#### P2: Process Submit login
- request:
  - method: POST
  - path: /login
  - params:
    - email: E-EmailInput.value
    - password: E-PasswordInput.value
    - rememberMe: E-RememberMe.value
- result:
  - login submission request
- case: sent
  - state: authenticating
- case: send-failed
  - state: idle
  - display:
    - target: L-MessageArea
    - element: E-RequestErrorBanner

### A2:A-HandleLoginResponse Handle login response

On a 401, a server error (5xx), or a timeout waiting for a response, keep
the email and device preference, clear the password and allow another attempt.
A timeout means no response arrived. Ignore any late response to that attempt.

#### From
- authenticating
#### P1: Process Handle response
- receive:
  - response: A-SubmitLogin.P2.response
- case: success
  - response: 200 authenticated
  - navigate: SCR-HOME
- case: failure
  - response: 401 invalid credentials
  - state: idle
  - display:
    - target: L-MessageArea
    - element: E-AuthErrorBanner
- case: unavailable
  - response: 5xx or timeout
  - state: idle
  - display:
    - target: L-MessageArea
    - element: E-ServiceErrorBanner

### A3:A-ForgotPassword Open password reset

#### From
- idle
#### P1: Process Apply immediate effect
- navigate: SCR-PASSWORD-RESET

## Preview Scenarios

### idle-validation-error

- state: idle
- cases:
  - A-SubmitLogin.P1.invalid

### idle-request-error

- state: idle
- cases:
  - A-SubmitLogin.P2.send-failed

### idle-auth-error

- state: idle
- cases:
  - A-HandleLoginResponse.P1.failure

### idle-service-error

- state: idle
- cases:
  - A-HandleLoginResponse.P1.unavailable

## Cross-field Validations

### V-LoginForm Required login fields

- marker: V1
- target: F-LoginForm
- run: client
- inputs:
  - E-EmailInput
  - E-PasswordInput
- check: email and password are both present
- message: Enter both email and password.

## Business Rules

### R1:R-AUTH-001

- Do not send a login request when required fields are missing.
- Show request send failures and credential rejection inside the page message area.
