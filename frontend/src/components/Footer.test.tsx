import { cleanup, render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { afterEach, describe, expect, it } from "vitest"
import Footer from "@/components/Footer"

afterEach(() => {
  cleanup()
})

function renderFooter() {
  return render(
    <MemoryRouter>
      <Footer />
    </MemoryRouter>,
  )
}

describe("Footer", () => {
  it("links Explore the feed to /", () => {
    renderFooter()

    expect(
      screen.getByRole("link", { name: "Explore the feed" }),
    ).toHaveAttribute("href", "/")
  })

  it("links Propose an idea to /ideas/new", () => {
    renderFooter()

    expect(
      screen.getByRole("link", { name: /propose an idea/i }),
    ).toHaveAttribute("href", "/ideas/new")
  })

  it("shows the current year", () => {
    renderFooter()

    expect(
      screen.getByText(`© ${new Date().getFullYear()} IdeaHub`),
    ).toBeInTheDocument()
  })

  it("contains the boxes illustration", () => {
    const { container } = renderFooter()

    expect(
      container.querySelector('[data-illustration="boxes"]'),
    ).toBeInTheDocument()
  })
})
