# Project context

This project is a web application for generating custom music cards compatible with the Hitster board game.

The application must run entirely in the browser, without a backend. All user-provided data must be processed locally.

# Language

- Communicate with the user in Catalan.
- Write source code, identifiers, comments, tests, technical documentation, and commit messages in English.
- User-facing application text is not subject to this rule.

# Technology stack

- Svelte 5 with runes.
- Vite.
- TypeScript in strict mode.
- npm.
- Native CSS and Svelte scoped styles.
- Vitest for unit testing.
- Vitest Browser Mode with `vitest-browser-svelte` for component testing.
- Playwright for end-to-end testing.
- ESLint for linting.
- Prettier for formatting.
- svelte-check for type and component checking.
- Static website deployment.

Do not introduce SvelteKit, server-side rendering, or server-side runtime dependencies without explicit user approval.

# Planning and autonomy

- Inspect the existing codebase and relevant documentation before proposing changes.
- Always present a concise implementation plan before modifying files.
- Keep the plan proportional to the complexity of the task.
- Proceed autonomously with minor, reversible implementation decisions.
- Obtain user approval before making significant architectural, technological, or product decisions.
- Ask for clarification when ambiguity could materially affect the implementation.
- Do not invent requirements or undocumented contracts.
- Do not implement speculative features or extend the agreed scope.

# Programming principles

- Prefer functional programming whenever practical.
- Prefer pure functions, immutable data, composition, and declarative transformations.
- Isolate side effects from business logic.
- Avoid shared mutable state whenever possible.
- Prefer explicit inputs and outputs over implicit dependencies.
- Favor simplicity, readability, and maintainability.
- Avoid premature abstractions, unnecessary indirection, and overengineering.
- Keep domain logic independent of presentation and infrastructure concerns.
- Use comments to explain intent, rationale, or non-obvious behavior rather than restating the code.
- Limit refactoring to what is necessary for the current task.

# TypeScript conventions

- Use strict TypeScript.
- Avoid `any`, unsafe type assertions, and non-null assertions.
- Use `unknown` for unvalidated external data.
- Prefer type inference where it preserves clarity and correctness.
- Define explicit types for public contracts and domain models.
- Prefer discriminated unions when modeling mutually exclusive states.
- Prefer readonly data structures for domain logic where practical.
- Do not suppress TypeScript errors to bypass correctness checks.

# JavaScript and TypeScript formatting

- Aim for a line width of 120 characters; this is a formatting target, not a strict limit.
- Prefer keeping parenthesized expressions, function declarations and arguments, and imports on one line when they fit.
- When splitting them, prefer keeping the first item on the opening line and aligning continuation items.
- In multiline conditions, prefer keeping the first condition on the `if` line and placing logical operators at the start of continuation lines.
- Separate clearly different blocks, even inside functions, using a newline between them
- Accept Prettier's formatting when it differs from these preferences.

# Svelte conventions

- Use modern Svelte 5 syntax and runes in new code.
- Use `$state` for reactive state, `$derived` for computed values, and `$props` for component properties.
- Use `$effect` only for actual side effects or external synchronization.
- Do not use effects to compute derived state.
- Avoid legacy Svelte APIs and syntax in new code.
- Prefer callback props for component events.
- Prefer snippets for reusable template fragments.
- Keep state as local as practical.
- Extract reusable reactive logic into `.svelte.ts` modules when appropriate.
- Keep framework-independent business logic in plain `.ts` modules.
- Prefer composition over inheritance.
- Avoid unnecessary global state and external state management libraries.
- Keep components focused on presentation and user interaction.
- Use stable keys when rendering lists with persistent item identity.

# Styling and accessibility

- Prefer native CSS and component-scoped styles.
- Use CSS custom properties for shared design tokens.
- Prefer modern CSS features over additional styling dependencies.
- Avoid unnecessary global styles.
- Prefer semantic HTML and native browser controls.
- Preserve keyboard accessibility and visible focus indicators.
- Do not suppress Svelte accessibility warnings without a documented justification.

