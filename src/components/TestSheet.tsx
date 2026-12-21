import { ExternalLink } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { useApp } from '@/lib/app-context'
import { nssGuide, officialLinks, summaries, txt } from '@/lib/data'
import type { Lang, LinkItem, SpectrumGuide, Test, TestOfficialLinks } from '@/lib/types'

export function TestSheetContent({ test, lang }: { test: Test; lang: Lang }) {
  const { t } = useApp()
  const summary = summaries[test.id]
  const official = officialLinks[test.id]
  const guide = test.id === 'nss' || test.id === 'nss9' ? nssGuide : undefined
  const referenceOnly = test.items.length === 0 && test.restricted === true && !test.publicAllowed

  return (
    <div className="space-y-4 text-sm leading-relaxed">
      {referenceOnly && (
        <div className="rounded-lg border border-primary/25 bg-primary/5 p-3">
          <p>{t('test.notReproduced')}</p>
          {official && (
            <div className="mt-3">
              <h3 className="mb-1 text-xs font-semibold tracking-wide uppercase">{t('test.officialTitle')}</h3>
              <p className="mb-2 text-xs text-muted-foreground">{t('test.officialHint')}</p>
              <OfficialLinkList entry={official} lang={lang} />
              {official.note && (
                <p className="mt-2 text-xs text-muted-foreground">{txt(official.note, lang)}</p>
              )}
            </div>
          )}
        </div>
      )}

      {!referenceOnly && official && (
        <div className="rounded-lg border bg-muted/30 p-3">
          <h3 className="mb-1 text-xs font-semibold tracking-wide uppercase">{t('test.officialTitle')}</h3>
          <p className="mb-2 text-xs text-muted-foreground">{t('test.officialHint')}</p>
          <OfficialLinkList entry={official} lang={lang} />
          {official.note && (
            <p className="mt-2 text-xs text-muted-foreground">{txt(official.note, lang)}</p>
          )}
        </div>
      )}

      {guide && <SpectrumGuide guide={guide} lang={lang} />}
      {summary && <Section title={t('test.summary')} body={summary.summary[lang]} />}
      <Section title={t('test.about')} body={txt(test.desc, lang)} />
      <Section title={t('test.howItWorks')} body={txt(test.what, lang)} />
      <Section title={t('test.limits')} body={txt(test.limit, lang)} />
      {test.credit && <Section title={t('test.credits')} body={txt(test.credit, lang)} />}
      <Section title={t('test.digitalized')} body={t('test.digitalizedBody')} />
      {summary && (
        <FurtherReading
          links={summary.links}
          lang={lang}
          title={t('test.furtherReading')}
          otherTitle={t('test.otherLinks')}
        />
      )}
      <Links links={test.links} title={t('test.links')} />
    </div>
  )
}

export function Section({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold tracking-wide text-foreground uppercase">{title}</h3>
      <p className="text-muted-foreground">{body}</p>
    </div>
  )
}

export function OfficialLinkList({ entry, lang }: { entry: TestOfficialLinks; lang: Lang }) {
  const { t } = useApp()
  return (
    <ul className="space-y-2">
      {entry[lang].map(({ label, url, kind }) => (
        <li key={url} className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
          >
            <ExternalLink className="size-3.5 shrink-0" /> {label}
          </a>
          <Badge variant="outline" className="font-normal text-[10px]">
            {t(`official.kind.${kind}`)}
          </Badge>
        </li>
      ))}
    </ul>
  )
}

function LinkList({ links }: { links: LinkItem[] }) {
  return (
    <ul className="space-y-1">
      {links.map(({ label, url }) => (
        <li key={url}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
          >
            <ExternalLink className="size-3.5 shrink-0" /> {label}
          </a>
        </li>
      ))}
    </ul>
  )
}

function Links({ links, title }: { links: [string, string][]; title: string }) {
  if (!links.length) return null
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold tracking-wide uppercase">{title}</h3>
      <LinkList links={links.map(([label, url]) => ({ label, url }))} />
    </div>
  )
}

function FurtherReading({
  links,
  lang,
  title,
  otherTitle,
}: {
  links: { fr: LinkItem[]; en: LinkItem[] }
  lang: Lang
  title: string
  otherTitle: string
}) {
  const current = links[lang] ?? []
  const other = links[lang === 'fr' ? 'en' : 'fr'] ?? []
  if (!current.length && !other.length) return null
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold tracking-wide uppercase">{title}</h3>
      {current.length > 0 && <LinkList links={current} />}
      {other.length > 0 && (
        <details className="mt-2 text-xs text-muted-foreground">
          <summary className="cursor-pointer select-none rounded outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40">
            {otherTitle}
          </summary>
          <div className="mt-1">
            <LinkList links={other} />
          </div>
        </details>
      )}
    </div>
  )
}

function SpectrumGuide({ guide, lang }: { guide: SpectrumGuide; lang: Lang }) {
  return (
    <div className="rounded-lg border bg-muted/30 p-4">
      <h3 className="text-sm font-semibold">{txt(guide.title, lang)}</h3>
      <p className="mt-1 text-muted-foreground">{txt(guide.intro, lang)}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {guide.types.map((type) => (
          <div key={type.code} className="rounded-md border bg-background p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{type.code}</Badge>
              <span className="text-xs text-muted-foreground">
                items {type.items} · {lang === 'fr' ? 'moy.' : 'mean'} {type.average}
              </span>
            </div>
            <p className="mt-2 text-sm font-medium">{txt(type.name, lang)}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{txt(type.body, lang)}</p>
            <p className="mt-2 text-xs font-medium">{txt(type.threshold, lang)}</p>
          </div>
        ))}
      </div>
      <div className="mt-4">
        <h4 className="text-xs font-semibold tracking-wide uppercase">
          {lang === 'fr' ? 'Les degrés du spectre (0–10)' : 'Spectrum degrees (0–10)'}
        </h4>
        <div className="mt-2 grid gap-2 sm:grid-cols-5">
          {guide.degrees.map((degree) => (
            <div key={degree.range} className="rounded-md border bg-background p-2 text-xs">
              <div className="font-semibold">
                {degree.range} · {txt(degree.label, lang)}
              </div>
              <div className="mt-1 text-muted-foreground">{txt(degree.body, lang)}</div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{txt(guide.note, lang)}</p>
      </div>
    </div>
  )
}
