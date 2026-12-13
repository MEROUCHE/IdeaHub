import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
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

  it("disables submit until dirty when requireDirty is set", async () => {
    const user = userEvent.setup()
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
          requireDirty
        />
      </MemoryRouter>,
    )

    const submit = screen.getByRole("button", { name: /save changes/i })
    expect(submit).toBeDisabled()

    await user.type(screen.getByLabelText("Idea title"), "!")
    expect(submit).toBeEnabled()
  })

  it("leaves submit enabled without requireDirty", () => {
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

    expect(
      screen.getByRole("button", { name: /save changes/i }),
    ).toBeEnabled()
  })
})
