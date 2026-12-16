import { Link } from "react-router"
import ErrorState from "@/components/ErrorState"
import PageHero from "@/components/PageHero"
import { IdCardIllustration } from "@/components/illustrations"
import { useCurrentUser } from "@/features/auth/useCurrentUser"
import { viewerIdFromUser } from "@/features/ideas/keys"
import { useDocumentTitle } from "@/lib/useDocumentTitle"
import ProfileDetailsForm from "@/features/profile/ProfileDetailsForm"
import ProfilePhotoSection from "@/features/profile/ProfilePhotoSection"
import ProfileSkeleton from "@/features/profile/ProfileSkeleton"
import { useProfile } from "@/features/profile/useProfile"

function ProfilePage() {
  useDocumentTitle("My profile - IdeaHub")

  const { user } = useCurrentUser()
  const viewerId = viewerIdFromUser(user)
  const profileQuery = useProfile(viewerId)
  const profile = profileQuery.data

  return (
    <div>
      <PageHero
        title="My profile"
        subtitle="Tell the community a little about yourself."
        tone="lavender"
        illustration={<IdCardIllustration className="w-32" />}
      />

      {profileQuery.isPending ? (
        <ProfileSkeleton />
      ) : profileQuery.isError || !profile ? (
        <div className="mt-6">
          <ErrorState onRetry={() => void profileQuery.refetch()} />
        </div>
      ) : (
        <div className="mt-6 rounded-[14px] border border-ink bg-card p-6 shadow-hard sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <ProfilePhotoSection profile={profile} viewerId={viewerId} />
            {profile.id != null ? (
              <Link
                to={`/members/${profile.id}`}
                className="inline-flex min-h-[40px] items-center rounded-full border border-ink bg-lavender px-4 text-sm font-medium text-ink hover:bg-lavender/70 focus-visible:ring-2 focus-visible:ring-ink focus-visible:outline-none"
              >
                View public profile
              </Link>
            ) : null}
          </div>

          <div className="my-6 border-t border-ink/15" />

          <ProfileDetailsForm profile={profile} viewerId={viewerId} />
        </div>
      )}
    </div>
  )
}

export default ProfilePage
