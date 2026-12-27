import type React from 'react'

export function WorktreeSplitIcon({ className }: { className?: string }): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 128 128"
      fill="none"
      stroke="currentColor"
      strokeWidth={4.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <rect x="37" y="5" width="54" height="54" rx="11" />
      <path d="M51 20 V45" />
      <path d="M51 32 H70 C75 32 78 28 78 23" />
      <circle cx="51" cy="17" r="5.5" />
      <circle cx="78" cy="17" r="5.5" />
      <circle cx="51" cy="48" r="5.5" />
      <path d="M64 59 V68 C64 72 61 75 57 75 H32 C28 75 26 78 26 82 V85" />
      <path d="M64 68 C64 72 67 75 71 75 H96 C100 75 102 78 102 82 V85" />
      <path d="M9 91 V84 C9 81 11 80 14 80 H25 L30 85 H47 C51 85 53 87 53 91 V112 C53 115 51 117 48 117 H14 C11 117 9 115 9 112 Z" />
      <path d="M75 91 V84 C75 81 77 80 80 80 H91 L96 85 H113 C117 85 119 87 119 91 V112 C119 115 117 117 114 117 H80 C77 117 75 115 75 112 Z" />
    </svg>
  )
}
