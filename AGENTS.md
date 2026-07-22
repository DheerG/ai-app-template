# Agent instructions

This is the canonical instruction file for every coding agent in this
repository.

## Project context

- **Product name:** New Application
- **Lifecycle:** Greenfield; the application has not launched.
- **Target go-live date:** Not scheduled
- **Historical data baseline:** None. There are no production users, legacy
  records, migrations, or backwards-compatibility obligations unless this
  section is deliberately changed.

Do not build speculative migrations, compatibility layers, rollout paths, or
deprecation machinery for systems that do not exist.

## Product principles

- Use the customer's domain language consistently in the UI, code, APIs, and
  data model. Prefer their words over internal or technical jargon.
- Design around the customer's goal, with clear next actions, sensible defaults,
  and as few steps as practical.
- Make common workflows simple and power workflows efficient through progressive
  disclosure rather than clutter.
- Earn enterprise trust with predictable behavior, clear permissions, useful
  errors, safe recovery, and visibility into consequential actions.
- Favor familiar, cohesive patterns so the product feels predictable, intuitive,
  and thoughtfully polished.

## Required workflow

- Run `npm run check` before declaring work complete.
- Use Conventional Commits: `type(optional-scope): concise summary`.
- Explain non-obvious choices and tradeoffs in the commit body.
- PR descriptions must state why, what changed, and how it was validated.
- Git history is the decision record. Do not create ADRs, changelogs, or process
  documents unless explicitly requested.
