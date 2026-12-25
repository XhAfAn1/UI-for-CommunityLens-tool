import React from 'react';

// Content Credentials "cr" pin icon: a circle with a squared-off bottom-left corner
export const CRIcon = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path
      d="M2.25 12 A9.75 9.75 0 0 1 12 2.25 A9.75 9.75 0 0 1 21.75 12 A9.75 9.75 0 0 1 12 21.75 H2.25 Z"
      fill="none"
      stroke="#000"
      strokeWidth="2.25"
      strokeLinejoin="round"
    />
    <text
      x="12"
      y="15.4"
      textAnchor="middle"
      fontFamily="'Inter', 'Segoe UI', Arial, sans-serif"
      fontSize="10"
      fontWeight="700"
      fill="#000"
    >
      cr
    </text>
  </svg>
);

const ContentCredentialsBadge = ({ id, label = 'AI-generated', onClick }) => (
  <button
    id={id}
    onClick={onClick}
    className="flex items-center gap-2 pl-2 pr-4 py-1.5 rounded-full bg-white border border-gray-200 shadow-md transition-all hover:scale-[1.02] hover:shadow-lg active:scale-95 text-left"
    style={{ fontFamily: "'Inter', 'Segoe UI', sans-serif" }}
  >
    <CRIcon size={28} />
    <span className="flex flex-col leading-tight">
      <span className="text-[13px] font-semibold text-[#1a1a1a]">Content Credentials</span>
      <span className="text-[12px] font-normal text-[#3b5bdb]">{label}</span>
    </span>
  </button>
);

export default ContentCredentialsBadge;
