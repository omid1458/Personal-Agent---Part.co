export function FaceGlyph({check=false}:{check?:boolean}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="face-glyph"
      width="80"
      height="80"
      viewBox="0 0 80 80"
      fill="none"
      stroke="currentColor"
      strokeWidth={4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <g className="face-corners">
        <path d="M6 24V17A11 11 0 0 1 17 6H24" />
        <path d="M56 6H63A11 11 0 0 1 74 17V24" />
        <path d="M74 56V63A11 11 0 0 1 63 74H56" />
        <path d="M24 74H17A11 11 0 0 1 6 63V56" />
      </g>
      {check ? (
        <g className="face-check">
          <path d="M22 40L34 52L58 28" />
        </g>
      ) : (
        <g className="face-lines">
          <path d="M26 27V34" />
          <path d="M54 27V34" />
          <path d="M41 32V42Q41 45 38 45H36" />
          <path d="M27 53C34 60 46 60 53 53" />
        </g>
      )}
    </svg>
  )
}
