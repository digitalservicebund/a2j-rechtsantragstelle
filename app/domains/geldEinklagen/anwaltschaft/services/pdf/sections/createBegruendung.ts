import type PDFDocument from "pdfkit";
import {
  getKlagePartyCheckboxLabel,
  getSelectableKlageParties,
} from "~/domains/geldEinklagen/anwaltschaft/hauptUndNebenantraege/bezifferteZahlungsUndNebenantraege/klageParteiCheckboxesHelpers";
import { getGesetzlicheVertretungArtLabel } from "~/domains/geldEinklagen/anwaltschaft/shared/klageParties/klagePartyHelpers";
import { getOrderedKlageParties } from "~/domains/geldEinklagen/anwaltschaft/shared/klageParties/klagePartyOrdering";
import { getOrderedAbsaetze } from "~/domains/geldEinklagen/anwaltschaft/tatsachenvortrag/beweisOrdering";
import type { Beweis } from "~/domains/geldEinklagen/anwaltschaft/tatsachenvortrag/tatsachenvortragSchemas";
import type { GeldEinklagenAnwaltschaftUserData } from "~/domains/geldEinklagen/anwaltschaft/userData";
import { getFullPlaintiffName } from "~/domains/shared/services/pdf/getFullPlaintiffName";
import {
  FONTS_BUNDESSANS_BOLD,
  FONTS_BUNDESSANS_REGULAR,
  PDF_MARGIN_HORIZONTAL,
} from "~/services/pdf/createPdfKitDocument";
import { addMissingData } from "./addMissingData";

type PersonBeweis = Extract<Beweis, { type: "zeuge" | "parteivernehmung" }>;
type BeweisPerson = ReturnType<typeof getBeweisPersonen>[number];
type OrderedAbsatz = ReturnType<typeof getOrderedAbsaetze>[number];

const EVIDENCE_X = PDF_MARGIN_HORIZONTAL + 16;
const BULLET_X = EVIDENCE_X + 8;

const PERSON_BEWEIS_TITLES: Record<PersonBeweis["type"], string> = {
  zeuge:
    "Beweis angeboten durch Vernehmung der folgenden Personen als Zeugen oder Zeuginnen:",
  parteivernehmung:
    "Beweis angeboten durch Parteivernehmung der folgenden Personen:",
};

const isPersonBeweis = (beweis: Beweis): beweis is PersonBeweis =>
  beweis.type === "zeuge" || beweis.type === "parteivernehmung";

// Grammatical case differs: "Gesetzliche Vertretung von Beklagtem" vs. "Beklagter"
const getPartyRoleLabel = (relationship: string, isRepresentative: boolean) => {
  if (relationship === "klagende") return "Kläger";
  return isRepresentative ? "Beklagtem" : "Beklagter";
};

const getBeweisPersonen = (
  beweis: PersonBeweis,
  userData: GeldEinklagenAnwaltschaftUserData,
): Array<
  | { name: string; address: string }
  | { partyLabel: string; representative?: string }
> => {
  switch (beweis.type) {
    case "zeuge":
      return [
        {
          name: getFullPlaintiffName(
            beweis.anrede,
            beweis.titel,
            beweis.vorname,
            beweis.nachname,
          ),
          address: [
            [beweis.strasse, beweis.hausnummer].filter(Boolean).join(" "),
            [beweis.plz, beweis.ort].filter(Boolean).join(" "),
            beweis.land,
          ]
            .filter(Boolean)
            .join(", "),
        },
      ];
    case "parteivernehmung":
      return [
        ...getSelectableKlageParties(
          getOrderedKlageParties(userData, "klagende"),
          "klagende",
          true,
        ),
        ...getSelectableKlageParties(
          getOrderedKlageParties(userData, "beklagte"),
          "beklagte",
          true,
        ),
      ]
        .filter(({ id }) => beweis.personen[id] === "on")
        .map(({ index, party, relationship, representative }) => ({
          partyLabel: [
            `${getPartyRoleLabel(relationship, Boolean(representative))} zu ${index + 1})`,
            !representative && getKlagePartyCheckboxLabel(party),
          ]
            .filter(Boolean)
            .join(" "),
          representative: representative
            ? [
                getGesetzlicheVertretungArtLabel(representative.art),
                getFullPlaintiffName(
                  representative.anrede,
                  representative.titel,
                  representative.vorname,
                  representative.nachname,
                ),
              ]
                .filter(Boolean)
                .join(", ")
            : undefined,
        }));
  }
};

const getAntragHeading = (antrag: OrderedAbsatz["antrag"]) => {
  if (antrag.antragNumber !== undefined) {
    const suffix = antrag.nebenantragLabel
      ? ` – ${antrag.nebenantragLabel}`
      : "";
    return `zu Antrag ${antrag.antragNumber})${suffix}`;
  }
  if (antrag.kind !== "prozessantrag") return antrag.title;
  if (antrag.antragId === "bedenkenVideoverhandlung") {
    return "zu prozessualer Ausführung – Bedenken gegen Videoverhandlung";
  }
  if (antrag.antragId === "videoverhandlung") {
    return "zu Prozessantrag – Videoverhandlung";
  }
  return `zu ${antrag.title}`;
};

const addBullet = (doc: typeof PDFDocument) =>
  doc
    .text("• ", BULLET_X, undefined, { continued: true })
    .font(FONTS_BUNDESSANS_BOLD);

