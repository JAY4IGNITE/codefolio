# Codefolio

Private dashboard for krishna_0409 (LeetCode) and jay4ignite (CodeChef, Codeforces, HackerRank). Hosted access uses Sites owner-only authentication; every record and upload is scoped to the signed-in user.

Dashboard: real platform totals, daily completed-problem streak in Asia/Kolkata, activity calendar, weekly goal and pending problems. No fabricated statistics. Problem tracker supports title, platform, topic, difficulty, URL, due date, completion and deletion. Notes support search, edit and deletion. Documents support upload, authenticated download and deletion, with a 10 MB per-file limit.

Codeforces uses its public API with sequential requests and a cooldown. LeetCode uses a best-effort public profile query with explicit failure status. CodeChef and HackerRank provide editable manual snapshots and public-profile links. Streak counts are based on the local problem log, keeping imported totals separate from dated work. Sync does not claim full historical activity coverage.

D1 stores records; R2 stores document bytes. APIs validate input, ownership, same-origin writes and file size. Documents download as attachments and never execute inline. Browser preferences are not a substitute for cloud storage.

Verification: streak edge cases, input rejection, unauthorized API requests, typecheck, production build, local persistence and browser QA where available.

## DSA template library

Add a DSA templates navigation item to the existing workspace. Each user-owned template stores a title, topic, programming language (C++ by default), reusable code, explanation/learning notes, time and space complexity, an optional HTTPS reference link, and a status (To learn, Learning, Practicing, Confident). Users can create, edit, delete, copy code, search across code and notes, and filter by topic, language and status. Code must preserve whitespace and render only as text. Updating learning status must not change solved-problem counts or streaks. Templates use the existing authenticated records API and D1 table; no migration is needed. Match the current dashboard tokens and responsive layout.
