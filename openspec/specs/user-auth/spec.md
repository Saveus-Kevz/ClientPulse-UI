# user-auth Specification

## Purpose

Defines how a person signs up, signs in, stays signed in across reloads, signs out, and is
returned to the login screen when their session stops being valid.

## Requirements

### Requirement: Users can register an account

The UI SHALL provide a registration form that collects the fields the backend requires and
creates an account through the backend.

#### Scenario: Successful registration

- **WHEN** a visitor submits a valid, unregistered email and matching credentials
- **THEN** the account is created and the visitor ends up signed in

#### Scenario: Registration rejected by the backend

- **WHEN** the backend rejects a registration (for example, the email is already registered)
- **THEN** the form remains on screen and shows the returned reason without clearing what the visitor typed

### Requirement: Users can sign in

The UI SHALL provide a login form that exchanges credentials for a session and, on success,
navigates into the application.

#### Scenario: Valid credentials

- **WHEN** a user submits valid credentials
- **THEN** a session is established and the user is taken to the application instead of the login screen

#### Scenario: Invalid credentials

- **WHEN** a user submits credentials the backend rejects
- **THEN** the login form shows an authentication error and no session is established

### Requirement: The session survives a reload

An established session SHALL persist across a page reload or a new tab in the same browser, so
a returning user is not asked to sign in again.

#### Scenario: Reload with an active session

- **WHEN** a signed-in user reloads the page or opens the application in a new tab
- **THEN** the user is still signed in and lands on the requested screen

#### Scenario: Stored session is not trusted blindly

- **WHEN** the application starts with a stored session
- **THEN** the session is confirmed with the backend before the user is treated as signed in

#### Scenario: Stored session has already expired

- **WHEN** the application starts with a stored session whose recorded expiry has passed
- **THEN** the session is discarded and the user is treated as unauthenticated without contacting the backend

### Requirement: Users can sign out

The UI SHALL provide a sign-out action that ends the session entirely on the client. The API
issues stateless bearer tokens and exposes no sign-out endpoint, so the UI MUST NOT call the
backend in order to sign out.

#### Scenario: Sign out

- **WHEN** a signed-in user activates sign out
- **THEN** the stored token and user are cleared and the user is returned to the login screen

#### Scenario: Sign out requires no backend call

- **WHEN** a signed-in user activates sign out
- **THEN** no request is sent to the backend, and the user is still returned to the login screen even if the backend is unreachable

### Requirement: Protected screens require a session

Screens that require authentication SHALL be unreachable without an active session.

#### Scenario: Visitor without a session requests a protected screen

- **WHEN** a visitor without a session navigates to a protected screen
- **THEN** they are redirected to the login screen instead of the requested screen

#### Scenario: Visitor returns to the intended screen after signing in

- **WHEN** a visitor was redirected to login from a protected screen and then signs in successfully
- **THEN** they are taken to the screen they originally requested

### Requirement: An expired session clears and redirects

When the backend reports the session is no longer valid, the UI SHALL clear the stored session
and send the user to the login screen.

#### Scenario: Backend reports unauthorized

- **WHEN** any request returns `401`
- **THEN** the stored session is cleared and the user is redirected to the login screen

#### Scenario: No redirect loop

- **WHEN** the user is already on the login screen and a `401` occurs
- **THEN** the login screen remains usable and no repeated redirect occurs

### Requirement: Forms validate before submitting

Login and registration forms SHALL validate input before contacting the backend, mirroring the
API's constraints: a required, well-formed email of at most 255 characters, and a password of 8
to 72 characters. Registration SHALL additionally require a confirmation entry that matches the
password; that check is client-side only and the confirmation is not sent.

#### Scenario: Invalid input blocks submission

- **WHEN** a user submits a form with a missing or malformed email, or a password outside 8–72 characters
- **THEN** the request is not sent and each offending field shows an inline message

#### Scenario: Password confirmation mismatch

- **WHEN** a visitor submits registration with a confirmation that does not match the password
- **THEN** the request is not sent and the confirmation field shows an inline message

#### Scenario: Valid input proceeds

- **WHEN** all fields are valid
- **THEN** validation messages are cleared and the request is sent
