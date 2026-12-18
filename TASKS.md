# 26T-M2-AD-P03 - AI-Powered Student Productivity App (CampusHub)

| Task | What was asked | Where it lives in this project |
|------|----------------|--------------------------------|
| T1 | Cross-platform app architecture, reusable components | Shared pages, css/style.css, css/responsive.css and js/*.js modules; one codebase runs in browser, installs as a PWA, and is packaged for Android with Capacitor (capacitor.config.json) |
| T2 | Onboarding, authentication, role-based flows | index.html + js/auth.js (student and mentor sign-up and login); server.js (/api/register, /api/login, hashed passwords, sessions, mentor invite code, per-role access) |
| T3 | State management, forms, validation, dynamic data | tasks.html/js/tasks.js, planner.html/js/planner.js, profile.js (forms with validation on client and server) |
| T4 | REST APIs, loading, errors, real-time updates | server.js /api/* routes; js/sync.js polls /api/data; API helper shows toasts for errors and rate limits |
| T5 | Offline-first, notifications, background sync | sw.js (cache), js/storage.js (local data), js/notifications.js (in-app alerts, Web Push, background sync) |
| T6 | AI feature, testing, production build | js/assistant.js and js/mentor-ai.js with /api/ai (Claude, with rule-based fallback); tests/api.test.js (npm test); .github/workflows/android.yml builds debug and signed release APKs |

## Build the APK from GitHub
1. Deploy the server (Render, using render.yaml) and copy its https link.
2. In the GitHub repo: Settings > Secrets and variables > Actions > Variables > New variable named APP_URL with that link.
3. Push to main (or run the workflow manually from the Actions tab).
4. Open the finished run and download CampusHub-debug-apk from Artifacts. Install it on the phone.

## Signed release APK (optional)
Create a keystore once, then add three repository secrets: KEYSTORE_BASE64, KEYSTORE_PASSWORD, KEY_ALIAS.
The workflow then also produces CampusHub-release-apk.
