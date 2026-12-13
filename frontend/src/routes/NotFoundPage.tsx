import PlaceholderPage from "@/components/PlaceholderPage"
import { useDocumentTitle } from "@/lib/useDocumentTitle"

function NotFoundPage() {
  useDocumentTitle("Page not found - IdeaHub")

  return <PlaceholderPage title="404 — Page not found" />
}

export default NotFoundPage
