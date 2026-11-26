import type { PhotoFrame } from '@/types'

/**
 * Astrophotographs shown in the About section.
 *
 * Three frames only — first-quarter Moon, wide deep-sky starfield, and
 * silhouette under the night sky — presented cleanly without captions, tags,
 * or numbering.
 */
export const aboutFrames: PhotoFrame[] = [
  {
    id: 'moon-half',
    src: '/images/moon-half.jpg',
    alt: 'The moon at first quarter, photographed through my telescope',
    ratio: 'portrait',
  },
  {
    id: 'stargazing',
    src: '/images/stargazing.jpg',
    alt: 'Rich deep-sky Milky Way star field photographed under dark skies',
    ratio: 'landscape',
  },
  {
    id: 'star-field',
    src: '/images/star-field.jpg',
    alt: 'The telescope silhouetted against a field of stars',
    ratio: 'landscape',
  },
]
