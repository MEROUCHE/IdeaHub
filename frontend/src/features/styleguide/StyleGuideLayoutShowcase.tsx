import Footer from "@/components/Footer"
import Header from "@/components/Header"
import PageHero from "@/components/PageHero"
import {
  AdminPanelIllustration,
  BoxesIllustration,
  DoorIllustration,
  IdCardIllustration,
  PencilPaperIllustration,
  PlusCardIllustration,
} from "@/components/illustrations"

function StyleGuideLayoutShowcase() {
  return (
    <>
      <section>
        <h2 className="font-mono text-xs text-ink/70">HEADER</h2>
        <div className="mt-4 space-y-4">
          <div>
            <p className="mb-2 font-mono text-xs text-ink/70">VISITOR</p>
            <Header user={null} onSignOut={() => undefined} />
          </div>
          <div>
            <p className="mb-2 font-mono text-xs text-ink/70">MEMBER</p>
            <Header
              user={{
                username: "mehdi",
                fullName: "Bouchachi Mehdi",
                avatarUrl: null,
                role: "MEMBER",
              }}
              onSignOut={() => undefined}
            />
          </div>
          <div>
            <p className="mb-2 font-mono text-xs text-ink/70">ADMIN</p>
            <Header
              user={{
                username: "ideahub-owner",
                fullName: null,
                avatarUrl: null,
                role: "ADMIN",
              }}
              onSignOut={() => undefined}
            />
          </div>
        </div>
      </section>

      <section>
        <h2 className="font-mono text-xs text-ink/70">ILLUSTRATIONS</h2>
        <div className="mt-4 space-y-6">
          <PageHero
            titleAs="h2"
            title="Welcome back."
            subtitle="Log in to pick up where you left off."
            tone="lavender"
            illustration={<DoorIllustration className="w-40" />}
          />
          <PageHero
            titleAs="h2"
            title="My profile"
            subtitle="Tell the community a little about yourself."
            tone="lavender"
            illustration={<IdCardIllustration className="w-40" />}
          />
          <PageHero
            titleAs="h2"
            title="Join IdeaHub"
            subtitle="Share proposals, vote, and join the discussion."
            tone="lime"
            illustration={<PlusCardIllustration className="w-40" />}
          />
          <PageHero
            titleAs="h2"
            title="Propose an idea"
            subtitle="Great ideas begin with a clear description of the problem."
            tone="lime"
            illustration={<PencilPaperIllustration className="w-40" />}
          />
          <PageHero
            titleAs="h2"
            title="Admin dashboard"
            subtitle="Review proposals and manage what goes live."
            tone="ink"
            illustration={<AdminPanelIllustration className="w-36" />}
          />
          <PageHero
            titleAs="h2"
            title="Ideas travel further together."
            tone="lavender"
            illustration={<BoxesIllustration className="w-44" />}
          />
        </div>
      </section>

      <section>
        <h2 className="font-mono text-xs text-ink/70">FOOTER</h2>
        <div className="mt-4">
          <Footer />
        </div>
      </section>
    </>
  )
}

export default StyleGuideLayoutShowcase
