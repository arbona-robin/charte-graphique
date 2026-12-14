import address from '../../reference-set/medici-ewer.jpg?url';
import { intentOfScores } from '../core/reading.ts';
import { EXAMPLE_BRAND_NAME } from '../core/brand-guide.ts';
import { CALIBRATION } from '../model/calibration.ts';
import { orderReadInAdvance } from '../model/mark-orders.ts';

const file = 'medici-ewer.jpg';

/**
 * The example image: the one image of the reference set that its manifest marks as such, the
 * intent the same model read in it in advance, from its scores in the calibration (ADR 0007), and
 * the order it gave its marks in advance (#42), which holds under the example brand name alone.
 */
export const EXAMPLE_IMAGE = {
  file,
  address,
  intent: intentOfScores(CALIBRATION.references[file]!, CALIBRATION),
  /** The order of the marks read in advance for a brand name: the example name's, none for another. */
  markOrderFor: (brandName: string) => (brandName === EXAMPLE_BRAND_NAME ? orderReadInAdvance(file, brandName) : undefined),
};
