# Marketplace releases

GitHub Actions publishes version changes on main through Marketplace Trusted Publishing after CI succeeds. release-it prepares the version and changelog locally; it does not commit, create tags, push, publish an npm package, or create a GitHub Release. Its Git initialization fetches remote refs to determine the changelog baseline, so preparation needs access to the Git remote. No publishing credentials are required.

Configure Trusted Publishing once in the [publisher dashboard](https://marketplace.visualstudio.com/manage/publishers/cixiangtao). Use owner `cixiangtao`, repository `codex-project-chats`, workflow `release.yml`, and GitHub environment `marketplace`. The workflow exchanges its GitHub OIDC identity for short-lived Marketplace access.

## Prepare a version

Use Node.js 24.18.0 and pnpm 12.15.0 as declared in `.nvmrc` and `packageManager`. Install with `pnpm install --frozen-lockfile`. See [CONTRIBUTING.md](../CONTRIBUTING.md) for environment setup.

Before preparing another version, resolve any pending Marketplace upload and verify/tag its exact commit. The last public version tag must be present in Git so release-it can generate the correct changelog range. Use Conventional Commit squash titles for product changes.

1. Start a clean `codex/` branch from current `main`, with product changes already committed. Preview a patch release:

   ```sh
   pnpm run release:dry patch
   ```

   Use `minor` or `major` when appropriate. The dry run previews changes without writing version files. Review the proposed version and changes since the latest public tag.

2. Prepare that version:

   ```sh
   pnpm run release:prepare patch
   ```

   release-it updates `package.json` and `CHANGELOG.md`. It runs consistency checks before and after preparation. Review the generated changelog and edit its wording if needed. `pnpm-lock.yaml` does not store the root extension version and needs no version-only edit.

3. Validate the prepared change:

   ```sh
   pnpm run check
   pnpm run lint
   pnpm run format:check
   pnpm test
   pnpm run release:check
   python3 -m unittest discover -s test -p '*_test.py'
   pnpm audit --audit-level=high
   pnpm run package
   python3 scripts/verify-vsix.py
   ```

4. Commit and submit the prepared changes through a PR. Merge after required CI passes. The three-platform tests and Linux package inspection remain required; release-it does not replace them.

To generate documentation screenshots with synthetic data, run `pnpm run preview /tmp/codex-project-chats-preview.html`. Append `en` for English; the default is Simplified Chinese. Never capture real history or personal paths for public documentation.

## Upload and verify

1. After the version PR passes CI and merges, the main-branch CI builds and inspects the VSIX. The **Publish to Marketplace** workflow reads the version change and retrieves that exact CI run’s package.
2. The publisher checks for an existing matching public version before uploading. After upload it compares the public extension files with the CI artifact. Only a successful comparison allows the tag job to create or verify the lightweight version tag at the merged commit.
3. For a delayed validation or authentication failure, resolve the reported cause and rerun the failed jobs on the same release run. Preserve the version and artifact. Investigate any payload or tag mismatch before retrying.

## Retry preparation

Preparation requires a clean tracked working tree. If a hook fails after files were updated, inspect the diff and repair those files before rerunning checks. To abandon preparation, restore only the two version files after confirming that their changes came solely from this preparation. Do not use a repository-wide hard reset or change an already public version.
