import { lazy } from "react"

const AdminDashboardPage = lazy(
  () => import("@/features/admin/AdminDashboardPage"),
)
const AdminIdeaPage = lazy(() => import("@/features/admin/AdminIdeaPage"))
const IdeaDetailPage = lazy(() => import("@/features/ideas/IdeaDetailPage"))
const JoinPage = lazy(() => import("@/features/auth/JoinPage"))
const LoginPage = lazy(() => import("@/features/auth/LoginPage"))
const ProfilePage = lazy(() => import("@/features/profile/ProfilePage"))
const MemberProfilePage = lazy(
  () => import("@/features/members/MemberProfilePage"),
)
const MyIdeasPage = lazy(() => import("@/features/my-ideas/MyIdeasPage"))
const EditIdeaPage = lazy(() => import("@/features/my-ideas/EditIdeaPage"))
const ProposeIdeaPage = lazy(
  () => import("@/features/ideas/ProposeIdeaPage"),
)

export {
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
}
