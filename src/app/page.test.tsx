import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LandingPage from "@/app/page";

describe("Landing page", () => {
  it("renders the 3eyedtech brand and project cards", () => {
    render(<LandingPage />);
    expect(screen.getByText("3eyed")).toBeInTheDocument();
    expect(screen.getByText("tech")).toBeInTheDocument();
    expect(
      screen.getByText("GPGPU Architecture Explorer")
    ).toBeInTheDocument();
    const links = screen.getAllByRole("link");
    const gpgpuLink = links.find(
      (l) => l.getAttribute("href") === "/gpgpu"
    );
    expect(gpgpuLink).toBeTruthy();
  });
});
