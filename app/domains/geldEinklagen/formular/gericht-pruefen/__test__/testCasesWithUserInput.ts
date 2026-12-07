import { type FlowTestCases } from "~/domains/__test__/TestCases";
import { type GeldEinklagenFormularUserData } from "../../userData";

export const testCasesWithUserInputIntroForderung: FlowTestCases<GeldEinklagenFormularUserData> =
  {
    etwasAnderes: [
      {
        stepId: "/gericht-pruefen/intro/voraussetzungen",
      },
      {
        stepId: "/gericht-pruefen/intro/start",
      },
      {
        stepId: "/gericht-pruefen/forderung/was",
        userInput: { forderung: "etwasAnderes" },
      },
      {
        stepId: "/gericht-pruefen/forderung/ergebnis/forderung-etwas-anderes",
      },
    ],
    maximal10000: [
      {
        stepId: "/gericht-pruefen/intro/voraussetzungen",
      },
      {
        stepId: "/gericht-pruefen/intro/start",
      },
      {
        stepId: "/gericht-pruefen/forderung/was",
        userInput: { forderung: "maximal10000" },
      },
      {
        stepId: "/gericht-pruefen/sachgebiet/info",
      },
    ],
  };
