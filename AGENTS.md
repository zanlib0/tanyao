# Tanyao

A trainer that prepares people to play riichi mahjong with a real set. [README.md](README.md) covers the layout, commands and how to load chosen tiles in browser tests.

Issue #1 is the source of truth for rules, scope and design. Read the sections a task touches before starting. It changes only when the user agrees; if it conflicts with a task, that is a decision for them.

## Working here

- The app never hints that a move is available before the player makes it. This is easy to break by accident with a disabled button, a highlight or a label.
- Rules belong in `src/rules/`, which stays pure TypeScript. The UI asks it for answers and contains no rules of its own.
- Everything works by mouse, touch and keyboard, from 360px wide to desktop, and with reduced motion. Look at visual changes at both 360px and desktop width.
- Keep interface text short.
- The browser tests use fixed ports 4173 and 5174, so only one `npm run check` can run on this machine at a time.

## Shifts

- Issues: github zanlib0/tanyao
- Code: github zanlib0/tanyao, remote origin, base master
- Spec: issue #1
- Setup: `npm ci` (Playwright's Chromium is installed once per machine: `npx playwright install chromium`)
- Check: `npm run check`
- Run: `npm run dev -- --port 5180 --strictPort`, then http://localhost:5180/tanyao/ (add `?level=riichi&seed=123` for a repeatable hand)
- CI: yes
