/**
 * What the code that writes markup shares, whether it builds a file, a page or the elements of the
 * page: the SVG namespace, and text escaped for XML and HTML.
 */

/** The namespace of SVG elements. */
export const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** Text as it is written inside an element or an attribute of XML or HTML: the characters that would break the markup, as entities. */
export function escapeMarkup(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
