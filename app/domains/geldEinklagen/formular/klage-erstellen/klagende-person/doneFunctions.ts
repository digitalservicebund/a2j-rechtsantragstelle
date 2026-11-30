import { type GenericGuard } from "~/domains/guards.server";
import { objectKeysNonEmpty } from "~/util/objectKeysNonEmpty";
import { type GeldEinklagenFormularUserData } from "../../userData";

type GeldEinklagenDaten = GenericGuard<GeldEinklagenFormularUserData>;

export const hasFilledKlagendePerson: GeldEinklagenDaten = ({ context }) => {
  return objectKeysNonEmpty(context, [
    "klagendePersonVorname",
    "klagendePersonNachname",
    "klagendePersonStrasse",
    "klagendePersonHausnummer",
    "klagendePersonPlz",
    "klagendePersonOrt",
  ]);
};
