/**
 * Orbital mechanics for the hero's satellites.
 *
 * These are real two-body orbits rather than a spinning carousel, because the
 * difference is exactly what the eye reads as "natural":
 *
 *  - Orbits are ellipses. Kepler's second law makes a satellite sweep quickly
 *    through periapsis and linger at apoapsis, so the motion breathes instead
 *    of ticking round at a constant rate.
 *  - Each orbit sits in its own plane, set by an inclination away from the
 *    equator and a longitude of ascending node that swings that tilted plane
 *    about the vertical axis. No two tracks coincide.
 *  - Kepler's third law ties period to size, so wider orbits visibly lag.
 *
 * The planet's centre sits far below the viewport, so orbits are near-polar:
 * their planes contain the vertical axis, carrying each satellite up over the
 * visible cap rather than around an equator nobody can see. Each apoapsis is
 * placed near the top of its orbit, which is where satellites should dwell.
 */

export interface OrbitSpec {
  /** Semi-major axis, as a multiple of the planet's radius. */
  semiMajor: number
  /** 0 is a circle; higher values are more elongated. */
  eccentricity: number
  /** Tilt of the orbital plane away from the equator, in radians. */
  inclination: number
  /** Rotation of that plane about the vertical axis, in radians. */
  node: number
  /** Where periapsis sits within the plane, in radians. */
  argPeriapsis: number
  /** Mean anomaly at t = 0, in radians. */
  phase: number
  /** Direction of travel. */
  retrograde?: boolean
}

export interface OrbitPoint {
  /** Screen-space offsets from the planet's centre, in px. */
  x: number
  y: number
  /** Depth: positive is towards the viewer. */
  z: number
  /** Perspective scale factor at this depth. */
  scale: number
  /** True when the planet's body sits between this point and the viewer. */
  occluded: boolean
}

/**
 * Mean motion, normalised so semi-major axis 1 completes one turn per unit of
 * time. Kepler's third law: period² scales with axis³.
 */
export function meanMotion(semiMajor: number): number {
  return semiMajor ** -1.5
}

/**
 * Solves Kepler's equation `M = E - e·sin E` for the eccentric anomaly.
 *
 * Newton–Raphson converges in a handful of iterations at these eccentricities,
 * and this runs a few times per frame, so the fixed iteration count is cheap
 * and avoids an unbounded loop.
 */
function eccentricAnomaly(meanAnomaly: number, eccentricity: number): number {
  let E = meanAnomaly

  for (let i = 0; i < 5; i += 1) {
    const delta =
      (E - eccentricity * Math.sin(E) - meanAnomaly) / (1 - eccentricity * Math.cos(E))
    E -= delta
    if (Math.abs(delta) < 1e-6) break
  }

  return E
}

/**
 * Projects a satellite's position at `time` into screen space.
 *
 * `orbitRadius` is the length of one orbit-radius unit in px; the returned
 * offsets are relative to the planet's centre, so the caller adds its own
 * origin. `bodyRadius` is the planet itself, checked in projected screen space
 * so the occlusion boundary aligns directly with the rendered particle rim.
 */
export function orbitPoint(
  spec: OrbitSpec,
  time: number,
  orbitRadius: number,
  bodyRadius: number = orbitRadius,
  overrideMeanAnomaly?: number,
): OrbitPoint {
  const direction = spec.retrograde ? -1 : 1
  const meanAnomaly =
    overrideMeanAnomaly !== undefined
      ? overrideMeanAnomaly
      : spec.phase + time * meanMotion(spec.semiMajor) * direction

  const E = eccentricAnomaly(meanAnomaly, spec.eccentricity)
  const cosE = Math.cos(E)
  const sinE = Math.sin(E)

  /* Distance from the focus, and the angle from periapsis. */
  const radius = spec.semiMajor * orbitRadius * (1 - spec.eccentricity * cosE)
  const trueAnomaly = Math.atan2(
    Math.sqrt(1 - spec.eccentricity ** 2) * sinE,
    cosE - spec.eccentricity,
  )

  const angle = trueAnomaly + spec.argPeriapsis

  /* Start in the equatorial plane. */
  const ox = Math.cos(angle) * radius
  const oz = Math.sin(angle) * radius

  /* Tilt the plane about the X axis. */
  const cosI = Math.cos(spec.inclination)
  const sinI = Math.sin(spec.inclination)
  const y = -oz * sinI
  const tz = oz * cosI

  /* Swing the tilted plane about the Y axis. */
  const cosN = Math.cos(spec.node)
  const sinN = Math.sin(spec.node)
  const x = ox * cosN + tz * sinN
  const z = -ox * sinN + tz * cosN

  /*
   * Weak perspective: near satellites grow a little, far ones shrink. The
   * focal length is deliberately long so it reads as depth, not fisheye.
   */
  const focal = orbitRadius * 4.5
  const scale = focal / (focal - z)
  const sx = x * scale
  const sy = y * scale

  /*
   * Hidden while behind the projected planet rim. Checking projected screen
   * distance matches the orthographic particle rim so things vanish right at
   * the visible horizon rather than deep inside the globe.
   */
  const occluded = z < 0 && Math.hypot(sx, sy) < bodyRadius

  return { x: sx, y: sy, z, scale, occluded }
}

