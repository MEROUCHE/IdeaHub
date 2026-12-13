interface PlusCardIllustrationProps {
  className?: string
}

function PlusCardIllustration({ className }: PlusCardIllustrationProps) {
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
      <ellipse cx="100" cy="84" rx="72" ry="52" strokeDasharray="0.5 6" />
      <rect x="48" y="62" width="104" height="62" rx="6" fill="var(--lavender)" />
      <rect x="62" y="44" width="104" height="62" rx="6" fill="white" />
      <path
        d="M106 58 H122 V70 H134 V86 H122 V98 H106 V86 H94 V70 H106 Z"
        fill="var(--peach)"
      />
      <path d="M54 134 H152" />
      <path d="M34 38 V50 M28 44 H40" />
      <path d="M170 116 V128 M164 122 H176" />
    </svg>
  )
}

export default PlusCardIllustration
