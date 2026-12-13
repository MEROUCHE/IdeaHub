import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import Pagination from "@/components/Pagination"

afterEach(() => {
  cleanup()
})

describe("Pagination", () => {
  it("disables Previous on the first page and goes to the next page", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(<Pagination page={0} totalPages={3} onPageChange={onPageChange} />)

    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /next/i })).toBeEnabled()
    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /next/i }))

    expect(onPageChange).toHaveBeenCalledWith(1)
  })

  it("disables Next on the last page and goes to the previous page", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(<Pagination page={2} totalPages={3} onPageChange={onPageChange} />)

    expect(screen.getByRole("button", { name: /previous/i })).toBeEnabled()
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled()
    expect(screen.getByText("Page 3 of 3")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /previous/i }))

    expect(onPageChange).toHaveBeenCalledWith(1)
  })

  it("renders nothing for a single page", () => {
    const { container } = render(
      <Pagination page={0} totalPages={1} onPageChange={vi.fn()} />,
    )

    expect(container.querySelector("nav")).not.toBeInTheDocument()
    expect(screen.queryByText(/page 1 of 1/i)).not.toBeInTheDocument()
  })
})
