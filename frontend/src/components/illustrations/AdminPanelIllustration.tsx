interface AdminPanelIllustrationProps {
  className?: string
}

function AdminPanelIllustration({ className }: AdminPanelIllustrationProps) {
  return (
    <svg
      viewBox="0 0 200 160"
      className={className}
      aria-hidden="true"
      fill="none"
      stroke="var(--ink)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle
        cx="100"
        cy="80"
        r="63"
        strokeDasharray="0.5 6"
      />
      <circle cx="100" cy="80" r="54" fill="var(--lavender)" />
      <rect x="58" y="48" width="84" height="64" rx="6" fill="white" />
      <path d="M58 64 H142" />
      <circle cx="68" cy="56" r="2" fill="var(--ink)" stroke="none" />
      <circle cx="78" cy="56" r="2" fill="var(--ink)" stroke="none" />
      <circle cx="88" cy="56" r="2" fill="var(--ink)" stroke="none" />
      <path d="M70 80 H130 M70 93 H130 M70 106 H130" />
      <circle cx="90" cy="80" r="5" fill="var(--lime)" />
      <circle cx="112" cy="93" r="5" fill="var(--peach)" />
      <circle cx="82" cy="106" r="5" fill="white" />
      <path d="M44 74 V86 M38 80 H50" />
      <path d="M156 74 V86 M150 80 H162" />
    </svg>
  )
}

export default AdminPanelIllustration
