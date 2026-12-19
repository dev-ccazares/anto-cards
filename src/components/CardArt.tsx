import type { ReactNode } from 'react'
import type { CardArtId } from '../types/game'
import { cn } from '../utils/cn'

const eyes = (cx1 = 25, cx2 = 39, cy = 33, color = '#3d2a35') => (
  <>
    <circle cx={cx1} cy={cy} r="2.4" fill={color} />
    <circle cx={cx2} cy={cy} r="2.4" fill={color} />
    <circle cx={cx1 - 0.8} cy={cy - 0.9} r="0.8" fill="#fff" />
    <circle cx={cx2 - 0.8} cy={cy - 0.9} r="0.8" fill="#fff" />
  </>
)

const smile = (y = 43, color = '#3d2a35', width = 3.2) => (
  <path
    d={`M${32 - width} ${y}q${width} 3.2 ${width * 2} 0`}
    fill="none"
    stroke={color}
    strokeWidth="2"
    strokeLinecap="round"
  />
)

const cheeks = (color = '#ffb3c6') => (
  <>
    <circle cx="17" cy="40" r="3.4" fill={color} opacity=".75" />
    <circle cx="47" cy="40" r="3.4" fill={color} opacity=".75" />
  </>
)

const ART: Record<CardArtId, () => ReactNode> = {
  bear: () => (
    <>
      <circle cx="16" cy="19" r="9" fill="#b98255" />
      <circle cx="48" cy="19" r="9" fill="#b98255" />
      <circle cx="16" cy="19" r="4.5" fill="#f6c9a8" />
      <circle cx="48" cy="19" r="4.5" fill="#f6c9a8" />
      <circle cx="32" cy="36" r="18" fill="#d9a06c" />
      <ellipse cx="32" cy="42" rx="9.5" ry="7.5" fill="#f6d7bd" />
      {eyes(25, 39, 33)}
      <ellipse cx="32" cy="39.5" rx="3.2" ry="2.4" fill="#4a2d23" />
      {smile(44.5, '#4a2d23', 3.5)}
    </>
  ),
  bunny: () => (
    <>
      <ellipse cx="23" cy="16" rx="6" ry="13" fill="#f7f2f5" />
      <ellipse cx="41" cy="16" rx="6" ry="13" fill="#f7f2f5" />
      <ellipse cx="23" cy="17" rx="2.8" ry="8.5" fill="#ffc1d5" />
      <ellipse cx="41" cy="17" rx="2.8" ry="8.5" fill="#ffc1d5" />
      <circle cx="32" cy="38" r="17" fill="#f7f2f5" />
      {eyes(25, 39, 35)}
      <path d="M29.8 39.5q2.2-2 4.4 0q-2.2 2.6-4.4 0Z" fill="#f48eaa" />
      <path d="M27.5 43.5q1.2 1.8 2.4 0M34.1 43.5q1.2 1.8 2.4 0" fill="none" stroke="#c07a94" strokeWidth="1.7" strokeLinecap="round" />
      {cheeks('#ffc1d5')}
    </>
  ),
  cat: () => (
    <>
      <path d="M13 26 15 9l13 9Z" fill="#f2a45c" />
      <path d="M51 26 49 9 36 18Z" fill="#f2a45c" />
      <path d="M17 22 17.6 14l7 4.8Z" fill="#ffc6cf" />
      <path d="M47 22 46.4 14l-7 4.8Z" fill="#ffc6cf" />
      <circle cx="32" cy="36" r="18" fill="#f2a45c" />
      <ellipse cx="32" cy="42" rx="10" ry="7" fill="#fff2e6" />
      {eyes(24.5, 39.5, 33, '#4a2d23')}
      <path d="M29.5 38.5h5L32 41.5Z" fill="#e8788f" />
      <path d="M32 41.5q-2 2.4-4 1M32 41.5q2 2.4 4 1" fill="none" stroke="#4a2d23" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M11 36h7M11 40h7M46 36h7M46 40h7" stroke="#fff2e6" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  frog: () => (
    <>
      <circle cx="19" cy="19" r="9" fill="#7fce8b" />
      <circle cx="45" cy="19" r="9" fill="#7fce8b" />
      <circle cx="19" cy="19" r="5.2" fill="#fff" />
      <circle cx="45" cy="19" r="5.2" fill="#fff" />
      <circle cx="20" cy="20" r="2.4" fill="#2f4b36" />
      <circle cx="44" cy="20" r="2.4" fill="#2f4b36" />
      <ellipse cx="32" cy="37" rx="19" ry="16" fill="#9ade9f" />
      {cheeks('#ffb3c6')}
      <path d="M21 38q11 9 22 0" fill="none" stroke="#2f4b36" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  panda: () => (
    <>
      <circle cx="15" cy="18" r="9" fill="#3d3540" />
      <circle cx="49" cy="18" r="9" fill="#3d3540" />
      <circle cx="32" cy="36" r="18" fill="#fff" />
      <ellipse cx="23" cy="34" rx="6.2" ry="7.4" fill="#3d3540" transform="rotate(-18 23 34)" />
      <ellipse cx="41" cy="34" rx="6.2" ry="7.4" fill="#3d3540" transform="rotate(18 41 34)" />
      <circle cx="24" cy="34" r="2.2" fill="#fff" />
      <circle cx="40" cy="34" r="2.2" fill="#fff" />
      <ellipse cx="32" cy="41" rx="3.2" ry="2.4" fill="#3d3540" />
      {smile(45.5, '#3d3540', 3)}
      {cheeks('#ffc1d5')}
    </>
  ),
  penguin: () => (
    <>
      <ellipse cx="32" cy="35" rx="17" ry="21" fill="#3f5068" />
      <ellipse cx="32" cy="39" rx="11" ry="15" fill="#fff" />
      <circle cx="25" cy="31" r="2.3" fill="#22303f" />
      <circle cx="39" cy="31" r="2.3" fill="#22303f" />
      {cheeks('#ffb3c6')}
      <path d="M27 35.5h10L32 40Z" fill="#f4a259" />
      <path d="M12 38q4 8 8 10M52 38q-4 8-8 10" fill="none" stroke="#3f5068" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  pig: () => (
    <>
      <path d="M13 24 15 10l12 8Z" fill="#f7a8bd" />
      <path d="M51 24 49 10 37 18Z" fill="#f7a8bd" />
      <circle cx="32" cy="36" r="18" fill="#ffc1d5" />
      {eyes(24, 40, 32)}
      <ellipse cx="32" cy="41" rx="8.5" ry="6.3" fill="#f48eaa" />
      <ellipse cx="29" cy="41" rx="1.6" ry="2.2" fill="#a33270" />
      <ellipse cx="35" cy="41" rx="1.6" ry="2.2" fill="#a33270" />
      {cheeks('#f48eaa')}
    </>
  ),
  fox: () => (
    <>
      <path d="M12 27 14 8l15 10Z" fill="#ee8b4b" />
      <path d="M52 27 50 8 35 18Z" fill="#ee8b4b" />
      <path d="M17 22 17.8 13l8 5.4Z" fill="#5b3a35" />
      <path d="M47 22 46.2 13l-8 5.4Z" fill="#5b3a35" />
      <circle cx="32" cy="36" r="18" fill="#ee8b4b" />
      <path d="M14 38q6-1 10 3-4 9-10 5-3-4 0-8Z" fill="#fff2e6" />
      <path d="M50 38q-6-1-10 3 4 9 10 5 3-4 0-8Z" fill="#fff2e6" />
      <ellipse cx="32" cy="43" rx="9" ry="6.5" fill="#fff2e6" />
      {eyes(24.5, 39.5, 33, '#3d2a35')}
      <ellipse cx="32" cy="41" rx="3.2" ry="2.5" fill="#3d2a35" />
      <path d="M32 43.5q-2 2.2-4 1M32 43.5q2 2.2 4 1" fill="none" stroke="#3d2a35" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
  koala: () => (
    <>
      <circle cx="14" cy="22" r="11" fill="#b8bec8" />
      <circle cx="50" cy="22" r="11" fill="#b8bec8" />
      <circle cx="14" cy="22" r="6" fill="#dce0e6" />
      <circle cx="50" cy="22" r="6" fill="#dce0e6" />
      <circle cx="32" cy="36" r="18" fill="#c7ccd4" />
      {eyes(24, 40, 32, '#3d3540')}
      <ellipse cx="32" cy="40.5" rx="5.4" ry="4.2" fill="#3d3540" />
      {smile(46, '#3d3540', 3)}
      {cheeks('#ffc1d5')}
    </>
  ),
  lion: () => (
    <>
      <circle cx="32" cy="35" r="22" fill="#e8963f" />
      <circle cx="17" cy="21" r="7" fill="#e8963f" />
      <circle cx="47" cy="21" r="7" fill="#e8963f" />
      <circle cx="17" cy="21" r="3.5" fill="#ffd29a" />
      <circle cx="47" cy="21" r="3.5" fill="#ffd29a" />
      <circle cx="32" cy="36" r="16" fill="#ffd08a" />
      <ellipse cx="32" cy="43" rx="9" ry="6.5" fill="#fff2dc" />
      {eyes(25, 39, 33, '#5b3a1e')}
      <path d="M29 38.5h6L32 42Z" fill="#8a5a2b" />
      {smile(44.5, '#8a5a2b', 3)}
      {cheeks('#ffb38a')}
    </>
  ),
  turtle: () => (
    <>
      <ellipse cx="32" cy="38" rx="22" ry="18" fill="#6fbf86" />
      <ellipse cx="32" cy="38" rx="15" ry="12" fill="#a6e0b4" />
      <path d="M32 26v24M17 38h30M23 29l18 18M41 29 23 47" stroke="#4f9e68" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="24" cy="16" r="9" fill="#8fd6a0" />
      {eyes(20.5, 27.5, 15, '#2f4b36')}
      {smile(20, '#2f4b36', 2.5)}
      {cheeks('#ffb3c6')}
    </>
  ),
  whale: () => (
    <>
      <path d="M32 12c0-4 4-6 7-4-2 1-3 3-2 5 2-1 4 0 4 2-3-1-5 0-6 2" fill="none" stroke="#6db6e8" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M48 40c5-1 8-5 9-9 2 5 1 10-3 14 4 0 6 3 5 7-4-4-8-5-12-5Z" fill="#6db6e8" />
      <ellipse cx="29" cy="38" rx="21" ry="15" fill="#7cc0ec" />
      <path d="M9 41q20 12 40 0-3 11-20 11T9 41Z" fill="#e6f4ff" />
      <circle cx="21" cy="35" r="2.6" fill="#22445d" />
      <circle cx="20.2" cy="34.2" r=".8" fill="#fff" />
      <path d="M14 40q7 4 14 0" fill="none" stroke="#22445d" strokeWidth="2" strokeLinecap="round" />
      {cheeks('#ffb3c6')}
    </>
  ),
}

export function CardArt({ art, className }: { art: CardArtId; className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn('size-full', className)}
      aria-hidden="true"
    >
      {ART[art]()}
    </svg>
  )
}
