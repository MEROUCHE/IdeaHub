import { cleanup, render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router"
import { afterEach, describe, expect, it, vi } from "vitest"
import IdeaForm from "@/features/ideas/IdeaForm"

afterEach(() => {
  cleanup()
})

describe("IdeaForm", () => {
  it("shows initial values and the given submit label", () => {
    render(
      <MemoryRouter>
        <IdeaForm
          initialValues={{
            title: "Existing title",
            description: "An existing description for this idea.",
            category: "EVENT",
          }}
          submitLabel="Save changes"
          pending={false}
          onSubmit={vi.fn()}
          onCancelHref="/my-ideas"
        />
      </MemoryRouter>,
    )

    expect(screen.getByLabelText("Idea title")).toHaveValue("Existing title")
    expect(screen.getByLabelText("Description")).toHaveValue(
      "An existing description for this idea.",
    )
    expect(screen.getByLabelText("Category")).toHaveTextContent("Event")
    expect(
      screen.getByRole("button", { name: /save changes/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute(
      "href",
      "/my-ideas",
    )
  })
})