const addBeweisPerson = (doc: typeof PDFDocument, person: BeweisPerson) => {
  doc.font(FONTS_BUNDESSANS_REGULAR);
  if ("partyLabel" in person) {
    if (person.representative === undefined) {
      addBullet(doc).text(person.partyLabel);
      return;
    }
    doc
      .text(`• Gesetzliche Vertretung von ${person.partyLabel}`, BULLET_X)
      .font(FONTS_BUNDESSANS_BOLD)
      .text(person.representative, EVIDENCE_X + 16);
    return;
  }
  if (!person.name) {
    doc.text(`• ${person.address}`, BULLET_X);
    return;
  }
  if (!person.address) {
    addBullet(doc).text(person.name);
    return;
  }
  addBullet(doc)
    .text(person.name, { continued: true })
    .font(FONTS_BUNDESSANS_REGULAR)
    .text(`, ${person.address}`);
};

/**
 * All persons of the same Beweis type are listed together under the first Beweis of that type.
 */
const addPersonBeweise = (
  doc: typeof PDFDocument,
  section: PDFKit.PDFStructureElement,
  type: PersonBeweis["type"],
  beweise: OrderedAbsatz["beweise"],
  userData: GeldEinklagenAnwaltschaftUserData,
) => {
  const personen = beweise.flatMap(({ beweis }) =>
    isPersonBeweis(beweis) && beweis.type === type
      ? getBeweisPersonen(beweis, userData)
      : [],
  );
  section.add(
    doc.struct("P", {}, () => {
      doc
        .fontSize(10)
        .font(FONTS_BUNDESSANS_BOLD)
        .text(PERSON_BEWEIS_TITLES[type], EVIDENCE_X);
      for (const person of personen) {
        addBeweisPerson(doc, person);
      }
      doc.moveDown(0.5);
    }),
  );
};

const addDocumentBeweis = (
  doc: typeof PDFDocument,
  section: PDFKit.PDFStructureElement,
  beschreibung: string,
  documentNumber: number | undefined,
) => {
  if (documentNumber === undefined) {
    throw new Error("Missing document number for document evidence");
  }
  section.add(
    doc.struct("P", {}, () => {
      doc
        .fontSize(10)
        .font(FONTS_BUNDESSANS_BOLD)
        .text(`Beweis K${documentNumber}: `, EVIDENCE_X, undefined, {
          continued: true,
        })
        .font(FONTS_BUNDESSANS_REGULAR)
        .text(beschreibung);
      doc.moveDown(0.5);
    }),
  );
};

const addBeweise = (
  doc: typeof PDFDocument,
  section: PDFKit.PDFStructureElement,
  beweise: OrderedAbsatz["beweise"],
  userData: GeldEinklagenAnwaltschaftUserData,
) => {
  const printedPersonTypes = new Set<PersonBeweis["type"]>();
  for (const { beweis, documentNumber } of beweise) {
    if (!isPersonBeweis(beweis)) {
      addDocumentBeweis(doc, section, beweis.beschreibung, documentNumber);
    } else if (!printedPersonTypes.has(beweis.type)) {
      printedPersonTypes.add(beweis.type);
      addPersonBeweise(doc, section, beweis.type, beweise, userData);
    }
  }
};

export const createBegruendung = (
  doc: typeof PDFDocument,
  documentStruct: PDFKit.PDFStructureElement,
  userData: GeldEinklagenAnwaltschaftUserData,
) => {
  const absaetze = getOrderedAbsaetze(userData);

  const section = doc.struct("Sect");
  documentStruct.add(section);
  section.add(
    doc.struct("H2", {}, () => {
      doc
        .fontSize(18)
        .font(FONTS_BUNDESSANS_BOLD)
        .text("Begründung", PDF_MARGIN_HORIZONTAL);
      doc.moveDown();
    }),
  );

  section.add(
    doc.struct("H3", {}, () => {
      doc
        .fontSize(14)
        .font(FONTS_BUNDESSANS_BOLD)
        .text("I. Sachverhalt", PDF_MARGIN_HORIZONTAL);
      doc.moveDown(0.5);
    }),
  );

  if (!absaetze.some(({ absatz }) => absatz.formulierung.trim())) {
    addMissingData(doc, section, "Sachverhalt");
    doc.moveDown();
  }

  let previousAntragKey: string | undefined;
  for (const { antrag, absatz, beweise } of absaetze) {
    const antragKey = antrag.key;
    if (antragKey !== previousAntragKey) {
      section.add(
        doc.struct("H3", {}, () => {
          doc
            .fontSize(10)
            .font(FONTS_BUNDESSANS_BOLD)
            .text(getAntragHeading(antrag), PDF_MARGIN_HORIZONTAL);
          doc.moveDown(0.5);
        }),
      );
      previousAntragKey = antragKey;
    }
    section.add(
      doc.struct("P", {}, () => {
        doc
          .fontSize(10)
          .font(FONTS_BUNDESSANS_REGULAR)
          .text(absatz.formulierung, PDF_MARGIN_HORIZONTAL);
        doc.moveDown(0.5);
      }),
    );
    addBeweise(doc, section, beweise, userData);
    doc.moveDown(0.5);
  }
  doc.moveDown(2);
};
