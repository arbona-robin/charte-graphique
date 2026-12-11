## Agent skills

### Issue tracker

Issues and specs live as GitHub issues in `arbona-robin/charte-graphique`, managed with the `gh` CLI. Read a ticket with `gh issue view <n> --json title,body,labels,comments`: `--comments` fails on GitHub's retired classic Projects. Other operations: `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage labels, unchanged: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, created lazily. See `docs/agents/domain.md`.
