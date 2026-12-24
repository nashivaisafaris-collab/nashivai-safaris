import React from 'react'

export function AfricaIcon({
  size = 16,
  className = '',
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="0.65"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M6.7 2L10 1.6L10.2 2.7L12 2.8L13.2 3.2L14.7 3.3L15.4 4.1L16.2 6L17.9 8.5L20 8.6L19.4 10L17.6 12.4L17.1 13.1L17 14.9L17.2 16.1L15.7 18.6L15 19.2L13.8 21.1L12 21.6L11.7 21.5L10.8 18.3L10.1 16.7L10.4 14.4L9.4 12.2L9.4 10.8L8 10.2L6.3 10.5L5.1 10.7L3.7 9.3L2.9 7.9L3.5 6.1L4.6 4.3L5.6 3.2L6.7 2Z" />
      <path d="M19.5 15.3L19.6 16.3L19.1 17.2L18.3 18.9L17.6 19L17.7 17.8L18.4 16.4L19.5 15.3Z" />
    </svg>
  )
}
