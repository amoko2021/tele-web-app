Create a project rule file:

.agents/rules/git-commit.md

The purpose of this rule is to define how AI agents should handle Git commits
for this project.

Requirements:

1. Before committing:
   - Check `git status`
   - Review the files that were changed
   - Review the diff
   - Make sure no unrelated files are included
   - Never commit secrets, API keys, passwords, tokens, .env files, or credentials
   - Do not commit generated/build/cache files unless they are already intentionally tracked
   - Make sure the changes are consistent with the user's request

2. Commit message format:

Use Conventional Commits:

<type>(<scope>): <description>

Allowed types:
- feat: new feature
- fix: bug fix
- refactor: code restructuring without behavior change
- perf: performance improvement
- docs: documentation
- test: tests
- chore: maintenance/configuration
- build: build system/dependencies
- ci: CI/CD changes
- style: formatting/style only

Examples:

feat(auth): add Google login
fix(notification): prevent duplicate notifications
refactor(repository): simplify user data flow
docs(readme): update setup instructions

3. Commit messages:
   - Use English
   - Keep the subject concise
   - Use imperative style
   - Do not use vague messages such as:
     "update"
     "fix"
     "changes"
     "commit"
     "stuff"
   - Do not include unnecessary details in the subject

4. Commit scope:
   - Use the affected module/feature as scope when appropriate.
   - If the change affects multiple unrelated areas, split the changes into separate commits when practical.

5. Commit size:
   - Prefer small, logical commits.
   - One commit should represent one logical change.
   - Do not mix unrelated bug fixes, features, formatting, and refactoring in the same commit.

6. Before committing, run appropriate validation:
   - Build the project if practical
   - Run relevant tests if available
   - Run lint/static analysis if available
   - If validation cannot be run, clearly mention this before committing.

7. IMPORTANT:
   - Do NOT create a commit automatically unless the user explicitly asks for a commit.
   - Do NOT push to GitHub automatically unless the user explicitly asks for a push.
   - When the user asks to commit, inspect the current git state first.
   - Never rewrite, amend, reset, force-push, or delete commits unless explicitly requested.
   - Never discard user changes.
   - Never use `git reset --hard` unless explicitly requested.

8. When the user asks:
   "commit"
   "commit this"
   "save changes"
   
   First inspect the changes, then create an appropriate Conventional Commit.

9. When the user asks:
   "commit and push"
   
   Create the commit first, verify it succeeded, then push to the current configured remote/branch.
   Do not force push unless explicitly requested.

10. After committing, report:
   - Commit hash
   - Commit message
   - Files/change summary
   - Validation performed
   - Whether the commit was pushed

Use this rule for all Git operations related to committing project changes.