interface BoxesIllustrationProps {
  className?: string
}

function BoxesIllustration({ className }: BoxesIllustrationProps) {
  return (
    <svg
      viewBox="0 0 200 160"
      className={className}
      aria-hidden="true"
      data-illustration="boxes"
      fill="none"
      stroke="var(--ink)"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse
        cx="100"
        cy="86"
        rx="80"
        ry="56"
        strokeDasharray="0.5 6"
      />
      <path d="M34 92 L46 78 H90 L78 92 Z" fill="var(--peach)" />
      <rect x="34" y="92" width="44" height="36" fill="var(--peach)" />
      <path d="M78 92 L90 78 V114 L78 128 Z" fill="var(--peach)" />
      <path d="M92 62 L102 50 H142 L132 62 Z" fill="white" />
      <rect x="92" y="62" width="40" height="34" fill="white" />
      <path d="M132 62 L142 50 V84 L132 96 Z" fill="white" />
      <path d="M136 94 L146 82 H186 L176 94 Z" fill="var(--lime)" />
      <rect x="136" y="94" width="40" height="34" fill="var(--lime)" />
      <path d="M176 94 L186 82 V116 L176 128 Z" fill="var(--lime)" />
      <path d="M28 46 V58 M22 52 H34" />
      <path d="M174 36 L177 43 L184 46 L177 49 L174 56 L171 49 L164 46 L171 43 Z" fill="var(--peach)" />
    </svg>
  )
}

export default BoxesIllustration
