import "@testing-library/jest-dom/vitest"
import { configure } from "@testing-library/react"
import { afterAll, afterEach, beforeAll, expect } from "vitest"
import * as matchers from "vitest-axe/matchers"
import "vitest-axe/extend-expect"
import { server } from "@/test/server"

configure({ asyncUtilTimeout: 5000 })
expect.extend(matchers)

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" })
})

afterEach(() => {
  server.resetHandlers()
})

afterAll(() => {
  server.close()
})
