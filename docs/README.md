# Interactive SAA-C03 Exam

Technical Tantra | Hitesh Chauhan

This static, client-side site includes all 209 questions in four sets, an exam mode, practice mode, configurable timer, question navigator and flags, answer review, performance dashboard, local attempt history and summary/detail CSV export.

**Important:** The answers are transcribed from the source PDF's bold markings and are unverified. All automated scoring reports matches against that key, not official or independently verified AWS answers. Since this is a static site, the key is present in downloaded JSON; exam mode hides answers in the interface only.

## GitHub Pages deployment

In this repository open Settings → Pages, select **Deploy from a branch**, choose **main** and **/docs**, and save. Wait for GitHub's deployment to finish.

## Run locally

From the repository root:

```bash
python -m http.server 8000 --directory docs
```

Open http://localhost:8000. Do not open index.html directly; the browser must be able to fetch question JSON over HTTP.

All attempts are stored in the current browser's localStorage. They do not sync across users or devices. Export CSV before clearing browser storage. A running timer uses a saved deadline and keeps counting while the tab is closed.

## Scoring

A question matches the key only if the selected set exactly matches the marked choices. Unanswered questions count toward the total but not the correct count. Attempts and averages are practice results only. The 85% goal is a personal study benchmark, not an AWS certification cutoff.

## Automated smoke test

From the repository root, run `node tests/exam-smoke.cjs`. It tests the question data, scoring, session storage, mode rendering, timeout and CSV logic with stubbed browser APIs; it is not a full browser layout test.
