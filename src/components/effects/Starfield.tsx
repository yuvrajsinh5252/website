import { useEffect, useRef } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'

interface Star {
  x: number
  y: number
  radius: number
  baseAlpha: number
  /** Downward drift in px per second. */
  speed: number
  /** Phase offset so stars do not twinkle in unison. */
  phase: number
  twinkleSpeed: number
}

export interface Range {
  min: number
  max: number
}

export interface StarLayerConfig {
  density: number
  speed: Range
  size: Range
  alpha: Range
}

export interface StarfieldProps {
  /** Stars per million device-independent pixels (used when layers is omitted). */
  density?: number
  /** Drift speed range, px per second. */
  speed?: Range
  /** Radius range, px. */
  size?: Range
  /** Base opacity range. */
  alpha?: Range
  /** Multiple star layers combined into one canvas and single rAF loop. */
  layers?: StarLayerConfig[]
  className?: string
}

function pick(min: number, max: number): number {
  return min + Math.random() * (max - min)
}

/**
 * A slowly drifting, twinkling starfield drawn on a single optimized canvas.
 *
 * Combines multiple parallax depth layers onto a single canvas context,
 * batches star rendering into quantized opacity paths to minimize draw calls,
 * and automatically pauses rendering when the tab is hidden.
 */
export function Starfield({
  density = 90,
  speed = { min: 2, max: 7 },
  size = { min: 0.35, max: 1.05 },
  alpha = { min: 0.25, max: 0.75 },
  layers,
  className,
}: StarfieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const context = canvas.getContext('2d', { alpha: true })
    if (!context) return

    let width = 0
    let height = 0
    let stars: Star[] = []
    let frame = 0
    let lastTime = performance.now()

    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const layerConfigs: StarLayerConfig[] = layers ?? [
      { density, speed, size, alpha },
    ]

    const seed = () => {
      stars = []
      const area = width * height
      if (area <= 0) return

      for (const config of layerConfigs) {
        const count = Math.round((area * config.density) / 1_000_000)
        for (let i = 0; i < count; i++) {
          stars.push({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: pick(config.size.min, config.size.max),
            baseAlpha: pick(config.alpha.min, config.alpha.max),
            speed: pick(config.speed.min, config.speed.max),
            phase: Math.random() * Math.PI * 2,
            twinkleSpeed: Math.random() * 0.9 + 0.3,
          })
        }
      }
    }

    const resize = () => {
      width = canvas.clientWidth
      height = canvas.clientHeight
      if (width === 0 || height === 0) return

      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.fillStyle = '#ffffff'
      seed()
    }

    // 4 alpha bucket paths to batch star drawing into 4 fill() calls instead of 150+
    const BUCKET_ALPHAS = [0.22, 0.45, 0.7, 0.95]

    const paint = (elapsed: number, time: number) => {
      context.clearRect(0, 0, width, height)

      const bucket0 = new Path2D()
      const bucket1 = new Path2D()
      const bucket2 = new Path2D()
      const bucket3 = new Path2D()
      const buckets = [bucket0, bucket1, bucket2, bucket3]
      const counts = [0, 0, 0, 0]

      for (const star of stars) {
        if (!reducedMotion) {
          star.y += star.speed * elapsed
          if (star.y > height + 2) {
            star.y = -2
            star.x = Math.random() * width
          }
        }

        const twinkle = reducedMotion
          ? 1
          : 0.6 + 0.4 * Math.sin(time * 0.001 * star.twinkleSpeed + star.phase)

        const finalAlpha = star.baseAlpha * twinkle
        const b =
          finalAlpha < 0.35
            ? 0
            : finalAlpha < 0.58
              ? 1
              : finalAlpha < 0.82
                ? 2
                : 3

        buckets[b].moveTo(star.x + star.radius, star.y)
        buckets[b].arc(star.x, star.y, star.radius, 0, Math.PI * 2)
        counts[b]++
      }

      for (let b = 0; b < 4; b++) {
        if (counts[b] > 0) {
          context.globalAlpha = BUCKET_ALPHAS[b]
          context.fill(buckets[b])
        }
      }

      context.globalAlpha = 1
    }

    const tick = (time: number) => {
      const elapsed = Math.min((time - lastTime) / 1000, 0.05)
      lastTime = time
      paint(elapsed, time)
      frame = requestAnimationFrame(tick)
    }

    const start = () => {
      if (frame !== 0 || reducedMotion) return
      lastTime = performance.now()
      frame = requestAnimationFrame(tick)
    }

    const stop = () => {
      cancelAnimationFrame(frame)
      frame = 0
    }

    const onVisibilityChange = () => {
      if (document.hidden) stop()
      else start()
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()

    if (reducedMotion) {
      paint(0, 0)
    } else {
      start()
      document.addEventListener('visibilitychange', onVisibilityChange)
    }

    return () => {
      stop()
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [layers, density, reducedMotion, speed, size, alpha])

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />
}
