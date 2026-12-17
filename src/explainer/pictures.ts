/**
 * The address the page's script gives each picture of the explainer (#72), by its file in the
 * repository (examples.ts), so that a switch of language in place shows the other language's pictures
 * (explainer.ts). The build names each after its content under assets/, as the page before any script
 * names it (vite.config.ts); the development server and the tests serve it at its own path.
 */
import type { PictureAddress } from './explainer.ts';
import { PICTURES_FOLDER } from './examples.ts';

const addresses = import.meta.glob<string>('./pictures/*', { query: '?url', import: 'default', eager: true });

/** The address of a picture of the explainer, from its file. */
export const pictureAddress: PictureAddress = (file) => {
  const address = addresses[`./pictures/${file.slice(PICTURES_FOLDER.length + 1)}`];
  if (address === undefined) throw new Error(`No picture ${file}`);
  return address;
};
