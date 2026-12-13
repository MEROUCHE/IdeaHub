import { createBrowserRouter, type RouteObject } from "react-router"
import AppLayout from "@/components/AppLayout"
import AdminIdeaPage from "@/features/admin/AdminIdeaPage"
import AdminDashboardPage from "@/features/admin/AdminDashboardPage"
import JoinPage from "@/features/auth/JoinPage"
import LoginPage from "@/features/auth/LoginPage"
import EditIdeaPage from "@/features/my-ideas/EditIdeaPage"
import FeedPage from "@/features/ideas/FeedPage"
import IdeaDetailPage from "@/features/ideas/IdeaDetailPage"
import MyIdeasPage from "@/features/my-ideas/MyIdeasPage"
import ProposeIdeaPage from "@/features/ideas/ProposeIdeaPage"
import ProfilePage from "@/features/profile/ProfilePage"
import StyleGuidePage from "@/features/styleguide/StyleGuidePage"
import GuestOnly from "@/routes/GuestOnly"
import NotFoundPage from "@/routes/NotFoundPage"
import RequireAdmin from "@/routes/RequireAdmin"
import RouteErrorPage from "@/routes/RouteErrorPage"
import RequireAuth from "@/routes/RequireAuth"

export const appRoutes: RouteObject[] = [
  {
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: "/", element: <FeedPage /> },
      { path: "/ideas/:id", element: <IdeaDetailPage /> },
      {
        element: <GuestOnly />,
        children: [
          { path: "/login", element: <LoginPage /> },
          { path: "/join", element: <JoinPage /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          { path: "/profile", element: <ProfilePage /> },
          { path: "/my-ideas", element: <MyIdeasPage /> },
          { path: "/ideas/new", element: <ProposeIdeaPage /> },
          { path: "/my-ideas/:id/edit", element: <EditIdeaPage /> },
        ],
      },
      {
        element: <RequireAdmin />,
        children: [
          { path: "/admin", element: <AdminDashboardPage /> },
          { path: "/admin/ideas/:id", element: <AdminIdeaPage /> },
        ],
      },
      ...(import.meta.env.DEV
        ? [{ path: "/styleguide", element: <StyleGuidePage /> }]
        : []),
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]

export function createAppRouter() {
  return createBrowserRouter(appRoutes)
}

export const router = createAppRouter()
