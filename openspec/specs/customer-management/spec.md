# customer-management Specification

## Purpose

Lets signed-in users browse, search, filter, paginate, view, create, edit, and (when authorized)
delete customers through the backend customer book.

## Requirements

### Requirement: Signed-in navigation reaches the customers area

The application SHALL provide a customers navigation entry for signed-in users that leads to the
customer list. Customer screens SHALL remain protected so unauthenticated visitors are sent to
login and returned to the requested customer screen after signing in.

#### Scenario: Signed-in user opens the customer list from navigation

- **WHEN** a signed-in user selects the Customers navigation entry
- **THEN** the customer list screen is displayed

#### Scenario: Unauthenticated visitor requests a customer screen

- **WHEN** a visitor without a session navigates to a customer screen URL
- **THEN** they are sent to the login screen and, after signing in, taken to the customer screen they requested

### Requirement: Customers are shown as a paginated list

The customer list SHALL display a page of matching customers with each row showing name, email,
phone, and status. It SHALL show loading, empty, and error states and pagination controls that
reflect the current page and total results.

#### Scenario: List loads successfully

- **WHEN** a signed-in user opens the customer list
- **THEN** rows show the customers returned by the backend and pagination shows the current page and total results

#### Scenario: List is empty

- **WHEN** the backend returns no customers for the current view
- **THEN** an empty state is shown instead of rows

#### Scenario: List request fails

- **WHEN** the backend request for the list fails
- **THEN** an error message is shown and the rest of the application shell remains usable

#### Scenario: User moves between pages

- **WHEN** the user selects another page or uses previous/next pagination controls
- **THEN** the list requests that page and displays its customers

### Requirement: The list can be searched and filtered by status

The customer list SHALL offer a free-text search (matched against name, email, and phone) and a
status filter (`LEAD`, `ACTIVE`, `INACTIVE`, or all). Applying a search or filter SHALL reset
pagination to the first page, and the chosen view SHALL survive a page reload.

#### Scenario: Search narrows the list

- **WHEN** a user submits a search term
- **THEN** the list requests customers matching that term and resets to the first page

#### Scenario: Status filter narrows the list

- **WHEN** a user selects a customer status filter
- **THEN** the list requests only customers with that status and resets to the first page

#### Scenario: Search and status filter combine

- **WHEN** a user has both a search term and a status filter active
- **THEN** both are sent with the list request and pagination preserves them

#### Scenario: View survives reload

- **WHEN** a user reloads the page with a search term or status filter active
- **THEN** the same search and filter are applied again

### Requirement: Users can view a customer's details

Selecting a customer from the list SHALL open a detail screen showing the customer's name, email,
phone, status, notes, and created and updated timestamps, with actions to edit or return to the
list. A customer that does not exist SHALL produce a not-found state with a link back to the
list.

#### Scenario: Customer details are shown

- **WHEN** a user opens a customer's detail screen
- **THEN** the screen shows that customer's stored fields and timestamps with edit and back actions

#### Scenario: Customer is not found

- **WHEN** the detail screen is requested for an unknown customer id
- **THEN** a not-found state is shown with a link back to the customer list

### Requirement: Customer forms validate input before submitting

Create and edit forms SHALL validate before contacting the backend: name is required and at most
120 characters; email is optional but must be a valid address of at most 255 characters; phone
is optional, at most 30 characters, and limited to an optional leading `+` plus digits, spaces,
parentheses, hyphens, and dots; status is `LEAD`, `ACTIVE`, or `INACTIVE`; notes are optional and
at most 2000 characters.

#### Scenario: Invalid input blocks submission

- **WHEN** a user submits a form with a missing name, malformed email, invalid phone, or value over its limit
- **THEN** no backend request is sent and each offending field shows an inline error

#### Scenario: Valid input proceeds

- **WHEN** all submitted field values satisfy the constraints
- **THEN** inline validation errors are cleared and the request is sent

### Requirement: Users can create a customer

The application SHALL provide a create form reachable from the customer list. Submitting valid
data SHALL create the customer through the backend and take the user to the new customer's
detail screen. Rejected submissions SHALL keep the typed input and show the reason.

#### Scenario: Customer is created

- **WHEN** a user submits valid new customer details
- **THEN** the customer is created, and the new customer's detail screen shows the stored values

#### Scenario: Creation is rejected

- **WHEN** the backend rejects a create submission (for example, a duplicate email or validation failure)
- **THEN** the form stays populated with the typed input and shows the returned reason

### Requirement: Users can edit a customer

The edit screen SHALL load the customer's current details into the form. Saving valid changes
SHALL replace the customer through the backend and show the updated customer. Rejected edits
SHALL keep the typed input and show the reason.

#### Scenario: Customer is edited

- **WHEN** a user changes customer details and saves
- **THEN** the updated customer is stored and the detail screen shows the new values

#### Scenario: Edit is rejected

- **WHEN** the backend rejects an edit submission (for example, a duplicate email or validation failure)
- **THEN** the form stays populated with the typed input and shows the returned reason

#### Scenario: Editing an unknown customer

- **WHEN** the edit screen is requested for an unknown customer id
- **THEN** a not-found state is shown with a link back to the customer list

### Requirement: Only administrators can delete customers

The delete action SHALL be available only to users whose role is `ADMIN`; other signed-in users
SHALL NOT see a delete action. Deletion SHALL require explicit confirmation, SHALL return to the
customer list on success, and SHALL show an error without losing context on failure.

#### Scenario: Administrator deletes a customer

- **WHEN** an administrator confirms deletion of a customer
- **THEN** the delete request is sent and, on success, the customer list is shown without that customer

#### Scenario: Non-administrator cannot delete

- **WHEN** a signed-in user with the `USER` role views customer screens
- **THEN** no delete action is offered

#### Scenario: Deletion is cancelled

- **WHEN** an administrator activates delete and then cancels confirmation
- **THEN** no delete request is sent and the customer remains shown

#### Scenario: Deletion fails

- **WHEN** the backend rejects a deletion (for example, forbidden or not found)
- **THEN** an error message is shown and the user stays on the current customer screen
