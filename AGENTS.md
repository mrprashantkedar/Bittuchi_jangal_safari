# Live publishing

When the user asks you to implement or correct this project, complete the requested code changes and then run `npm run publish:live` from the repository root. This builds the production app, commits safe project changes, and pushes `main` so Cloudflare Pages can deploy them.

After the command succeeds, give the user the public link: https://bittuchi-jangal-safari.pages.dev/

Do not claim a change is live unless the build and Git push both succeeded. If either fails, fix the issue when possible and report the exact blocker. Do not show, stage, commit, or print `.env` values, Supabase keys, tokens, or other credentials. For questions, reviews, or local-only requests that do not change project files, do not publish.
