import { createElement, Fragment, type ReactNode } from "react";
import type { GeldEinklagenAnwaltschaftUserData } from "../userData";
import type {
  Nebenantrag,
  SchmerzengeldNebenantrag,
} from "./hauptUndNebenantraegeSchemas";
import { getOrderedKlageParties } from "../shared/klageParties/klagePartyOrdering";
import type { KlageParteiVerhaeltnis } from "../shared/klageParties/klagePartySchemas";
import { getInterestText, formatSplitDate } from "./utils";
import { translations } from "~/services/translations/translations";

type ZahlungsNebenantrag = Extract<Nebenantrag, { type: "nebenantrag" }>;
type Antrag =
  | NonNullable<GeldEinklagenAnwaltschaftUserData["hauptantrag"]>[number]
  | NonNullable<
      GeldEinklagenAnwaltschaftUserData["schmerzengeldantrag"]
    >[number];

const getPartySeparator = (index: number, count: number): string => {
  if (index === 0) return "";
  return index === count - 1 ? " und zu " : ", zu ";
};

const formatPartyNumbers = (numbers: number[]): string =>
  numbers
    .map(
      (number, index) =>
        `${getPartySeparator(index, numbers.length)}${number})`,
    )
    .join("");

const formatNumbers = (numbers: number[]) =>
  numbers.length > 0 ? `zu ${formatPartyNumbers(numbers)}` : "";

export const getBeklagteText = (count: number): string =>
  count === 1 ? "Der Beklagte" : "Die Beklagten";

export const getKlagendeText = (count: number): string =>
  count === 1 ? "den Kläger" : "die Kläger";

export const getBefindenText = (count: number): string =>
  count === 1 ? "befindet" : "befinden";

export const getVerb = (count: number): string =>
  count === 1 ? "wird" : "werden";

const lowercaseFirstLetter = (text: string) =>
  text.replace(/^./, (letter) => letter.toLowerCase());

const toRate = (rate: number | "" | undefined) =>
  rate === "" ? undefined : rate;

const strong = (...children: ReactNode[]) =>
  createElement("strong", null, ...children);

const getInterestElement = (interestText: string, prefix: string) =>
  interestText
    ? createElement(
        Fragment,
        null,
        prefix,
        strong(interestText.trim().replace(/^nebst\s+/i, "")),
      )
    : "";

const getSelectedPartyNumbers = (
  userData: GeldEinklagenAnwaltschaftUserData,
  relationship: KlageParteiVerhaeltnis,
  selection: Record<string, string> | undefined,
): number[] =>
  getOrderedKlageParties(userData, relationship).flatMap(
    ({ partei, displayIndex }) =>
      partei.id && selection?.[partei.id] === "on" ? [displayIndex + 1] : [],
  );

const getPartyNumbers = (
  userData: GeldEinklagenAnwaltschaftUserData,
  antrag: Antrag | undefined,
) => ({
  beklagteNumbers: getSelectedPartyNumbers(
    userData,
    "beklagte",
    antrag?.beklagte,
  ),
  klagendeNumbers: getSelectedPartyNumbers(
    userData,
    "klagende",
    antrag?.klagende,
  ),
});

export const nebenantragArtLabels: Record<
  ZahlungsNebenantrag["nebenantragArt"],
  string
> = {
  vorgerichtlicheAnwaltskosten: "vorgerichtliche Anwaltskosten",
  mahnkosten: "Mahnkosten",
  inkassokosten: "Inkassokosten",
  adressermittlungskosten: "Adressermittlungkosten",
  ruecklastschriftgebühren: "Rücklastschriftgebühren",
  pauschale: "Pauschale (§ 288 Absatz 5 Satz 1 BGB)",
};

