interface PencilPaperIllustrationProps {
  className?: string
}

function PencilPaperIllustration({ className }: PencilPaperIllustrationProps) {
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
      <ellipse
        cx="100"
        cy="84"
        rx="72"
        ry="54"
        strokeDasharray="0.5 6"
      />
      <rect x="56" y="36" width="84" height="96" rx="4" fill="white" />
      <path d="M70 60 H112 M70 76 H124 M70 92 H104 M70 108 H118" />
      <path d="M124 36 L156 20 L168 34 L136 52 Z" fill="var(--lavender)" />
      <path d="M124 36 L112 60 L136 52 Z" fill="var(--peach)" />
      <path d="M156 20 L168 34 L160 42 L148 28 Z" fill="var(--lime)" />
      <path d="M36 46 V58 M30 52 H42" />
      <path d="M172 96 V108 M166 102 H178" />
    </svg>
  )
}

export default PencilPaperIllustration
