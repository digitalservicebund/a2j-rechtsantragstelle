import {
  type KlageParteien,
  type KlageParteiVerhaeltnis,
  type GesetzlicherVertreter,
} from "~/domains/geldEinklagen/anwaltschaft/shared/klageParties/klagePartySchemas";
import { type KlagePartyWithArrayIndex } from "~/domains/geldEinklagen/anwaltschaft/shared/klageParties/klagePartyOrdering";
import { getFullPlaintiffName } from "~/domains/shared/services/pdf/getFullPlaintiffName";

type CheckboxRepresentative = Partial<GesetzlicherVertreter> & {
  /**
   * Used to delineate between the default organizational representative, and additional ones entered
   */
  source?: "organisation-default" | "additional";
};

type SelectableParty = {
  id: string;
  index: number;
  party: KlageParteien[number];
  relationship: KlageParteiVerhaeltnis;
  representative?: CheckboxRepresentative;
};

export type GetCheckboxLabel = (
  index: number,
  party: KlageParteien[number],
  relationship: KlageParteiVerhaeltnis,
  representative?: CheckboxRepresentative,
) => React.ReactNode;

export const getKlagePartyCheckboxLabel = (party: KlageParteien[number]) => {
  if (party.type === "natuerliche-person") {
    return getFullPlaintiffName(
      party.anrede,
      party.titel,
      party.vorname,
      party.nachname,
    );
  }
  return party.orgName;
};

type RepresentativeOption = {
  id: string;
  representative: CheckboxRepresentative;
};

const getOrganisationDefaultRepresentative = (
  party: KlageParteien[number],
): RepresentativeOption[] =>
  party.type === "organisation" && party.orgVertretungId
    ? [
        {
          id: party.orgVertretungId,
          representative: {
            anrede: party.orgVertretungAnrede,
            titel: party.orgVertretungTitel,
            vorname: party.orgVertretungVorname,
            nachname: party.orgVertretungNachname,
            art: party.orgVertretungArt,
            source: "organisation-default",
          },
        },
      ]
    : [];

const getAdditionalRepresentatives = (
  party: KlageParteien[number],
): RepresentativeOption[] => {
  const source: CheckboxRepresentative["source"] =
    party.type === "organisation" ? "additional" : undefined;
  return (party["gesetzliche-vertretung"] ?? []).flatMap((representative) =>
    representative.id
      ? [
          {
            id: representative.id,
            representative: { ...representative, source },
          },
        ]
      : [],
  );
};

const getSelectableOptions = (
  partyId: string,
  party: KlageParteien[number],
  index: number,
  relationship: KlageParteiVerhaeltnis,
  includeGesetzlicheVertretung: boolean,
): SelectableParty[] => {
  const partyOption = { id: partyId, index, party, relationship };
  if (!includeGesetzlicheVertretung) return [partyOption];

  const representativeOptions = [
    ...getOrganisationDefaultRepresentative(party),
    ...getAdditionalRepresentatives(party),
  ].map(({ id, representative }) => ({
    id,
    index,
    party,
    relationship,
    representative,
  }));

  return party.type === "organisation"
    ? representativeOptions
    : [partyOption, ...representativeOptions];
};

export const getSelectableKlageParties = (
  parties: KlagePartyWithArrayIndex[],
  relationship: KlageParteiVerhaeltnis,
  includeGesetzlicheVertretung: boolean,
) =>
  [...parties]
    .sort((a, b) => a.displayIndex - b.displayIndex)
    .flatMap(({ partei: party, displayIndex: index }) =>
      party.id
        ? getSelectableOptions(
            party.id,
            party,
            index,
            relationship,
            includeGesetzlicheVertretung,
          )
        : [],
    );
