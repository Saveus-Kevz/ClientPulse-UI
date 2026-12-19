# app-shell Specification

## Purpose

Defines the application shell every page is rendered inside: central routing, a consistent
page layout, and a clear presentation for unknown routes.

## Requirements

### Requirement: Routes are declared in one central place

All application routes SHALL be declared in a single route configuration so that the set of
reachable screens is discoverable in one file rather than scattered across components.

#### Scenario: Declared route renders its screen

- **WHEN** a user navigates to a declared route
- **THEN** the screen registered for that route is rendered

#### Scenario: Route configuration is the single source of routes

- **WHEN** a developer adds a new screen
- **THEN** it becomes reachable by adding an entry to the central route configuration, without editing shell or layout components

### Requirement: A shared layout wraps every screen

Every rendered screen SHALL appear inside a shared layout that provides a persistent header
region and a main content region, so navigation chrome does not remount or shift between
routes.

#### Scenario: Layout persists across navigation

- **WHEN** a user moves from one declared route to another
- **THEN** the header region remains present and only the main content region changes

#### Scenario: Layout adapts to session state

- **WHEN** the shell renders
- **THEN** the header reflects whether a session is active, offering either sign-in navigation or the signed-in user's navigation

### Requirement: Unknown routes show a not-found screen

Navigating to a path that matches no declared route SHALL render a not-found screen rather
than a blank page or an unhandled error.

#### Scenario: Unmatched path

- **WHEN** a user navigates to a path with no matching route
- **THEN** a not-found screen is rendered that offers a link back to the home route

### Requirement: Route failures are contained

If a screen throws while rendering, the shell SHALL present an error state for that route
instead of unmounting the entire application.

#### Scenario: Screen throws during render

- **WHEN** a screen throws an error while rendering
- **THEN** an error state is shown in the content region and the header remains usable
