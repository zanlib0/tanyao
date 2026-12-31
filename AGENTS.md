# Tanyao

A trainer that prepares people to play riichi mahjong with a real set. [README.md](README.md) covers the layout, commands and how to load chosen tiles in browser tests.

Issue #1 is the source of truth for rules, scope and design. Read the sections a task touches before starting. It changes only when the user agrees; if it conflicts with a task, that is a decision for them.

## Working here

- The app never hints that a move is available before the player makes it. This is easy to break by accident with a disabled button, a highlight or a label.
- Rules belong in `src/rules/`, which stays pure TypeScript. The UI asks it for answers and contains no rules of its own.
- Everything works by mouse, touch and keyboard, from 360px wide to desktop, and with reduced motion. Look at visual changes at both 360px and desktop width.
- Keep interface text short.
- Browser tests take free ports, so runs in different worktrees can go at the same time. Within one worktree, run one at a time: runs share `dist/` and `test-results/`.
- Before a merge, run `npm run check:fast`, plus the browser test files the change adds or edits: `npm run test:e2e -- e2e/<name>.spec.ts` (projects: `chromium`, `phone` for `*.phone.spec.ts`, and `dev` for `*.dev.spec.ts`). The full browser suite runs only when the night shift wraps up.

## Code on Gitea, issues on GitHub

- Push branches to `origin` (Gitea) and open pull requests there, from inside the clone: `tea pulls create --head <branch> --base master --title "..." --description "..."`.
- GitHub's copy of the code is a mirror. Never push to it or open a pull request on it: the mirror overwrites it. The `github` remote is fetch-only.
- Issues use `gh`, with `--repo zanlib0/tanyao` if it asks which repo.
- Put `Closes #<n>` in a commit message, not only in the pull request: GitHub closes the issue when the mirror pushes that commit to master.
- Gitea numbers its pull requests separately. Write `#<n>` only for GitHub issues.
- CI runs `npm run check:fast` on pull requests to master and pushes to master. Read a result with `tea api /repos/justinian/tanyao/commits/<sha>/status`; the log is text at `https://git.jerusalem.ovh<target_url>/logs`.

## Shifts

- Issues: github zanlib0/tanyao
- Code: gitea justinian/tanyao, login git.jerusalem.ovh, remote origin, base master
- Spec: issue #1
- Setup: `npm ci` (Playwright's Chromium is installed once per machine: `npx playwright install chromium`)
- Check: `npm run check:fast`
- Final check: on Gitea, started by a tag. `git fetch origin && t=full-check-$(date +%Y%m%d-%H%M) && git tag $t origin/master && git push origin $t`, wait for the `full-check` entry in that commit's status, then delete the tag locally and on `origin`.
- Run: `npm run dev -- --port 5180 --strictPort`, then http://localhost:5180/ (add `?level=riichi&seed=123` for a repeatable hand)
- CI: yes, on Gitea (`.gitea/workflows/`)
