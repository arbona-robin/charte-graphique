# Trials

Records of throwaway trials, kept for what they measured. They are not part of the tool: they are not maintained, not type-checked nor formatted, and may no longer run against the current code or dependencies. Each folder's `REPORT.md`, where there is one, says what was measured, where and how; the decision drawn from it lives in the ADR it names.

- `axis-trial/`: a model can read the four axes from an image (structured–loose only with concrete phrasings, in a second trial), with SigLIP base in Node on the reference set. Ticket #5, 2026-12-09. Cited by ADR 0002.
- `end-to-end/`: the model's scores turned into an intent by rank and by bounds, and the brand guides of both shown side by side; the author chose rank. 2026-12-10. Cited by ADR 0005.
- `browser-model/`: which image encoder, precision and engine the tool ships (TinyCLIP's image encoder, 8-bit, on WASM, from the site), and that the reference scores must come from the visitor's path. Ticket #27, 2026-12-11. Cited by ADR 0008 and ADR 0010.
- `ranking-time/`: the time to rank every mark candidate in the browser, and that no browser tried decodes an SVG in a worker. Ticket #42, 2026-12-14. Cited by ADR 0009 and ADR 0012.
- `llm-comparison/`: the same brand guide asked of an LLM, twice, with the six pages imposed by the prompt, beside the tool's own, twice; what differs between runs, the contrasts recomputed, tokens and time. 2026-12-26. Cited by the making-of article (#75).
