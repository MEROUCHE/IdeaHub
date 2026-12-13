interface IdCardIllustrationProps {
  className?: string
}

function IdCardIllustration({ className }: IdCardIllustrationProps) {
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
        rx="74"
        ry="52"
        strokeDasharray="0.5 6"
      />
      <rect x="42" y="54" width="116" height="70" rx="8" fill="white" />
      <rect x="88" y="44" width="24" height="18" rx="4" fill="var(--lime)" />
      <circle cx="72" cy="89" r="16" fill="var(--peach)" />
      <circle cx="72" cy="84" r="5" fill="white" stroke="none" />
      <path d="M62 100 Q72 90 82 100" fill="white" stroke="none" />
      <path d="M100 76 H142 M100 90 H128 M100 104 H136" />
      <path d="M32 44 V56 M26 50 H38" />
      <path d="M170 116 V128 M164 122 H176" />
    </svg>
  )
}

export default IdCardIllustration
