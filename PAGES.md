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

The browser test covers exact release asset links, loaded screenshots, theme previews, English/Spanish persistence, keyboard-accessible setup tabs, FAQ expansion, desktop/tablet/mobile layouts, reduced motion, missing releases and offline/API failures. API responses in these tests are controlled fixtures; live Pages deployment and live download availability must be confirmed after pushing.
