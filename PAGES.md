# Landing page deployment

Expected public URL after the Pages workflow succeeds:

https://nicolaspecoy.github.io/CodexAccountManager/

The site is static HTML/CSS/JavaScript in `website/`; it needs no website build framework. Images are real app screenshots captured with test profiles. No account credentials, real account identities or private desktop captures are included.

## Repository setup

Repository Settings → Pages → Build and deployment → Source must be **GitHub Actions**. This setting was enabled and its saved state verified in the repository UI. The workflow in `.github/workflows/pages.yml` tests the site, uploads only `website/`, and deploys to the `github-pages` environment after a push to main. If repository deployment protection rules require approval, approve that deployment in GitHub Actions.

Push the commit and version tag together to start both deployment and the corrected release pipeline:

```powershell
git -C E:\CodexAccountManager push origin main v1.1.2
```

The landing page reads the latest public stable GitHub release. Once installers are published it resolves the exact Windows x64, Mac arm64 and Mac Intel assets automatically. Until then, download controls lead to the Releases page and explain that installers are being prepared. Rate limits and offline failures keep the fallback links available. Future stable releases do not require editing download URLs in the site.

## Local preview and tests

```sh
node scripts/serve-site.cjs
```

Open http://127.0.0.1:4173/CodexAccountManager/ . This uses the same project subpath as GitHub Pages.

```sh
npx playwright install chromium
npm run test:site
```

The browser test covers exact release asset links, loaded screenshots, theme previews, English/Spanish persistence, keyboard-accessible setup tabs, FAQ expansion, desktop/tablet/mobile layouts, reduced motion, missing releases and offline/API failures. It also checks comment loading, pagination, refresh, translations, rate-limit fallback and safe rendering of untrusted text. API responses in these tests are controlled fixtures; live Pages deployment and live download availability must be confirmed after pushing.

## Public comments

The landing page's Comments section reads the public [website discussion thread](https://github.com/NicolasPecoy/CodexAccountManager/issues/1) using GitHub's public issue-comments API. No API token, extra GitHub App installation, or server is required. Visitors can read comments on the landing page; Leave a comment on GitHub opens the thread in a new tab, where a GitHub account is required to post. Posting takes place on GitHub, not in an embedded form.

Comments load when the section becomes visible. Refresh comments reloads the thread; Load more retrieves the next 20 entries when available. Public text is inserted as text, never executable HTML. Existing comments remain visible if a refresh fails or the API is rate-limited, and the direct discussion link remains available. Returning to the page refreshes comments if the last load was over 30 seconds ago. Controls and dates follow the page's English/Spanish selection; visitors' comment text stays in its original language.

Moderate, edit, or delete comments through the GitHub thread using your normal GitHub permissions. Keep the thread open and unlocked so visitors can post. Deleted comments disappear on the next refresh. No sample comments are posted to the live thread by the browser tests.
