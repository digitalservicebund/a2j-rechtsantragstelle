import { fireEvent, render, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { z } from "zod";
import { getStrapiCheckboxComponent } from "tests/factories/cmsModels/strapiCheckboxComponent";
import { getStrapiDropdownComponent } from "tests/factories/cmsModels/strapiDropdownComponent";
import { getStrapiInputComponent } from "tests/factories/cmsModels/strapiInputComponent";
import { getStrapiSelectComponent } from "tests/factories/cmsModels/strapiSelectComponent";
import { getStrapiTextareaComponent } from "tests/factories/cmsModels/strapiTextareaComponent";
import { getStrapiTileGroupComponent } from "tests/factories/cmsModels/strapiTileGroupComponent";
import type { StrapiFormComponent } from "~/services/cms/models/formElements/StrapiFormComponent";
import { checkedRequired } from "~/services/validation/checkedCheckbox";
import { configureZod } from "~/services/validation/configureZod";
import { integerSchema } from "~/services/validation/integer";
import { getPageConfigOrArrayPageByPathname } from "~/domains/pageSchemas";
import { stringRequiredSchema } from "~/services/validation/stringRequired";
import { YesNoAnswer } from "~/services/validation/YesNoAnswer";
import type { UserData, SchemaObject } from "~/domains/userData";
import * as parsePathname from "~/domains/flowIds";
import ValidatedFlowForm from "~/components/formElements/ValidatedFormFlow";
import { createDateInputSchema } from "~/services/validation/dateObject";
import { createTimeSchema } from "~/services/validation/timeObject";
import { getStrapiAutoSuggestionInputComponent } from "tests/factories/cmsModels/strapiAutoSuggestionInputComponent";
import { autoSuggestStringRequiredSchema } from "~/services/validation/autoSuggest";
import * as useDataListOptions from "~/components/formElements/inputs/autoSuggest/hooks/useDataListOptions";
import { getDataListOptions } from "~/services/dataListOptions/getDataListOptions";
import { formatIban, ibanSchema } from "~/services/validation/iban";

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");

  return {
    ...actual,
    useLocation: () => ({
      pathname: "/",
    }),
    useRouteLoaderData: vi.fn(() => undefined),
    useLoaderData: () => ({
      userData: {},
      flowId: "flowId",
    }),
  };
});

vi.mock("~/services/params", () => ({
  splatFromParams: vi.fn(),
}));

vi.mock("~/domains/pageSchemas");
const dataListSpy = vi.spyOn(useDataListOptions, "default");

const mockGetPageConfigOrArrayPageByPathname = (
  pageSchema: SchemaObject | undefined,
) => {
  vi.mocked(getPageConfigOrArrayPageByPathname).mockReturnValue({
    pageSchema,
  } as ReturnType<typeof getPageConfigOrArrayPageByPathname>);
};

vi.spyOn(parsePathname, "parsePathname").mockResolvedValue({
  flowId: "/beratungshilfe/antrag",
  stepId: "/",
  arrayIndexes: [],
});

