/**
 * The orders of the marks read in advance (#42): for each reference image, the order the model
 * gives its mark candidates, computed by the visitor's path in a browser
 * (scripts/model/mark-orders/) and shipped with the tool, as the reference scores are. The
 * example image shows its proposals from it with no download; the contact sheet shows each
 * reference image's candidates in it. An order holds for the brand name it was computed for:
 * the marks of another name are others.
 */
import type { MarkIdentity } from '../core/brand-guide.ts';
import type { Calibration } from '../core/reading.ts';
import orders from './mark-orders.json';

export interface MarkOrders {
  /** The model the orders were computed with, as the calibration records it. */
  model: Calibration['model'];
  computedIn: string;
  computedOn: string;
  orders: Record<string, { brandName: string; order: MarkIdentity[] }>;
}

// A JSON file's strings read as any string: its tests check that it holds the candidates of each name.
export const MARK_ORDERS = orders as unknown as MarkOrders;

/** The order read in advance for a reference image under a brand name; none for another name or another image. */
export function orderReadInAdvance(file: string, brandName: string): MarkIdentity[] | undefined {
  const read = MARK_ORDERS.orders[file];
  return read && read.brandName === brandName ? read.order : undefined;
}
