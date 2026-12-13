import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter } from "react-router"
import { afterEach, describe, expect, it, vi } from "vitest"
import Header from "@/components/Header"
import type { HeaderUser } from "@/components/UserMenu"

if (typeof Element.prototype.hasPointerCapture !== "function") {
  Element.prototype.hasPointerCapture = () => false
}
if (typeof Element.prototype.setPointerCapture !== "function") {
  Element.prototype.setPointerCapture = () => {}
}
if (typeof Element.prototype.releasePointerCapture !== "function") {
  Element.prototype.releasePointerCapture = () => {}
}
if (typeof Element.prototype.scrollIntoView !== "function") {
  Element.prototype.scrollIntoView = () => {}
}

const MEMBER: HeaderUser = {
  username: "mehdi",
  fullName: "Bouchachi Mehdi",
  avatarUrl: null,
  role: "MEMBER",
}

const ADMIN: HeaderUser = {
  username: "ideahub-owner",
  fullName: null,
  avatarUrl: null,
  role: "ADMIN",
}

function renderHeader(user: HeaderUser | null, path = "/") {
  const onSignOut = vi.fn()
  render(
    <MemoryRouter initialEntries={[path]}>
      <Header user={user} onSignOut={onSignOut} />
    </MemoryRouter>,
  )
  return onSignOut
}

afterEach(() => {
  cleanup()
})

describe("Header", () => {
  it("shows Feed, Log in and Join to a visitor, and no My ideas", () => {
    renderHeader(null)

    expect(screen.getByRole("link", { name: "Feed" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Log in" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: /join/i })).toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "My ideas" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "Admin" }),
    ).not.toBeInTheDocument()
  })

  it("shows My ideas to a member, and no Admin", () => {
    renderHeader(MEMBER)

    expect(screen.getByRole("link", { name: "My ideas" })).toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "Admin" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: "Log in" }),
    ).not.toBeInTheDocument()
  })

  it("shows Admin to an admin", () => {
    renderHeader(ADMIN)

    expect(screen.getByRole("link", { name: "Admin" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "My ideas" })).toBeInTheDocument()
  })

  it("marks the active pill for the current route", () => {
    renderHeader(MEMBER, "/my-ideas")

    expect(screen.getByRole("link", { name: "My ideas" })).toHaveAttribute(
      "aria-current",
      "page",
    )
    expect(screen.getByRole("link", { name: "Feed" })).not.toHaveAttribute(
      "aria-current",
    )
  })

  it("marks Feed active at the root route", () => {
    renderHeader(MEMBER, "/")

    expect(screen.getByRole("link", { name: "Feed" })).toHaveAttribute(
      "aria-current",
      "page",
    )
  })

  it("opens the user menu with My profile and Sign out", async () => {
    const user = userEvent.setup()
    renderHeader(MEMBER)

    await user.click(
      screen.getByRole("button", { name: /user menu/i }),
    )

    expect(
      await screen.findByRole("menuitem", { name: "My profile" }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("menuitem", { name: /sign out/i }),
    ).toBeInTheDocument()
  })

  it("calls onSignOut when Sign out is clicked", async () => {
    const user = userEvent.setup()
    const onSignOut = renderHeader(MEMBER)

    await user.click(screen.getByRole("button", { name: /user menu/i }))
    await user.click(
      await screen.findByRole("menuitem", { name: /sign out/i }),
    )

    expect(onSignOut).toHaveBeenCalledTimes(1)
  })

  it("shows a placeholder instead of visitor buttons while loading", () => {
    render(
      <MemoryRouter>
        <Header user={null} onSignOut={() => undefined} loading />
      </MemoryRouter>,
    )

    expect(
      screen.queryByRole("link", { name: "Log in" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("link", { name: /join/i }),
    ).not.toBeInTheDocument()
  })
})
