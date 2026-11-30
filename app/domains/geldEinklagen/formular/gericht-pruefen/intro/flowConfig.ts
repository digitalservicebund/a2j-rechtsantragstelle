import { type TransitionConfigMap } from "~/services/flow/flowEngine/types";
import { type GeldEinklagenGerichtPruefenPages } from "../pages";

export const gerichtPruefenIntroFlowConfig = {
  introVoraussetzungen: "introStart",
  introStart: "forderungWas",
} satisfies Partial<TransitionConfigMap<GeldEinklagenGerichtPruefenPages>>;
