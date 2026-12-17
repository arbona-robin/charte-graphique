/**
 * The column of steps: a step done is a link back to it with what was chosen there, the current
 * one plain, those ahead greyed.
 */
import type { BrandGuide, Intent } from '../core/brand-guide.ts';
import { CATALOGUE, type Language } from '../messages/catalogue.ts';
import { element, onFollow } from './elements.ts';
import { strongestTrait } from './reading-figure.ts';
import { STEPS, stepState, type Flow, type Given, type Step } from './step-flow.ts';
import { familiesOf } from './step-views.ts';

/** What the column says, besides the brand guide. */
export interface ColumnInputs {
  language: Language;
  flow: Flow;
  given: Given;
  /** The brand name, or the example name that stands in for it. */
  brandName: string;
  exampleInUse: boolean;
  intent: Intent | undefined;
  intentReadInAdvance: boolean;
  /** Whether the marks wait for the model's order. */
  marksAwaited: boolean;
}

/** Returns how to write the column of steps; a step done is shown again through `showStep`. */
export function createStepColumn(present: () => ColumnInputs, showStep: (step: Step) => void) {
  const stepList = element('#step-list');

  /** What was chosen at a step, in words, for the column. */
  function chosenAt(step: Step, guide: BrandGuide | undefined, inputs: ColumnInputs): string | undefined {
    const text = CATALOGUE[inputs.language].page;
    switch (step) {
      case 'name':
        return inputs.brandName;
      case 'image':
        return inputs.given.image ? (inputs.exampleInUse ? text.chosen.exampleImage : text.chosen.ownImage) : undefined;
      case 'reading':
        if (!inputs.intent) return undefined;
        // The intent of the example image was read in advance, and is said to be; the visitor's own reading by its strongest trait.
        return inputs.intentReadInAdvance
          ? text.chosen.readInAdvance
          : (strongestTrait(inputs.intent, text.readingFigure) ?? text.chosen.read);
      case 'palette':
        return (
          guide && text.paletteKinds[guide.paletteProposals.find(({ palette }) => palette === guide.palette)!.kind]
        );
      case 'typography':
        return guide && familiesOf(guide.typography);
      case 'mark':
        // No mark is named before the model has given the order it is chosen from.
        return guide && !inputs.marksAwaited ? text.markFamilies[guide.logo.mark.family] : undefined;
      case 'export':
        return undefined;
    }
  }

  return {
    /** Writes the column of steps for the brand guide of the present inputs. */
    draw(guide: BrandGuide | undefined): void {
      const inputs = present();
      const text = CATALOGUE[inputs.language].page;
      stepList.replaceChildren(
        ...STEPS.map((step, rank) => {
          const state = stepState(inputs.flow, step, inputs.given);
          const name = `${rank + 1} ${text.steps[step].label}`;
          const line = document.createElement('li');
          if (state === 'done') {
            const link = Object.assign(document.createElement('a'), {
              className: 'detail link',
              href: '#',
              textContent: name,
            });
            onFollow(link, () => showStep(step));
            line.append(link);
            const chosen = chosenAt(step, guide, inputs);
            if (chosen)
              line.append(
                Object.assign(document.createElement('span'), {
                  className: 'detail step-chosen',
                  textContent: ` — ${chosen}`,
                }),
              );
          } else {
            const plain = Object.assign(document.createElement('span'), {
              className: `detail step-${state}`,
              textContent: name,
            });
            if (state === 'current') plain.setAttribute('aria-current', 'step');
            line.append(plain);
          }
          return line;
        }),
      );
      // A line cut short at the column's edge (page.css) says itself whole under the pointer.
      for (const line of stepList.children) {
        if (line.scrollWidth > line.clientWidth) (line as HTMLElement).title = line.textContent!;
      }
    },
  };
}
