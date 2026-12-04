export function BrandLogo({ size = 38 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        fill="#0a0d0a"
        stroke="var(--gold)"
        strokeWidth="4"
      />
      <rect x="46" y="6" width="12" height="12" fill="#F2A03D" />
      <rect x="30" y="6" width="4" height="12" fill="#05AFF2" />
      <rect x="30" y="46" width="4" height="12" fill="#05AFF2" />
      <rect x="6" y="30" width="12" height="4" fill="#05AFF2" />
      <rect x="46" y="30" width="12" height="4" fill="#05AFF2" />
      <path d="M14 14 H36 V20 H20 V44 H44 V36 H50 V50 H14 Z" fill="#F2E8D5" />
      <rect x="26" y="26" width="12" height="12" fill="#54D930" />
    </svg>
  );
}
