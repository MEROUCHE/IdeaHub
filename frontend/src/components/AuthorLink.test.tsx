import { cleanup, render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { afterEach, describe, expect, it } from "vitest"
import AuthorLink from "@/components/AuthorLink"

afterEach(() => {
  cleanup()
})

describe("AuthorLink", () => {
  it("links to the public profile when an author id is present", () => {
    render(
      <MemoryRouter>
        <AuthorLink authorId={7} name="Amina Kaci" />
      </MemoryRouter>,
    )

    expect(screen.getByRole("link", { name: "Amina Kaci" })).toHaveAttribute(
      "href",
      "/members/7",
    )
  })

  it("renders plain text when there is no author id", () => {
    render(
      <MemoryRouter>
        <AuthorLink authorId={null} name="Amina Kaci" />
      </MemoryRouter>,
    )

    expect(screen.getByText("Amina Kaci")).toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Amina Kaci" })).toBeNull()
  })
})
