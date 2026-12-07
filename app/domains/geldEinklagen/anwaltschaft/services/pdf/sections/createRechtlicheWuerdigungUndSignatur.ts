import type PDFDocument from "pdfkit";
import type { GeldEinklagenAnwaltschaftUserData } from "~/domains/geldEinklagen/anwaltschaft/userData";
import { getFullPlaintiffName } from "~/domains/shared/services/pdf/getFullPlaintiffName";
import {
  FONTS_BUNDESSANS_BOLD,
  FONTS_BUNDESSANS_REGULAR,
  LINE_GAP_GLOBAL,
  PDF_MARGIN_HORIZONTAL,
} from "~/services/pdf/createPdfKitDocument";
import { addMissingData } from "./addMissingData";

type Prozessbevollmaechtigter = NonNullable<
  GeldEinklagenAnwaltschaftUserData["klagendeProzessbevollmaechtigte"]
>[number];

type Signatory = {
  anrede?: Extract<
    Prozessbevollmaechtigter,
    { type: "einzelkanzlei" }
  >["anrede"];
  person: {
    titel?: string;
    vorname: string;
    nachname: string;
    berufsbezeichnung?: string;
  };
};

const getSignatories = (
  representative: Prozessbevollmaechtigter,
): Signatory[] =>
  representative.type === "einzelkanzlei"
    ? [{ anrede: representative.anrede, person: representative }]
    : (representative["verantwortende-personen"] ?? []).map((person) => ({
        person,
      }));

const getSignatureHeight = (
  doc: typeof PDFDocument,
  name: string,
  profession: string | undefined,
) => {
  const width = doc.page.width - PDF_MARGIN_HORIZONTAL - doc.page.margins.right;
  doc.fontSize(10).font(FONTS_BUNDESSANS_BOLD);
  const nameHeight = doc.heightOfString(name, { width });
  doc.font(FONTS_BUNDESSANS_REGULAR);
  const professionHeight = profession
    ? doc.heightOfString(profession, { width })
    : 0;
  return nameHeight + professionHeight - LINE_GAP_GLOBAL;
};

const addSignature = (
  doc: typeof PDFDocument,
  section: PDFKit.PDFStructureElement,
  anrede: Signatory["anrede"],
  person: Signatory["person"],
) => {
  const name = getFullPlaintiffName(
    anrede,
    person.titel,
    person.vorname,
    person.nachname,
  );
  const profession = person.berufsbezeichnung
    ? `(${person.berufsbezeichnung})`
    : undefined;

  // Keep the signature on one page, unless it is taller than a page anyway
  const signatureHeight = getSignatureHeight(doc, name, profession);
  const pageBottom = doc.page.height - doc.page.margins.bottom;
  if (
    signatureHeight <= pageBottom - doc.page.margins.top &&
    doc.y + signatureHeight > pageBottom
  ) {
    doc.addPage();
  }

  section.add(
    doc.struct("P", {}, () => {
      doc
        .fontSize(10)
        .font(FONTS_BUNDESSANS_BOLD)
        .text(name, PDF_MARGIN_HORIZONTAL)
        .font(FONTS_BUNDESSANS_REGULAR);
      if (profession) {
        doc.text(profession, PDF_MARGIN_HORIZONTAL);
      }
      doc.moveDown();
    }),
  );
};

export const createRechtlicheWuerdigungUndSignatur = (
  doc: typeof PDFDocument,
  documentStruct: PDFKit.PDFStructureElement,
  userData: GeldEinklagenAnwaltschaftUserData,
) => {
  const section = doc.struct("Sect");
  documentStruct.add(section);

  const rechtlicheWuerdigung = userData.rechtlicheWuerdigung;

  section.add(
    doc.struct("H3", {}, () => {
      doc
        .fontSize(14)
        .font(FONTS_BUNDESSANS_BOLD)
        .text("II. Rechtliche Würdigung", PDF_MARGIN_HORIZONTAL);
      doc.moveDown();
    }),
  );

  if (rechtlicheWuerdigung) {
    section.add(
      doc.struct("P", {}, () => {
        doc
          .fontSize(10)
          .font(FONTS_BUNDESSANS_REGULAR)
          .text(rechtlicheWuerdigung, PDF_MARGIN_HORIZONTAL);
        doc.moveDown(1);
      }),
    );
  }

  section.add(
    doc.struct("P", {}, () => {
      doc
        .fontSize(10)
        .font(FONTS_BUNDESSANS_REGULAR)
        .text("Die Klage ist vollumfänglich begründet.", PDF_MARGIN_HORIZONTAL);
      doc.moveDown(2);
    }),
  );

  const signatories = (userData.klagendeProzessbevollmaechtigte ?? []).flatMap(
    getSignatories,
  );

  if (signatories.length === 0) {
    addMissingData(doc, section, "Signatur");
    return;
  }

  for (const { anrede, person } of signatories) {
    if (person.vorname.trim() && person.nachname.trim()) {
      addSignature(doc, section, anrede, person);
    } else {
      addMissingData(doc, section, "Signatur");
    }
  }
};
