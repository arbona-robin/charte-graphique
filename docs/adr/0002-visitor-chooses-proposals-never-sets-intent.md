# The visitor chooses among proposals and never sets the intent

The roadmap first planned for the visitor to see the intent proposed by the model and correct it with one control per axis. We decided instead that the intent is set only by the model reading the source image, and that the visitor acts on the result by choosing among a few ranked proposals for the palette, the typography and the mark. Picking between visible results is more accessible to a non-designer than tuning four abstract axes, and it still gives the human review the tool owes its visitors.

## Consequences

- Controls that set the intent by hand exist only as a development instrument, until the model is in place. They are never published.
- An axis is only worth keeping if a model can read it from an image, so each axis is checked against a zero-shot image-text classifier before its derivation rules are written.
- The tool goes online only once the model is integrated: there is no public version without it.
