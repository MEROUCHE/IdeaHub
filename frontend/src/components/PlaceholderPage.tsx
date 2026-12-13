interface PlaceholderPageProps {
  title: string
}

function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <div className="rounded-[14px] border border-ink bg-lavender px-6 py-10 shadow-hard">
      <h1 className="font-serif text-5xl font-bold text-ink">{title}</h1>
    </div>
  )
}

export default PlaceholderPage
