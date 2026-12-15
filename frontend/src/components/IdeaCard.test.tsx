import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, useLocation } from "react-router"
import { afterEach, describe, expect, it, vi } from "vitest"
import IdeaCard, { type IdeaSummary } from "@/components/IdeaCard"

function createIdea(overrides: Partial<IdeaSummary> = {}): IdeaSummary {
  return {
    id: 7,
    title: "A shared library of CSCC learning resources",
    excerpt: "Organize the tutorials members already share in chat.",
    category: "EDUCATION",
    author: { id: 1, username: "amina", fullName: "Amina Kaci" },
    publishedAt: "2026-12-11T12:00:00.000Z",
    voteCount: 6,
    commentCount: 1,
    isFeatured: false,
    hasVoted: false,
    ...overrides,
  }
}

function LocationProbe() {
  const location = useLocation()
  return <p data-testid="path">{location.pathname}</p>
}

function renderCard(idea: IdeaSummary) {
  const onToggleVote = vi.fn()
  render(
    <MemoryRouter initialEntries={["/feed"]}>
      <IdeaCard idea={idea} onToggleVote={onToggleVote} />
      <LocationProbe />
    </MemoryRouter>,
  )
  return onToggleVote
}

afterEach(() => {
  cleanup()
})

describe("IdeaCard", () => {
  it("shows the pinned strip only for featured ideas", () => {
    renderCard(createIdea({ isFeatured: true }))

    expect(screen.getByText("Pinned by the owner")).toBeInTheDocument()
  })

  it("shows no pinned strip for a normal idea", () => {
    renderCard(createIdea({ isFeatured: false }))

    expect(screen.queryByText("Pinned by the owner")).not.toBeInTheDocument()
  })

  it('shows "1 comment" for a single comment', () => {
    renderCard(createIdea({ commentCount: 1 }))

    expect(screen.getByText("1 comment")).toBeInTheDocument()
  })

  it('shows "2 comments" for multiple comments', () => {
    renderCard(createIdea({ commentCount: 2 }))

    expect(screen.getByText("2 comments")).toBeInTheDocument()
  })

  it("links the title to the idea page", () => {
    renderCard(createIdea())

    expect(
      screen.getByRole("link", {
        name: /a shared library of cscc learning resources/i,
      }),
    ).toHaveAttribute("href", "/ideas/7")
  })

  it("links the author name to the public profile, separate from the card link", async () => {
    const user = userEvent.setup()
    const onToggleVote = renderCard(createIdea({ hasVoted: false }))

    const authorLink = screen.getByRole("link", { name: "Amina Kaci" })
    expect(authorLink).toHaveAttribute("href", "/members/1")
    expect(authorLink.className).toContain("z-10")

    await user.click(authorLink)
    expect(screen.getByTestId("path")).toHaveTextContent("/members/1")
    expect(onToggleVote).not.toHaveBeenCalled()
  })

  it("clicking the card title still navigates to the idea", async () => {
    const user = userEvent.setup()
    renderCard(createIdea())

    await user.click(
      screen.getByRole("link", {
        name: /a shared library of cscc learning resources/i,
      }),
    )
    expect(screen.getByTestId("path")).toHaveTextContent("/ideas/7")
  })

  it("calls the vote callback without navigating", async () => {
    const user = userEvent.setup()
    const onToggleVote = renderCard(createIdea({ hasVoted: false }))

    await user.click(screen.getByRole("button", { name: "Vote, 6 votes" }))

    expect(onToggleVote).toHaveBeenCalledTimes(1)
    expect(onToggleVote).toHaveBeenCalledWith(7, false)
    expect(screen.getByTestId("path")).toHaveTextContent("/feed")
  })
})
