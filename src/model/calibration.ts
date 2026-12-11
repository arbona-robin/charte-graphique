/**
 * The calibration the tool reads the intent with: the vectors of the pole phrasings and the
 * scores of the reference set, for the image encoder that ships in public/models/. Computed
 * offline by scripts/model/calibrate.mjs, never edited by hand (ADR 0005, ADR 0010).
 */
import type { Calibration } from '../core/reading.ts';
import calibration from './calibration.json';

// A JSON file's pairs read as lists of any length: its tests check that it holds what the type says.
export const CALIBRATION = calibration as unknown as Calibration;