const normalizeNebenantrag = (
  item: ZahlungsNebenantrag | SchmerzengeldNebenantrag,
): Omit<ZahlungsNebenantrag, "type" | "id"> =>
  "schmerzengeldNebenantragArt" in item
    ? {
        nebenantragArt: item.schmerzengeldNebenantragArt,
        nebenantragBetrag: item.schmerzengeldNebenantragBetrag,
        nebenantragZinssatzInProzent:
          item.schmerzengeldNebenantragZinssatzInProzent,
        nebenantragZinsmethode: item.schmerzengeldNebenantragZinsmethode,
        nebenantragZinsbeginn: item.schmerzengeldNebenantragZinsbeginn,
        nebenantragZinsende: item.schmerzengeldNebenantragZinsende,
      }
    : item;

const getNebenantragElement = ({
  item,
  klagendeNumbers,
  beklagteNumbers,
}: {
  item: ZahlungsNebenantrag | SchmerzengeldNebenantrag;
  klagendeNumbers: number[];
  beklagteNumbers: number[];
}) => {
  const nebenantrag = normalizeNebenantrag(item);
  const interestText = getInterestText({
    rate: toRate(nebenantrag.nebenantragZinssatzInProzent),
    method: nebenantrag.nebenantragZinsmethode,
    start: nebenantrag.nebenantragZinsbeginn,
    end: nebenantrag.nebenantragZinsende,
  });

  return createElement(
    Fragment,
    null,
    createElement(
      "a",
      null,
      getBeklagteText(beklagteNumbers.length),
      " zu ",
      formatPartyNumbers(beklagteNumbers),
    ),
    " ",
    getVerb(beklagteNumbers.length),
    " ",
    beklagteNumbers.length > 1 ? "als Gesamtschuldner " : "",
    "verurteilt,",
    createElement(
      "a",
      null,
      " an ",
      getKlagendeText(klagendeNumbers.length),
      " zu ",
      formatPartyNumbers(klagendeNumbers),
    ),
    " ",
    klagendeNumbers.length > 1 ? "als Gesamtgläubiger " : "",
    nebenantrag.nebenantragArt === "pauschale" ? "eine " : "",
    strong(nebenantragArtLabels[nebenantrag.nebenantragArt]),
    " in Höhe von ",
    strong(`${nebenantrag.nebenantragBetrag} ${translations.currency.euro.de}`),
    getInterestElement(interestText, " nebst "),
    " zu zahlen.",
  );
};

const getAnnahmeverzugElement = ({
  item,
  beklagteNumbers,
  parentIndex,
}: {
  item: Extract<Nebenantrag, { type: "annahmeverzug" }>;
  beklagteNumbers: number[];
  parentIndex: number;
}) => {
  const date = formatSplitDate(item.annahmeverzugDatum);

  return createElement(
    Fragment,
    null,
    "Es wird festgestellt, dass sich ",
    lowercaseFirstLetter(getBeklagteText(beklagteNumbers.length)),
    " zu ",
    formatPartyNumbers(beklagteNumbers),
    " mit der Annahme der im Antrag zu ",
    `${parentIndex + 1})`,
    " genannten Gegenleistung",
    date ? strong(` seit dem ${date}`) : "",
    " in ",
    strong("Annahmeverzug"),
    " ",
    getBefindenText(beklagteNumbers.length),
    ".",
  );
};

export const getNebenantragItemText = ({
  item,
  userData,
  hauptantragIndex,
  schmerzengeldantragIndex,
}: {
  userData: GeldEinklagenAnwaltschaftUserData;
} & (
  | {
      item: Nebenantrag;
      hauptantragIndex: number;
      schmerzengeldantragIndex?: never;
    }
  | {
      item: SchmerzengeldNebenantrag;
      hauptantragIndex?: never;
      schmerzengeldantragIndex: number;
    }
)): ReactNode => {
  const antrag =
    hauptantragIndex === undefined
      ? userData.schmerzengeldantrag?.[schmerzengeldantragIndex]
      : userData.hauptantrag?.[hauptantragIndex];
  const { beklagteNumbers, klagendeNumbers } = getPartyNumbers(
    userData,
    antrag,
  );

  if (!("type" in item) || item.type === "nebenantrag") {
    return getNebenantragElement({ item, klagendeNumbers, beklagteNumbers });
  }

  return getAnnahmeverzugElement({
    item,
    beklagteNumbers,
    parentIndex: hauptantragIndex ?? schmerzengeldantragIndex,
  });
};

