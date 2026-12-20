import type { Content, TDocumentDefinitions, TableCell } from 'pdfmake/interfaces'
import { bandFor } from './export'
import { meanings, testsById, txt } from './data'
import type { Lang } from './types'

export interface PdfEntry {
  testId: string
  score: number
  date?: string
  profileName?: string
}

export interface PdfExportOptions {
  entries: PdfEntry[]
  lang: Lang
  /** Main heading, already localised by the caller. */
  title: string
  /** Optional name displayed at the top (patient / profile). */
  name?: string
  /** Optional subtitle / context sentence. */
  subtitle?: string
  /** Whether to show the profile column (results from multiple profiles). */
  showProfiles?: boolean
  filename?: string
}

let pdfMakePromise: Promise<any> | null = null

async function getPdfMake(): Promise<any> {
  if (!pdfMakePromise) {
    pdfMakePromise = (async () => {
      const mod: any = await import('pdfmake/build/pdfmake')
      const fontsMod: any = await import('pdfmake/build/vfs_fonts')
      const pdfMake = mod.default ?? mod
      const fonts = fontsMod.default ?? fontsMod
      const vfs = fonts?.vfs ?? fonts
      if (typeof pdfMake.addVirtualFileSystem === 'function') pdfMake.addVirtualFileSystem(vfs)
      pdfMake.vfs = pdfMake.vfs ?? vfs
      return pdfMake
    })()
  }
  return pdfMakePromise
}

const COLORS = {
  primary: '#0f766e',
  ink: '#102a2a',
  muted: '#526666',
  line: '#dbe7e7',
}

function formatDate(iso: string | undefined, lang: Lang): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (!Number.isFinite(d.getTime())) return '—'
  return d.toLocaleString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function sanitizeFilename(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
}

