import { Suspense, lazy } from "react"
import { createBrowserRouter, type RouteObject } from "react-router"
import AppLayout from "@/components/AppLayout"
import PageSkeleton from "@/components/PageSkeleton"
import JoinPage from "@/features/auth/JoinPage"
import LoginPage from "@/features/auth/LoginPage"
import FeedPage from "@/features/ideas/FeedPage"
import IdeaDetailPage from "@/features/ideas/IdeaDetailPage"
import StyleGuidePage from "@/features/styleguide/StyleGuidePage"
import GuestOnly from "@/routes/GuestOnly"
import NotFoundPage from "@/routes/NotFoundPage"
import RequireAdmin from "@/routes/RequireAdmin"
import RouteErrorPage from "@/routes/RouteErrorPage"
import RequireAuth from "@/routes/RequireAuth"

const AdminDashboardPage = lazy(
  () => import("@/features/admin/AdminDashboardPage"),
)
const AdminIdeaPage = lazy(() => import("@/features/admin/AdminIdeaPage"))
const ProfilePage = lazy(() => import("@/features/profile/ProfilePage"))
const MemberProfilePage = lazy(
  () => import("@/features/members/MemberProfilePage"),
)
const MyIdeasPage = lazy(() => import("@/features/my-ideas/MyIdeasPage"))
const EditIdeaPage = lazy(() => import("@/features/my-ideas/EditIdeaPage"))
const ProposeIdeaPage = lazy(
  () => import("@/features/ideas/ProposeIdeaPage"),
)

function suspended(element: React.ReactNode) {
  return <Suspense fallback={<PageSkeleton />}>{element}</Suspense>
}

export const appRoutes: RouteObject[] = [
  {
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: "/", element: <FeedPage /> },
      { path: "/ideas/:id", element: <IdeaDetailPage /> },
      {
        path: "/members/:id",
        element: suspended(<MemberProfilePage />),
      },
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
          {
            path: "/profile",
            element: suspended(<ProfilePage />),
          },
          {
            path: "/my-ideas",
            element: suspended(<MyIdeasPage />),
          },
          {
            path: "/ideas/new",
            element: suspended(<ProposeIdeaPage />),
          },
          {
            path: "/my-ideas/:id/edit",
            element: suspended(<EditIdeaPage />),
          },
        ],
      },
      {
        element: <RequireAdmin />,
        children: [
          {
            path: "/admin",
            element: suspended(<AdminDashboardPage />),
          },
          {
            path: "/admin/ideas/:id",
            element: suspended(<AdminIdeaPage />),
          },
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
