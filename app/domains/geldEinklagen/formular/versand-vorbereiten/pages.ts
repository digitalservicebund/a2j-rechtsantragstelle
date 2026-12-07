import type { PagesConfig } from "~/services/flow/flowEngine/types";

export const geldEinklagenVersandVorbereitenPages = {
  versandVorbereitenKlageHerunterladenStart: {
    stepId: "/versand-vorbereiten/klage-herunterladen/start",
  },
  versandVorbereitenKlageVersendenAnleitung: {
    stepId: "/versand-vorbereiten/klage-versenden/anleitung",
  },
} as const satisfies PagesConfig;
