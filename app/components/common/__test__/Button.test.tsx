import { fireEvent, render, screen } from "@testing-library/react";
import Button from "~/components/common/Button";

describe("Button Component", () => {
  test("works for button click event", () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click Me</Button>);
    fireEvent.click(screen.getByRole("button"));

    expect(handleClick).toHaveBeenCalled();
  });

  test("works for button space keydown event", () => {
    const handleKeydown = vi.fn();
    render(<Button onKeyDown={handleKeydown} />);
    fireEvent.keyDown(screen.getByRole("button"), {
      key: "Space",
      code: "Space",
    });

    expect(handleKeydown).toHaveBeenCalled();
  });

  test("renders button without any additional props", () => {
    render(<Button />);
    expect(screen.getByRole("button")).toBeInTheDocument();
  });

  test("renders button with full width prop", () => {
    render(<Button fullWidth />);

    expect(screen.getByRole("button")).toHaveClass(
      "kern-btn kern-btn--primary kern-btn--block",
    );
  });

  test("renders button as a link with href prop", () => {
    render(<Button href="mockHref">Download</Button>);

    expect(screen.getByText("Download").closest("a")).toHaveAttribute(
      "href",
      "mockHref",
    );
  });

  test("renders button with iconLeft and iconRight props", () => {
    const { container } = render(
      <Button
        iconLeft={<div className="icon-left" />}
        iconRight={<div className="icon-right" />}
      />,
    );

    expect(container.querySelector(".icon-left")).toBeInTheDocument();
    expect(container.querySelector(".icon-right")).toBeInTheDocument();
  });

  test.each([
    { iconPosition: undefined, expectedFirst: true },
    { iconPosition: "left", expectedFirst: true },
    { iconPosition: "right", expectedFirst: false },
  ] as const)(
    "renders the CMS icon with iconPosition $iconPosition",
    ({ iconPosition, expectedFirst }) => {
      render(
        <Button
          text="Download"
          icon={{ url: "/icon.png", alternativeText: "icon" }}
          iconPosition={iconPosition}
        />,
      );
      const icon = screen.getByAltText("icon");
      const button = screen.getByRole("button");
      expect(icon).toHaveAttribute("width", "24");
      expect(
        expectedFirst ? button.firstElementChild : button.lastElementChild,
      ).toBe(icon);
      expect(button.children).toHaveLength(2);
    },
  );

  test.each([undefined, "primary", "secondary", "tertiary"] as const)(
    "renders an svg CMS icon as kern-icon, colored by KERN, when look is %s",
    (look) => {
      render(
        <Button
          text="Download"
          look={look}
          icon={{ svgString: "<svg><path /></svg>", alternativeText: "icon" }}
        />,
      );
      const icon = screen.getByRole("img", { name: "icon" });
      expect(icon).toHaveClass("kern-icon");
      expect(icon).not.toHaveClass("bg-current");
      expect(icon.parentElement).toHaveClass(`kern-btn--${look ?? "primary"}`);
    },
  );

  test("hides an svg CMS icon without alternative text from screen readers", () => {
    render(<Button text="Download" icon={{ svgString: "<svg></svg>" }} />);
    expect(screen.getByRole("button").firstElementChild).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  test.each([
    { look: "primary", isWhite: true },
    { look: "secondary", isWhite: false },
  ] as const)(
    "non-svg CMS icon is white: $isWhite when look is $look",
    ({ look, isWhite }) => {
      render(
        <Button
          look={look}
          icon={{ url: "/icon.png", alternativeText: "icon" }}
        />,
      );
      expect(screen.getByAltText("icon").classList.contains("invert")).toBe(
        isWhite,
      );
    },
  );

  test("Full URL renders link with blank target", () => {
    render(<Button href="https://www.test.com">Download</Button>);
    const buttonElem = screen.getByText("Download");
    expect(buttonElem.closest("a")).toHaveAttribute("target", "_blank");
    expect(buttonElem.closest("a")).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
  });

  test("renders button with data-testid from props", () => {
    render(
      <Button data-testid="anyTestId" href="mockHref">
        Download
      </Button>,
    );
    expect(screen.getByTestId("anyTestId")).toBeInTheDocument();
  });
});
