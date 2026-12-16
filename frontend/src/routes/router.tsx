import { Suspense, lazy, type ReactNode } from "react"
import { createBrowserRouter, type RouteObject } from "react-router"
import AppLayout from "@/components/AppLayout"
import PageSkeleton from "@/components/PageSkeleton"
import FeedPage from "@/features/ideas/FeedPage"
import GuestOnly from "@/routes/GuestOnly"
import {
  AdminDashboardPage,
  AdminIdeaPage,
  EditIdeaPage,
  IdeaDetailPage,
  JoinPage,
  LoginPage,
  MemberProfilePage,
  MyIdeasPage,
  ProfilePage,
  ProposeIdeaPage,
} from "@/routes/lazyPages"
import NotFoundPage from "@/routes/NotFoundPage"
import RequireAdmin from "@/routes/RequireAdmin"
import RequireAuth from "@/routes/RequireAuth"
import RouteErrorPage from "@/routes/RouteErrorPage"

const StyleGuidePage = import.meta.env.DEV
  ? lazy(() => import("@/features/styleguide/StyleGuidePage"))
  : null

function suspended(element: ReactNode) {
  return <Suspense fallback={<PageSkeleton />}>{element}</Suspense>
}

export const appRoutes: RouteObject[] = [
  {
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: "/", element: <FeedPage /> },
      {
        path: "/ideas/:id",
        element: suspended(<IdeaDetailPage />),
      },
      {
        path: "/members/:id",
        element: suspended(<MemberProfilePage />),
      },
      {
        element: <GuestOnly />,
        children: [
          { path: "/login", element: suspended(<LoginPage />) },
          { path: "/join", element: suspended(<JoinPage />) },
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
      ...(StyleGuidePage
        ? [{ path: "/styleguide", element: suspended(<StyleGuidePage />) }]
        : []),
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]

export function createAppRouter() {
  return createBrowserRouter(appRoutes)
}

export const router = createAppRouter()
