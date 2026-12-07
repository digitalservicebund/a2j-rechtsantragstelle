import { useField } from "@rvf/react-router";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { getDataListOptions } from "~/services/dataListOptions/getDataListOptions";
import AutoSuggestInput from "../AutoSuggestInput";
import * as useDataListOptions from "../hooks/useDataListOptions";
import * as useLiveMessage from "../hooks/useLiveMessage";

vi.mock("@rvf/react-router", () => ({
  useField: vi.fn(),
}));

vi.mock("react-router", () => ({
  useRouteLoaderData: vi.fn(() => ({
    accessibilityTranslations: {},
  })),
}));

vi.mock(
  "~/components/formElements/inputs/autoSuggest/hooks/useLiveMessage.tsx",
);

const mockFuseSearch = vi.fn().mockReturnValue([]);

vi.mock("fuse.js/basic", () => ({
  default: class {
    search(pattern: string) {
      return mockFuseSearch(pattern);
    }
  },
}));

const mockedValidate = vi.fn();
const mockedAnnounceLiveMessage = vi.fn();
const COMPONENT_NAME = "test-autoSuggestInput";
const PLACEHOLDER_MOCK = "Test Placeholder";
const dataListSpy = vi.spyOn(useDataListOptions, "default");

function getMockUseFieldReturnValue() {
  return {
    getInputProps: vi.fn().mockReturnValue({
      id: COMPONENT_NAME,
      placeholder: PLACEHOLDER_MOCK,
    }),
    error: vi.fn().mockReturnValue(undefined),
    getControlProps: vi.fn(),
    getHiddenInputProps: vi.fn(),
    refs: {
      controlled: vi.fn(),
      transient: vi.fn(),
    },
    name: vi.fn(),
    onChange: vi.fn(),
    onBlur: vi.fn(),
    value: vi.fn(),
    setValue: vi.fn(),
    defaultValue: vi.fn(),
    touched: vi.fn(),
    setTouched: vi.fn(),
    dirty: vi.fn(),
    setDirty: vi.fn(),
    clearError: vi.fn(),
    reset: vi.fn(),
    validate: mockedValidate,
  };
}

beforeEach(() => {
  vi.mocked(useField).mockReturnValue(getMockUseFieldReturnValue());

  dataListSpy.mockReturnValue(getDataListOptions("airports"));

  vi.mocked(useLiveMessage.default).mockReturnValue({
    liveMessage: "",
    liveMessageKey: 0,
    announceLiveMessage: mockedAnnounceLiveMessage,
  });
});

afterEach(() => {
  vi.clearAllMocks(); // This clears all mocks after each test
});