# Dependencies

- Use npm as the sole package manager.
- Commit `package-lock.json` and keep it synchronized with `package.json`.
- Use `npm ci` for reproducible installations in CI.
- Prefer existing project dependencies and standard platform capabilities.
- Justify every new production dependency.
- Consider maintenance, security, bundle size, licensing, and compatibility when introducing dependencies.
- Avoid adding dependencies for trivial functionality.
- Do not introduce or replace major frameworks without user approval.

# Testing

- Test observable behavior rather than implementation details.
- Use Vitest for unit tests.
- Use Vitest Browser Mode with `vitest-browser-svelte` for component tests.
- Use Playwright for critical end-to-end workflows.
- Add or update tests when introducing or changing functionality.
- Add regression tests when fixing bugs whenever practical.
- Cover relevant edge cases and failure scenarios.
- Prefer deterministic and isolated tests.
- Prefer accessible selectors and user-visible behavior in UI tests.
- Avoid unnecessary mocks and redundant tests across testing levels.
- Do not weaken tests or assertions merely to make them pass.
- TDD is optional, not mandatory.
- Prioritize meaningful coverage over arbitrary coverage percentages.

# Error handling and correctness

- Treat external input and imported files as untrusted data.
- Validate data at system boundaries.
- Handle errors explicitly rather than silently ignoring them.
- Fix root causes instead of masking symptoms with workarounds.
- Do not bypass type checking, linting, tests, or security checks to make an implementation pass.
- Do not claim correctness or compatibility that has not been verified.

# Privacy and runtime constraints

- Keep application processing entirely client-side.
- Do not transmit imported files or song metadata to external services.
- Do not introduce backend services or runtime server-side dependencies.
- Preserve compatibility with static website hosting.

# Git and change management

- Preserve existing user changes.
- Do not revert, overwrite, or remove unrelated modifications.
- Keep changes focused on the requested task.
- Avoid unrelated formatting changes.
- Ask for user approval before creating commits or branches.
- Proactively suggest creating commits or branches when appropriate.
- All commits must be atomic, cohesive, and focused on a single logical change.
- Each commit should leave the project in a consistent, working state.
- Include relevant tests and documentation in the same commit as the associated change.
- Follow the Conventional Commits specification.
- Write clear and descriptive commit messages in English.
- Review staged changes before committing.
- Do not include unrelated changes, secrets, or temporary files in commits.
- Do not amend existing commits or rewrite Git history without explicit user authorization.
- Do not push changes or perform destructive Git operations without explicit user authorization.

# Documentation

- Keep relevant documentation consistent with the implementation.
- Document significant decisions and their rationale.
- Avoid duplicating information unnecessarily.
- Do not modify AGENTS.md without explicit user authorization.

# Development tooling

Use npm scripts defined in `package.json`.

Expected commands:

- `npm run dev`: start the development server.
- `npm run build`: build the production application.
- `npm run preview`: preview the production build.
- `npm run check`: run Svelte and TypeScript checks.
- `npm run lint`: run linting checks.
- `npm run format`: format source files.
- `npm run format:check`: verify formatting.
- `npm test`: run unit and component tests in non-watch mode.
- `npm run test:watch`: run tests in watch mode.
- `npm run test:e2e`: run end-to-end tests.

Keep these instructions synchronized with the actual scripts defined in `package.json`.

# Verification and completion

Before completing an implementation task:

1. Review the resulting diff.
2. Run the relevant tests and quality checks.
3. Verify that the requested behavior is implemented.
4. Check for unintended or unrelated changes.
5. Update affected documentation.

In the final response, summarize:

- Changes implemented.
- Significant decisions and assumptions.
- Verification commands executed and their results.
- Remaining limitations, risks, or unverified behavior.

Never claim that a check passed if it was not executed successfully.
