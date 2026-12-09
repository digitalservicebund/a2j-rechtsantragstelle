import { fireEvent, render, screen } from "@testing-library/react";
import Textarea, {
  TEXT_AREA_ROWS,
} from "~/components/formElements/inputs/textarea/Textarea";
import { TEXTAREA_CHAR_LIMIT } from "~/services/validation/inputlimits";

const getInputProps = vi.fn();
const getError = vi.fn();
const getValue = vi.fn();

vi.mock("@rvf/react-router", async () => {
  const rmf = await vi.importActual("@rvf/react-router");
  return {
    ...rmf,
    useField: () => ({
      error: getError,
      value: getValue,
      getInputProps: getInputProps,
      clearError: vi.fn(),
      validate: vi.fn(),
      touched: false,
      setTouched: vi.fn(),
    }),
  };
});

vi.mock("~/components/Details", () => ({
  Details: () => <div>Text-Beispiel</div>,
}));

afterEach(() => {
  vi.resetAllMocks(); // This clears all mocks after each test
});

describe("Textarea component", () => {
  it("renders without errors", () => {
    const componentName = "test-textarea";

    getInputProps.mockImplementationOnce(() => ({
      id: componentName,
      placeholder: "Test Placeholder",
    }));

    render(<Textarea name={componentName} label="Test Label" />);

    const element = screen.getByRole("textbox");
    const elementByLabel = screen.getByLabelText("Test Label");
    expect(element).toBeInTheDocument();
    expect(element).not.toHaveClass("has-error");
    expect(element).toHaveClass("ph-no-capture");

    expect(elementByLabel).toBeInTheDocument();

    expect(screen.getByPlaceholderText("Test Placeholder")).toBeInTheDocument();
    expect(element.getAttribute("maxLength")).toBe(
      TEXTAREA_CHAR_LIMIT.toString(),
    );
  });

  it("renders helperText when provided", () => {
    render(
      <Textarea
        name="test-textarea"
        label="Test Label"
        helperText="Test HelperText"
      />,
    );

    expect(screen.getByText("Test HelperText")).toBeInTheDocument();
  });

  it("renders a collapsible text hint accordion when provided", () => {
    render(
      <Textarea
        name="test-textarea"
        label="Test Label"
        details={{
          title: "Text-Beispiel",
          content: "Lorem ipsum",
        }}
      />,
    );
    const accordion = screen.getByText("Text-Beispiel");
    expect(accordion).toBeInTheDocument();
  });

  it("renders error message when error is present", () => {
    getError.mockReturnValue("error");

    render(
      <Textarea
        name="test"
        errorMessages={[{ code: "required", text: "error" }]}
      />,
    );

    const element = screen.getByRole("textbox");
    expect(element).toHaveClass("kern-form-input__input--error");
    expect(element).toHaveAttribute("aria-describedby", "test-error");

    expect(screen.getByText("error")).toBeInTheDocument();
  });

  it("allows users to type in the textarea", () => {
    render(<Textarea name="componentName" label="Test Label" />);

    const textarea = screen.getByRole("textbox");
    fireEvent.change(textarea, { target: { value: "Test input" } });

    expect(textarea).toHaveValue("Test input");
  });

  it("should render the textarea with the define rows from the variable TEXT_AREA_ROWS", () => {
    render(<Textarea name="componentName" label="Test Label" />);

    const textarea = screen.getByRole("textbox");

    expect(textarea.getAttribute("rows")).toEqual(TEXT_AREA_ROWS.toString());
  });

  it("should render with custom row count when the name is configured", () => {
    render(<Textarea name="weitereAntraege" label="Test Label" />);
    const textarea = screen.getByRole("textbox");
    expect(textarea.getAttribute("rows")).toEqual("10");
  });

  it("should set the maxLength", () => {
    const maxLength = 10;
    getInputProps.mockImplementationOnce(() => ({
      id: "componentName",
    }));

    render(
      <Textarea
        name="componentName"
        label="Test Label"
        maxLength={maxLength}
      />,
    );
    const textarea = screen.getByRole("textbox");

    expect(textarea.getAttribute("maxLength")).toBe(maxLength.toString());
  });

  describe("character limit", () => {
    const maxLength = 10;
    const limitMessage = "Maximal 10 Zeichen erlaubt";
    const maxErrorMessages = [{ code: "max", text: limitMessage }];

    it("announces an alert linked to the textarea when the limit is reached", () => {
      getValue.mockReturnValue("a".repeat(maxLength));
      render(
        <Textarea
          name="test"
          maxLength={maxLength}
          errorMessages={maxErrorMessages}
        />,
      );
      const textarea = screen.getByRole("textbox");

      const alert = screen.getByRole("alert");
      expect(alert).toHaveTextContent(limitMessage);
      expect(alert).toHaveAttribute("id", "test-error");
      expect(textarea).toHaveAttribute("aria-describedby", "test-error");
      expect(textarea).toHaveAttribute("aria-errormessage", "test-error");
      expect(textarea).toHaveAttribute("aria-invalid", "true");
      expect(textarea).toHaveClass("kern-form-input__input--error");
    });

    it("shows the message on initial render for a pre-filled value at the limit", () => {
      getValue.mockReturnValue("a".repeat(maxLength));
      render(
        <Textarea
          name="test"
          maxLength={maxLength}
          errorMessages={maxErrorMessages}
        />,
      );

      expect(screen.getByRole("alert")).toHaveTextContent(limitMessage);
    });

    it("does not show the message below the limit and hides it again after deleting", () => {
      getValue.mockReturnValue("a".repeat(maxLength - 1));
      const { rerender } = render(
        <Textarea
          name="test"
          maxLength={maxLength}
          errorMessages={maxErrorMessages}
        />,
      );
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.getByRole("textbox")).toHaveAttribute(
        "aria-invalid",
        "false",
      );

      getValue.mockReturnValue("a".repeat(maxLength));
      rerender(
        <Textarea
          name="test"
          maxLength={maxLength}
          errorMessages={maxErrorMessages}
        />,
      );
      expect(screen.getByRole("alert")).toBeInTheDocument();

      getValue.mockReturnValue("a".repeat(maxLength - 1));
      rerender(
        <Textarea
          name="test"
          maxLength={maxLength}
          errorMessages={maxErrorMessages}
        />,
      );
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("shows no limit message when no max error message is configured", () => {
      getValue.mockReturnValue("a".repeat(maxLength));
      render(<Textarea name="test" maxLength={maxLength} />);

      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("prefers the validation error over the limit message", () => {
      getError.mockReturnValue("required");
      getValue.mockReturnValue("a".repeat(maxLength));
      render(
        <Textarea
          name="test"
          maxLength={maxLength}
          errorMessages={[
            ...maxErrorMessages,
            { code: "required", text: "Pflichtfeld" },
          ]}
        />,
      );

      expect(screen.getByRole("alert")).toHaveTextContent("Pflichtfeld");
    });
  });

  describe("Textarea field with aria-required attribute", () => {
    it("has aria-required attribute set to true if errorMessages contain inputRequired", () => {
      render(
        <Textarea
          name="test"
          errorMessages={[{ code: "required", text: "error" }]}
        />,
      );
      const element = screen.getByRole("textbox");
      expect(element).toHaveAttribute("aria-required", "true");
    });

    it("has aria-required attribute set to false if errorMessages do not contain inputRequired", () => {
      render(<Textarea name="test" errorMessages={undefined} />);
      const element = screen.getByRole("textbox");
      expect(element).toHaveAttribute("aria-required", "false");
    });
  });
});
