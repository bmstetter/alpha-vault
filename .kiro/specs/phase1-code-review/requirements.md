# Requirements Document

## Introduction

This specification covers a code review and cleanup of the Phase 1 QR Code management application (`qr-code/` directory) before proceeding to Phase 2 of the platform rearchitecture. Phase 1 stabilized the management app (renamed `text` to `targetUrl`, added `status` field, created validators and status derivation utilities, set up testing infrastructure). However, the codebase accumulated technical debt: dead files, hardcoded secrets, field naming inconsistencies, duplicated logic, formatting issues, unused imports, and stub pages. This cleanup ensures a clean, consistent, and maintainable baseline for Phase 2 work.

## Glossary

- **Management_App**: The Next.js application in the `qr-code/` directory that provides QR code generation, management, validation, and printing functionality.
- **Cleanup_Tool**: The developer or automated process performing the code review fixes described in this specification.
- **AdminGrid**: The `components/AdminGrid.tsx` component that renders a DataGrid for admin users to manage all QR codes.
- **UserGrid**: The `components/UserGrid.tsx` component that renders a DataGrid for regular users to manage their own QR codes.
- **Grid_Components**: Collectively refers to AdminGrid and UserGrid.
- **deriveEffectiveStatus**: The canonical status derivation function in `lib/deriveEffectiveStatus.ts`.
- **computeStatus**: Inline status computation functions duplicated across AdminGrid, UserGrid, and `managecodes/page.tsx`.
- **ErrorTemplate**: The reusable error page component in `components/ErrorTemplate.tsx`.
- **ClientProviders**: The `components/ClientProviders.tsx` wrapper that configures Amplify and provides authentication context.
- **Stub_Page**: A page component that contains only a bare `<h1>` tag with no meaningful content or layout.
- **EARS_Pattern**: Easy Approach to Requirements Syntax — a structured pattern for writing unambiguous requirements.

## Requirements

### Requirement 1: Remove Dangerous and Dead Configuration Files

**User Story:** As a developer, I want hardcoded API keys and dead configuration files removed from the repository, so that secrets are not exposed and the codebase contains only files that serve a purpose.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes the repository, THE Cleanup_Tool SHALL delete the file `amplify/aws-exports.js` that contains hardcoded GraphQL endpoints and API keys.
2. WHEN the Cleanup_Tool processes the repository, THE Cleanup_Tool SHALL delete the stub file `lib/FetchQRCodeByShortId.ts` that contains only a placeholder comment.
3. WHEN the Cleanup_Tool processes the repository, THE Cleanup_Tool SHALL delete the no-op file `lib/amplify-config.ts` that only re-exports the Amplify module without adding functionality.
4. IF any source file imports from `amplify/aws-exports.js`, `lib/FetchQRCodeByShortId.ts`, or `lib/amplify-config.ts`, THEN THE Cleanup_Tool SHALL remove those import statements.

### Requirement 2: Fix tsconfig.json Typo

**User Story:** As a developer, I want the TypeScript configuration to be correct, so that the build system processes only intended files.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes `tsconfig.json`, THE Cleanup_Tool SHALL remove the erroneous `"git "` entry from the `include` array.
2. THE Management_App SHALL retain all other valid entries in the `include` array: `"**/*.ts"`, `"**/*.tsx"`, `".next/types/**/*.ts"`, and `"declarations.d.ts"`.

### Requirement 3: Complete Field Naming Migration from `text` to `targetUrl`

