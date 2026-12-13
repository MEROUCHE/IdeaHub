interface DoorIllustrationProps {
  className?: string
}

function DoorIllustration({ className }: DoorIllustrationProps) {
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
        ry="52"
        strokeDasharray="0.5 6"
      />
      <path d="M58 42 L128 30 V122 L58 134 Z" fill="var(--lavender)" />
      <path d="M70 54 L116 46 V114 L70 122 Z" fill="white" />
      <path d="M116 46 L138 56 V124 L116 114 Z" fill="var(--lime)" />
      <circle cx="126" cy="88" r="2" fill="var(--ink)" stroke="none" />
      <path d="M84 84 H102 M96 77 L103 84 L96 91" />
      <path d="M28 52 V66 M21 59 H35" />
      <path d="M168 104 V116 M162 110 H174" />
    </svg>
  )
}

export default DoorIllustration
