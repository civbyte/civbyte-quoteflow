# Verification record

- 11/11 Node tests passed against the flattened upload-ready repository.
- Vite production build passed. One optional Firebase Firestore chunk exceeds Vite's default 500 kB warning threshold; it is not loaded in the local demo.
- Headless Chromium smoke test passed against the built app: rendered login; local demo; client creation; quotation creation; expected tax, discounts, total and payment balance; status; actual PDF download; reload persistence; linked-client deletion guard; settings; mobile viewport without page overflow; no uncaught page errors.
- The screenshots and sample PDF were captured/generated from that actual run using fictional data. They are not design mockups.
- No Firebase project, real email delivery, live database or deployment was activated. Real auth and security-rule integration require a new configured project and emulator/integration tests.

See README for the commands to reproduce these tests.
