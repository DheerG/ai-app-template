# New Application

A minimal greenfield application template that keeps Git, pull requests, and
human- or AI-assisted development consistent. It deliberately does not choose an
application framework or add project-governance documents.

## Start a project

1. Create a repository from this GitHub template, or copy the directory locally.
2. Install the repository tooling with `npm install`.
3. Initialize the project facts:

   ```sh
   npm run init:project -- \
     --name "My Application" \
     --go-live 2026-12-01 \
     --owner @my-org/my-team
   ```

   Use `--go-live not-scheduled` when there is genuinely no target date. The
   owner is optional; providing it activates CODEOWNERS.

4. Update any remaining project facts in `AGENTS.md`, select the application
   stack, and extend `npm run check` with its checks.
5. Configure the GitHub settings listed below.
6. Run `npm run check` before the first commit.

## Included standards

- One concise agent instruction file, imported by Claude Code and referenced by
  GitHub Copilot.
- Explicit greenfield, launch-date, and historical-data assumptions.
- Prettier, Markdownlint, and a small repository integrity check.
- Husky hooks for staged-file linting and Conventional Commit messages.
- A short pull request template with automated title and body validation.
- GitHub Actions CI, Dependabot, and optional CODEOWNERS support.

Commit and pull request titles and bodies are the change and decision history.
The template does not create separate decision logs or changelogs.

## GitHub settings

For this source repository, enable **Template repository**. For each repository
created from it:

- make `main` the default branch and prefer squash merging using the PR title;
- add a `main` branch ruleset requiring a pull request, resolved conversations,
  and the `Repository quality` and `PR metadata` checks;
- block force pushes and branch deletion;
- require approval or CODEOWNERS review when the team size warrants it.

Repository files can report checks, but the branch ruleset is what makes them
merge requirements.

## Commands

| Command                       | Purpose                                            |
| ----------------------------- | -------------------------------------------------- |
| `npm run init:project -- ...` | Set the project name, target date, and owner       |
| `npm run format`              | Format supported repository files                  |
| `npm run lint`                | Check formatting and Markdown                      |
| `npm test`                    | Run repository tooling tests; extend for the app   |
| `npm run check:repo`          | Verify required repository files and project facts |
| `npm run check`               | Run the complete local/CI quality gate             |

When an application stack is added, keep `npm run check` as the single CI entry
point and extend it with the app's type-check, lint, test, and build commands.
