import address from '../../reference-set/medici-ewer.jpg?url';
import { intentOfScores } from '../core/reading.ts';
import { CALIBRATION } from '../model/calibration.ts';

const file = 'medici-ewer.jpg';

/**
 * The example image: the one image of the reference set that its manifest marks as such, and
 * the intent the same model read in it in advance, from its scores in the calibration (ADR 0007).
 */
export const EXAMPLE_IMAGE = { file, address, intent: intentOfScores(CALIBRATION.references[file]!, CALIBRATION) };