**User Story:** As a developer, I want all frontend components to use the `targetUrl` field name consistently, so that the field naming matches the updated Amplify schema from Phase 1.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes AdminGrid, THE Cleanup_Tool SHALL rename the `text` property in the `QRCodeRow` type to `targetUrl`.
2. WHEN the Cleanup_Tool processes AdminGrid, THE Cleanup_Tool SHALL update the column definition from `field: "text"` to `field: "targetUrl"`.
3. WHEN the Cleanup_Tool processes AdminGrid, THE Cleanup_Tool SHALL update `processRowUpdate` to write `targetUrl` instead of `text` in the mutation call.
4. WHEN the Cleanup_Tool processes AdminGrid, THE Cleanup_Tool SHALL update the row mapping in `useEffect` to read `qr.targetUrl` instead of `qr.text`.
5. WHEN the Cleanup_Tool processes UserGrid, THE Cleanup_Tool SHALL rename the `text` property in the `QRCodeRow` type to `targetUrl`.
6. WHEN the Cleanup_Tool processes UserGrid, THE Cleanup_Tool SHALL update the column definition from `field: "text"` to `field: "targetUrl"`.
7. WHEN the Cleanup_Tool processes UserGrid, THE Cleanup_Tool SHALL update `processRowUpdate` to write `targetUrl` instead of `text` in the mutation call.
8. WHEN the Cleanup_Tool processes UserGrid, THE Cleanup_Tool SHALL update the row mapping in `useEffect` to read `qr.targetUrl` instead of `qr.text`.

### Requirement 4: Fix the UserGrid `processRowUpdate` Access Field Bug

**User Story:** As a developer, I want the UserGrid row update to correctly preserve the `access` field, so that editing a row does not silently overwrite access with the context value.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes UserGrid `processRowUpdate`, THE Cleanup_Tool SHALL change `access: String(newRow.context ?? oldRow.context ?? "—")` to `access: String(newRow.access ?? oldRow.access ?? "—")`.

### Requirement 5: Consolidate Duplicated Status Computation Logic

**User Story:** As a developer, I want a single canonical status computation function used across all components, so that status derivation is consistent and maintainable.

#### Acceptance Criteria

1. THE Grid_Components SHALL use the `deriveEffectiveStatus` function from `lib/deriveEffectiveStatus.ts` instead of inline `computeStatus` implementations.
2. WHEN the Cleanup_Tool processes AdminGrid, THE Cleanup_Tool SHALL remove the inline `computeStatus` function and replace its usage with `deriveEffectiveStatus`.
3. WHEN the Cleanup_Tool processes UserGrid, THE Cleanup_Tool SHALL remove the inline `computeStatus` function and replace its usage with `deriveEffectiveStatus`.
4. WHEN the Cleanup_Tool processes `managecodes/page.tsx`, THE Cleanup_Tool SHALL remove the inline `computeStatus` function and replace its usage with `deriveEffectiveStatus`.
5. IF the `deriveEffectiveStatus` function needs additional return values (such as "Scheduled", "Archived", "Undated", "Invalid") to support the grid display statuses, THEN THE Cleanup_Tool SHALL extend the function in `lib/deriveEffectiveStatus.ts` rather than creating new inline implementations.


### Requirement 6: Consolidate Duplicated Layout Files

**User Story:** As a developer, I want shared layout patterns extracted into a reusable component, so that identical layout files do not need to be maintained in parallel.

#### Acceptance Criteria

1. THE Cleanup_Tool SHALL create a shared layout component that renders the StagingBar, TopNavBar, Breadcrumb, main content area, and Footer pattern.
2. WHEN the Cleanup_Tool processes `managecodes/layout.tsx`, THE Cleanup_Tool SHALL replace the duplicated layout code with the shared layout component.
3. WHEN the Cleanup_Tool processes `generatenew/layout.tsx`, THE Cleanup_Tool SHALL replace the duplicated layout code with the shared layout component.

### Requirement 7: Remove Commented-Out Code

**User Story:** As a developer, I want all commented-out code blocks removed, so that the codebase is clean and version control serves as the history mechanism.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes `amplify/backend.ts`, THE Cleanup_Tool SHALL remove all commented-out Pinpoint analytics code blocks and their associated commented-out imports.
2. WHEN the Cleanup_Tool processes `amplify/data/resource.ts`, THE Cleanup_Tool SHALL remove the commented-out `authorizationModes` configuration block.
3. WHEN the Cleanup_Tool processes `components/TopNavBar.tsx`, THE Cleanup_Tool SHALL remove the commented-out navigation links for "Generate New", "Manage QR Codes", and "Support".
4. WHEN the Cleanup_Tool processes `app/validate/[id]/page.tsx`, THE Cleanup_Tool SHALL remove the commented-out analytics recording code and its associated commented-out import.
5. WHEN the Cleanup_Tool processes `app/managecodes/page.tsx`, THE Cleanup_Tool SHALL remove the commented-out "ALL" ToggleButton.

