import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import Avatar from "@/components/Avatar"

afterEach(() => {
  cleanup()
})

describe("Avatar", () => {
  it("falls back to initials when the image fails to load", () => {
    const { container } = render(
      <Avatar
        name="Amina Kaci"
        avatarUrl="https://invalid.example/avatar.png"
      />,
    )

    const image = container.querySelector("img")
    expect(image).not.toBeNull()
    fireEvent.error(image as HTMLImageElement)

    expect(screen.getByText("AK")).toBeInTheDocument()
    expect(container.querySelector("img")).toBeNull()
  })

  it("shows initials when there is no image", () => {
    render(<Avatar name="Amina Kaci" />)

    expect(screen.getByText("AK")).toBeInTheDocument()
  })
})
