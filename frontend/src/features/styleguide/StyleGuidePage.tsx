import Avatar from "@/components/Avatar"
import CategoryTag from "@/components/CategoryTag"
import { AdminPanelIllustration } from "@/components/illustrations"
import {
  ListSkeleton,
  TableRowsSkeleton,
} from "@/components/skeletons"
import FormShowcase from "@/features/styleguide/FormShowcase"
import IdeaCardShowcase from "@/features/styleguide/IdeaCardShowcase"
import StyleGuideLayoutShowcase from "@/features/styleguide/StyleGuideLayoutShowcase"
import PageHero from "@/components/PageHero"
import StatusBadge from "@/components/StatusBadge"
import { CATEGORIES } from "@/lib/categories"
import { useDocumentTitle } from "@/lib/useDocumentTitle"
import { STATUS_ORDER } from "@/lib/status"

const AVATAR_IMAGE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23E4D0F9'/%3E%3Ccircle cx='50' cy='50' r='28' fill='%23F8B898'/%3E%3C/svg%3E"

function StyleGuidePage() {
  useDocumentTitle("Styleguide - IdeaHub")

  return (
    <div className="space-y-10">
      <h1 className="font-serif text-5xl font-bold text-ink">Styleguide</h1>

      <section>
        <h2 className="font-mono text-xs text-ink/70">AVATAR</h2>
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <Avatar name="Amina Kaci" size="sm" />
          <Avatar name="Amina Kaci" size="md" />
          <Avatar name="Amina Kaci" size="lg" />
          <Avatar name="Amina Kaci" size="sm" avatarUrl={AVATAR_IMAGE} />
          <Avatar name="Amina Kaci" size="md" avatarUrl={AVATAR_IMAGE} />
          <Avatar name="Amina Kaci" size="lg" avatarUrl={AVATAR_IMAGE} />
        </div>
      </section>

      <section>
        <h2 className="font-mono text-xs text-ink/70">CATEGORY TAG</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {CATEGORIES.map((category) => (
            <CategoryTag key={category} category={category} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-mono text-xs text-ink/70">STATUS BADGE</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {STATUS_ORDER.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-mono text-xs text-ink/70">PAGE HERO</h2>
        <div className="mt-4 space-y-6">
          <PageHero
            titleAs="h2"
            title="My profile"
            subtitle="Tell the community a little about yourself."
            tone="lavender"
          />
          <PageHero
            titleAs="h2"
            title="Propose an idea"
            subtitle="Great ideas begin with a clear description of the problem."
            tone="lime"
          />
          <PageHero
            titleAs="h2"
            title="Admin dashboard"
            subtitle="Review proposals and manage what goes live."
            tone="ink"
            badge={
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-2.5 py-1 font-mono text-xs text-ink">
                <span
                  className="size-1.5 rounded-full bg-ink"
                  aria-hidden="true"
                />
                Live
              </span>
            }
            illustration={<AdminPanelIllustration className="w-36" />}
          />
        </div>
      </section>

      <StyleGuideLayoutShowcase />

      <section>
        <h2 className="font-mono text-xs text-ink/70">IDEA CARD</h2>
        <div className="mt-4">
          <IdeaCardShowcase />
        </div>
      </section>

      <section>
        <h2 className="font-mono text-xs text-ink/70">FORMS AND STATES</h2>
        <div className="mt-4">
          <FormShowcase />
        </div>
      </section>

      <section>
        <h2 className="font-mono text-xs text-ink/70">SKELETONS</h2>
        <div className="mt-4 space-y-6">
          <ListSkeleton count={2} />
          <TableRowsSkeleton rows={3} columns={4} />
        </div>
      </section>
    </div>
  )
}

export default StyleGuidePage
