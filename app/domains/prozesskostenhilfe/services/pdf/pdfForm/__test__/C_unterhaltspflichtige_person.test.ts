import {
  getProzesskostenhilfeParameters,
  type ProzesskostenhilfePDF,
} from "data/pdf/prozesskostenhilfe/prozesskostenhilfe.generated";
import type { ProzesskostenhilfeFormularUserData } from "~/domains/prozesskostenhilfe/formular/userData";
import {
  fillUnterhaltsanspruch,
  unterhaltsAnspruchSonstigesAttachmentTitle,
} from "../C_unterhaltspflichtige_person";
import { translations } from "~/services/translations/translations";

let pdfParams: ProzesskostenhilfePDF;
const userData: ProzesskostenhilfeFormularUserData = {
  vorname: "Angelika",
  nachname: "M",
  unterhaltsanspruch: "unterhalt",
};

describe("C_unterhaltsanspruch", () => {
  beforeEach(() => {
    pdfParams = getProzesskostenhilfeParameters();
  });

  describe("fillUnterhaltsanspruch", () => {
    it("should fill the Name and Vorname and select correct checkbox", () => {
      const { pdfValues } = fillUnterhaltsanspruch({
        userData: {
          ...userData,
          unterhaltspflichtigePerson: {
            vorname: "unterhaltVor",
            nachname: "unterhaltNach",
            beziehung: "father",
          },
        },
        pdfValues: pdfParams,
      });

      expect(pdfValues.namedesUnterhaltspflichtigen.value).toBe(
        "unterhaltVor unterhaltNach, Vater",
      );
      expect(pdfValues.c2.value).toBeTruthy();
    });

    it('should attach to the Anhang if "sonstiges" Unterhaltsanspruch is indicated', () => {
      const { pdfValues, attachment } = fillUnterhaltsanspruch({
        userData: {
          unterhaltsanspruch: "sonstiges",
          unterhaltsbeschreibung: "Beschreibung",
        },
        pdfValues: pdfParams,
      });

      expect(pdfValues.e14.value).toBeUndefined();
      expect(pdfValues.c2.value).toBeUndefined();
      expect(
        pdfValues.monatlicheBruttoeinnahmendurchUnterhaltinEuro.value,
      ).toBe("s. Anhang");
      expect(pdfValues.namedesUnterhaltspflichtigen.value).toBe("s. Anhang");
      expect(
        attachment?.some(
          (a) => a.title === unterhaltsAnspruchSonstigesAttachmentTitle,
        ),
      ).toBe(true);
    });

    it("should select correct checkbox if none is present", () => {
      const { pdfValues } = fillUnterhaltsanspruch({
        userData,
        pdfValues: pdfParams,
      });

      expect(pdfValues.c1.value).toBeTruthy();
    });

    it("should select c1 and e13 if there is no Unterhaltsanspruch", () => {
      const { pdfValues, attachment } = fillUnterhaltsanspruch({
        userData: { unterhaltsanspruch: "keine" },
        pdfValues: pdfParams,
      });

      expect(pdfValues.c1.value).toBe(true);
      expect(pdfValues.e13.value).toBe(true);
      expect(pdfValues.e14.value).toBeUndefined();
      expect(attachment).toHaveLength(0);
    });

    describe("anspruchNoUnterhalt", () => {
      const anspruchNoUnterhaltData: ProzesskostenhilfeFormularUserData = {
        unterhaltsanspruch: "anspruchNoUnterhalt",
      };

      it("should check c2 and e14 and refer to the Anhang", () => {
        const { pdfValues } = fillUnterhaltsanspruch({
          userData: anspruchNoUnterhaltData,
          pdfValues: pdfParams,
        });

        expect(pdfValues.c2.value).toBe(true);
        expect(pdfValues.e14.value).toBe(true);
        expect(pdfValues.c1.value).toBeUndefined();
        expect(pdfValues.e13.value).toBeUndefined();
        expect(
          pdfValues.monatlicheBruttoeinnahmendurchUnterhaltinEuro.value,
        ).toBe("s. Anhang");
        expect(pdfValues.namedesUnterhaltspflichtigen.value).toBe(
          "s. Anhang",
        );
      });

      it("should explain the missing person in the Anhang if the user could not live from Unterhalt", () => {
        const { attachment } = fillUnterhaltsanspruch({
          userData: {
            ...anspruchNoUnterhaltData,
            couldLiveFromUnterhalt: "no",
            personWhoCouldPayUnterhaltBeziehung: "father",
            whyNoUnterhalt: "Begründung",
          },
          pdfValues: pdfParams,
        });

        expect(attachment).toEqual([
          {
            title: unterhaltsAnspruchSonstigesAttachmentTitle,
            text: translations.prozesskostenhilfe
              .unterhaltAnspruchPersonNotEntered.de,
            level: "h2",
          },
        ]);
      });

      it("should explain the missing person in the Anhang if no Beziehung was entered", () => {
        const { attachment } = fillUnterhaltsanspruch({
          userData: {
            ...anspruchNoUnterhaltData,
            couldLiveFromUnterhalt: "yes",
          },
          pdfValues: pdfParams,
        });

        expect(attachment?.[0].text).toBe(
          translations.prozesskostenhilfe.unterhaltAnspruchPersonNotEntered.de,
        );
      });

      it("should name the Beziehung and Begründung in the Anhang if the user could live from Unterhalt", () => {
        const { attachment } = fillUnterhaltsanspruch({
          userData: {
            ...anspruchNoUnterhaltData,
            couldLiveFromUnterhalt: "yes",
            personWhoCouldPayUnterhaltBeziehung: "father",
            whyNoUnterhalt: "Kein Kontakt & keine Adresse",
          },
          pdfValues: pdfParams,
        });

        expect(attachment).toEqual([
          {
            title: unterhaltsAnspruchSonstigesAttachmentTitle,
            text: "Vater ist unterhaltspflichtig, zahlt aber keinen Unterhalt. Begründung: Kein Kontakt & keine Adresse",
            level: "h2",
          },
        ]);
      });
    });
  });
});
