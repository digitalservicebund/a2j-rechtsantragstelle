import {
  decodePDFRawStream,
  PDFDocument,
  PDFName,
  PDFRawStream,
} from "pdf-lib";
import { geldEinklagenAnwaltschaftPdfFromUserdata } from "../geldEinklagenAnwaltschaftPdfFromUserData";

describe("geldEinklagenAnwaltschaftPdfFromUserdata", () => {
  it("keeps body text clear of the page numbers on every overflow page", async () => {
    const buffer = await geldEinklagenAnwaltschaftPdfFromUserdata({
      rechtlicheWuerdigung: "Text for testing the footer spacing. ".repeat(
        2000,
      ),
    });
    const pdf = await PDFDocument.load(buffer);
    expect(pdf.getPageCount()).toBeGreaterThan(2);

    for (const page of pdf.getPages()) {
      const stream = page.node.lookup(PDFName.of("Contents"));
      if (!(stream instanceof PDFRawStream)) {
        throw new Error("Expected a PDFKit page content stream");
      }
      const content = Buffer.from(
        decodePDFRawStream(stream).decode(),
      ).toString();
      const textPositions = Array.from(
        content.matchAll(/1 0 0 1 [\d.-]+ ([\d.-]+) Tm\s+\/F\d+ (\d+) Tf/g),
        ([, y, fontSize]) => ({
          baseline: page.getHeight() - Number(y),
          fontSize: Number(fontSize),
        }),
      );
      const body = textPositions.filter(({ fontSize }) => fontSize >= 10);
      const pageNumbers = textPositions.filter(
        ({ fontSize }) => fontSize === 7,
      );

      expect(body.length).toBeGreaterThan(0);
      expect(pageNumbers).toHaveLength(1);
      for (const { baseline } of body) {
        expect(baseline).toBeLessThanOrEqual(750);
        expect(pageNumbers[0].baseline - baseline).toBeGreaterThanOrEqual(30);
      }
    }
  });
});
