# FTG-BOX Repository Audit & Repair Report

Audit date: 2026-12-03  
Repository: `learnify69/FTG-BOX`  
Baseline branch: `main`  
Baseline commit: `d714b37eb12f6428d8b960bf74a5d7d2fd22c655`  
Repair branch: `audit/anti-adblock-safe-repair`

## Scope inspected

All 9 files present in the repository tree were reviewed:

- `index.html` — page markup, CSS, navigation, contact form, YouTube player, Adsterra placements, Anti-AdBlock diagnostics and PWA registration.
- `sw.js` — install/activate, cache versioning, fetch handling, update message, push and notification click handling.
- `manifest.json` — PWA scope, start URL, display settings and icons.
- `offline.html` — offline fallback page.
- `README.md` — currently contains only the project heading.
- `icons/ftg-box.svg`
- `icons/icon-192.svg`
- `icons/icon-512.svg`
- `icons/icon-maskable-512.svg`

No build system, package manifest, automated test suite, backend, or server configuration was present in the tracked file tree.

## Findings before repair

| Severity | File / area | Finding and root cause |
|---|---|---|
| High | `index.html` Anti-AdBlock | The previous implementation only collected selected script error events and exposed a debug log when `?adblockdebug=1` was present. It had no useful detection states, cosmetic-filter check, user warning, retry flow or provider-failure classification. |
| High | `index.html` YouTube parser | The hostname normalization used an over-escaped `/^www\\./` expression, so a `www.` prefix was not correctly removed. URL protocol and supported-host validation also needed tightening. |
| High | Ad diagnostics | A failed external ad script is not proof of AdBlock. The old diagnostic did not distinguish request blocking from provider/network failure. |
| Medium | `sw.js` install | `cache.addAll(CORE_ASSETS)` treated every shell asset as mandatory; one optional icon/manifest request failure could reject the complete install event. |
| Medium | Contact form | It validates fields in the browser only. There is no endpoint, email integration or backend, so it cannot deliver a message. The current UI correctly discloses this limitation. |
| Medium | Contact details | Support and copyright email fields still contain placeholders. Real addresses must be supplied by the site owner. |
| Low | Legal pages | Privacy, Terms and DMCA pages are brief templates and do not contain verified operator/contact/legal details. They need owner-specific review; none were invented during this repair. |
| Low | `README.md` | The file contains only a heading and does not document deployment, PWA behavior or configuration. |
| Medium | Deployment/security configuration | No CSP or HTTP security-header configuration is tracked in this repository. A policy should be designed against the actual hosting platform and required Adsterra/YouTube/font origins before activation; adding a restrictive policy blindly could block advertising. |
| Review required | Content rights | The site contains a featured full-length movie presentation. The repository itself does not prove distribution rights or a license. The existing copyright notice was preserved; the operator must confirm rights before publication. |

No Critical severity code defect was confirmed from static source review.

## Repairs applied on the repair branch

### `index.html`

1. Replaced the old error-only diagnostic with passive observation of the four existing Adsterra script elements. It listens for their load/error events and records status; it does not modify script attributes, URLs, publisher keys, execution order or callbacks.
2. Added read-only cosmetic-filter testing using a temporary off-screen element. The element is removed after each check.
3. Added a check of the existing Native Banner container for removal/hidden state.
4. Added the states `normal`, `delayed`, `provider_unavailable`, `possible_block` and `blocked`. The strong `blocked` state requires BOTH the cosmetic-filter probe and the existing Native Banner container signal; a failed Adsterra request is never counted as confirmation.
5. Script errors alone, or script errors combined with only one DOM/filter signal, are classified as provider/network unavailable or possible filtering—not confirmed AdBlock. Provider request failures are excluded from the strong-confirmation signal count.
6. Added `ANTI_ADBLOCK_MODE = "warning"`; supported values are `off`, `warning` and `soft_gate`. Warning mode is the default and does not block the site. Soft-gate mode can show a dismissible dialog only when multiple independent signals agree. Continue and Check Again remain available.
7. Added a finite automatic check schedule and a guard against concurrent checks. Manual retry only re-evaluates current browser/script/DOM state; it never reloads or reinitializes an ad.
8. Corrected YouTube hostname normalization and restricted URL inputs to HTTP(S), accepted YouTube hosts and 11-character IDs. Click-to-load iframe behavior remains in place.

### `sw.js`

1. Incremented cache version from `ftg-box-shell-v14` to `ftg-box-shell-v15`.
2. Made the app root and offline fallback the required install assets.
3. Changed manifest and icon pre-caching to independent best-effort operations so one optional asset failure does not abort service-worker installation.
4. Preserved same-origin app scope and the existing rule that cross-origin requests (including Adsterra and YouTube) are not intercepted or cached by this worker.

### Files not changed

`manifest.json`, `offline.html`, `README.md` and all four SVG icons were reviewed but not modified. No backend or legal details were fabricated.

## Adsterra before/after verification

