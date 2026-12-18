CAMPUSHUB - REAL WORKING VERSION
================================
Same pages and design as the reference model (student + mentor apps, T1-T6 workspace),
but now with a real backend.

WHAT IS REAL NOW
- Accounts: passwords hashed with scrypt, login sessions via HttpOnly cookie, login rate-limiting.
- Mentor accounts need an INVITE CODE (printed in the server console at start; or set MENTOR_INVITE_CODE).
- Security on the server: a student only sees/changes their own data; a mentor only sees students
  assigned to them; reviews/goals can only be written by the assigned mentor; chat messages cannot be forged.
- Data is stored on the server (data.json), so every device shows the same account data.
- AI assistants (student + mentor) use Claude when ANTHROPIC_API_KEY is set; otherwise they fall back to
  the built-in rule-based replies. The key stays on the server.
- Notifications: in-app alerts + real Web Push (reminders and mentor chat) that arrive even when the app/tab is closed.
- T1-T6 workspace and its mentor chat now use the same accounts (Firebase removed).

RUN
1. Install Node.js 18+.
2. In this folder:  npm install
3. Start:           node server.js        (optional: ANTHROPIC_API_KEY=sk-ant-... node server.js)
4. Open http://localhost:3000 . Note the mentor invite code shown in the console.

ENVIRONMENT VARIABLES
PORT, DATA_DIR (put data.json on persistent storage), ANTHROPIC_API_KEY, ANTHROPIC_MODEL (default claude-sonnet-5-5),
MENTOR_INVITE_CODE, COOKIE_SECURE=1 (when behind HTTPS), VAPID_SUBJECT (mailto:you@example.com)

GO ONLINE (needed for phones / push notifications)
Deploy this folder to a Node host (Render, Railway, VPS) with HTTPS and a persistent disk for DATA_DIR.
Web Push only works over HTTPS (localhost is allowed for testing). On iPhone, install the site to the
Home Screen first. Back up data.json regularly.

KNOWN LIMITS
- Forgot-password by email is not set up (needs an email service). Admin can edit data.json or add an SMTP flow.
- Data is a JSON file: fine for a class / small college; move to PostgreSQL for large scale.
- Any approved mentor can see the names/emails of unassigned students so they can claim them.