### Requirement 8: Fix Formatting and Indentation Inconsistencies

**User Story:** As a developer, I want consistent formatting across all source files, so that the codebase is readable and follows a uniform style.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes `components/Footer.tsx`, THE Cleanup_Tool SHALL apply consistent 2-space indentation to all JSX elements.
2. WHEN the Cleanup_Tool processes `app/validate/[id]/page.tsx`, THE Cleanup_Tool SHALL apply consistent 2-space indentation to all JSX elements and code blocks.
3. WHEN the Cleanup_Tool processes `components/StagingBar.tsx`, THE Cleanup_Tool SHALL apply consistent 2-space indentation throughout the component.
4. WHEN the Cleanup_Tool processes `app/assets/[shortId]/page.tsx`, THE Cleanup_Tool SHALL fix the broken JSX nesting where the buttons Stack is improperly nested outside the parent Stack.
5. WHEN the Cleanup_Tool processes `app/assets/[shortId]/page.tsx`, THE Cleanup_Tool SHALL normalize inconsistent spacing around `sx` props (e.g., `sx = {{` to `sx={{`, `variant= "outlined"` to `variant="outlined"`).

### Requirement 9: Remove Unused Imports and Variables

**User Story:** As a developer, I want unused imports and variables removed, so that the codebase is free of dead references that cause confusion.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes `app/layout.tsx`, THE Cleanup_Tool SHALL remove unused imports including `Amplify`, `Metadata`, `Inter`, `ReactNode`, `CssBaseline`, and `Container`.
2. WHEN the Cleanup_Tool processes `components/GenerateNew.tsx`, THE Cleanup_Tool SHALL remove the unused `Image` import from `next/image`.
3. WHEN the Cleanup_Tool processes `app/page.tsx`, THE Cleanup_Tool SHALL remove the unused `ClientProviders` import.
4. WHEN the Cleanup_Tool processes `app/print/[shortId]/page.tsx`, THE Cleanup_Tool SHALL remove unused imports including `Snackbar`, `Alert`, `Chip`, `Stack`, and `Button`.
5. WHEN the Cleanup_Tool processes AdminGrid and UserGrid, THE Cleanup_Tool SHALL remove the unused `onSaveClick` and `onCancelClick` functions.

### Requirement 10: Fix Type Issues in GenerateNew Component

**User Story:** As a developer, I want the GenerateNew component to have correct and non-duplicated type definitions, so that TypeScript catches errors properly.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes `components/GenerateNew.tsx`, THE Cleanup_Tool SHALL remove the duplicate inner `type Category` declaration, keeping only the module-level definition.
2. WHEN the Cleanup_Tool processes `components/GenerateNew.tsx`, THE Cleanup_Tool SHALL change the `useCase` state type from `String` (boxed object) to `string` (primitive).

### Requirement 11: Remove Unused CSS Files and Dead Styles

**User Story:** As a developer, I want unused CSS files and dead style rules removed, so that the stylesheet footprint matches actual component usage.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes the repository, THE Cleanup_Tool SHALL delete `app/page.module.css` since the dashboard page uses MUI components exclusively.
2. WHEN the Cleanup_Tool processes `app/globals.css`, THE Cleanup_Tool SHALL remove the `@media (prefers-color-scheme: dark)` blocks that conflict with the light-only design.
3. WHEN the Cleanup_Tool processes `app/app.css`, THE Cleanup_Tool SHALL remove the duplicate `.header` rule.
4. WHEN the Cleanup_Tool processes `app/app.css`, THE Cleanup_Tool SHALL remove unused CSS classes that are not referenced by any component, including `.qr-output`, `.generate-btn`, `.copy-btn`, `.message-box`, `.message-content`, `.message-close-btn`, `.url-input`, `.input-section`, `.placeholder-text`, `.qr-code`, `.url-display`, and `.footer-spacer`.

### Requirement 12: Remove Redundant Amplify.configure Calls in Print Pages

