// Offset the same tile three times to echo Orbit's stacked skill cards.
export function OrbitArt() {
  return (
    <svg
      className="orbit-art"
      viewBox="0 0 440 266"
      aria-hidden="true"
      fill="none"
    >
      <g stroke="#ddd9ff" opacity=".5" strokeDasharray="4 6">
        <ellipse
          cx="220"
          cy="139"
          rx="210"
          ry="71"
          transform="rotate(-12 220 139)"
        />
        <ellipse
          cx="220"
          cy="139"
          rx="200"
          ry="68"
          transform="rotate(14 220 139)"
        />
      </g>
      {["#9085f9", "#c1baff", "#f8f7ff"].map((color, i) => (
        <g
          key={color}
          transform={"translate(0 " + (112 - 44 * i) + ")"}
          stroke="#edeaff"
          strokeWidth="2"
          strokeLinejoin="round"
        >
          <path d="M88 63L220 5 352 63V84L220 144 88 84Z" fill="#7b70e8" />
          <path d="M88 63L220 123 352 63 220 5Z" fill={color} />
          <path d="M220 123V144" />
        </g>
      ))}
      <path
        d="M184 88L213 103 259 71"
        stroke="#5045d6"
        strokeWidth="13"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g fill="#f7f6ff">
        <path d="M63 35Q66 52 80 52Q66 54 63 70Q61 54 46 52Q61 51 63 35M374 164Q376 179 390 180Q376 182 374 195Q372 182 358 180Q372 178 374 164" />
        <circle cx="61" cy="204" r="5" />
        <circle cx="385" cy="69" r="4" />
      </g>
    </svg>
  );
}
