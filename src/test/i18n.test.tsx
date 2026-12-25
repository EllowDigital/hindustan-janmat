import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { LanguageProvider } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

function Probe() {
  const { t, setLang } = useLang();
  return (
    <>
      <span data-testid="home">{t("nav_home")}</span>
      <button onClick={() => setLang("en")}>en</button>
    </>
  );
}

describe("interface language", () => {
  beforeEach(() => window.localStorage.clear());

  it("defaults to Hindi", () => {
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    );
    expect(screen.getByTestId("home").textContent).toBe("होम");
  });

  it("persists English choice across reloads", () => {
    const { unmount } = render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    );
    act(() => screen.getByText("en").click());
    expect(window.localStorage.getItem("hj-ui-lang")).toBe("en");
    unmount();
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    );
    expect(screen.getByTestId("home").textContent).toBe("Home");
  });
});
