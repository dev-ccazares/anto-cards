/** Soft pastel blobs that sit behind the card board while playing. */
export function GridBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -left-10 top-2 size-40 rounded-full bg-blush/50 blur-2xl" />
      <div className="absolute -right-8 top-1/3 size-44 rounded-full bg-lilac/60 blur-2xl" />
      <div className="absolute bottom-0 left-1/4 size-36 rounded-full bg-mint/40 blur-2xl" />
    </div>
  )
}
