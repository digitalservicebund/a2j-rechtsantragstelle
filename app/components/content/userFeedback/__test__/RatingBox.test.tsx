import { fireEvent, render } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { CSRFKey } from "~/services/security/csrf/csrfKey";
import { RatingBox } from "../RatingBox";

const YES_RATING = "yes";
const NO_RATING = "no";

vi.mock("~/components/content/userFeedback/feedbackTranslations.ts", () => ({
  useFeedbackTranslations: () => ({
    ["yes-rating"]: YES_RATING,
    ["no-rating"]: NO_RATING,
  }),
}));

vi.mock("react-router", async () => {
  const actual = await vi.importActual("react-router");
  return {
    ...actual,
    useRouteLoaderData: () => ({ csrf: "test-token" }),
  };
});

describe("RatingBox", () => {
  it("should render the CSRF token inside the form", () => {
    const RatingBoxWithRouteStub = createRoutesStub([
      {
        path: "/",
        Component: () => (
          <RatingBox heading="heading" url="url" onSubmit={vitest.fn()} />
        ),
      },
    ]);
    const { getByTestId } = render(<RatingBoxWithRouteStub />);

    const csrfInput = getByTestId(CSRFKey);
    expect(csrfInput).toHaveValue("test-token");
    expect(csrfInput.closest("form")).not.toBeNull();
  });

  it("should render the component with the given translations", () => {
    const RatingBoxWithRouteStub = createRoutesStub([
      {
        path: "/",

        Component: () => (
          <RatingBox heading="heading" url="url" onSubmit={vitest.fn()} />
        ),
      },
    ]);
    const { getByText } = render(<RatingBoxWithRouteStub />);

    expect(getByText(YES_RATING)).toBeInTheDocument();
    expect(getByText(NO_RATING)).toBeInTheDocument();
  });

  it("should call onSubmit method when clicks on the Yes button", () => {
    const onSubmitMock = vitest.fn();

    const RatingBoxWithRouteStub = createRoutesStub([
      {
        path: "/",
        Component: () => (
          <RatingBox heading="heading" url="url" onSubmit={onSubmitMock} />
        ),
      },
      {
        path: "/action/send-rating",
        action() {
          return {};
        },
      },
    ]);
    const { getByText } = render(<RatingBoxWithRouteStub />);
    fireEvent.click(getByText(YES_RATING));

    expect(onSubmitMock).toBeCalled();
  });

  it("should call obSubmit method when clicks on the No button", () => {
    const onSubmitMock = vitest.fn();

    const RatingBoxWithRouteStub = createRoutesStub([
      {
        path: "/",
        Component: () => (
          <RatingBox heading="heading" url="url" onSubmit={onSubmitMock} />
        ),
      },
      {
        path: "/action/send-rating",
        action() {
          return {};
        },
      },
    ]);
    const { getByText } = render(<RatingBoxWithRouteStub />);

    fireEvent.click(getByText(NO_RATING));

    expect(onSubmitMock).toBeCalled();
  });
});
