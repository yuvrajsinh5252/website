import { certifications, experiences } from '@/data'
import { Container, Icon, SectionHeading } from '@/components/ui'
import { CompanyMark } from '@/components/common'
import { Reveal } from '@/components/motion'

function formatInlineLinks(text: string): React.ReactNode {
  const regex = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g
  const parts: React.ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    const [, label, href] = match
    parts.push(
      <a
        key={match.index}
        href={href}
        target="_blank"
        rel="noreferrer noopener"
        className="text-accent underline underline-offset-4 decoration-accent/40 transition-colors hover:text-heading hover:decoration-heading"
      >
        {label}
      </a>,
    )
    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return parts.length > 0 ? parts : text
}

/**
 * The work history: one company per entry, its mark opposite its copy.
 *
 * Each company is carried by a single squircle tile — the logo on white, held
 * at a slight tilt with its own light behind it — and the entries alternate
 * sides down the page so the eye crosses the column rather than running
 * straight down one edge.
 *
 * The writing stays short on purpose: a span, the roles held, and a couple of
 * sentences on the work. Anything longer turns into the résumé it was taken
 * from, which is the one thing this page should not read like.
 *
 * Used as the whole Experience page, so its title renders as the `h1`.
 */
export function ExperienceTimeline() {
  return (
    <section
      id="experience"
      aria-labelledby="experience-title"
      className="relative scroll-mt-header py-20 sm:py-28"
    >
      <Container>
        <SectionHeading
          id="experience"
          as="h1"
          title="Experience"
          description="Two places so far"
          className="mb-16 sm:mb-24"
        />

        <ol className="flex flex-col gap-20 sm:gap-28">
          {experiences.map((station, index) => {
            const markFirst = index % 2 === 0

            return (
              <li key={station.id}>
                <article className="grid items-center gap-10 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] md:gap-16">
                  <Reveal
                    className={markFirst ? 'md:order-1' : 'md:order-2'}
                    direction={markFirst ? 'right' : 'left'}
                  >
                    <CompanyMark
                      logo={station.logo}
                      name={station.company}
                      tilt={markFirst ? -4 : 4}
                    />
                  </Reveal>

                  <Reveal
                    className={markFirst ? 'md:order-2' : 'md:order-1'}
                    direction={markFirst ? 'left' : 'right'}
                  >
                    <h2 className="font-display text-3xl leading-[0.95] font-bold tracking-tight text-heading sm:text-4xl md:text-5xl">
                      {station.company}
                    </h2>

                    <ul className="mt-6 flex flex-col gap-2">
                      {station.roles.map((role) => (
                        <li
                          key={`${role.title}-${role.dates}`}
                          className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5"
                        >
                          <span className="text-base text-heading">{role.title}</span>
                          <span className="text-sm text-muted tabular-nums">
                            {role.dates}
                          </span>
                          {role.current && (
                            <span className="text-xs font-medium tracking-[0.16em] text-accent uppercase">
                              Now
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>

                    {station.summary && (
                      <p className="mt-6 max-w-lg leading-relaxed text-foreground">
                        {formatInlineLinks(station.summary)}
                      </p>
                    )}

                    <div className="mt-7 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-t border-border pt-5">
                      {station.stack && station.stack.length > 0 && (
                        <p className="min-w-0 text-[0.8125rem] text-muted">
                          {station.stack.map((tech, techIndex) => (
                            <span key={tech}>
                              {techIndex > 0 && (
                                <span aria-hidden="true" className="text-border-strong">
                                  {' · '}
                                </span>
                              )}
                              {tech}
                            </span>
                          ))}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                        {station.projectUrl && (
                          <a
                            href={station.projectUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="focus-ring inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-accent transition-colors duration-200 hocus:text-heading"
                          >
                            <span className="link-underline">
                              {station.projectLabel ??
                                station.projectUrl
                                  .replace(/^https?:\/\//, '')
                                  .replace(/\/$/, '')}
                            </span>
                            <Icon name="externalLink" size={11} />
                          </a>
                        )}

                        {station.companyUrl && (
                          <a
                            href={station.companyUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="focus-ring inline-flex items-center gap-1.5 text-[0.8125rem] text-muted transition-colors duration-200 hocus:text-heading"
                          >
                            <span className="link-underline">
                              {station.companyUrl
                                .replace(/^https?:\/\//, '')
                                .replace(/\/$/, '')}
                            </span>
                            <Icon name="externalLink" size={11} />
                          </a>
                        )}
                      </div>
                    </div>
                  </Reveal>
                </article>
              </li>
            )
          })}
        </ol>

        {certifications.length > 0 && (
          <Reveal className="mt-20 border-t border-border pt-10 sm:mt-24">
            <h2 className="text-xs tracking-[0.22em] text-muted uppercase">
              Certified
            </h2>

            <ul className="mt-6 grid grid-cols-1 gap-x-12 gap-y-5 sm:grid-cols-2">
              {certifications.map((certification) => {
                const subtitle = [certification.issuer, certification.code]
                  .filter(Boolean)
                  .join(' · ')

                const content = (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-base font-medium text-heading transition-colors duration-200 group-hover:text-accent">
                      <span>{certification.name}</span>
                      {certification.url && (
                        <Icon
                          name="arrowUpRight"
                          size={13}
                          className="shrink-0 text-muted transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
                        />
                      )}
                    </span>
                    {subtitle && (
                      <span className="mt-0.5 block text-xs text-muted tabular-nums">
                        {subtitle}
                      </span>
                    )}
                  </>
                )

                return (
                  <li key={certification.id}>
                    {certification.url ? (
                      <a
                        href={certification.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="focus-ring group inline-block"
                      >
                        {content}
                      </a>
                    ) : (
                      <div>{content}</div>
                    )}
                  </li>
                )
              })}
            </ul>
          </Reveal>
        )}
      </Container>
    </section>
  )
}
