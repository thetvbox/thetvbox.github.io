# Contributing

Thanks for helping build TV Box. A few rules keep `main`, and so the live site, always working.

## How changes reach main

1. Create a branch from `main`, named for the change, such as `fix/search-filters` or `feature/season-ratings`.
2. Commit in small, focused commits with clear messages.
3. Push the branch and open a pull request into `main`, filling in the template.
4. Every review conversation must be resolved, and the owner reviews and merges it. Merging deploys the site.

Nobody but the owner can push to `main`, merge into it, force-push it, or delete it. Pull requests are merged by squash or rebase, so `main` stays a straight line.

## Before you open a pull request

- Read `DEVELOPMENT.md` for setup and conventions.
- Run `npm run lint` and `npm test`, and check the pages you changed on a phone-sized and a desktop-sized window, in light and dark mode.

## Secrets

Never commit keys, tokens, or passwords. The site's keys live in the repository's Actions secrets. See `SECURITY.md` to report a security problem.
