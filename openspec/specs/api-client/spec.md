# api-client Specification

## Purpose

Defines how the UI talks to the ClientPulse backend: one typed client that routes every
request through the development proxy, attaches credentials, and turns failures into a
predictable shape the UI can render.

## Requirements

### Requirement: All backend requests use the `/api` prefix

Application code SHALL send every backend request to a relative `/api/...` path. It MUST NOT
contain an absolute backend origin, so the development proxy applies and CORS is avoided in
development.

#### Scenario: Request is issued through the proxy prefix

- **WHEN** application code requests backend data
- **THEN** the outgoing request targets a relative `/api/...` URL

#### Scenario: No absolute backend origin in application code

- **WHEN** the codebase is searched for the backend origin
- **THEN** no application source file contains a hard-coded backend host

### Requirement: The client is typed and returns typed results

Every request SHALL be expressed with a declared response type, and the result delivered to
callers SHALL be typed accordingly. The `any` type MUST NOT be used in the client or its
call sites.

#### Scenario: Successful request returns typed data

- **WHEN** the backend responds with a successful status and a JSON body
- **THEN** the client returns that body typed as the declared response type

#### Scenario: Untyped access is rejected

- **WHEN** the project is type-checked or linted
- **THEN** no `any` appears in client or API call sites

### Requirement: Authenticated requests carry a bearer token

When a session is active, the client SHALL attach an `Authorization: Bearer <token>` header to
requests that require authentication, and SHALL omit it when no session exists.

#### Scenario: Token present

- **WHEN** a request is made while a session is active
- **THEN** the request includes an `Authorization: Bearer <token>` header

#### Scenario: No token present

- **WHEN** a request is made while no session is active
- **THEN** the request is sent without an `Authorization` header

### Requirement: Failures surface as a single typed error shape

Every non-success response and every transport failure SHALL be converted into one typed error
value carrying at least the HTTP status (when a response was received) and a human-readable
message, so callers never branch on raw `Response` objects.

#### Scenario: Error response from the backend

- **WHEN** the backend responds with a non-success status
- **THEN** the client rejects with a typed error carrying that status and a readable message

#### Scenario: Backend unreachable

- **WHEN** the backend cannot be reached or the request times out
- **THEN** the client rejects with a typed error indicating a transport failure rather than throwing an unhandled exception

### Requirement: Unauthorized responses trigger session expiry

A `401` response SHALL be reported to a single session-expiry handler owned by the auth layer,
so the client does not implement redirect behavior itself.

#### Scenario: Request returns 401

- **WHEN** any request receives a `401` response
- **THEN** the client invokes the session-expiry handler exactly once for that response
