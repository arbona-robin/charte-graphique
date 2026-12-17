# Coding standards

Judgement calls the reviewer applies to a diff. What a check can catch lives in the checks instead: formatting (`npm run check:format`, put right by `npm run format`), types (`npm run typecheck`), the core's purity and the catalogue's completeness (`npm test`), contrast at the reference set (`npm run check:reference-set`).

## Comments follow the code

A doc comment says what a thing is for and why, in full sentences. When a change alters what a function, module or file does, its comments and its file header change in the same diff: a header still describing the old behaviour is a defect, not a nit.

## Working values have names

A number that tunes a drawing or a rule (a height, a weight, a share, a limit, a sample count) is a named constant with a comment saying what it sets, and "Working value" when it awaits the author's judgement. Bare literals are for geometry that cannot mean anything else: 0, 1, 50 for the middle of the 100-unit square, 2 for a half.

## Figures are as measured

A duration, a count or a finding in a comment, a report, an ADR or a commit message says where it was measured: which browser, which machine, how many runs. One run in one browser reads as one run in one browser, never as "usually" or "in every browser". An order, a score or a proposal shown to the visitor comes from the model or from a reading done in advance by the same path, never from a fallback presented as one.

## Tests state behaviour from an independent source

A test is named as the behaviour it checks. Its expected value comes from a hand-written literal, a worked example, the spec or an observation recorded with its source; never from the same computation the code runs. A test that only covers a path already working says so in the commit, so that it is not read as a fix.

## Commit messages

The subject is 72 characters at most, in the imperative, with the ticket at its end: "Ask for the model again after a failed download (#30)". The body says why the change was made and how it was checked. A commit that only reformats is listed in `.git-blame-ignore-revs`. Commits made before 2026-12-16 do not follow this and stay as they are.