export const getBezifferterAntragText = ({
  userData,
  hauptantragIndex,
}: {
  userData: GeldEinklagenAnwaltschaftUserData;
  hauptantragIndex: number;
}): ReactNode => {
  const hauptantrag = userData.hauptantrag?.[hauptantragIndex];

  return getAntragText({
    antrag: hauptantrag,
    userData,
    amountText: strong(
      `${hauptantrag?.betragForderung} ${translations.currency.euro.de}`,
    ),
  });
};

export const getUnbezifferterSchmerzensgeldantragText = ({
  userData,
  schmerzengeldantragIndex,
}: {
  userData: GeldEinklagenAnwaltschaftUserData;
  schmerzengeldantragIndex: number;
}): ReactNode => {
  const antrag = userData.schmerzengeldantrag?.[schmerzengeldantragIndex];

  return getAntragText({
    antrag,
    userData,
    isSchmerzensgeldantrag: true,
    amountText: createElement(
      Fragment,
      null,
      "ein in das Ermessen des Gerichts gestelltes ",
      strong("Schmerzensgeld"),
      " zu zahlen, welches einen Betrag von ",
      strong(antrag?.mindestBetrag),
      " ",
      strong(translations.currency.euro.de),
      " nicht unterschreiten sollte",
    ),
  });
};

const getGesamtglaeubigerElement = (klagendeCount: number) =>
  klagendeCount > 1
    ? createElement(Fragment, null, "als ", strong("Gesamtgläubiger"), " ")
    : "";

const getZugUndZugElement = (antrag: Antrag) => {
  if (!("zugUndZug" in antrag) || antrag.zugUndZug !== "on") return "";

  const gegenleistung = antrag.beschreibungDerGegenleistung;

  return createElement(
    Fragment,
    null,
    strong(" Zug-um-Zug"),
    gegenleistung?.trim()
      ? createElement(Fragment, null, " gegen ", strong(gegenleistung))
      : "",
  );
};

const getAntragWording = (isSchmerzensgeldantrag: boolean) =>
  isSchmerzensgeldantrag
    ? { amountPrefix: "", interestPrefix: ", nebst ", suffix: "." }
    : { amountPrefix: " ", interestPrefix: " nebst ", suffix: " zu zahlen." };

const getAntragText = ({
  antrag,
  userData,
  amountText,
  isSchmerzensgeldantrag = false,
}: {
  antrag: Antrag | undefined;
  userData: GeldEinklagenAnwaltschaftUserData;
  amountText: ReactNode;
  isSchmerzensgeldantrag?: boolean;
}): ReactNode => {
  if (!antrag) return "";

  const { beklagteNumbers, klagendeNumbers } = getPartyNumbers(
    userData,
    antrag,
  );
  const wording = getAntragWording(isSchmerzensgeldantrag);
  const interestText = getInterestText({
    rate: toRate(antrag.zinssatzInProzent),
    method: antrag.zinsmethode,
    start: antrag.zinsbeginn,
    end: antrag.zinsende,
    sinceRechtshaengigkeit: isSchmerzensgeldantrag,
  });

  return createElement(
    Fragment,
    null,
    strong(
      getBeklagteText(beklagteNumbers.length),
      " ",
      formatNumbers(beklagteNumbers),
    ),
    " ",
    getVerb(beklagteNumbers.length),
    " ",
    beklagteNumbers.length > 1 ? strong("als Gesamtschuldner ") : "",
    "verurteilt, an ",
    strong(
      getKlagendeText(klagendeNumbers.length),
      " ",
      formatNumbers(klagendeNumbers),
    ),
    " ",
    getGesamtglaeubigerElement(klagendeNumbers.length),
    wording.amountPrefix,
    amountText,
    getInterestElement(interestText, wording.interestPrefix),
    getZugUndZugElement(antrag),
    wording.suffix,
  );
};
