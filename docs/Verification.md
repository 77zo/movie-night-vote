# Verification record

Version 2 local release candidate, 13 December 2026. Runtime used Node 24.24, PHP 8.4.27, MariaDB 11.8.9 and headless Chromium. The Compose file targets MariaDB 11.4. Docker and hosted CI were not run here.

| Check | Result and scope |
|---|---|
| PHP lint and tests/ballot_test.php | All PHP files parsed. Six leader cases include empty, zero, non-first winner, string totals and ties. |
| Existing data | Loaded original five-table DDL into a disposable database, inserted two nominees and an incorrect first winner. The upgrade selected Toy Story, the second nominee, with one vote. |
| tests/api.py | 58 HTTP checks using independent cookie jars. Membership, roles, round checks, anonymous access, duplicate vote changes, ties, runoff, raffle, history, account changes and login throttling. |
| ESLint, Vitest, Vite | Lint and production build passed. Five unit and component tests passed. |
| tests/vote.spec.js | Real registration, room, two nominations, vote, confirmation and second-film win against PHP and MariaDB using the local demo catalog. |
| Responsive | Login, lobby, room, winner and profile at 360, 414, 768, 1024 and 1440 CSS pixels in English and Arabic. No document-level horizontal overflow in these samples. |
| axe-core | No reported violations in the sampled English desktop and Arabic dark mobile views of those five pages after fixes. Automated checks cannot certify accessibility. |
| Lighthouse 13.8 mobile | Local login page only. Performance 90, accessibility 100, best practices 100, SEO 91. Results vary by machine. |
| External integration | Live Inception search returned 15 rows and a repeat hit the database cache. Some calls timed out with a handled 503. Some previews lacked descriptions. The details dialog retries missing descriptions. Live translation returned the English fallback during testing. Local demo translations passed. Films can still be nominated without a synopsis. |

## Version 2 checks

- Four Playwright cases passed on the isolated app, including the second-film win after refresh, sign-out followed by a new account, invite redirection, clearing legacy keys, an expired deadline and connectivity recovery. The last two use controlled response data.
- Six additional PHP checks cover retries, outage fallback, fresh and stale pages and recovery against a temporary transaction. Run php tests/catalog_test.php only with disposable database settings.
- With demo mode off, the public Ghibli service supplied 22 films. The separate Playwright test used the server cache populated by that external request, filtered Animation, searched and nominated two films, voted and verified the same winner after reload. To repeat on a test system set LIVE_CATALOG=1 and run npm run e2e -- tests/live.spec.js. This creates a real test account and room.
- The earlier Lighthouse, layout and axe measurements refer to the previous review build. Docker Desktop, Windows PowerShell and Cloudflare Quick Tunnel were not run in the Linux test environment.

## Review coverage

| Report area | Implementation |
|---|---|
| F1–F16 | App shell, providers, guard, pages, API client, room hooks and navigation. |
| F17–F31 | Form components, profile endpoints, alerts, dialogs and connectivity handling. |
| F32–F41 | Movie details, QR and native share where supported, raffle, runoff, server deadline, history and host controls. |
| F42–F47 | Debounced query, bounded page skipping, observer with manual fallback, sort, chips and posters. |
| F48–F63 | Arabic count helper, translated controls, logical styles, breakpoints, reduced motion, theme and focus. |
| F64–F76 | Lazy routes, polling, memoized cards, local fonts, pinned dependencies, checks, metadata, manifest, icons and service worker. |

## Still environment dependent

- Test on a physical phone and validate HTTPS, clipboard, installation, actual link previews and native sharing on the eventual host. Set an absolute og:image URL there.
- Validate Docker Compose on the team's machine. Fresh data uses schema.sql. Existing volumes need the separate upgrade procedure.
- Confirm member responsibilities, commit links and licensing with the team. Remote issues, badge, push, release tag, hosting and video publishing were deliberately left untouched.
- The walkthrough contains Arabic captions and real local screenshots. It has no narration. The Arabic guide was written for this build because the original PDF was unavailable.