/**
 * How far the highest of these orbits reaches above the centre, in
 * orbit-radius units.
 */
export function orbitReach(orbits: OrbitSpec[], samples = 240): number {
  let highest = 0

  for (const orbit of orbits) {
    for (let step = 0; step < samples; step += 1) {
      const angle = (step / samples) * Math.PI * 2
      const { y } = orbitPoint(orbit, 0, 1, 1, angle)
      if (y > highest) highest = y
    }
  }

  return highest
}

/**
 * Six sweeping, non-clustered 3D planetary orbits.
 *
 * Tilts span evenly across left (-0.44 rad), mid-left (-0.24 rad), center-left
 * (-0.09 rad), center-right (+0.11 rad), mid-right (+0.27 rad), and right
 * (+0.42 rad) instead of collapsing into two bunches. Alternating node signs give
 * opposing 3D depth chiralities so foreground arcs cross diagonally in both
 * directions before bending cleanly behind the opposite limb.
 */
/**
 * Four asymmetric, uncrowded 3D planetary orbits for the hero's satellites.
 *
 * - #0 slants noticeably downward toward the left horizon edge rather than
 *   mirroring the right orbit.
 * - #1, #2, #3 occupy distinct altitudes, inclinations, and nodes so the
 *   constellation reads organically with zero left-right mirror symmetry.
 */
/**
 * Three asymmetric, uncrowded 3D planetary orbits for the hero's satellites.
 */
const PRESET_3_ORBITS: OrbitSpec[] = [
  // #0 (React): High center-left sweeping orbit
  {
    semiMajor: 1.07 / Math.abs(Math.sin(Math.PI / 2 + 0.15)) / 1.095,
    eccentricity: 0.095,
    inclination: Math.PI / 2 + 0.15,
    node: -Math.acos(0.3),
    argPeriapsis: Math.PI / 2 - 0.08,
    phase: 3.15,
    retrograde: true,
  },
  // #1 (TypeScript): Mid-right asymmetric open track
  {
    semiMajor: 1.03 / Math.abs(Math.sin(Math.PI / 2 + 0.23)) / 1.06,
    eccentricity: 0.06,
    inclination: Math.PI / 2 + 0.23,
    node: Math.acos(0.45),
    argPeriapsis: Math.PI / 2 + 0.15,
    phase: 4.574,
    retrograde: false,
  },
  // #2 (Python): Outer-right track
  {
    semiMajor: 1.01 / Math.abs(Math.sin(Math.PI / 2 - 0.46)) / 1.078,
    eccentricity: 0.078,
    inclination: Math.PI / 2 - 0.46,
    node: -Math.acos(-0.25),
    argPeriapsis: Math.PI / 2 - 0.14,
    phase: 1.25,
    retrograde: true,
  },
]

const PRESET_4_ORBITS: OrbitSpec[] = [
  // #0 (React): Left orbit slanted noticeably downward toward left edge
  {
    semiMajor: 0.94 / Math.abs(Math.sin(Math.PI / 2 - 0.64)) / 1.088,
    eccentricity: 0.088,
    inclination: Math.PI / 2 - 0.64,
    node: Math.acos(-0.34),
    argPeriapsis: Math.PI / 2 + 0.22,
    phase: 2.726,
    retrograde: false,
  },
  // #1 (TypeScript): High center-left sweeping orbit (opposite chirality)
  {
    semiMajor: 1.07 / Math.abs(Math.sin(Math.PI / 2 + 0.15)) / 1.095,
    eccentricity: 0.095,
    inclination: Math.PI / 2 + 0.15,
    node: -Math.acos(0.3),
    argPeriapsis: Math.PI / 2 - 0.08,
    phase: 3.915,
    retrograde: true,
  },
  // #2 (Python): Mid-right asymmetric open track
  {
    semiMajor: 1.03 / Math.abs(Math.sin(Math.PI / 2 + 0.23)) / 1.06,
    eccentricity: 0.06,
    inclination: Math.PI / 2 + 0.23,
    node: Math.acos(0.45),
    argPeriapsis: Math.PI / 2 + 0.15,
    phase: 4.574,
    retrograde: false,
  },
  // #3 (Docker): Outer-right high track (distinct slope & openness from #0)
  {
    semiMajor: 1.01 / Math.abs(Math.sin(Math.PI / 2 - 0.46)) / 1.078,
    eccentricity: 0.078,
    inclination: Math.PI / 2 - 0.46,
    node: -Math.acos(-0.25),
    argPeriapsis: Math.PI / 2 - 0.14,
    phase: 5.354,
    retrograde: true,
  },
]