**User Story:** As a developer, I want Amplify configuration to happen in a single place (ClientProviders), so that print pages do not redundantly configure the library.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes `app/print/[shortId]/page.tsx`, THE Cleanup_Tool SHALL remove the direct `Amplify.configure(outputs)` call and its associated imports for `Amplify` and `outputs`.
2. WHEN the Cleanup_Tool processes `app/print/[shortId]/custom/page.tsx`, THE Cleanup_Tool SHALL remove the direct `Amplify.configure(outputs)` call and its associated imports for `Amplify` and `outputs`.

### Requirement 13: Fix Validate Page Auth Mode

**User Story:** As a developer, I want the validate page to use the correct auth mode, so that authenticated users can successfully validate QR codes.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes `app/validate/[id]/page.tsx`, THE Cleanup_Tool SHALL change the auth mode from `"identityPool"` to `"userPool"` in the `client.models.QRCode.get` call, consistent with the Phase 1 bug fix documented in session notes.

### Requirement 14: Remove Unused refreshKey State in generatenew/page.tsx

**User Story:** As a developer, I want dead state variables removed, so that components do not contain logic that has no effect.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes `app/generatenew/page.tsx`, THE Cleanup_Tool SHALL remove the unused `refreshKey` state and its `setRefreshKey` setter.
2. THE `GenerateNew` component SHALL still receive the `onQRCodeCreated` callback prop, but the callback body SHALL be empty or the prop SHALL be omitted if no parent-level action is needed.

### Requirement 15: Replace Custom Modals with MUI Dialog in GenerateNew

**User Story:** As a developer, I want the GenerateNew component to use MUI Dialog for modals, so that the UI is consistent with the rest of the MUI-based application.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes `components/GenerateNew.tsx`, THE Cleanup_Tool SHALL replace the custom message modal (overlay Box + centered Box pattern) with a MUI Dialog component.
2. WHEN the Cleanup_Tool processes `components/GenerateNew.tsx`, THE Cleanup_Tool SHALL replace the custom success modal with a MUI Dialog component.

### Requirement 16: Upgrade Stub Pages to Use ErrorTemplate or Proper Layout

**User Story:** As a developer, I want stub pages to use the existing ErrorTemplate component or a consistent layout, so that placeholder pages provide a reasonable user experience.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes `app/error/page.tsx`, THE Cleanup_Tool SHALL replace the bare `<h1>` stub with the ErrorTemplate component using appropriate props.
2. WHEN the Cleanup_Tool processes `app/notfound/page.tsx`, THE Cleanup_Tool SHALL replace the bare `<h1>` stub with the ErrorTemplate component using the `notFound` template from `config/errorTemplates.json`.
3. WHEN the Cleanup_Tool processes `app/admin/page.tsx`, THE Cleanup_Tool SHALL replace the bare `<h1>` stub with a properly structured placeholder page using MUI Typography.
4. WHEN the Cleanup_Tool processes `app/account/page.tsx`, THE Cleanup_Tool SHALL replace the bare `<h1>` stub with a properly structured placeholder page using MUI Typography.
5. WHEN the Cleanup_Tool processes `app/report/page.tsx`, THE Cleanup_Tool SHALL replace the bare `<h1>` stub with a properly structured placeholder page using MUI Typography.
6. WHEN the Cleanup_Tool processes `app/support/page.tsx`, THE Cleanup_Tool SHALL replace the bare `<h1>` stub with a properly structured placeholder page using MUI Typography.
7. WHEN the Cleanup_Tool processes `app/support/FAQ/page.tsx`, THE Cleanup_Tool SHALL replace the bare `<h1>` stub with a properly structured placeholder page using MUI Typography.

### Requirement 17: Clean Up app/app.css Formatting

**User Story:** As a developer, I want the main CSS file to have consistent formatting, so that styles are easy to read and maintain.

#### Acceptance Criteria

1. WHEN the Cleanup_Tool processes `app/app.css`, THE Cleanup_Tool SHALL apply consistent indentation (2-space) to all CSS rules.
2. WHEN the Cleanup_Tool processes `app/app.css`, THE Cleanup_Tool SHALL remove commented-out CSS properties within rules (e.g., commented-out `margin`, `padding`, `box-shadow` lines).