export async function exportPdf(options: PdfExportOptions): Promise<void> {
  const { entries, lang, title, name, subtitle, showProfiles = false } = options
  if (!entries.length) throw new Error('No results to export')
  const t = (fr: string, en: string) => (lang === 'fr' ? fr : en)
  const now = new Date().toISOString()

  const rows: TableCell[][] = []
  for (const [index, entry] of entries.entries()) {
    const test = testsById.get(entry.testId)
    const testName = test ? txt(test.name, lang) : entry.testId
    const max = test?.max ?? entry.score
    const band = test ? bandFor(entry.score, test.bands, lang).label : ''
    const fillColor = index % 2 === 1 ? '#f4f9f9' : undefined
    const row: TableCell[] = [
      { text: formatDate(entry.date, lang), style: 'cellMuted', fillColor },
      { text: testName, style: 'cellStrong', fillColor },
    ]
    if (showProfiles) row.push({ text: entry.profileName || '—', style: 'cellMuted', fillColor })
    row.push(
      { text: `${entry.score} / ${max}`, style: 'cellScore', alignment: 'center', fillColor },
      { text: band || '—', style: 'cell', fillColor },
    )
    rows.push(row)
  }

  const head: TableCell[] = [
    { text: t('Date', 'Date') },
    { text: t('Test', 'Test') },
    ...(showProfiles ? [{ text: t('Profil', 'Profile') }] : []),
    { text: t('Score', 'Score'), alignment: 'center' as const },
    { text: t('Interprétation', 'Interpretation') },
  ]

  const widths: (string | number)[] = [
    'auto',
    '*',
    ...(showProfiles ? ['auto'] : []),
    'auto',
    '25%',
  ]

  const metaRows: TableCell[][] = []
  if (name?.trim()) {
    metaRows.push([
      { text: t('Nom affiché', 'Display name'), style: 'metaLabel' },
      { text: name.trim(), style: 'metaValue' },
    ])
  }
  metaRows.push([
    { text: t('Date d’export', 'Export date'), style: 'metaLabel' },
    { text: formatDate(now, lang), style: 'metaValue' },
  ])
  metaRows.push([
    { text: t('Nombre de résultats', 'Number of results'), style: 'metaLabel' },
    { text: String(entries.length), style: 'metaValue' },
  ])

  const content: Content[] = [
    { text: 'Auto-tests psy', style: 'brand' },
    { text: title, style: 'title' },
    ...(subtitle ? [{ text: subtitle, style: 'subtitle' }] : []),
    {
      table: { widths: [95, '*'], body: metaRows },
      layout: 'noBorders',
      margin: [0, 12, 0, 8],
    },
    {
      table: {
        widths: ['*'],
        body: [
          [
            {
              text: t(
                'Document d’auto-évaluation à usage éducatif : il ne constitue pas un diagnostic médical et ne remplace pas un entretien avec un professionnel. Les résultats sont déclarés par la personne.',
                'Self-assessment document for educational use: it is not a medical diagnosis and does not replace an interview with a professional. Results are self-reported.',
              ),
              style: 'notice',
            },
          ],
        ],
      },
      layout: {
        fillColor: () => '#f4f9f9',
        hLineWidth: () => 0,
        vLineWidth: () => 0,
      },
      margin: [0, 0, 0, 14],
    },
    { text: t('Synthèse des résultats', 'Summary of results'), style: 'sectionTitle' },
    {
      table: {
        headerRows: 1,
        widths,
        body: [head, ...rows],
      },
      layout: {
        fillColor: (rowIndex: number) =>
          rowIndex === 0 ? COLORS.primary : rowIndex % 2 === 0 ? '#f4f9f9' : null,
        hLineColor: () => COLORS.line,
        vLineColor: () => COLORS.line,
        hLineWidth: () => 0.5,
        vLineWidth: () => 0,
        paddingLeft: () => 6,
        paddingRight: () => 6,
        paddingTop: () => 5,
        paddingBottom: () => 5,
      },
      margin: [0, 4, 0, 16],
    },
    { text: t('Détail par test', 'Details by test'), style: 'sectionTitle' },
  ]

  for (const entry of entries) {
    const test = testsById.get(entry.testId)
    const testName = test ? txt(test.name, lang) : entry.testId
    const max = test?.max ?? entry.score
    const band = test ? bandFor(entry.score, test.bands, lang) : { label: '', text: '' }
    const meaning = test ? meanings[test.id] : undefined
    const stack: Content[] = [
      {
        columns: [
          { text: testName, style: 'detailTitle' },
          {
            text: `${entry.score} / ${max}`,
            alignment: 'right',
            style: 'detailScore',
          },
        ],
      },
      {
        text: [
          formatDate(entry.date, lang),
          ...(showProfiles && entry.profileName ? [` · ${entry.profileName}`] : []),
          ...(band.label ? [` · ${band.label}`] : []),
        ],
        style: 'detailMeta',
      },
    ]
    if (band.text) stack.push({ text: band.text, style: 'detailBody' })
    if (meaning) stack.push({ text: t('Repère : ', 'Meaning: ') + (lang === 'fr' ? meaning[0] : meaning[1]), style: 'detailBodyMuted' })
    content.push({
      stack,
      unbreakable: true,
      margin: [0, 0, 0, 12],
    })
    content.push({
      canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 0.5, lineColor: COLORS.line }],
      margin: [0, 0, 0, 12],
    })
  }

  const docDefinition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageMargins: [40, 40, 40, 52],
    info: {
      title,
      creator: 'Auto-tests psy',
      subject: t('Résultats d’auto-évaluation', 'Self-assessment results'),
    },
    content,
    defaultStyle: {
      font: 'Roboto',
      fontSize: 9,
      color: COLORS.ink,
      lineHeight: 1.25,
    },
    styles: {
      brand: { fontSize: 8, color: COLORS.primary, bold: true, characterSpacing: 0.6 },
      title: { fontSize: 20, bold: true, color: COLORS.ink, margin: [0, 2, 0, 2] },
      subtitle: { fontSize: 10, color: COLORS.muted, margin: [0, 0, 0, 2] },
      metaLabel: { fontSize: 8, color: COLORS.muted },
      metaValue: { fontSize: 9, bold: true, color: COLORS.ink },
      notice: { fontSize: 8.5, color: COLORS.muted, leadingIndent: 0 },
      sectionTitle: { fontSize: 12, bold: true, color: COLORS.ink, margin: [0, 4, 0, 4] },
      tableHeader: { bold: true, color: '#ffffff', fontSize: 8.5 },
      cell: { fontSize: 8.5, color: COLORS.ink },
      cellMuted: { fontSize: 8, color: COLORS.muted },
      cellStrong: { fontSize: 8.5, bold: true, color: COLORS.ink },
      cellScore: { fontSize: 8.5, bold: true, color: COLORS.ink },
      detailTitle: { fontSize: 10.5, bold: true, color: COLORS.ink },
      detailScore: { fontSize: 11, bold: true, color: COLORS.primary },
      detailMeta: { fontSize: 8, color: COLORS.muted, margin: [0, 1, 0, 3] },
      detailBody: { fontSize: 9, color: COLORS.ink, margin: [0, 1, 0, 2] },
      detailBodyMuted: { fontSize: 8.5, color: COLORS.muted, margin: [0, 1, 0, 0] },
      footer: { fontSize: 7.5, color: COLORS.muted },
    },
    footer: (currentPage: number, pageCount: number) => ({
      margin: [40, 16, 40, 0],
      columns: [
        {
          text: t(
            'Auto-tests psy — document non médical',
            'Psych self-tests — non-medical document',
          ),
          style: 'footer',
        },
        { text: `${currentPage} / ${pageCount}`, alignment: 'right', style: 'footer' },
      ],
    }),
  }

  // Header row text needs white colour (overrides the cell style).
  head.forEach((cell) => {
    if (cell && typeof cell === 'object') {
      ;(cell as any).color = '#ffffff'
      ;(cell as any).bold = true
      ;(cell as any).fontSize = 8.5
    }
  })

  const pdfMake = await getPdfMake()
  const base = options.filename ?? `auto-test-psy-${sanitizeFilename(title)}-${now.slice(0, 10)}`
  const safe = sanitizeFilename(base) || 'auto-test-psy-resultats'
  await pdfMake.createPdf(docDefinition).download(`${safe}.pdf`)
}