const PRESET_6_ORBITS: OrbitSpec[] = [
  // #0 (React): Far-left sweeping elliptical track (crest ~232px)
  {
    semiMajor: 1.0 / Math.abs(Math.sin(Math.PI / 2 - 0.52)) / 1.088,
    eccentricity: 0.088,
    inclination: Math.PI / 2 - 0.52,
    node: Math.acos(-0.28),
    argPeriapsis: Math.PI / 2 - 0.16,
    phase: 1.337,
    retrograde: false,
  },
  // #1 (TypeScript): Mid-left sweeping track (opposite chirality, crest ~535px)
  {
    semiMajor: 1.03 / Math.abs(Math.sin(Math.PI / 2 + 0.3)) / 1.062,
    eccentricity: 0.062,
    inclination: Math.PI / 2 + 0.3,
    node: -Math.acos(0.44),
    argPeriapsis: Math.PI / 2 + 0.14,
    phase: 0.242,
    retrograde: true,
  },
  // #2 (Rust): Center-left sweeping track clearing horizon cleanly (crest ~665px)
  {
    semiMajor: 1.06 / Math.abs(Math.sin(Math.PI / 2 - 0.13)) / 1.098,
    eccentricity: 0.098,
    inclination: Math.PI / 2 - 0.13,
    node: Math.acos(-0.34),
    argPeriapsis: Math.PI / 2 - 0.06,
    phase: 3.116,
    retrograde: false,
  },
  // #3 (Python): Center-right sweeping track (opposite chirality, crest ~755px)
  {
    semiMajor: 1.06 / Math.abs(Math.sin(Math.PI / 2 - 0.12)) / 1.072,
    eccentricity: 0.072,
    inclination: Math.PI / 2 - 0.12,
    node: -Math.acos(-0.36),
    argPeriapsis: Math.PI / 2 + 0.08,
    phase: 1.682,
    retrograde: true,
  },
  // #4 (Docker): Mid-right sweeping track (crest ~933px)
  {
    semiMajor: 1.03 / Math.abs(Math.sin(Math.PI / 2 + 0.32)) / 1.056,
    eccentricity: 0.056,
    inclination: Math.PI / 2 + 0.32,
    node: Math.acos(0.42),
    argPeriapsis: Math.PI / 2 - 0.14,
    phase: 2.92,
    retrograde: true,
  },
  // #5 (PostgreSQL): Far-right sweeping track (opposite chirality, crest ~1188px)
  {
    semiMajor: 1.0 / Math.abs(Math.sin(Math.PI / 2 - 0.5)) / 1.092,
    eccentricity: 0.092,
    inclination: Math.PI / 2 - 0.5,
    node: -Math.acos(-0.26),
    argPeriapsis: Math.PI / 2 + 0.18,
    phase: 2.896,
    retrograde: false,
  },
]

/**
 * Deterministic spread of orbits with balanced 3D depth chiralities.
 */
export function createOrbits(count: number): OrbitSpec[] {
  if (count === PRESET_3_ORBITS.length) {
    return PRESET_3_ORBITS
  }
  if (count === PRESET_4_ORBITS.length) {
    return PRESET_4_ORBITS
  }
  if (count === PRESET_6_ORBITS.length) {
    return PRESET_6_ORBITS
  }

  const golden = Math.PI * (3 - Math.sqrt(5))
  return Array.from({ length: count }, (_, index) => {
    const eccentricity = 0.055 + ((index * 0.37) % 1) * 0.045
    const t = count > 1 ? index / (count - 1) - 0.5 : 0
    const flip = index % 2 === 1
    const baseTip = t * 0.9
    const tip = flip ? -baseTip : baseTip
    const inclination = Math.PI / 2 + tip
    const apoapsis = 1.02 / Math.abs(Math.sin(inclination))
    const leanMag = 0.22 + ((index * 0.41) % 1) * 0.26
    const lean = tip >= 0 ? leanMag : -leanMag
    const node = flip ? -Math.acos(lean) : Math.acos(lean)

    return {
      semiMajor: apoapsis / (1 + eccentricity),
      eccentricity,
      inclination,
      node,
      argPeriapsis: Math.PI / 2 + ((index * golden) % 0.36) - 0.18,
      phase: index * golden * 2.7,
      retrograde: index % 3 === 2,
    }
  })
}
