Publish the current project to the public site.

1. Run `npm run publish:live` from the repository root.
2. If the build fails, fix the build error and run the command again.
3. If Git push fails, report the exact Git error and do not say deployment completed.
4. After a successful push, tell the user Cloudflare Pages will deploy from `main` and provide https://bittuchi-jangal-safari.pages.dev/.

The publish script checks that the current branch and `origin` match this project, verifies `.env` is ignored, builds the app, and refuses to push if an `.env` file is staged.
