## Agent skills

### Issue tracker

Issues and specs live as GitHub issues in `arbona-robin/charte-graphique`, managed with the `gh` CLI. Read a ticket with `gh issue view <n> --json title,body,labels,comments`: `--comments` fails on GitHub's retired classic Projects. Other operations: `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage labels, unchanged: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, created lazily. See `docs/agents/domain.md`.

## After a push

Read the CI run with `gh run list --limit 1`, and again until it ends: a red run is the next thing to fix, before any new work. The pre-commit hook skips the reference-set check, which only CI runs.

## Author reviews

The author judges marks and proposals on `checks/review.html` (`npm run dev`, after `npm run check:reference-set`), its modes in the file's header. Open it in the author's own browser window with `open -a "Google Chrome" <address>`; the author pastes back the verdicts its button copies.
