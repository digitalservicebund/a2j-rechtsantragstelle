import {
  createPdfTestContext,
  emptyUserData,
  getPrintedText,
} from "./pdfTestHelpers";
import { addHauptantraege } from "../addHauptantraege";
import {
  createPdfKitDocument,
  PDF_MARGIN_HORIZONTAL,
} from "~/services/pdf/createPdfKitDocument";

describe("addHauptantraege", () => {
  it.each([
    { startY: 700, expectedPage: 1 },
    { startY: 100, expectedPage: 0 },
  ])(
    "keeps the title, introduction and claim start on page $expectedPage from y=$startY",
    ({ startY, expectedPage }) => {
      const doc = createPdfKitDocument();
      const documentStruct = doc.struct("Document");
      doc.addStructure(documentStruct);
      doc.page.margins.bottom = doc.page.height - 750;
      doc.y = startY;
      const positions: Array<{ text: string; page: number }> = [];
      const originalText = doc.text.bind(doc);
      vi.spyOn(doc, "text").mockImplementation(
        (...args: Parameters<typeof doc.text>) => {
          positions.push({
            text: args[0],
            page: doc.bufferedPageRange().count - 1,
          });
          return originalText(...args);
        },
      );

      addHauptantraege(doc, documentStruct, {
        hauptantrag: [
          {
            betragForderung: "100",
            beklagte: {},
            klagende: {},
            zinsbeginn: { day: "", month: "" },
            zinsende: { day: "", month: "" },
          },
          {
            betragForderung: "200",
            beklagte: {},
            klagende: {},
            zinsbeginn: { day: "", month: "" },
            zinsende: { day: "", month: "" },
          },
        ],
      });

      expect(positions.slice(0, 3).map(({ page }) => page)).toEqual([
        expectedPage,
        expectedPage,
        expectedPage,
      ]);
      expect(positions[0].text).toBe("Klageantrag");
      expect(positions[1].text).toBe("Es werden folgende Anträge gestellt:");
      expect(positions[2].text).toMatch(/^1\. /);
      documentStruct.end();
      doc.end();
    },
  );

  it("should show missing Hauptantraege notice when none was added", () => {
    const { doc, documentStruct } = createPdfTestContext();

    addHauptantraege(doc, documentStruct, emptyUserData);

    expect(getPrintedText(doc)).toContain("Klageantrag");
    expect(getPrintedText(doc)).toContain(
      "Fehlende Angaben: Bezifferter Zahlungsantrag",
    );
    expect(getPrintedText(doc)).toContain(
      "Fehlende Angaben: Unbezifferter Schmerzensgeldantrag",
    );
  });

  it("should number Hauptantraege correctly", () => {
    const { doc, documentStruct } = createPdfTestContext();

    addHauptantraege(doc, documentStruct, {
      ...emptyUserData,
      hauptantrag: [
        {
          betragForderung: "100",
          beklagte: {},
          id: "zahlungsantrag-1",
          klagende: {},
          zinsbeginn: { day: "", month: "" },
          zinsende: { day: "", month: "" },
        },
      ],
    });

    expect(getPrintedText(doc).some((text) => text.startsWith("1. "))).toBe(
      true,
    );
    expect(getPrintedText(doc)).not.toContain(
      "Fehlende Angaben: Bezifferter Zahlungsantrag",
    );
  });

  it("uses a hanging indent for additional claim bullets", () => {
    const { doc, documentStruct } = createPdfTestContext();
    vi.mocked(doc.widthOfString).mockReturnValue(5);

    addHauptantraege(doc, documentStruct, {
      hauptantrag: [
        {
          betragForderung: "100",
          beklagte: {},
          id: "zahlungsantrag-1",
          klagende: {},
          zinsbeginn: { day: "", month: "" },
          zinsende: { day: "", month: "" },
          nebenantraege: [
            {
              id: "neben",
              type: "nebenantrag",
              nebenantragArt: "mahnkosten",
              nebenantragBetrag: "10",
            },
          ],
        },
      ],
    });

    expect(doc.widthOfString).toHaveBeenCalledWith("• ");
    expect(doc.text).toHaveBeenCalledWith(
      expect.stringMatching(/^• .+/),
      PDF_MARGIN_HORIZONTAL + 12 + 5,
      undefined,
      { indent: -5 },
    );
  });
});
