import { familyRelationshipMap } from "~/domains/shared/services/pdf/unterhaltHelpers";
import type { PkhPdfFillFunction } from "../types";
import { removeDecimalsFromCurrencyString } from "~/util/strings";
import { type AttachmentEntries } from "~/services/pdf/attachment";
import { nettoString } from "~/domains/prozesskostenhilfe/services/pdf/pdfForm/E_bruttoEinnahmen/bruttoEinnahmen_eigenes";
import { translations } from "~/services/translations/translations";
import { applyStringReplacement } from "~/util/applyStringReplacement";

export const unterhaltsAnspruchSonstigesAttachmentTitle =
  "Anmerkung zu Unterhaltsanspruch und -zahlungen";

export const fillUnterhaltsanspruch: PkhPdfFillFunction = ({
  userData,
  pdfValues,
}) => {
  const unterhaltspflichtigePerson = userData.unterhaltspflichtigePerson;
  const attachment: AttachmentEntries = [];
  switch (userData.unterhaltsanspruch) {
    case "unterhalt":
      pdfValues.e14.value = true;
      pdfValues.monatlicheBruttoeinnahmendurchUnterhaltinEuro.value = `${removeDecimalsFromCurrencyString(userData.unterhaltsSumme)} ${nettoString}`;
      if (
        unterhaltspflichtigePerson?.vorname &&
        unterhaltspflichtigePerson.nachname &&
        unterhaltspflichtigePerson.beziehung
      ) {
        pdfValues.c2.value = true;
        pdfValues.namedesUnterhaltspflichtigen.value = `${unterhaltspflichtigePerson.vorname} ${unterhaltspflichtigePerson.nachname}, ${familyRelationshipMap[unterhaltspflichtigePerson.beziehung]}`;
      } else {
        pdfValues.c1.value = true;
      }
      break;
    case "anspruchNoUnterhalt": {
      pdfValues.c2.value = true;
      pdfValues.e14.value = true;
      pdfValues.monatlicheBruttoeinnahmendurchUnterhaltinEuro.value =
        "s. Anhang";
      pdfValues.namedesUnterhaltspflichtigen.value = "s. Anhang";
      const anhangText =
        userData.couldLiveFromUnterhalt === "no" ||
        !userData.personWhoCouldPayUnterhaltBeziehung
          ? translations.prozesskostenhilfe.unterhaltAnspruchPersonNotEntered.de
          : applyStringReplacement(
              translations.prozesskostenhilfe.unterhaltAnspruchNoPayment.de,
              {
                beziehung:
                  familyRelationshipMap[
                    userData.personWhoCouldPayUnterhaltBeziehung
                  ],
                begruendung: userData.whyNoUnterhalt,
              },
            );
      attachment.push({
        title: unterhaltsAnspruchSonstigesAttachmentTitle,
        text: anhangText,
        level: "h2",
      });
      break;
    }
    case "sonstiges":
      pdfValues.monatlicheBruttoeinnahmendurchUnterhaltinEuro.value =
        "s. Anhang";
      pdfValues.namedesUnterhaltspflichtigen.value = "s. Anhang";
      attachment.push({
        title: unterhaltsAnspruchSonstigesAttachmentTitle,
        text: userData.unterhaltsbeschreibung,
        level: "h2",
      });
      break;
    default:
      pdfValues.c1.value = true;
      pdfValues.e13.value = true;
  }

  return { pdfValues, attachment };
};
