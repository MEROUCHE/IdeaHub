import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import FormField from "@/components/FormField"
import { Input } from "@/components/ui/input"

afterEach(() => {
  cleanup()
})

describe("FormField", () => {
  it("links the label to the input", () => {
    render(
      <FormField label="Idea title" htmlFor="title">
        <Input />
      </FormField>,
    )

    expect(screen.getByLabelText("Idea title")).toBeInTheDocument()
  })

  it("wires hint and error ids into aria-describedby and marks aria-invalid", () => {
    render(
      <FormField
        label="Idea title"
        htmlFor="title"
        hint="Keep it short."
        error="Title is required."
      >
        <Input />
      </FormField>,
    )

    const input = screen.getByLabelText("Idea title")
    expect(input).toHaveAttribute("aria-invalid", "true")
    expect(screen.getByText("Keep it short.")).toHaveAttribute("id", "title-hint")
    expect(screen.getByText("Title is required.")).toHaveAttribute(
      "id",
      "title-error",
    )
    expect(input).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining("title-hint"),
    )
    expect(input).toHaveAttribute(
      "aria-describedby",
      expect.stringContaining("title-error"),
    )
  })

  it("shows the error with role alert", () => {
    render(
      <FormField label="Idea title" htmlFor="title" error="Title is required.">
        <Input />
      </FormField>,
    )

    expect(screen.getByRole("alert")).toHaveTextContent("Title is required.")
  })

  it("shows the counter and turns it red when over the limit", () => {
    render(
      <FormField
        label="Idea title"
        htmlFor="title"
        counter={{ current: 121, max: 120 }}
      >
        <Input />
      </FormField>,
    )

    expect(screen.getByText("121/120 characters")).toHaveClass("text-destructive")
  })

  it("shows the counter in the normal tone within the limit", () => {
    render(
      <FormField
        label="Idea title"
        htmlFor="title"
        counter={{ current: 12, max: 120 }}
      >
        <Input />
      </FormField>,
    )

    const counter = screen.getByText("12/120 characters")
    expect(counter).toBeInTheDocument()
    expect(counter).not.toHaveClass("text-destructive")
  })

  it("supports the render-prop helpers", () => {
    render(
      <FormField label="Idea title" htmlFor="title" error="Title is required.">
        {(helpers) => (
          <Input
            id={helpers.id}
            aria-invalid={helpers["aria-invalid"]}
            aria-describedby={helpers["aria-describedby"]}
          />
        )}
      </FormField>,
    )

    const input = screen.getByLabelText("Idea title")
    expect(input).toHaveAttribute("aria-invalid", "true")
    expect(input).toHaveAttribute("aria-describedby", "title-error")
  })
})
