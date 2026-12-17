/**
 * An image may be dropped anywhere on the page, at any step: the status line says where while a
 * file is dragged over it. A drop that holds no file is left to the browser.
 */
import type { Status } from './page-language.ts';

/** Listens on the document for files dragged over or dropped, and hands over the first file dropped. */
export function listenForDrops(
  status: { said(): Status | undefined; say(said: Status | undefined): void },
  use: (file: File) => void,
): void {
  const holdsFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;
  // The elements of the page the dragged file is over, one inside the other: it has left the page when none is left.
  let draggedOver = 0;
  /** What the status said before the file came over the page: it says so again if the file leaves without being dropped. */
  let statusBeforeDrag: Status | undefined;
  document.addEventListener('dragenter', (event) => {
    if (!holdsFiles(event)) return;
    if (draggedOver++ > 0) return;
    statusBeforeDrag = status.said();
    status.say('dropHere');
  });
  document.addEventListener('dragleave', (event) => {
    if (!holdsFiles(event)) return;
    draggedOver = Math.max(0, draggedOver - 1);
    if (draggedOver === 0 && status.said() === 'dropHere') status.say(statusBeforeDrag);
  });
  // Without this the browser refuses the drop.
  document.addEventListener('dragover', (event) => {
    if (holdsFiles(event)) event.preventDefault();
  });
  document.addEventListener('drop', (event) => {
    if (!holdsFiles(event)) return;
    event.preventDefault();
    draggedOver = 0;
    status.say(undefined);
    const file = event.dataTransfer?.files[0];
    if (file) use(file);
  });
}
