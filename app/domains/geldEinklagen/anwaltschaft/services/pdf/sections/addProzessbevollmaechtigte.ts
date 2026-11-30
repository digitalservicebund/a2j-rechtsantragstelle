import type PDFDocument from "pdfkit";
import type { GeldEinklagenAnwaltschaftUserData } from "~/domains/geldEinklagen/anwaltschaft/userData";
import type { KlageParteiVerhaeltnis } from "~/domains/geldEinklagen/anwaltschaft/shared/klageParties/klagePartySchemas";
import { getFullPlaintiffName } from "~/domains/shared/services/pdf/getFullPlaintiffName";
import {
  FONTS_BUNDESSANS_BOLD,
  FONTS_BUNDESSANS_REGULAR,
} from "~/services/pdf/createPdfKitDocument";
import { addMissingData } from "./addMissingData";

const REPRESENTATIVE_BLOCK_HEIGHT = 75;

const formatAddress = (
  strasse: string,
  hausnummer: string,
  plz: string,
  ort: string,
  land: string,
) => {
  const streetAndNumber = [strasse, hausnummer].filter(Boolean).join(" ");
  const postalAddress = [plz, ort].filter(Boolean).join(" ");

  return [streetAndNumber, postalAddress, land].filter(Boolean).join(", ");
};

export const addProzessbevollmaechtigte = (
  doc: typeof PDFDocument,
  documentStruct: PDFKit.PDFStructureElement,
  userData: GeldEinklagenAnwaltschaftUserData,
  relationship: KlageParteiVerhaeltnis,
) => {
  const representatives =
    (relationship === "klagende"
      ? userData.klagendeProzessbevollmaechtigte
      : userData.beklagteProzessbevollmaechtigte) ?? [];

  if (relationship === "klagende" && representatives.length === 0) {
    addMissingData(doc, documentStruct, "Prozessbevollmächtigte");
  }

  representatives.forEach((representative) => {
    if (
      doc.y + REPRESENTATIVE_BLOCK_HEIGHT >
      doc.page.height - doc.page.margins.bottom
    ) {
      doc.addPage();
    }
    const paragraph = doc.struct("P", {}, () => {
      const legalType =
        representative.type === "einzelkanzlei"
          ? "Einzelkanzlei"
          : "Berufsausübungsgesellschaft";

      doc
        .fontSize(10)
        .font(FONTS_BUNDESSANS_REGULAR)
        .text(`Prozessbevollmächtigte (${legalType}):`);
      if (representative.type === "einzelkanzlei") {
        doc
          .font(FONTS_BUNDESSANS_BOLD)
          .text(
            getFullPlaintiffName(
              representative.anrede,
              representative.titel,
              representative.vorname,
              representative.nachname,
            ),
          );
      }
      if (representative.name) {
        doc
          .font(
            representative.type === "einzelkanzlei"
              ? FONTS_BUNDESSANS_REGULAR
              : FONTS_BUNDESSANS_BOLD,
          )
          .text(representative.name);
      }
      doc
        .font(FONTS_BUNDESSANS_REGULAR)
        .text(
          formatAddress(
            representative.strasse,
            representative.hausnummer,
            representative.plz,
            representative.ort,
            representative.land,
          ),
        );

      const contactDetails = [
        representative.telefonnummer,
        representative.email,
      ]
        .filter(Boolean)
        .join(" | ");
      if (contactDetails) doc.text(contactDetails);

      if (representative.geschaeftszeichen) {
        doc
          .font(FONTS_BUNDESSANS_REGULAR)
          .text(`Geschäftszeichen: ${representative.geschaeftszeichen}`);
      }
      doc.moveDown(2);
    });
    documentStruct.add(paragraph);
    doc.moveDown();
  });
};