describe("ValidatedFlowForm", () => {
  beforeAll(() => {
    configureZod(); // Need to auto-configure enum errors
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.open = false;
    };
    dataListSpy.mockReturnValue(getDataListOptions("nationalities"));
  });

  it("should render", () => {
    mockGetPageConfigOrArrayPageByPathname(undefined);
    const { getByText } = renderValidatedFlowForm([]);
    expect(getByText("NEXT")).toBeInTheDocument();
  });

  describe("Input Component", () => {
    beforeAll(() => {
      mockGetPageConfigOrArrayPageByPathname({ inputName: integerSchema });
    });
    const { component, expectInputErrorToExist } = getStrapiInputComponent({
      code: "invalidInteger",
      text: "Please enter a valid integer.",
    });

    it("should display an error if the user enters an invalid integer", async () => {
      const { getByText, getByRole } = renderValidatedFlowForm([component]);

      const nextButton = getByText("NEXT");
      const inputComponent = getByRole("textbox");
      expect(nextButton).toBeInTheDocument();

      fireEvent.input(inputComponent, {
        target: { value: "1,230.12" },
      });
      fireEvent.blur(inputComponent);
      await expectInputErrorToExist();

      fireEvent.click(nextButton);
      await waitFor(async () => {
        expect(inputComponent).toHaveFocus();
        await expectInputErrorToExist();
      });
    });

    it("should not display an error for correct input", async () => {
      const { getByText, getByRole, queryByTestId } = renderValidatedFlowForm([
        component,
      ]);
      const inputComponent = getByRole("textbox");

      fireEvent.input(inputComponent, {
        target: { value: "123" },
      });
      fireEvent.click(getByText("NEXT"));
      await waitFor(() => {
        expect(inputComponent).not.toHaveClass("has-error");
        expect(queryByTestId("inputError")).not.toBeInTheDocument();
        expect(queryByTestId("icon-emergency-home")).not.toBeInTheDocument();
      });
    });

    it("should open a modal in case change the value but it clicks on the back button", async () => {
      const { getByText, getByRole } = renderValidatedFlowForm([component], {
        inputName: "10",
      });

      const inputComponent = getByRole("textbox");
      fireEvent.input(inputComponent, {
        target: { value: "12" },
      });
      fireEvent.blur(inputComponent);
      fireEvent.click(getByText("BACK"));

      await waitFor(() => {
        expect(getByRole("dialog")).toBeInTheDocument();
      });
    });
  });

  describe("Date Input Component", () => {
    beforeAll(() => {
      mockGetPageConfigOrArrayPageByPathname({
        inputName: createDateInputSchema(),
      });
    });
    const { component } = getStrapiInputComponent(
      {
        code: "invalid",
        text: "Ungültiger Monat",
      },
      "date",
    );

    it("should display an error if the user enters an invalid date", async () => {
      const { getByText, getAllByRole, getByTestId } = renderValidatedFlowForm([
        component,
      ]);

      const nextButton = getByText("NEXT");
      const dateDayInputComponent = getAllByRole("textbox")[0];
      const dateMonthInputComponent = getAllByRole("textbox")[1];
      const dateYearInputComponent = getAllByRole("textbox")[2];

      fireEvent.input(dateDayInputComponent, {
        target: { value: "13" },
      });
      fireEvent.input(dateMonthInputComponent, {
        target: { value: "20" },
      });
      fireEvent.input(dateYearInputComponent, {
        target: { value: "2024" },
      });
      fireEvent.blur(dateDayInputComponent);
      fireEvent.blur(dateMonthInputComponent);
      fireEvent.blur(dateYearInputComponent);

      expect(nextButton).toBeInTheDocument();

      await waitFor(() => {
        expect(getByText("Ungültiger Monat")).toBeInTheDocument();
        expect(dateMonthInputComponent).toHaveClass(
          "kern-form-input__input--error",
        );
        expect(getByTestId("inputError")).toBeInTheDocument();
        expect(getByTestId("icon-emergency-home")).toBeInTheDocument();
      });

      fireEvent.click(nextButton);

      await waitFor(() => {
        expect(getByText("Ungültiger Monat")).toBeInTheDocument();
        expect(dateMonthInputComponent).toHaveClass(
          "kern-form-input__input--error",
        );
        expect(getByTestId("inputError")).toBeInTheDocument();
        expect(getByTestId("icon-emergency-home")).toBeInTheDocument();
      });
    });

    it("should not display an error for correct input", async () => {
      const { getByText, getAllByRole, queryByTestId } =
        renderValidatedFlowForm([component]);
      const dateDayInputComponent = getAllByRole("textbox")[0];
      const dateMonthInputComponent = getAllByRole("textbox")[1];
      const dateYearInputComponent = getAllByRole("textbox")[2];

      fireEvent.input(dateDayInputComponent, {
        target: { value: "10" },
      });
      fireEvent.input(dateMonthInputComponent, {
        target: { value: "12" },
      });
      fireEvent.input(dateYearInputComponent, {
        target: { value: "2024" },
      });

      fireEvent.click(getByText("NEXT"));
      await waitFor(() => {
        expect(dateDayInputComponent).not.toHaveClass("has-error");
        expect(dateMonthInputComponent).not.toHaveClass("has-error");
        expect(dateYearInputComponent).not.toHaveClass("has-error");
        expect(queryByTestId("inputError")).not.toBeInTheDocument();
        expect(queryByTestId("icon-emergency-home")).not.toBeInTheDocument();
      });
    });

    it("should open a modal in case change the value but it clicks on the back button", async () => {
      const { getByText, getAllByRole, getByRole } = renderValidatedFlowForm(
        [component],
        { inputName: { day: "10", month: "11", year: "2024" } },
      );
      const dateDayInputComponent = getAllByRole("textbox")[0];
      const dateMonthInputComponent = getAllByRole("textbox")[1];
      const dateYearInputComponent = getAllByRole("textbox")[2];

      fireEvent.input(dateDayInputComponent, {
        target: { value: "10" },
      });
      fireEvent.input(dateMonthInputComponent, {
        target: { value: "12" },
      });
      fireEvent.input(dateYearInputComponent, {
        target: { value: "2024" },
      });

      fireEvent.click(getByText("BACK"));

      await waitFor(() => {
        expect(getByRole("dialog")).toBeInTheDocument();
      });
    });
  });

  describe("Time Input Component", () => {
    beforeAll(() => {
      mockGetPageConfigOrArrayPageByPathname({
        inputName: createTimeSchema(),
      });
    });
    const { component } = getStrapiInputComponent(
      {
        code: "invalid",
        text: "Ungültige Uhrzeit",
      },
      "time",
    );

    it("should display an error if the user enters an invalid time", async () => {
      const { getByText, getAllByRole, getByTestId } = renderValidatedFlowForm([
        component,
      ]);

      const nextButton = getByText("NEXT");
      const timeHourInputComponent = getAllByRole("textbox")[0];
      const timeMinuteInputComponent = getAllByRole("textbox")[1];

      fireEvent.input(timeHourInputComponent, {
        target: { value: "25" },
      });
      fireEvent.input(timeMinuteInputComponent, {
        target: { value: "10" },
      });
      fireEvent.blur(timeMinuteInputComponent);
      fireEvent.blur(timeHourInputComponent);

      expect(nextButton).toBeInTheDocument();

      await waitFor(() => {
        expect(getByText("Ungültige Uhrzeit")).toBeInTheDocument();
        expect(timeHourInputComponent).toHaveClass(
          "kern-form-input__input--error",
        );
        expect(getByTestId("inputError")).toBeInTheDocument();
        expect(getByTestId("icon-emergency-home")).toBeInTheDocument();
      });

      fireEvent.click(nextButton);

      await waitFor(() => {
        expect(getByText("Ungültige Uhrzeit")).toBeInTheDocument();
        expect(timeHourInputComponent).toHaveClass(
          "kern-form-input__input--error",
        );
        expect(getByTestId("inputError")).toBeInTheDocument();
        expect(getByTestId("icon-emergency-home")).toBeInTheDocument();
      });
    });

    it("should not display an error for correct input", async () => {
      const { getByText, getAllByRole, queryByTestId } =
        renderValidatedFlowForm([component]);

      const timeHourInputComponent = getAllByRole("textbox")[0];
      const timeMinuteInputComponent = getAllByRole("textbox")[1];

      fireEvent.input(timeHourInputComponent, {
        target: { value: "22" },
      });
      fireEvent.input(timeMinuteInputComponent, {
        target: { value: "10" },
      });
      fireEvent.blur(timeMinuteInputComponent);
      fireEvent.blur(timeHourInputComponent);

      fireEvent.click(getByText("NEXT"));
      await waitFor(() => {
        expect(timeMinuteInputComponent).not.toHaveClass("has-error");
        expect(timeHourInputComponent).not.toHaveClass("has-error");
        expect(queryByTestId("inputError")).not.toBeInTheDocument();
        expect(queryByTestId("icon-emergency-home")).not.toBeInTheDocument();
      });
    });

    it("should open a modal in case change the value but it clicks on the back button", async () => {
      const { getByText, getAllByRole, getByRole } = renderValidatedFlowForm(
        [component],
        { inputName: { hour: "22", minute: "10" } },
      );
      const timeHourInputComponent = getAllByRole("textbox")[0];
      const timeMinuteInputComponent = getAllByRole("textbox")[1];

      fireEvent.input(timeMinuteInputComponent, {
        target: { value: "22" },
      });
      fireEvent.input(timeHourInputComponent, {
        target: { value: "11" },
      });

      fireEvent.click(getByText("BACK"));

      await waitFor(() => {
        expect(getByRole("dialog")).toBeInTheDocument();
      });
    });
  });

  describe("Textarea Component", () => {
    beforeAll(() => {
      mockGetPageConfigOrArrayPageByPathname({
        myTextarea: stringRequiredSchema,
      });
    });
    const { component, expectTextareaErrorToExist } =
      getStrapiTextareaComponent({
        code: "required",
        text: "Please enter a value.",
      });

    it("should display an error if the user leaves the textarea empty", async () => {
      const { getByText, getByRole } = renderValidatedFlowForm([component]);

      const nextButton = getByText("NEXT");
      const textareaComponent = getByRole("textbox");
      expect(nextButton).toBeInTheDocument();

      fireEvent.blur(textareaComponent);
      await expectTextareaErrorToExist();

      fireEvent.click(nextButton);
      await waitFor(async () => {
        expect(textareaComponent).toHaveFocus();
        await expectTextareaErrorToExist();
      });
    });

    it("should not display an error for correct input", async () => {
      const { getByText, getByRole, queryByTestId } = renderValidatedFlowForm([
        component,
      ]);
      const textareaComponent = getByRole("textbox");

      fireEvent.input(textareaComponent, {
        target: { value: "Hello World" },
      });
      fireEvent.click(getByText("NEXT"));
      await waitFor(() => {
        expect(textareaComponent).not.toHaveClass("has-error");
        expect(queryByTestId("inputError")).not.toBeInTheDocument();
        expect(queryByTestId("icon-emergency-home")).not.toBeInTheDocument();
      });
    });

    it("should open a modal in case change the value but it clicks on the back button", async () => {
      const { getByText, getByRole } = renderValidatedFlowForm([component], {
        inputName: "value",
      });

      const inputComponent = getByRole("textbox");
      fireEvent.input(inputComponent, {
        target: { value: "new value" },
      });
      fireEvent.blur(inputComponent);
      fireEvent.click(getByText("BACK"));

      await waitFor(() => {
        expect(getByRole("dialog")).toBeInTheDocument();
      });
    });
  });

  describe("Select Component (Radio)", () => {
    beforeAll(() => {
      mockGetPageConfigOrArrayPageByPathname({ mySelect: YesNoAnswer });
    });
    const { component, expectSelectErrorToExist } = getStrapiSelectComponent({
      code: "required",
      text: "Please select a value.",
    });

    it("should display an error if the user doesn't select an option", async () => {
      const { getByText } = renderValidatedFlowForm([component]);

      const nextButton = getByText("NEXT");
      expect(nextButton).toBeInTheDocument();
      fireEvent.click(nextButton);
      await waitFor(async () => {
        await expectSelectErrorToExist();
      });
    });

    it("should focus on first radio button when data submission fails", async () => {
      const { getByText, getByLabelText } = renderValidatedFlowForm([
        component,
      ]);
      const nextButton = getByText("NEXT");
      fireEvent.click(nextButton);

      await waitFor(() => {
        expect(getByLabelText("Ja")).toHaveFocus();
      });
    });

    it("should not display an error if the user has selected an option", async () => {
      const { getByText, queryByTestId, getByLabelText } =
        renderValidatedFlowForm([component]);

      fireEvent.click(getByLabelText("Ja"));
      fireEvent.click(getByText("NEXT"));
      await waitFor(() => {
        expect(queryByTestId("inputError")).not.toBeInTheDocument();
        expect(queryByTestId("icon-emergency-home")).not.toBeInTheDocument();
      });
    });

    it("should clear the error once the user selects an option after a failed submission", async () => {
      const { getByText, queryByTestId, getByLabelText } =
        renderValidatedFlowForm([component]);

      fireEvent.click(getByText("NEXT"));
      await waitFor(() => {
        expect(queryByTestId("inputError")).toBeInTheDocument();
      });

      fireEvent.click(getByLabelText("Ja"));
      await waitFor(() => {
        expect(queryByTestId("inputError")).not.toBeInTheDocument();
      });
    });

    it("should open a modal in case change the value but it clicks on the back button", async () => {
      const { getByText, getByRole, getByLabelText } = renderValidatedFlowForm(
        [component],
        {
          mySelect: "ja",
        },
      );

      fireEvent.click(getByLabelText("Nein"));
      fireEvent.click(getByText("BACK"));

      await waitFor(() => {
        expect(getByRole("dialog")).toBeInTheDocument();
      });
    });
  });

  describe("Dropdown Component", () => {
    beforeAll(() => {
      mockGetPageConfigOrArrayPageByPathname({
        myDropdown: z.enum(["option1", "option2", "option3"]),
      });
    });
    const { component } = getStrapiDropdownComponent({
      code: "required",
      text: "Please select a value.",
    });

    it("should display an error if the user doesn't select an option", async () => {
      const { getByText, getByTestId } = renderValidatedFlowForm([component]);

      const select = getByTestId("select");
      fireEvent.change(select, { target: { value: "" } });
      const nextButton = getByText("NEXT");
      fireEvent.click(nextButton);
      await waitFor(() => {
        expect(getByText("Please select a value.")).toBeInTheDocument();
        expect(getByTestId("select-wrapper")).toHaveClass(
          "kern-form-input__select-wrapper--error",
        );
        expect(getByTestId("inputError")).toBeInTheDocument();
        expect(getByTestId("icon-emergency-home")).toBeInTheDocument();
      });
    });

    it("should not display an error if the user has selected an option", async () => {
      const { getByText, queryByTestId } = renderValidatedFlowForm([component]);

      fireEvent.click(getByText("Option 1"));
      fireEvent.click(getByText("NEXT"));
      await waitFor(() => {
        expect(queryByTestId("inputError")).not.toBeInTheDocument();
        expect(queryByTestId("icon-emergency-home")).not.toBeInTheDocument();
      });
    });

    it("should open a modal in case change the value but it clicks on the back button", async () => {
      const { getByText, getByRole, getByTestId } = renderValidatedFlowForm(
        [component],
        {
          myDropdown: "option1",
        },
      );

      const select = getByTestId("select");
      fireEvent.change(select, { target: { value: "option2" } });
      fireEvent.click(getByText("BACK"));

      await waitFor(() => {
        expect(getByRole("dialog")).toBeInTheDocument();
      });
    });
  });

  describe("Checkbox Component", () => {
    beforeAll(() => {
      mockGetPageConfigOrArrayPageByPathname({
        checkbox1: checkedRequired,
        checkbox2: checkedRequired,
      });
    });

    const errorCode = {
      code: "required",
      text: "Selection required.",
    };

    const checkbox1 = getStrapiCheckboxComponent(errorCode, {
      name: "checkbox1",
      label: "Checkbox 1",
      id: 1,
    });

    const checkbox2 = getStrapiCheckboxComponent(errorCode, {
      name: "checkbox2",
      label: "Checkbox 2",
      id: 2,
    });

    it("should focus on first checkbox when data submission fails", async () => {
      const { getByText, getByLabelText } = renderValidatedFlowForm([
        checkbox1.component,
        checkbox2.component,
      ]);
      const nextButton = getByText("NEXT");
      fireEvent.click(nextButton);

      await waitFor(() => {
        expect(getByLabelText("Checkbox 1")).toHaveFocus();
        expect(getByLabelText("Checkbox 2")).not.toHaveFocus();
      });
    });

    it("should display an error if the user doesn't select the checkbox", async () => {
      const { getByText, getByLabelText, getAllByTestId } =
        renderValidatedFlowForm([checkbox1.component]);

      const nextButton = getByText("NEXT");
      expect(nextButton).toBeInTheDocument();
      fireEvent.click(nextButton);
      await waitFor(() => {
        expect(getAllByTestId("inputError")[0]).toBeInTheDocument();
        expect(getByLabelText("Checkbox 1")).toHaveFocus();
      });
    });

    it("should not display an error if the user has selected the checkbox", async () => {
      const { getByText, queryByTestId, getByLabelText } =
        renderValidatedFlowForm([checkbox1.component]);
      fireEvent.click(getByLabelText("Checkbox 1"));
      fireEvent.click(getByText("NEXT"));
      await waitFor(() => {
        expect(queryByTestId("inputError")).not.toBeInTheDocument();
        expect(queryByTestId("icon-emergency-home")).not.toBeInTheDocument();
      });
    });

    it("should clear the error once the user selects the checkbox after a failed submission", async () => {
      const { getByText, getAllByTestId, getByLabelText } =
        renderValidatedFlowForm([checkbox1.component]);

      fireEvent.click(getByText("NEXT"));
      let errorCountBeforeSelection = 0;
      await waitFor(() => {
        errorCountBeforeSelection = getAllByTestId("inputError").length;
        expect(errorCountBeforeSelection).toBeGreaterThan(0);
      });

      fireEvent.click(getByLabelText("Checkbox 1"));
      await waitFor(() => {
        expect(getAllByTestId("inputError").length).toBeLessThan(
          errorCountBeforeSelection,
        );
      });
    });

    it("should open a modal in case change the value but it clicks on the back button", async () => {
      const { getByText, getByRole, getByLabelText } = renderValidatedFlowForm(
        [checkbox1.component],
        {
          checkbox1: "off",
        },
      );

      fireEvent.click(getByLabelText("Checkbox 1"));
      fireEvent.click(getByText("BACK"));

      await waitFor(() => {
        expect(getByRole("dialog")).toBeInTheDocument();
      });
    });
  });

  describe("TileGroup Component", () => {
    beforeAll(() => {
      mockGetPageConfigOrArrayPageByPathname({
        myTileGroup: z.enum(["firstTile", "secondTile"]),
      });
    });
    const { component } = getStrapiTileGroupComponent(
      {
        code: "required",
        text: "Selection required.",
      },
      ["firstTile", "secondTile"],
    );

    it("should display an error if the user doesn't select a tile", async () => {
      const { getByText, getByTestId } = renderValidatedFlowForm([component]);

      const nextButton = getByText("NEXT");
      expect(nextButton).toBeInTheDocument();
      fireEvent.click(nextButton);
      await waitFor(() => {
        expect(getByText("Selection required.")).toBeInTheDocument();
        expect(getByTestId("inputError")).toBeInTheDocument();
        expect(getByTestId("icon-emergency-home")).toBeInTheDocument();
      });
    });

    it("should not display an error if the user has selected a tile", async () => {
      const { getByText, queryByTestId } = renderValidatedFlowForm([component]);
      fireEvent.click(getByText("firstTile"));
      fireEvent.click(getByText("NEXT"));
      await waitFor(() => {
        expect(queryByTestId("inputError")).not.toBeInTheDocument();
        expect(queryByTestId("icon-emergency-home")).not.toBeInTheDocument();
      });
    });

    it("should clear the error once the user selects a tile after a failed submission", async () => {
      const { getByText, queryByTestId } = renderValidatedFlowForm([component]);

      fireEvent.click(getByText("NEXT"));
      await waitFor(() => {
        expect(queryByTestId("inputError")).toBeInTheDocument();
      });

      fireEvent.click(getByText("firstTile"));
      await waitFor(() => {
        expect(queryByTestId("inputError")).not.toBeInTheDocument();
      });
    });

    it("should focus on first tile when error appears", async () => {
      const { getByText, getAllByRole, queryByTestId } =
        renderValidatedFlowForm([component]);
      fireEvent.click(getByText("NEXT"));
      await waitFor(() => {
        expect(queryByTestId("icon-emergency-home")).toBeInTheDocument();
        const radioButtons = getAllByRole("radio");
        const firstRadio = radioButtons[0];
        const secondRadio = radioButtons[1];

        expect(radioButtons).toHaveLength(2);
        expect(firstRadio).toHaveFocus();
        expect(secondRadio).not.toHaveFocus();
      });
    });

    it("should open a modal in case change the value but it clicks on the back button", async () => {
      const { getByText, getByRole } = renderValidatedFlowForm([component], {
        myTileGroup: "firstTile",
      });

      fireEvent.click(getByText("secondTile"));
      fireEvent.click(getByText("BACK"));

      await waitFor(() => {
        expect(getByRole("dialog")).toBeInTheDocument();
      });
    });
  });

  describe("AutoSuggestionInput Component", () => {
    beforeAll(() => {
      mockGetPageConfigOrArrayPageByPathname({
        inputName: autoSuggestStringRequiredSchema("nationalities"),
      });
    });
    const { component, expectInputErrorToExist } =
      getStrapiAutoSuggestionInputComponent({
        code: "required",
        text: "Please enter a value",
      });

    it("should display an error if the user does not enter any value and click next", async () => {
      const { getByText } = renderValidatedFlowForm([component]);

      fireEvent.click(getByText("NEXT"));
      await waitFor(async () => {
        await expectInputErrorToExist();
      });
    });

    it("should not display an error in case select a value", async () => {
      const { getByText, getByRole, queryByTestId } = renderValidatedFlowForm([
        component,
      ]);
      const inputComponent = getByRole("combobox");

      fireEvent.change(inputComponent, {
        target: { value: "Brasilianisch" },
      });
      fireEvent.click(getByText("NEXT"));
      await waitFor(() => {
        expect(inputComponent).not.toHaveClass("has-error");
        expect(queryByTestId("inputError")).not.toBeInTheDocument();
        expect(queryByTestId("icon-emergency-home")).not.toBeInTheDocument();
      });
    });

    it("should open a modal in case change the value but it clicks on the back button", async () => {
      const { getByText, getByRole } = renderValidatedFlowForm([component], {
        inputName: "Brasilianisch",
      });

      const inputComponent = getByRole("combobox");
      fireEvent.change(inputComponent, {
        target: { value: "Deutsch" },
      });
      await waitFor(() => getByText("Deutsch"));
      fireEvent.click(getByText("Deutsch"));
      fireEvent.click(getByText("BACK"));

      await waitFor(() => {
        expect(getByRole("dialog")).toBeInTheDocument();
      });
    });
  });

  describe("IbanInput Component", () => {
    beforeAll(() => {
      mockGetPageConfigOrArrayPageByPathname({ inputName: ibanSchema });
    });
    const { component } = getStrapiInputComponent({
      code: "invalid_iban_format",
      text: "Please enter a valid IBAN.",
    });
    const storedIban = "DE02120300000000202051";

    it("should not open a modal when the stored IBAN is unchanged but displayed with mask spaces", async () => {
      const { getByText, getByRole, queryByRole } = renderValidatedFlowForm(
        [component],
        { inputName: storedIban },
      );

      expect(getByRole("textbox")).toHaveValue(formatIban(storedIban));
      fireEvent.click(getByText("BACK"));

      await waitFor(() => {
        expect(queryByRole("dialog")).not.toBeInTheDocument();
      });
    });

    it("should open a modal in case change the value but it clicks on the back button", async () => {
      const { getByText, getByRole } = renderValidatedFlowForm([component], {
        inputName: storedIban,
      });

      fireEvent.input(getByRole("textbox"), {
        target: { value: "DE89 3704 0044 0532 0130 00" },
      });
      fireEvent.click(getByText("BACK"));

      await waitFor(() => {
        expect(getByRole("dialog")).toBeInTheDocument();
      });
    });
  });
});

function renderValidatedFlowForm(
  formElements: Array<Partial<StrapiFormComponent>>,
  stepData: UserData = {},
) {
  const router = createMemoryRouter([
    {
      path: "/",
      element: (
        <ValidatedFlowForm
          stepData={stepData}
          // @ts-expect-error Incompatible types, as we're only mocking partials of FormElements
          formElements={formElements}
          buttonNavigationProps={{
            next: { destination: "", label: "NEXT" },
            back: { destination: "/back", label: "BACK" },
          }}
          csrf={""}
        />
      ),
      action: () => {
        return { someActionValue: "foo" };
      },
    },
  ]);
  return render(<RouterProvider router={router} />);
}
