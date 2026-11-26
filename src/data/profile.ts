import type { Profile } from '@/types'

/**
 * Personal details. Edit freely — no component contains hard-coded content.
 */
export const profile: Profile = {
  name: 'Yuvrajsinh Gohil',
  shortName: 'Yuvrajsinh',
  monogram: 'YG',
  role: 'Software Engineer',
  tagline: 'Software engineer in India. Working on full-stack applications and building agentic systems.',
  location: 'India',
  email: 'hello@yuvrajsinh.dev',
  summary:
    'Building software, solving problems, and staying curious.',
  aboutHeading: { line1: 'A little', line2: 'about me' },
  bio: [
    'It started with a fascination for electronics and hardware. The first code I ever wrote was for a Motorized GoTo Mount for my telescope and that what interested me in knowing more about software development.',
    'Over the past three years, I have been building software, in full-stack environments, Agent-based systems, and always look to explore or build new technologies that can help me solve problems and make life easier.',
    'You can explore what I’ve built on my GitHub, and I’m always open to collaborating on interesting ideas.',
  ],
  /*
   * `color` is each service's own brand colour, used where the icons are shown
   * in colour. GitHub and X are near-black in their brand guidelines, which is
   * invisible on this background, so both take the light mark instead.
   */
  socials: [
    {
      id: 'github',
      label: 'GitHub',
      href: 'https://github.com/yuvrajsinh5252',
      icon: 'github',
      color: '#E6EDF3',
      username: '@yuvrajsinh5252',
      primary: true,
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/in/yuvrajsinh099',
      icon: 'linkedin',
      color: '#0A66C2',
      username: 'yuvrajsinh099',
      primary: true,
    },
    {
      id: 'x',
      label: 'X',
      href: 'https://x.com/Yuvrajsinh_099',
      icon: 'x',
      color: '#E7E9EA',
      username: '@Yuvrajsinh_099',
    },
    {
      id: 'youtube',
      label: 'YouTube',
      href: 'https://www.youtube.com/@yuvrajsinh099',
      icon: 'youtube',
      color: '#FF0033',
      username: '@yuvrajsinh099',
    },
    {
      id: 'discord',
      label: 'Discord',
      href: 'https://discord.com/users/1035138685689139311',
      icon: 'discord',
      color: '#5865F2',
      username: 'yuvrajsinh',
    },
    {
      id: 'email',
      label: 'Email',
      href: 'mailto:hello@yuvrajsinh.dev',
      icon: 'mail',
      color: '#EA9E4B',
      username: 'hello@yuvrajsinh.dev',
      primary: true,
    },
  ],
}
