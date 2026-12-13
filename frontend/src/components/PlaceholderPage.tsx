interface PlaceholderPageProps {
  title: string
}

function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <main className="mx-auto w-full max-w-[1040px] px-4 py-10">
      <div className="rounded-[14px] border border-ink bg-lavender px-6 py-10 shadow-hard">
        <h1 className="font-serif text-5xl font-bold text-ink">{title}</h1>
      </div>
    </main>
  )
}

export default PlaceholderPage
