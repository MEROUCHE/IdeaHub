import { createBrowserRouter } from "react-router"
import AppLayout from "@/components/AppLayout"
import AdminIdeaPage from "@/features/admin/AdminIdeaPage"
import AdminPage from "@/features/admin/AdminPage"
import JoinPage from "@/features/auth/JoinPage"
import LoginPage from "@/features/auth/LoginPage"
import EditIdeaPage from "@/features/ideas/EditIdeaPage"
import FeedPage from "@/features/ideas/FeedPage"
import IdeaDetailPage from "@/features/ideas/IdeaDetailPage"
import MyIdeasPage from "@/features/ideas/MyIdeasPage"
import ProposeIdeaPage from "@/features/ideas/ProposeIdeaPage"
import ProfilePage from "@/features/profile/ProfilePage"
import StyleGuidePage from "@/features/styleguide/StyleGuidePage"
import NotFoundPage from "@/routes/NotFoundPage"

export function createAppRouter() {
  return createBrowserRouter([
    {
      element: <AppLayout />,
      children: [
        { path: "/", element: <FeedPage /> },
        { path: "/ideas/new", element: <ProposeIdeaPage /> },
        { path: "/ideas/:id", element: <IdeaDetailPage /> },
        { path: "/login", element: <LoginPage /> },
        { path: "/join", element: <JoinPage /> },
        { path: "/profile", element: <ProfilePage /> },
        { path: "/my-ideas", element: <MyIdeasPage /> },
        { path: "/my-ideas/:id/edit", element: <EditIdeaPage /> },
        { path: "/admin", element: <AdminPage /> },
        { path: "/admin/ideas/:id", element: <AdminIdeaPage /> },
        ...(import.meta.env.DEV
          ? [{ path: "/styleguide", element: <StyleGuidePage /> }]
          : []),
        { path: "*", element: <NotFoundPage /> },
      ],
    },
  ])
}

export const router = createAppRouter()
