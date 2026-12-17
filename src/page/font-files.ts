/**
 * The font files of a family, as the font-face rules of the page declare them
 * (src/sheet/typefaces.css), read from the tool's own origin: the files the sheet itself is
 * set in. The one declared last comes first, as it does for the browser where the ranges of
 * two rules overlap: Latin, then Latin-extended.
 */
export async function fontFilesOf(family: string): Promise<Uint8Array[]> {
  const addresses = [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .filter(
      (rule): rule is CSSFontFaceRule =>
        rule instanceof CSSFontFaceRule && rule.style.getPropertyValue('font-family').replace(/["']/g, '') === family,
    )
    .map((rule) => /url\(["']?([^"')]+)["']?\)/.exec(rule.style.getPropertyValue('src'))![1]!)
    .reverse();
  return Promise.all(
    addresses.map(async (address) => {
      const response = await fetch(address);
      if (!response.ok) throw new Error(`The font file ${address} answered ${response.status}`);
      return new Uint8Array(await response.arrayBuffer());
    }),
  );
}
