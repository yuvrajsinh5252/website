import { memo, useEffect, useRef, type RefObject } from 'react'
import { orbitSkills } from '@/data'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useTheme } from '@/hooks/useTheme'
import { globeScrollTransform, heroGlobeGeometry } from '@/lib/globe'
import { createOrbits, orbitPoint, orbitReach } from '@/lib/orbit'
import { Icon } from '@/components/ui'

/** Radians per second at semi-major axis 1; everything else derives from this. */
const BASE_SPEED = 0.25

/** Samples used to trace one full orbit trail. */
const TRAIL_SEGMENTS = 180

/** Peak opacity of a foreground trail, clearly visible against space and particles. */
const TRAIL_ALPHA = 0.3

/** Number of depth/occlusion alpha buckets used to batch canvas trail strokes. */
const TRAIL_BUCKETS = 8

/** Breathing room kept around the hero copy, in px. */
const KEEP_OUT_PADDING = 28

/** Band at the top of the hero over which a satellite fades out, in px. */
const EDGE_FADE = 96

/** How far a satellite dims while crossing behind the copy. */
const KEEP_OUT_OPACITY = 0.1

/** Pulls the three channels out of a computed `rgb(...)` colour. */
function parseRgb(value: string): [number, number, number] {
  const parts = value.match(/[\d.]+/g)
  if (!parts || parts.length < 3) return [255, 255, 255]
  return [Number(parts[0]), Number(parts[1]), Number(parts[2])]
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

export interface OrbitingSkillsProps {
  /** Element the satellites should fade behind, usually the hero copy. */
  avoidRef?: RefObject<HTMLElement | null>
  className?: string
}

/**
 * Satellites tracing real orbits around the hero's planet.
 *
 * Purely decorative. Icons are DOM nodes so they stay crisp at any scale,
 * positioned each frame by writing transforms directly — React never
 * re-renders during the animation. The elliptical trails are drawn on a canvas
 * underneath with 3D depth shading: bright and crisp across the front, clearly
 * visible through the sky, and smoothly dissolving as they curve behind the
 * globe's horizon limb.
 */
export const OrbitingSkills = memo(function OrbitingSkills({
  avoidRef,
  className,
}: OrbitingSkillsProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const nodesRef = useRef<(HTMLDivElement | null)[]>([])
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const { resolvedTheme, accent } = useTheme()

  /* Re-read the trail colour on theme change without restarting the loop. */
  const colorRef = useRef<[number, number, number]>([255, 255, 255])
  const colorDirty = useRef(true)

  useEffect(() => {
    colorDirty.current = true
  }, [resolvedTheme, accent])

  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    if (!root || !canvas) return

    const context = canvas.getContext('2d', { alpha: true })
    if (!context) return

    const orbits = createOrbits(orbitSkills.length)
    const reach = orbitReach(orbits)

    /*
     * Precompute full unit-radius orbit ellipses (with 3D depth z) once.
     * Precomputing avoids Kepler solver / Newton-Raphson iterations per frame
     * while preserving exact z depth for real-time 3D shading and smooth limb fade.
     */
    const precomputedTrails = orbits.map((orbit) => {
      const points: { x: number; y: number; z: number }[] = []
      for (let step = 0; step <= TRAIL_SEGMENTS; step += 1) {
        const angle = (step / TRAIL_SEGMENTS) * Math.PI * 2
        const pt = orbitPoint(orbit, 0, 1, 1, angle)
        points.push({ x: pt.x, y: pt.y, z: pt.z })
      }
      return points
    })

    let width = 0
    let height = 0
    let cachedHeight = window.innerHeight
    let frame = 0
    let visible = true
    let elapsed = 0
    let intro = reducedMotion ? 1 : 0
    let scroll = 0
    let targetScroll = 0
    let lastTime = performance.now()

    /* Local-space box the satellites dim inside. Cached; only layout changes it. */
    let keepOut: { left: number; top: number; right: number; bottom: number } | null = null

    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const measure = () => {
      width = root.clientWidth
      height = root.clientHeight
      if (width === 0 || height === 0) return
      cachedHeight = height

      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)

      const avoid = avoidRef?.current
      if (avoid) {
        const rootBox = root.getBoundingClientRect()
        const box = avoid.getBoundingClientRect()
        keepOut = {
          left: box.left - rootBox.left - KEEP_OUT_PADDING,
          top: box.top - rootBox.top - KEEP_OUT_PADDING,
          right: box.right - rootBox.left + KEEP_OUT_PADDING,
          bottom: box.bottom - rootBox.top + KEEP_OUT_PADDING,
        }
      }
    }

    const readScroll = () => {
      targetScroll = Math.min(1, Math.max(0, window.scrollY / (cachedHeight || 1)))
    }

    const hideAll = () => {
      for (const node of nodesRef.current) {
        if (node) node.style.opacity = '0'
      }
    }

    const paint = () => {
      const { originX, originY, displayRadius } = heroGlobeGeometry(width, height)
      const unwind = globeScrollTransform(scroll, displayRadius)

      /* Satellites ride the planet as it lifts and fades away on scroll. */
      const centreY = originY - unwind.lift
      const fade = unwind.fade * intro
      const planetRadius = displayRadius * unwind.swell

      /*
       * Sizing the orbits relative to the limb keeps apex clearance consistent
       * across phone, tablet, and wide desktop displays.
       */
      const horizonY = originY - displayRadius
      const apexY = horizonY - Math.max(40, height * 0.056)
      const orbitRadius = ((originY - apexY) / reach) * unwind.swell

      /*
       * The orbit layer clears well before the particles do as the hero scrolls.
       */
      const exit = Math.max(0, 1 - scroll / 0.32)
      const orbitFade = fade * exit * exit

      context.clearRect(0, 0, width, height)

      if (orbitFade < 0.02) {
        hideAll()
        return
      }

      if (colorDirty.current) {
        colorRef.current = parseRgb(getComputedStyle(canvas).color)
        colorDirty.current = false
      }

      /*
       * Draw trails in 8 batched alpha+width buckets so all 6 3D-shaded orbits
       * render in at most 8 draw calls per frame:
       *  - Front arcs (z >= 0): high alpha & fuller stroke, sweeping boldly in front.
       *  - Sky arcs outside the globe silhouette: clearly visible right to the limb.
       *  - Back-side segments behind the globe (z < 0, d < planetRadius): smoothly
       *    dissolve from limb visibility down to 0 over the outer 15% of the disc,
       *    eliminating blunt cut-off tips inside the sparse particle dome.
       */
      const buckets: Path2D[] = Array.from({ length: TRAIL_BUCKETS }, () => new Path2D())
      const bucketCounts = new Array<number>(TRAIL_BUCKETS).fill(0)
      const fadeStartR = planetRadius * 1.05
      const fadeEndR = planetRadius * 0.975

      for (let i = 0; i < precomputedTrails.length; i += 1) {
        const trail = precomputedTrails[i]!

        for (let step = 0; step < TRAIL_SEGMENTS; step += 1) {
          const p0 = trail[step]!
          const p1 = trail[step + 1]!

          const x0 = p0.x * orbitRadius
          const y0 = p0.y * orbitRadius
          const x1 = p1.x * orbitRadius
          const y1 = p1.y * orbitRadius

          const px0 = originX + x0
          const py0 = centreY - y0
          const px1 = originX + x1
          const py1 = centreY - y1

          /* Quick cull segments entirely below the hero viewport */
          if (py0 > height + 40 && py1 > height + 40) continue

          const mx = (x0 + x1) * 0.5
          const my = (y0 + y1) * 0.5
          const mz = (p0.z + p1.z) * 0.5

          /* 3D depth intensity: foreground pops, receding curves soften slightly */
          const depthGlow =
            mz >= 0
              ? 0.68 + 0.32 * Math.min(1, mz / 0.42)
              : Math.max(0.42, 0.68 + mz * 0.55)

          /*
           * Smoothly start fading as the orbit bends behind the planet limb and
           * vanish completely (alpha = 0) right as it reaches behind the particle rim.
           */
          let backMask = 1
          if (mz < 0) {
            const dScreen = Math.hypot(mx, my)
            const behindFactor = smoothstep(0, -0.04, mz)
            const radialHide =
              dScreen < fadeStartR ? 1 - smoothstep(fadeEndR, fadeStartR, dScreen) : 0
            backMask = 1 - behindFactor * radialHide
            if (backMask < 0.04) continue
          }

          const weight = depthGlow * backMask
          if (weight < 0.04) continue

          const b = Math.min(TRAIL_BUCKETS - 1, Math.floor(weight * TRAIL_BUCKETS))
          const path = buckets[b]!
          path.moveTo(px0, py0)
          path.lineTo(px1, py1)
          bucketCounts[b]! += 1
        }
      }

      const [r, g, bCol] = colorRef.current
      context.lineCap = 'round'

      for (let b = 0; b < TRAIL_BUCKETS; b += 1) {
        if (bucketCounts[b] === 0) continue
        const t = (b + 0.5) / TRAIL_BUCKETS
        context.strokeStyle = `rgba(${r},${g},${bCol},${(TRAIL_ALPHA * t).toFixed(3)})`
        context.lineWidth = 0.8 + t * 0.45
        context.globalAlpha = orbitFade
        context.stroke(buckets[b]!)
      }

      context.globalAlpha = 1

      /* Place each satellite along its orbit. */
      orbits.forEach((orbit, index) => {
        const node = nodesRef.current[index]
        if (!node) return

        const point = orbitPoint(orbit, elapsed * BASE_SPEED, orbitRadius, planetRadius)
        const px = originX + point.x
        const py = centreY - point.y

        const offscreen = px < -80 || px > width + 80 || py < -80 || py > height + 80

        if (point.occluded || offscreen) {
          node.style.opacity = '0'
          return
        }

        /* Depth reads through perspective scale and distance falloff. */
        const depth = (point.z / planetRadius + 1) / 2
        let opacity = (0.5 + depth * 0.5) * orbitFade

        /* Smooth fade as satellite approaches the limb boundary from behind */
        if (point.z < 0) {
          const limbMargin = 32
          const dist = Math.hypot(point.x, point.y)
          if (dist < planetRadius + limbMargin) {
            opacity *= Math.max(0, (dist - planetRadius) / limbMargin)
          }
        }

        /* Dissolve into the top edge so lingering satellites aren't sliced */
        if (py < EDGE_FADE) {
          opacity *= Math.max(0, py / EDGE_FADE)
        }

        /* Duck behind the copy rather than fighting it for attention. */
        if (
          keepOut &&
          px > keepOut.left &&
          px < keepOut.right &&
          py > keepOut.top &&
          py < keepOut.bottom
        ) {
          opacity *= KEEP_OUT_OPACITY
        }

        node.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%) scale(${point.scale.toFixed(3)})`
        node.style.opacity = Math.min(1, opacity).toFixed(3)
      })
    }

    const tick = (time: number) => {
      const delta = Math.min((time - lastTime) / 1000, 0.05)
      lastTime = time

      if (!reducedMotion) elapsed += delta
      if (intro < 1) intro = Math.min(1, intro + delta / 2.2)

      scroll += (targetScroll - scroll) * (1 - Math.exp(-delta * 9))

      paint()
      frame = visible ? requestAnimationFrame(tick) : 0
    }

    const start = () => {
      if (frame !== 0) return
      lastTime = performance.now()
      frame = requestAnimationFrame(tick)
    }

    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }

    const sizeObserver = new ResizeObserver(() => {
      measure()
      paint()
    })
    sizeObserver.observe(root)

    const visibility = new IntersectionObserver(
      ([entry]) => {
        visible = entry?.isIntersecting ?? false
        if (visible) start()
        else stop()
      },
      { threshold: 0 },
    )
    visibility.observe(root)

    measure()
    readScroll()
    scroll = targetScroll

    if (reducedMotion) {
      intro = 1
      paint()
    } else {
      window.addEventListener('scroll', readScroll, { passive: true })
      start()
    }

    return () => {
      stop()
      sizeObserver.disconnect()
      visibility.disconnect()
      window.removeEventListener('scroll', readScroll)
    }
  }, [avoidRef, reducedMotion])

  return (
    <div ref={rootRef} aria-hidden="true" className={className}>
      <canvas ref={canvasRef} className="absolute inset-0 size-full text-accent" />

      {orbitSkills.map((skill, index) => (
        <div
          key={skill.name}
          ref={(node) => {
            nodesRef.current[index] = node
          }}
          className="absolute top-0 left-0 opacity-0 will-change-transform"
        >
          <span className="relative grid size-11 place-items-center">
            {/* Halo, as if the chip catches light from the system's star. */}
            <span
              className="pointer-events-none absolute -inset-2.5 rounded-full opacity-70 blur-md"
              style={{
                background:
                  'radial-gradient(circle, color-mix(in oklab, var(--theme-accent) 30%, transparent) 0%, transparent 68%)',
              }}
            />

            {/*
             * The body: a dark disc lit from the upper left, with an inset
             * highlight along that edge and a soft shadow opposite, so it
             * reads as a physical object rather than a flat circle.
             */}
            <span
              className="absolute inset-0 rounded-full border border-white/15"
              style={{
                background:
                  'radial-gradient(125% 125% at 30% 22%, color-mix(in oklab, var(--theme-accent) 22%, var(--theme-surface)) 0%, var(--theme-surface) 52%, color-mix(in oklab, var(--theme-background) 70%, var(--theme-surface)) 100%)',
                boxShadow:
                  'inset 0 1px 0 0 rgb(255 255 255 / 22%), inset 0 -1px 2px 0 rgb(0 0 0 / 45%), 0 4px 14px -4px rgb(0 0 0 / 65%)',
              }}
            />

            {/* Specular sheen across the top third. */}
            <span
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
              aria-hidden="true"
            >
              <span
                className="absolute -top-1/3 left-0 h-2/3 w-full rounded-[50%]"
                style={{
                  background:
                    'linear-gradient(to bottom, rgb(255 255 255 / 16%), transparent)',
                }}
              />
            </span>

            {/* Icons keep their own brand colour. */}
            <Icon
              name={skill.icon}
              size={17}
              className="relative"
              style={{ color: skill.color ?? 'currentColor' }}
            />
          </span>
        </div>
      ))}
    </div>
  )
})
