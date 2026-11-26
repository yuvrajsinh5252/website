import { useEffect, useRef, useState } from 'react'
import type { PhotoFrame } from '@/types'
import { Lightbox, PhotoPlate, type LightboxImage } from '@/components/ui'
import { StaggerGroup, StaggerItem } from '@/components/motion'
import { useMediaQuery } from '@/hooks'
import { cn } from '@/lib/cn'

export interface PlateWallProps {
  frames: PhotoFrame[]
  className?: string
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * Spatial choreography for the 3-print astrophotography showcase:
 * - Slot 0 (portrait Moon): mid-left foreground focal point (`z-20`)
 * - Slot 1 (landscape Milky Way): upper-right deep backdrop (`z-10`)
 * - Slot 2 (landscape Telescope silhouette): lower-right stepped overlap (`z-30`)
 *
 * Overlapping happens strictly across empty corners of dark sky, leaving the
 * illuminated lunar limb, Milky Way band, and telescope silhouette unobstructed.
 */
const SLOTS = [
  {
    wrapper: 'top-[10%] left-[1%] w-[51%] z-30',
    tilt: -3.2,
    depth: 16,
  },
  {
    wrapper: 'top-[2%] right-[2%] w-[59%] z-10',
    tilt: 2.6,
    depth: 7,
  },
  {
    wrapper: 'bottom-[2%] right-[1%] w-[57%] z-20',
    tilt: -1.6,
    depth: 11,
  },
] as const

/**
 * Tiered spatial collage for the About astrophotographs.
 *
 * Arranged on a proportional overlapping stage rather than a uniform grid,
 * separating each sky print across depth layers that respond subtly to pointer
 * movement and expand cleanly into a full-size lightbox on click.
 */
export function PlateWall({ frames, className }: PlateWallProps) {
  const wallRef = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState<LightboxImage | null>(null)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const finePointer = useMediaQuery('(pointer: fine)')
  const track = finePointer && !reduced

  useEffect(() => {
    const wall = wallRef.current
    if (!wall || !track) return

    let onScreen = true
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting
      },
      { rootMargin: '20%' },
    )
    intersectionObserver.observe(wall)

    let frame = 0
    let pointerX = 0
    let pointerY = 0

    const paint = () => {
      frame = 0
      const rect = wall.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      wall.style.setProperty(
        '--wall-x',
        clamp((pointerX - rect.left) / rect.width, 0, 1).toFixed(4),
      )
      wall.style.setProperty(
        '--wall-y',
        clamp((pointerY - rect.top) / rect.height, 0, 1).toFixed(4),
      )
    }

    const onPointerMove = (event: PointerEvent) => {
      if (!onScreen) return
      pointerX = event.clientX
      pointerY = event.clientY
      if (!frame) frame = requestAnimationFrame(paint)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })

    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      intersectionObserver.disconnect()
      if (frame) cancelAnimationFrame(frame)
    }
  }, [track])

  const ordered = [
    frames.find((f) => f.ratio !== 'landscape') ?? frames[0],
    ...frames.filter((f) => f.ratio === 'landscape'),
  ].filter((f): f is PhotoFrame => f !== undefined)

  return (
    <>
      <div
        ref={wallRef}
        className={cn(
          'relative mx-auto w-full max-w-[34rem] aspect-[1/1.08] sm:aspect-[1/1.04]',
          className,
        )}
      >
        <StaggerGroup delay={0.05} className="relative size-full">
          {ordered.slice(0, SLOTS.length).map((frame, index) => {
            const slot = SLOTS[index]!
            return (
              <StaggerItem
                key={frame.id}
                className={cn('absolute hover:z-40', slot.wrapper)}
              >
                <div
                  data-plate
                  className={cn(track && 'plate-drift')}
                  style={{ '--depth': slot.depth } as React.CSSProperties}
                >
                  <PhotoPlate
                    src={frame.src}
                    alt={frame.alt}
                    ratio={frame.ratio}
                    objectPosition={frame.objectPosition}
                    tilt={frame.tilt ?? slot.tilt}
                    loading={index < 2 ? 'eager' : 'lazy'}
                    onExpand={() =>
                      setExpanded({
                        src: frame.src,
                        alt: frame.alt,
                      })
                    }
                  />
                </div>
              </StaggerItem>
            )
          })}
        </StaggerGroup>
      </div>

      <Lightbox image={expanded} onClose={() => setExpanded(null)} />
    </>
  )
}
