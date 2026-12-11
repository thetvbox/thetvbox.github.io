# Contributing

Thanks for helping build TV Box. A few rules keep `main`, and so the live site, always working.

## Getting started

1. Follow the quick start in [`DEVELOPMENT.md`](./DEVELOPMENT.md); lint, tests, and the build run with no keys.
2. Read the conventions in [`.claude/skills/tv-box-repo-knowledge/SKILL.md`](./.claude/skills/tv-box-repo-knowledge/SKILL.md) and the review checklist in [`.claude/skills/tv-box-pr-review/SKILL.md`](./.claude/skills/tv-box-pr-review/SKILL.md).
3. Look for an open issue, or open one describing what you want to change before starting anything large.

## How changes reach main

1. **Team Watermelon members** (the Contributors team) clone this repository and push branches to it directly. **Everyone else** forks it on GitHub and pushes branches to their fork.
2. Name the branch for the change, such as `fix/search-filters` or `feature/season-ratings`, and branch from `main`.
3. Commit in small, focused commits with clear, imperative messages.
4. Open a pull request into `thetvbox/thetvbox.github.io:main` and fill in the template.
5. CI runs on every pull request (for anyone outside the team, once the owner approves it). The owner reviews and merges once CI is green and every conversation is resolved. A new push after approval needs a fresh review. Merging deploys the site.

Nobody but the owner can push to `main`, merge into it, force-push it, or delete it. Pull requests are merged by squash or rebase, so `main` stays a straight line.

## Before you open a pull request

- Run `npm run lint`, `npm test`, and `npm run build`.
- Check the pages you changed on a phone-sized and a desktop-sized window, in light and dark mode, and add screenshots to the pull request.
- Changes to `supabase/` need a test, and the owner applies them after merging.

## Secrets

Never commit keys, tokens, or passwords. Your own keys go in `.env.local`, which git ignores; the live site's keys live in the repository's Actions secrets. See [`SECURITY.md`](./SECURITY.md) to report a security problem privately.
