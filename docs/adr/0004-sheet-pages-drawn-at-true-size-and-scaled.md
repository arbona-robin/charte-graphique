# The sheet shows the brand guide as A4 landscape pages, drawn at true size and scaled

The sheet was one continuous area, and the paged document existed only in the print dialog. We now show the brand guide as sheet pages: A4 in landscape, a cover and then one subject a page, parted on screen by empty space alone. Each sheet page is laid out at its true size, 1123 by 794 CSS pixels with margins of 56 (a twentieth of its width), and scaled as a whole to the width the sheet has; printed, it is one page of paper at scale one. The visitor so sees the finished document before downloading anything, and the sheet and the print share one layout.

A sheet page is drawn at a fixed size because the brand guide states its sizes in pixels (the type scale, the spacing scale, the specimen): a layout that flowed with the width of the sheet would show them at one width and print them at another. The scale is set by script from the width of the sheet, since dividing one length by another in CSS is not yet available in every current browser.

On a phone the sheet pages are scaled the same way, to the one column the page has: about 0.3 on a screen 390 pixels wide. Headings, colours and the logo still read, but the smallest text of a sheet page (notes, footers) becomes too small to read. The visitor reads it with the browser's own zoom, which the page never forbids, or in the PDF: on a narrow screen the last step says that the brand guide is too small to be read there and that the PDF is the version to read (#63). A sheet page stays whole, as it will be exported.

The empty space between two sheet pages belongs to the tool, not to the brand guide: it is set with the page of the tool, from a spacing of the Arbona brand. Everything inside a sheet page stays under the rules of ADR 0001.

## Considered Options

- **16:9, as in the Arbona brand guide.** Rejected by the author: less height for content that varies (six sizes, two families), and a custom paper size that prints less reliably.
- **Several subjects on one sheet page.** Kept in one place only: the spacing scale stands beside the schema of the composition principle, as in the Arbona brand guide, because alone it left a sheet page nearly empty. Everywhere else one subject a sheet page is the surest way for nothing to overflow at either end of a range.
- **A continuous sheet, paged only in print.** Rejected: the visitor would not see what they export.
- **Sizes in units relative to the page instead of a scaled page.** Rejected: every pixel value the renderer writes would have to be rewritten as a product.
- **On a phone, a smallest scale and a sheet that scrolls sideways in its column.** Rejected: tried at a scale of 0.6, chosen by eye, the smallest text was still small, and each sheet page is only ever seen in parts.
- **On a phone, a layout of its own for each sheet page, in one column.** Rejected: the sheet and the print would no longer share one layout.
