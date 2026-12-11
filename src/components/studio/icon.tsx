import type { SVGProps } from "react";

const forms = {
  aperture: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m14.31 8 5.74 9.94M9.69 8h11.48M7.38 12l5.74-9.94M9.69 16 3.95 6.06M14.31 16H2.83M16.62 12l-5.74 9.94" />
    </>
  ),
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  outward: <path d="M6 18 18 6M7 6h11v11" />,
  plus: <path d="M12 5v14M5 12h14" />,
  folder: (
    <path d="M3 6a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" />
  ),
  frame: (
    <>
      <path d="M8 3H4v4m12-4h4v4M4 17v4h4m12-4v4h-4" />
      <circle cx="12" cy="12" r="3.5" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5.5-9 5.5-9-5.5Zm-9 10 9 5.5 9-5.5M3 17l9 5 9-5" />
    </>
  ),
  contact: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="1" />
      <path d="M3 11h18M10 4v16" />
    </>
  ),
  check: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  image: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="9" r="1" />
      <path d="m3 17 5-5 3 3 4-5 6 7" />
    </>
  ),
  book: (
    <>
      <path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1Zm0 0v14" />
    </>
  ),
  flag: (
    <>
      <path d="M5 21V4m0 0c5-3 9 3 14 0v9c-5 3-9-3-14 0" />
    </>
  ),
};
type IconName = keyof typeof forms;
export function StudioIcon({
  name,
  ...props
}: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {forms[name]}
    </svg>
  );
}
