/**
 * The links of the export step: the token export, the logo export made at the first click, and
 * the print of the sheet, under the PDF's own name, the brand name's. A file is made in the page and
 * kept at a local address: following the link saves it, and sends nothing. The status line says when
 * the PDF waits for a typeface, and when the browser's print dialog did not open.
 */
import type { BrandGuide } from '../core/brand-guide.ts';
import { exportTokens } from '../export/token-export.ts';
import { CATALOGUE, type Language } from '../messages/catalogue.ts';
import { element, onFollow } from './elements.ts';
import { fontFilesOf } from './font-files.ts';
import type { Status } from './page-language.ts';

/**
 * How long a click on the PDF link waits for a typeface still loading, in milliseconds: past it, the sheet
 * is printed with the typeface's stand-in in its place. Working value.
 */
const TYPEFACE_WAIT_MS = 2000;

/**
 * Listens on the export links, and returns how to point them at the brand guide on display. The PDF is
 * named after the brand name in use, the example name standing in for none, as in the brand guide.
 */
export function createExportLinks(
  language: () => Language,
  brandName: () => string,
  status: { said(): Status | undefined; say(said: Status | undefined): void },
) {
  const tokenExport = element<HTMLAnchorElement>('#token-export');
  const printLink = element<HTMLAnchorElement>('#print-sheet');
  const logoExport = element<HTMLAnchorElement>('#logo-export');

  /** The brand guide on display in the sheet, which the logo export is made from. */
  let displayedGuide: BrandGuide | undefined;
  /** The brand guide the logo export link holds the file of, if it holds one. */
  let logoMadeFor: BrandGuide | undefined;

  /** Whether a click waits for the typefaces before printing: a second click then adds no second print. */
  let preparingPdf = false;
  /** Whether the browser announced its print dialog since the page last asked it to print. */
  let dialogOpened = false;

  // The PDF is made by the browser: its print dialog saves the sheet, with the typefaces in it. Nothing is sent, and no library is needed.
  onFollow(printLink, () => {
    if (preparingPdf) return;
    // At once when it can be: a browser may refuse a print dialog that does not open in the click itself.
    if (document.fonts.status === 'loaded') return printSheet();
    // A typeface still on its way would be printed as its stand-in: only then does the dialog wait for it,
    // saying so, and never longer than the limit, so that a typeface that never settles does not leave the click unanswered.
    preparingPdf = true;
    status.say('preparingPdf');
    const limit = new Promise<void>((resolve) => setTimeout(resolve, TYPEFACE_WAIT_MS));
    void Promise.race([document.fonts.ready, limit]).finally(() => {
      preparingPdf = false;
      printSheet();
    });
  });

  /**
   * Asks the browser to print, and says so when its dialog did not open: print() returns nothing, and a browser
   * that ignores it throws nothing either. The dialog announces itself with beforeprint, which the HTML spec
   * fires within print() itself; the page looks one task later still, for a browser that would fire it as a
   * task of its own, rather than say the dialog did not open when it did.
   */
  function printSheet(): void {
    dialogOpened = false;
    try {
      window.print();
    } catch (error) {
      status.say('printNotOpened');
      console.error(error);
      return;
    }
    setTimeout(() => {
      if (!dialogOpened) status.say('printNotOpened');
    }, 0);
  }

  // The print dialog names the PDF after the page's title, which says what the page is for search engines:
  // while the page prints, whatever started it, the title is the PDF's name, the brand name and the
  // document in the language in use, and the page's own comes back after.
  let pageTitle = document.title;
  window.addEventListener('beforeprint', () => {
    // The dialog opened, whether the page's link or the browser's menu opened it: what the status said of the PDF no longer holds.
    dialogOpened = true;
    const said = status.said();
    if (said === 'preparingPdf' || said === 'printNotOpened') status.say(undefined);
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
        status.say('logoUnavailable');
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
