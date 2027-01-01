/** SteadyHome mark: the room in miniature, a teal wall over a pale floor with the yellow tape line and a chair. */
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="0" y="0" width="32" height="22" fill="#0e4a50" />
      <rect x="0" y="22" width="32" height="10" fill="#efe9dc" />
      <rect x="3" y="25" width="26" height="3" fill="#f2c230" />
      <path d="M11 8v14M11 16h9v6" fill="none" stroke="#fff" strokeWidth="2.4" />
      <rect x="0.75" y="0.75" width="30.5" height="30.5" fill="none" stroke="#12181b" strokeWidth="1.5" />
    </svg>
  );
}
