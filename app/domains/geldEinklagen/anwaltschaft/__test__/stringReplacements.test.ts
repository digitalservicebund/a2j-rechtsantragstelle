import { type GeldEinklagenAnwaltschaftUserData } from "../userData";
import {
  getAntraegeStrings,
  getKlageParteienStrings,
} from "../stringReplacements";
import type { KlageParteien } from "../shared/klageParties/klagePartySchemas";

const partyAddress = {
  strasse: "Musterstrasse",
  hausnummer: "1",
  plz: "10115",
  ort: "Berlin",
  land: "Deutschland",
};
const parties: KlageParteien = [
  {
    ...partyAddress,
    type: "organisation",
    orgName: "Example GmbH",
    orgVertretungArt: "geschaeftsfuehrer-geschaeftsfuehrerin",
    orgVertretungAnrede: "none",
    orgVertretungVorname: "Max",
    orgVertretungNachname: "Muster",
  },
  {
    ...partyAddress,
    type: "natuerliche-person",
    anrede: "none",
    vorname: "Max",
    nachname: "Muster",
  },
];

describe.each([
  ["klagende", "klagenden", "klagendeTitle", "Kläger"],
  ["beklagte", "beklagten", "beklagteTitle", "Beklagter"],
] as const)(
  "getKlageParteienStrings for %s",
  (relationship, arrayName, key, label) => {
    const partyUserData = { [arrayName]: parties };
    const baseStepId = `/${relationship}-partei/${arrayName}/#`;

    it.each([
      ["organisation-daten", [0], 2],
      ["natuerliche-person-daten", [1], 1],
      ["gesetzliche-vertretung/#/daten", [1, 3], 1],
      ["gesetzliche-vertretung/#/daten-organisation", [0, 0], 2],
      ["natuerliche-person-daten", [2], 2],
      ["organisation-daten", [2], 3],
    ])("numbers %s with indexes %j as %i", (page, indexes, number) => {
      expect(
        getKlageParteienStrings(
          partyUserData,
          `${baseStepId}/${page}`,
          indexes,
        ),
      ).toEqual({ [key]: `${label} zu ${number})` });
    });

    it.each(["natuerliche-person-daten", "organisation-daten"])(
      "numbers the first unsaved party on %s",
      (page) => {
        expect(
          getKlageParteienStrings({}, `${baseStepId}/${page}`, [0]),
        ).toEqual({ [key]: `${label} zu 1)` });
      },
    );

    it("does not set a title without an array index", () => {
      expect(getKlageParteienStrings(partyUserData, baseStepId)).toEqual({});
    });

    it("does not set a title on unrelated array pages", () => {
      expect(
        getKlageParteienStrings(
          partyUserData,
          `/${relationship}-partei/prozessbevollmaechtigte/#/einzelkanzlei-daten`,
          [0],
        ),
      ).toEqual({});
    });
  },
);

const userData = {
  hauptantrag: [
    { id: "z1", internesSchlagwortForderung: "Miete" },
    { id: "z2", nebenantraege: [{ id: "n1" }] },
  ],
  schmerzengeldantrag: [{ id: "s1", internesSchlagwortForderung: "Unfall" }],
  vortraege: [{ antragId: "s1" }],
  sonstigeAntraege: [{ id: "o1" }],
} as unknown as GeldEinklagenAnwaltschaftUserData;

const zahlung =
  "/haupt-und-nebenantraege/bezifferte-zahlungs-und-nebenantraege";
const schmerzensgeld =
  "/haupt-und-nebenantraege/unbezifferte-schmerzensgeld-und-nebenantraege";

describe("getAntraegeStrings", () => {
  it.each([
    [`${zahlung}/hauptantrag/#/daten`, [0], "Bezifferter Zahlungsantrag 1"],
    [
      `${zahlung}/#/nebenantraege/#/daten`,
      [1, 0],
      "Bezifferter Zahlungsantrag 2",
    ],
    [
      `${zahlung}/#/annahmeverzug/#/daten`,
      [1, 1],
      "Bezifferter Zahlungsantrag 2",
    ],
    [
      `${schmerzensgeld}/schmerzensgeldantraege/#/daten`,
      [0],
      "Unbezifferter Schmerzensgeldantrag 3",
    ],
    // A new Schmerzensgeldantrag that isn't saved yet
    [
      `${schmerzensgeld}/schmerzensgeldantraege/#/daten`,
      [1],
      "Unbezifferter Schmerzensgeldantrag 4",
    ],
    [
      `${schmerzensgeld}/#/nebenantraege/#/daten`,
      [0, 0],
      "Unbezifferter Schmerzensgeldantrag 3",
    ],
    [
      "/tatsachenvortrag-beweise/vortraege/#/absaetze",
      [0],
      "Unbezifferter Schmerzensgeldantrag 3",
    ],
  ])("titles %s with %j as %s", (stepId, arrayIndexes, antragTitle) => {
    expect(getAntraegeStrings(userData, stepId, arrayIndexes)).toMatchObject({
      antragTitle,
    });
  });

  it("Correctly titles a sonstiger Antrag", () => {
    expect(
      getAntraegeStrings(userData, "/sonstige-antraege/antrag/#/daten", [0]),
    ).toMatchObject({
      sonstigerAntragTitle: "Sonstiger Antrag oder prozessuale Ausführung 4",
    });
  });

  it("does not set an antragTitle on unrelated array pages", () => {
    expect(
      getAntraegeStrings(userData, "/klagende-partei/klagenden/#/daten", [0]),
    ).toEqual({ keineAntraege: false });
  });
});