describe("AutoSuggestInput", () => {
  it("it should render the component with the placeholder, label and the input name", () => {
    const { getByText, container } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        label="label"
        isDisabled={false}
      />,
    );

    expect(getByText("placeholder")).toBeInTheDocument();
    expect(getByText("placeholder")).toHaveClass("absolute");
    expect(getByText("label")).toBeInTheDocument();
    const inputElement = container.querySelector(
      `input[name='${COMPONENT_NAME}']`,
    );
    expect(inputElement).toBeInTheDocument();
    expect(inputElement?.parentNode).toHaveClass("ph-no-capture");
  });

  it("should render select the first (BER) input after enter Berlin", async () => {
    const { getByText, getByRole, container } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        label="label"
        isDisabled={false}
      />,
    );

    fireEvent.change(getByRole("combobox"), { target: { value: "Berlin" } });
    await waitFor(() => getByText("Brandenburg Flughafen (BER)"));
    fireEvent.click(getByText("Brandenburg Flughafen (BER)"));
    await waitFor(() => {
      expect(
        container.querySelector<HTMLInputElement>(
          `input[name='${COMPONENT_NAME}']`,
        )?.value,
      ).toBe("BER");
    });
  });

  it("should render show an no suggestion message in case enter a not existing input", async () => {
    const noSuggestionMessage = "Not possible to find your input";

    const { getByText, getByRole } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        label="label"
        noSuggestionMessage={noSuggestionMessage}
        isDisabled={false}
      />,
    );

    fireEvent.change(getByRole("combobox"), {
      target: { value: "DATA DONT EXIST" },
    });
    await waitFor(() => {
      expect(getByText(noSuggestionMessage)).toBeInTheDocument();
    });
  });

  it("should announce no result message when no suggestions are found", async () => {
    const noSuggestionMessage = "No airports found matching your search";

    const { getByRole } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        label="label"
        noSuggestionMessage={noSuggestionMessage}
        isDisabled={false}
      />,
    );

    fireEvent.change(getByRole("combobox"), {
      target: { value: "NONEXISTENT" },
    });

    await waitFor(() => {
      expect(mockedAnnounceLiveMessage).toHaveBeenCalledWith(
        noSuggestionMessage,
      );
    });
  });

  it("should not announce no result message when suggestions are found", async () => {
    const noSuggestionMessage = "No airports found";

    const { getByRole } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        label="label"
        noSuggestionMessage={noSuggestionMessage}
        isDisabled={false}
      />,
    );

    mockedAnnounceLiveMessage.mockClear();

    fireEvent.change(getByRole("combobox"), {
      target: { value: "Berlin" },
    });

    await waitFor(() => {
      expect(mockedAnnounceLiveMessage).not.toHaveBeenCalled();
    });
  });

  it("should render live message region with correct attributes", () => {
    const mockLiveMessage = "Test live message";
    const mockLiveMessageKey = 123;

    vi.mocked(useLiveMessage.default).mockReturnValue({
      liveMessage: mockLiveMessage,
      liveMessageKey: mockLiveMessageKey,
      announceLiveMessage: mockedAnnounceLiveMessage,
    });

    const { container } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        label="label"
        isDisabled={false}
      />,
    );

    const liveRegion = container.querySelector('div[aria-live="polite"]');

    // Note: React's key is used for reconciliation and is not exposed as a DOM
    // attribute, so we don't assert on a 'key' value here.
    expect(liveRegion).toBeInTheDocument();
    expect(liveRegion).toHaveClass("sr-only");
    expect(liveRegion).toHaveTextContent(mockLiveMessage);
  });

  it("should not announce live message when input is shorter than minimum characters", async () => {
    const { getByRole } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        label="label"
        noSuggestionMessage="No results found"
        isDisabled={false}
        minSuggestCharacters={3}
      />,
    );

    mockedAnnounceLiveMessage.mockClear();

    fireEvent.change(getByRole("combobox"), {
      target: { value: "AB" },
    });

    await waitFor(() => {
      expect(mockedAnnounceLiveMessage).not.toHaveBeenCalled();
    });
  });

  it("should remove the value in case click on clear button", async () => {
    const { getByText, getByRole, container, getByTestId } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        label="label"
        isDisabled={false}
      />,
    );

    fireEvent.change(getByRole("combobox"), { target: { value: "Berlin" } });
    await waitFor(() => getByText("Brandenburg Flughafen (BER)"));
    fireEvent.click(getByText("Brandenburg Flughafen (BER)"));

    await waitFor(() => {
      expect(
        container.querySelector<HTMLInputElement>(
          `input[name='${COMPONENT_NAME}']`,
        )?.value,
      ).toBe("BER");
    });

    fireEvent.click(getByTestId("clear-input-button"));

    await waitFor(() => {
      expect(
        container.querySelector<HTMLInputElement>(
          `input[name='${COMPONENT_NAME}']`,
        )?.value,
      ).toBe("");
    });
  });

  it("should have the className `option-was-selected` after selected one option and not have when move out of the field", async () => {
    const { container, getByRole, getByText } = render(
      <AutoSuggestInput
        name={`${COMPONENT_NAME}-option-was-selected`} // change this props avoid the react-select calls the onBlur method when click on the airport option
        placeholder="placeholder"
        dataList="airports"
        label="label"
        isDisabled={false}
      />,
    );

    expect(
      container.querySelector(`.option-was-selected`),
    ).not.toBeInTheDocument();

    act(() => getByRole("combobox").focus());
    fireEvent.change(getByRole("combobox"), { target: { value: "Berlin" } });
    await waitFor(() => getByText("Brandenburg Flughafen (BER)"));
    fireEvent.click(getByText("Brandenburg Flughafen (BER)"));

    await waitFor(() =>
      expect(
        container.querySelector(`.option-was-selected`),
      ).toBeInTheDocument(),
    );

    fireEvent.keyDown(getByRole("combobox"), { key: "Tab", shiftKey: false });

    await waitFor(() =>
      expect(
        container.querySelector(`.option-was-selected`),
      ).not.toBeInTheDocument(),
    );
  });

  it("should have the testid input-COMPONENT_NAME-loaded", () => {
    const { getByTestId } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        label="label"
        isDisabled={false}
      />,
    );

    expect(getByTestId(`input-${COMPONENT_NAME}-loaded`)).toBeInTheDocument();
  });

  it("should have aria-disabled if the component is disabled", () => {
    const { container } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        label="label"
        isDisabled={true}
      />,
    );

    expect(
      container.querySelector(`[aria-disabled="true"]`),
    ).toBeInTheDocument();
  });

  it("should have the attribute aria-required as true for the input when has an error message for required", async () => {
    const mockField = getMockUseFieldReturnValue();
    mockField.error.mockReturnValue("required");

    vi.mocked(useField).mockReturnValue(mockField);
    const { container } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        label="label"
        isDisabled={false}
      />,
    );

    await waitFor(() =>
      expect(
        container.querySelector(`#input-${COMPONENT_NAME}`),
      ).toHaveAttribute("aria-required", "true"),
    );
  });

  it("should have the attribute aria-required as false for the input when does not have error message for required", async () => {
    const { container } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        label="label"
        isDisabled={false}
      />,
    );

    await waitFor(() =>
      expect(
        container.querySelector(`#input-${COMPONENT_NAME}`),
      ).toHaveAttribute("aria-required", "false"),
    );
  });

  it("should be focusable and handle keyboard interactions when read-only", async () => {
    const user = userEvent.setup();
    const { getByRole } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        label="label"
        isDisabled
      />,
    );

    const input = getByRole("combobox");

    await user.tab();
    expect(input).toHaveFocus();

    await user.tab();
    expect(input).not.toHaveFocus();
  });

  it("adds aria-describedby to the input when there's an error", () => {
    const mockField = getMockUseFieldReturnValue();
    mockField.error.mockReturnValue("required");

    vi.mocked(useField).mockReturnValue(mockField);
    const { getByRole } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        placeholder="placeholder"
        dataList="airports"
        errorMessages={[{ code: "required", text: "Field is required" }]}
        isDisabled={false}
      />,
    );

    const input = getByRole("combobox");

    expect(input).toHaveAttribute(
      "aria-describedby",
      `${COMPONENT_NAME}-error`,
    );
  });

  it("should allow for free selection when supportsFreeText is true", async () => {
    const { getByRole, getByText, getByTestId } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        supportsFreeText
        dataList="airports"
        errorMessages={[{ code: "required", text: "Field is required" }]}
        isDisabled={false}
      />,
    );

    const freeTextOption = {
      value: "Doesn't Exist",
    };

    fireEvent.change(getByRole("combobox"), {
      target: freeTextOption,
    });

    await waitFor(() => {
      expect(getByText(freeTextOption.value)).toBeInTheDocument();
      expect(getByTestId(`auto-suggest-input-menu-item`)).toBeInTheDocument();
    });
  });

  it("should only show the free text option when no options exist and the user has entered text", async () => {
    dataListSpy.mockReturnValue([]);
    const { getByRole, getByText, getByTestId } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        supportsFreeText
        dataList="streetNames"
        errorMessages={[{ code: "required", text: "Field is required" }]}
        isDisabled={false}
      />,
    );

    fireEvent.change(getByRole("combobox"), {
      target: { value: "Nonexistent" },
    });

    await waitFor(() => {
      expect(getByText("Nonexistent")).toBeInTheDocument();
      expect(getByTestId(`auto-suggest-input-menu-item`)).toBeInTheDocument();
    });
  });

  it("should restore default value when a user-entered option is selected in free text mode", () => {
    const mockField = getMockUseFieldReturnValue();
    const freeText = "User-Entered Value";
    mockField.getInputProps.mockImplementation(() => ({
      defaultValue: freeText,
    }));

    vi.mocked(useField).mockReturnValue(mockField);

    const { getByText } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        supportsFreeText
        dataList="airports"
        errorMessages={[{ code: "required", text: "Field is required" }]}
        isDisabled={false}
      />,
    );
    expect(getByText(freeText)).toBeInTheDocument();
  });

  it("should use fuzzy search when dealing with streetNames", async () => {
    const { getByRole } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        dataList="streetNames"
        isDisabled={false}
      />,
    );
    fireEvent.change(getByRole("combobox"), {
      target: { value: "NONEXISTENT" },
    });
    await waitFor(() => expect(mockFuseSearch).toHaveBeenCalled());
  });

  it("should use normal string search for non-streetName dataLists", async () => {
    const { getByRole } = render(
      <AutoSuggestInput
        name={COMPONENT_NAME}
        dataList="airports"
        isDisabled={false}
      />,
    );
    fireEvent.change(getByRole("combobox"), {
      target: { value: "NONEXISTENT" },
    });
    await waitFor(() => expect(mockFuseSearch).not.toHaveBeenCalled());
  });
});
