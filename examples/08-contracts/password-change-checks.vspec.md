---
id: SCR-PASSWORD-CHANGE-CHECKS
type: screen
title: Password change checks
route: /demo/password-change
locale: en
---

# SCR-PASSWORD-CHANGE-CHECKS Password change checks

This fictional demo uses sample password rules. In A2.P2, follow the order of checks in each password field and see which outcomes reach P3.

## States

- before-load+
- ready*
- input-error
- error
- change-rejected
- changed

## Layout: desktop

### L1:L-PasswordChange Password change form

- stack

#### Items

- E-Title
- E-ChangeRejected
- E-Changed
- "Current password": E-CurrentPassword
- E-CurrentPasswordError
- L-DemoSecretPanel
- E-Submit

### L2:L-DemoSecretPanel New password field

- stack

#### Items

- "New password": E-NewPassword
- L-NewPasswordError

### L3:L-NewPasswordError New password error

- stack
- visible when: input-error
- visible when: error

#### Items

- E-NewPasswordError

## Elements

### E-Title Heading

- level: 1
- label: Change password

### E-ChangeRejected Text

- text: Could not save the new password.
- tone: danger
- visible when: change-rejected

### E-Changed Text

- text: New password saved.
- tone: success
- visible when: changed

### E-CurrentPassword Input

- label: Current password
- type: password
- initial value: ""
- input rule:
  - max length: 24

### E-CurrentPasswordError Text

- source: data
- src: ${model.currentPasswordError}
- tone: danger
- visible when: input-error

### E-NewPassword Input

- label: New password
- type: password
- initial value: ""
- input rule:
  - max length: 20

### E-NewPasswordError Text

- source: data
- src: ${model.newPasswordError}
- tone: danger
- visible when: input-error
- visible when: error

### E-Submit Button

- label: Change password
- variant: primary
- action: A-SubmitChange

## Events

- page.load: A-LoadChange

## Actions

### A1:A-LoadChange Show password change form

#### From
- before-load

#### P1: Process Load password change form

- request:
  - method: GET
  - path: /demo/password-change
- case: ready
  - description: Open the demo account form with both password fields empty.
  - state: ready
  - stop

### A2:A-SubmitChange Change password

#### From
- ready
- input-error
- error
- change-rejected
- changed

#### P1: Process Send password change request

- request:
  - method: POST
  - path: /demo/password-change
  - params:
    - currentPassword: E-CurrentPassword.value
    - newPassword: E-NewPassword.value
- case: sent
  - description: Pass the submitted fields to P2.
  - continue

#### P2: Process Check inputs

- server:
  - Treat omitted fields as empty strings and check the submitted values as entered. Run these checks even when a direct POST bypasses the browser input limits.
- validations for field: E-CurrentPassword
  - first violation:
    - V-CurrentPasswordRequiredAndLength
- validations for field: E-NewPassword
  - first violation:
    - V-NewPasswordRequired
    - V-PasswordChanged
    - V-NewPasswordAllowedCharacters
    - V-NewPasswordCharacterKinds
    - V-NewPasswordLength
- case: validation-error
  - description: If either field reports a single-field violation, return HTTP 422 and clear both inputs. Show each reported error in E-CurrentPasswordError or E-NewPasswordError as appropriate, including both when the reported violations are V1 and V5.
  - state: input-error
  - stop
- case: correlation-validation-error
  - description: If V5 is the only reported violation, return HTTP 422, clear both inputs, and show the reuse error below the new password field.
  - state: error
  - display:
    - target: L-NewPasswordError
    - element: E-NewPasswordError
  - stop
- case: valid
  - description: Both fields passed. Proceed to P3.
  - continue

#### P3: Process Authenticate and change the password

- server:
  - Verify the current password for the demo account before saving the new password. Return the result with both input fields empty.
- case: changed
  - description: The current password was verified and the new password was saved.
  - state: changed
  - stop
- case: rejected
  - description: Verification or saving failed. Show E-ChangeRejected.
  - state: change-rejected
  - stop

## Preview Scenarios

### both-fields-blank

- state: input-error
- cases:
  - A-SubmitChange.P2.validation-error
- samples:
  - E-CurrentPasswordError: Fill in the current password field.
  - E-NewPasswordError: Fill in the new password field.

### same-overlength-password

- state: input-error
- cases:
  - A-SubmitChange.P2.validation-error
- samples:
  - E-CurrentPasswordError: Use 24 characters or fewer for the current password.
  - E-NewPasswordError: Choose a different password for the new password field.

### same-password

- state: error
- cases:
  - A-SubmitChange.P2.correlation-validation-error
- samples:
  - E-NewPasswordError: Choose a different password for the new password field.

## Field Validations

### V1:V-CurrentPasswordRequiredAndLength Current password required and length

- target: E-CurrentPassword
- run: server
- when: After receiving the change request in A2.P2.
- check: Require a value containing at least one non-whitespace character and allow up to 24 characters.
- rules:
  - The value is empty or contains only whitespace
    - error code: DEMO-PASSWORD-REQUIRED
    - message: Fill in the current password field.
  - The value contains a non-whitespace character and is longer than 24 characters
    - error code: DEMO-CURRENT-PASSWORD-LENGTH
    - message: Use 24 characters or fewer for the current password.

### V2:V-NewPasswordRequired New password required

- target: E-NewPassword
- run: server
- check: Reject an empty value or a value containing only whitespace.
- rules:
  - The value is empty or contains only whitespace
    - error code: DEMO-PASSWORD-REQUIRED
    - message: Fill in the new password field.

### V6:V-NewPasswordAllowedCharacters Allowed characters

- target: E-NewPassword
- run: server
- check: Allow ASCII letters, ASCII digits, hyphens and underscores.
- rules:
  - The new password contains a character outside the allowed set
    - error code: DEMO-PASSWORD-CHARACTERS
    - message: Use only ASCII letters, digits, hyphens or underscores in the new password.

### V7:V-NewPasswordCharacterKinds Required types of characters

- target: E-NewPassword
- run: server
- check: Require at least one ASCII letter and one ASCII digit.
- rules:
  - The new password has no ASCII letter or no ASCII digit
    - error code: DEMO-PASSWORD-COMPOSITION
    - message: Add at least one letter and one digit to the new password.

### V8:V-NewPasswordLength New password length

- target: E-NewPassword
- run: server
- check: Require 10 to 20 characters inclusive.
- rules:
  - The new password is shorter than 10 or longer than 20 characters
    - error code: DEMO-NEW-PASSWORD-LENGTH
    - message: Use 10 to 20 characters for the new password.

## Cross-field Validations

### V5:V-PasswordChanged The new password differs from the current password

- target: E-NewPassword
- inputs:
  - E-CurrentPassword
  - E-NewPassword
- run: server
- when: In A2.P2, regardless of whether the current password field passes V1.
- check: Require different current and new passwords.
- rules:
  - The two passwords are identical
    - error code: DEMO-PASSWORD-REUSED
    - message: Choose a different password for the new password field.
