import type { PhotoFrame } from '@/types'
import { cn } from '@/lib/cn'
import { Icon } from './icons'

export interface PhotoPlateProps extends Omit<PhotoFrame, 'id'> {
  className?: string
  /** Lazy-load below-the-fold frames. */
  loading?: 'eager' | 'lazy'
  /** Optional click handler to expand into a full-screen lightbox. */
  onExpand?: () => void
}

const ratios = {
  square: 'aspect-square',
  portrait: 'aspect-[3/4]',
  landscape: 'aspect-[4/3]',
} as const

/** Corner optical reticle bracket positions and border sides. */
const CORNERS = [
  'top-[-5px] left-[-5px] border-t border-l group-hover/plate:top-[-7px] group-hover/plate:left-[-7px]',
  'top-[-5px] right-[-5px] border-t border-r group-hover/plate:top-[-7px] group-hover/plate:right-[-7px]',
  'bottom-[-5px] left-[-5px] border-b border-l group-hover/plate:bottom-[-7px] group-hover/plate:left-[-7px]',
  'bottom-[-5px] right-[-5px] border-b border-r group-hover/plate:bottom-[-7px] group-hover/plate:right-[-7px]',
] as const

/**
 * Bezel-free archival sky print framed by subtle optical reticle corners.
 *
 * Avoids clunky borders, tablet rounded corners, captions, tags, and indices.
 * Sits at a quiet angle in the showcase and levels cleanly under the pointer
 * while expanding the viewfinder reticle brackets with an accent glow.
 */
export function PhotoPlate({
  src,
  alt,
  caption,
  tilt = 0,
  objectPosition = 'center',
  ratio = 'portrait',
  loading = 'lazy',
  onExpand,
  className,
}: PhotoPlateProps) {
  return (
    <div
      style={{ '--tilt': `${tilt}deg` } as React.CSSProperties}
      className={cn('group/plate relative', className)}
    >
      <div
        className={cn(
          'optical-plate pointer-events-none relative rounded-[2px] bg-black',
          'rotate-(--tilt) group-hover/plate:-translate-y-1.5 group-hover/plate:rotate-0',
        )}
      >
        {/* Subtle viewfinder corner reticle brackets surrounding the print */}
        {CORNERS.map((cornerClass, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute size-2.5 border-white/25 transition-all duration-300 ease-out-expo',
              'group-hover/plate:size-3 group-hover/plate:border-accent',
              cornerClass,
            )}
          />
        ))}

        <div className={cn('relative overflow-hidden rounded-[2px] bg-black', ratios[ratio])}>
          <img
            src={src}
            alt={alt}
            loading={loading}
            decoding="async"
            draggable={false}
            style={{ objectPosition }}
            className="size-full object-cover"
          />

          {/* Quiet vignette so night edges settle naturally into the print */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(92%_84%_at_50%_46%,transparent_64%,rgb(0_0_0/30%)_100%)]"
          />

          {onExpand && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 bottom-2.5 grid size-7 translate-y-1 place-items-center rounded-pill border border-white/25 bg-black/60 text-white/90 opacity-0 backdrop-blur-sm transition-[opacity,translate] duration-300 ease-out-expo group-hover/plate:translate-y-0 group-hover/plate:opacity-100"
            >
              <Icon name="expand" size={13} />
            </span>
          )}
        </div>
      </div>

      {onExpand && (
        <button
          type="button"
          onClick={onExpand}
          aria-label={`View full size: ${caption ?? alt}`}
          className="focus-ring absolute inset-0 z-10 cursor-zoom-in rounded-[2px]"
        />
      )}
    </div>
  )
}
