/**
 * The links of the export step: the token export, the logo export made at the first click, and
 * the print of the sheet, under the PDF's own name, the brand name's. A file is made in the page and
 * kept at a local address: following the link saves it, and sends nothing.
 */
import type { BrandGuide } from '../core/brand-guide.ts';
import { exportTokens } from '../export/token-export.ts';
import { CATALOGUE, type Language } from '../messages/catalogue.ts';
import { element, onFollow } from './elements.ts';
import { fontFilesOf } from './font-files.ts';
import type { Status } from './page-language.ts';

/**
 * Listens on the export links, and returns how to point them at the brand guide on display. The PDF is
 * named after the brand name in use, the example name standing in for none, as in the brand guide.
 */
export function createExportLinks(language: () => Language, brandName: () => string, say: (status: Status) => void) {
  const tokenExport = element<HTMLAnchorElement>('#token-export');
  const printLink = element<HTMLAnchorElement>('#print-sheet');
  const logoExport = element<HTMLAnchorElement>('#logo-export');

  /** The brand guide on display in the sheet, which the logo export is made from. */
  let displayedGuide: BrandGuide | undefined;
  /** The brand guide the logo export link holds the file of, if it holds one. */
  let logoMadeFor: BrandGuide | undefined;

  // The PDF is made by the browser: its print dialog saves the sheet, with the typefaces in it. Nothing is sent, and no library is needed.
  onFollow(printLink, () => {
    // At once when it can be: a browser may refuse a print dialog that does not open in the click itself.
    // A typeface still on its way would be printed as its stand-in: only then does the dialog wait for it.
    if (document.fonts.status === 'loaded') window.print();
    else void document.fonts.ready.then(() => window.print());
  });

  // The print dialog names the PDF after the page's title, which says what the page is for search engines:
  // while the page prints, whatever started it, the title is the PDF's name, the brand name and the
  // document in the language in use, and the page's own comes back after.
  let pageTitle = document.title;
  window.addEventListener('beforeprint', () => {
    pageTitle = document.title;
    document.title = CATALOGUE[language()].exports.pdfName(brandName());
  });
  window.addEventListener('afterprint', () => {
    document.title = pageTitle;
  });

  // The logo export is made at the first click, since it reads the font files of the brand guide and
  // loads the code that draws their letters; that click then follows the link again, to the file.
  logoExport.addEventListener('click', (event) => {
    if (logoMadeFor === displayedGuide) return;
    event.preventDefault();
    const guide = displayedGuide!;
    Promise.all([import('../export/logo-export.ts'), fontFilesOf(guide.typography.settings.headings.family)])
      .then(([{ exportLogo }, fontFiles]) => {
        // A brand guide replaced in the meantime is not the one asked for.
        if (guide !== displayedGuide) return;
        setExportAddress(logoExport, new Blob([exportLogo(guide, fontFiles, language())], { type: 'image/svg+xml' }));
        logoMadeFor = guide;
        logoExport.click();
      })
      .catch((error: unknown) => {
        say('logoUnavailable');
        console.error(error);
      });
  });

  return {
    /**
     * Points the download links at the exports of the brand guide on display. The logo export is
     * made only when it is asked for: until then its link points at the sheet.
     */
    offer(guide: BrandGuide): void {
      displayedGuide = guide;
      setExportAddress(tokenExport, new Blob([exportTokens(guide, language())], { type: 'text/css' }));
      setExportAddress(logoExport, undefined);
      logoMadeFor = undefined;
    },
  };
}

/** Gives a download link the local address of a file, freeing the one it held; with no file, the address of the sheet. */
function setExportAddress(link: HTMLAnchorElement, file: Blob | undefined): void {
  if (link.href.startsWith('blob:')) URL.revokeObjectURL(link.href);
  link.href = file ? URL.createObjectURL(file) : '#sheet';
}
