# The visitor chooses among proposals and never sets the intent

The roadmap first planned for the visitor to see the intent proposed by the model and correct it with one control per axis. We decided instead that the intent is set only by the model reading the source image, and that the visitor acts on the result by choosing among a few ranked proposals for the palette, the typography and the mark. Picking between visible results is more accessible to a non-designer than tuning four abstract axes, and it still gives the human review the tool owes its visitors.

## Consequences

- Controls that set the intent by hand exist only as a development instrument, until the model is in place. They are never published.
- An axis is only worth keeping if a model can read it from an image, so each axis is checked against a zero-shot image-text classifier before its derivation rules are written.
- The tool goes online only once the model is integrated: there is no public version without it.

## Axis trial

The check was run with SigLIP base on the reference set (ticket #5). The four axes are kept.

- Calm–energetic and organic–geometric are readable.
- Classic–modern is doubtful: the model reads the era of the source image's subject and medium. We accept that reading as what sets the typographic tradition.
- Structured–loose was not readable with abstract phrasings and became readable with phrasings that describe rows, grids and spacing, on images whose arrangement is clear.
- An axis is read through several phrasings per pole, since two phrasings of one pole can order the same images differently. Phrasings that describe what is visible did better than abstract ones on structured–loose.
