type P = { size?: number };
const base = (size = 24) => ({ width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true });

export const IconPencil = ({ size }: P) => (<svg {...base(size)}><path d="M4 20l4-1 11-11-3-3L5 16l-1 4z" /><path d="M14 6l3 3" /></svg>);
export const IconTarget = ({ size }: P) => (<svg {...base(size)}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="0.8" fill="currentColor" /></svg>);
export const IconHeart = ({ size }: P) => (<svg {...base(size)}><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" /></svg>);
export const IconCamera = ({ size }: P) => (<svg {...base(size)}><path d="M4 8h3l2-2h6l2 2h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>);
export const IconBook = ({ size }: P) => (<svg {...base(size)}><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z" /><path d="M4 19V5M8 7h7M8 11h7" /></svg>);
export const IconChart = ({ size }: P) => (<svg {...base(size)}><path d="M4 20V4M4 20h16" /><path d="M8 16v-4M12 16V8M16 16v-6" /></svg>);
export const IconStar = ({ size }: P) => (<svg {...base(size)}><path d="M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6L12 16.5 6.6 19.4l1.2-6L3.4 9.3l6-.7z" /></svg>);
export const IconSpark = ({ size }: P) => (<svg {...base(size)}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" /></svg>);
export const IconLock = ({ size }: P) => (<svg {...base(size)}><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 018 0v3" /></svg>);
export const IconGift = ({ size }: P) => (<svg {...base(size)}><rect x="4" y="9" width="16" height="11" rx="1" /><path d="M2 9h20M12 9v11M12 9S10 4 7.5 5 9 9 12 9zm0 0s2-5 4.5-4S15 9 12 9z" /></svg>);
export const IconLeft = ({ size }: P) => (<svg {...base(size)}><path d="M15 6l-6 6 6 6" /></svg>);
export const IconRight = ({ size }: P) => (<svg {...base(size)}><path d="M9 6l6 6-6 6" /></svg>);
export const IconArrow = ({ size = 18 }: P) => (<svg {...base(size)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>);
export const IconCheck = ({ size }: P) => (<svg {...base(size)}><path d="M5 12.5l4.5 4.5L19 7" /></svg>);
export const IconShield = ({ size }: P) => (<svg {...base(size)}><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /><path d="M9 12l2 2 4-4" /></svg>);
export const IconUsers = ({ size }: P) => (<svg {...base(size)}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0113 0" /><circle cx="17" cy="9" r="2.5" /><path d="M16 14.5a5 5 0 015.5 5.5" /></svg>);