The four script URLs were extracted from the baseline `main` source and compared with the modified branch. The exact ordered list is identical:

1. Popunder: `https://aarems.org/1/4c8e5088521b2de4c7f7ff751a1bce0c`
2. Native Banner: `https://bancadeltempoidea.org/21/b55783ba6f1ef2ad5e8905709d839e10`
3. 468x60 Banner script: `https://bancadeltempoidea.org/22/404cbafb67039b0b3baed7cd5abd46af`
4. Social Bar: `https://bancadeltempoidea.org/14/0c4be66b5f4068e8040562e67e345102`

The following were also compared and are unchanged:

- 468x60 `atOptions` key: `404cbafb67039b0b3baed7cd5abd46af`
- Format: `iframe`
- Height: `60`
- Width: `468`
- Params: `{}`
- Native Banner container ID: `container-b55783ba6f1ef2ad5e8905709d839e10`

Placement locations and order were not changed. No duplicate Adsterra tag was added. Anti-AdBlock retry does not load advertisements.

## Tests and verification status

### Executed in the available code-check environment

- Repository tree and all 9 tracked files inspected.
- All 4 inline JavaScript blocks parsed successfully.
- `sw.js` parsed successfully.
- `manifest.json` parsed as valid JSON.
- YouTube parser: 7 supported URL/ID cases passed, including `www.youtube.com`; 6 invalid URL/domain/protocol/ID cases were rejected. These cases were run with a URL test shim because the code-check runtime does not expose the browser-native `URL` global.
- Adsterra script URL list, `atOptions`, Native Banner container and placement signature compared before/after; unchanged.
- GitHub compare confirms the repair branch is based on the audited `main` commit and contains only the intended source changes plus this report.

### Not tested — requires real browsers, extensions or a live deployment

| Requested scenario | Status |
|---|---|
| Normal browser / live Adsterra delivery | NOT TESTED |
| uBlock Origin | NOT TESTED |
| AdGuard | NOT TESTED |
| Brave Shields | NOT TESTED |
| Network-level ad script blocking | NOT TESTED |
| Cosmetic filtering in a real extension | NOT TESTED |
| Slow internet simulation | NOT TESTED |
| Temporary Adsterra provider outage | NOT TESTED |
| Browser offline mode | NOT TESTED |
| Mobile Chrome | NOT TESTED |
| Desktop Chrome | NOT TESTED |
| Firefox | NOT TESTED |
| Installed PWA mode | NOT TESTED |
| Real PWA update and offline install/launch | NOT TESTED |
| Visual regression / responsive screenshots | NOT TESTED |

The automated code checks do not prove live Adsterra ad delivery or extension behavior. No browser test is claimed as passed.

## Manual acceptance test checklist

1. Open the deployment with browser extensions disabled. Confirm the site and player work and all four Adsterra placements behave as expected.
2. Enable uBlock Origin or AdGuard for the site. Confirm that the detection message is non-blocking in the default warning mode. Check that a script/network failure alone does not produce a confirmed-block state.
3. Enable cosmetic filtering and repeat. Confirm the temporary test element is cleaned up and the user can choose Check Again or Continue.
4. Throttle the network and temporarily block the Adsterra host using browser developer tools. Confirm the state is delayed/provider unavailable rather than automatically confirmed AdBlock when there is no second signal.
5. Test the YouTube inputs listed in the request and confirm the iframe appears only after Play is clicked.
6. Install the PWA, publish a later branch update, and confirm the update banner and one-time reload behavior.
7. Disable the network, reopen the PWA and confirm the cached app/offline fallback works.

## Deployment

The repair is isolated on `audit/anti-adblock-safe-repair`; `main` has not been changed.

1. Review the Pull Request and its Files changed tab.
2. Preview the branch on the configured hosting workflow/environment if one is available.
3. Complete the manual browser acceptance tests, especially the live Adsterra checks.
4. Merge the PR only after confirming the live placements and site behavior. If GitHub Pages is configured to publish `main`, the merge will then be eligible for deployment.

## PWA cache refresh

After deployment:

- On desktop Chrome/Edge: open DevTools → Application → Service Workers → unregister the FTG-BOX worker; then Application → Storage → Clear site data. Reload the site online and allow the new worker to install.
- On Android Chrome: open site settings for the FTG-BOX origin and clear stored data/cache, then reopen the site online. If installed as an app, close/reopen it after clearing.
- Confirm the active worker uses the v15 cache and the offline page is available before relying on offline mode.

## Remaining limitations

- Anti-AdBlock detection is heuristic, not perfect. Browser privacy protections, provider outages, DNS filtering and extensions can produce overlapping signals.
- Real provider-side status codes are not exposed to this static page in a reliable cross-origin way; script error alone is intentionally not treated as proof of blocking.
- The contact form requires a backend or trusted form/email provider to deliver messages.
- The site owner must supply real contact details, finalize legal pages and confirm content distribution rights.
- Real extension/browser/PWA and production Adsterra regression tests remain outstanding.
