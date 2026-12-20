/**
 * End-to-end smoke test of the built app.
 *
 *   bun run build
 *   bun run smoke
 *
 * Starts `vite preview`, drives Chrome with Playwright, and checks the main
 * journey: browse → take a test → score → save → results → profile → export.
 * Requires a Chrome/Chromium binary (CHROME_PATH, default /usr/bin/google-chrome).
 */
import { readFileSync } from 'node:fs'
import { chromium, type Page } from 'playwright-core'

const ROOT = new URL('..', import.meta.url).pathname
const PORT = 4173
const BASE = `http://localhost:${PORT}/`
const CHROME = process.env.CHROME_PATH ?? '/usr/bin/google-chrome'
const ALL_TESTS = JSON.parse(readFileSync(`${ROOT}src/data/tests.json`, 'utf8')) as {
  id: string
  restricted?: boolean
  items: { text: string; textFr: string }[]
}
const TOTAL_COUNT = ALL_TESTS.length
const INTERACTIVE_COUNT = ALL_TESTS.filter((t) => !t.restricted && t.items.length > 0).length
const REFERENCE_COUNT = ALL_TESTS.filter((t) => t.restricted).length

const server = Bun.spawn(['bunx', 'vite', 'preview', '--port', String(PORT), '--strictPort'], {
  cwd: ROOT,
  stdout: 'ignore',
  stderr: 'inherit',
})

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(BASE)
      if (r.ok) return
    } catch {
      /* not up yet */
    }
    await Bun.sleep(250)
  }
  throw new Error('preview server did not start')
}

const failures: string[] = []
function check(name: string, ok: boolean) {
  console.log(`${ok ? '✓' : '✗'} ${name}`)
  if (!ok) failures.push(name)
}

async function answerAll(page: Page) {
  const groups = page.locator('[role=radiogroup]')
  const n = await groups.count()
  for (let i = 0; i < n; i++) {
    const opts = groups.nth(i).locator('[role=radio]')
    await opts.nth((await opts.count()) > 1 ? 1 : 0).click()
  }
  return n
}

try {
  await waitForServer()
  const browser = await chromium.launch({ executablePath: CHROME, headless: true })
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true })
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

  // 1. Home
  await page.goto(BASE)
  await page.waitForSelector('[data-slot=card]')
  const cards = await page.locator('[data-slot=card]').count()
  check(`home shows all ${TOTAL_COUNT} test cards (got ${cards})`, cards === TOTAL_COUNT)
  const startButtons = await page.getByRole('button', { name: /Commencer/ }).count()
  check(`home shows ${INTERACTIVE_COUNT} interactive tests (got ${startButtons})`, startButtons === INTERACTIVE_COUNT)
  const readButtons = await page.getByRole('button', { name: /Lire/ }).count()
  const infoSheets = ALL_TESTS.filter((t) => t.restricted || t.items.length === 0).length
  check(`home shows ${infoSheets} reference/info sheets (got ${readButtons})`, readButtons === infoSheets)
  check(`catalogue has ${REFERENCE_COUNT} restricted tests as public reference sheets`, REFERENCE_COUNT === 22)

  // 2. Search + open the PHQ-9, answer everything, score
  await page.getByPlaceholder(/Rechercher/).fill('PHQ-9')
  await page.waitForTimeout(150)
  const phq = page.locator('[data-slot=card]').filter({ hasText: 'PHQ-9' }).first()
  await phq.getByRole('button', { name: /Commencer/ }).click()
  const answered = await answerAll(page)
  check(`PHQ-9 has 9 questions (got ${answered})`, answered === 9)
  await page.getByRole('button', { name: /Calculer mon score/ }).first().click()
  await page.getByText('Votre résultat').waitFor()
  check('result panel shown', await page.getByText('Votre résultat').isVisible())
  check('meaning box shown', (await page.getByText('Ce que ça veut dire', { exact: false }).count()) > 0)

  // 3. Save and check it lands in Results
  await page.getByRole('button', { name: /Enregistrer ce résultat/ }).click()
  await page.getByRole('button', { name: 'Résultats', exact: true }).click()
  await page.locator('tbody tr').first().waitFor()
  const rows = await page.locator('tbody tr').count()
  check(`results table has the saved result (rows: ${rows})`, rows === 1)
  check('saved row is PHQ-9', (await page.locator('tbody tr').first().innerText()).includes('PHQ-9'))

  // 4. Create a second profile
  await page.getByRole('button', { name: 'Profils', exact: true }).click()
  await page.getByRole('button', { name: /Créer un profil/ }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nom').fill('Test E2E')
  await dialog.getByRole('button', { name: 'Enregistrer' }).click()
  await page.getByText('Test E2E').first().waitFor()
  check('second profile created', (await page.getByText('Test E2E').count()) > 0)

  // 5. Export the filtered results as JSON and verify the payload
  await page.getByRole('button', { name: 'Résultats', exact: true }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    (async () => {
      await page.getByRole('button', { name: 'Exporter' }).click()
      await page.getByRole('menuitem', { name: 'Résultats filtrés (JSON)' }).click()
    })(),
  ])
  const file = await download.path()
  const payload = JSON.parse(await Bun.file(file!).text())
  check('export JSON contains 1 result with a score', payload.length === 1 && typeof payload[0].score === 'number')
  check('export JSON has test name and band', Boolean(payload[0].test.fr) && Boolean(payload[0].band.fr))

  // 5b. Restricted NSS is a reference sheet: credit + links, no reproduced items
  const nss = ALL_TESTS.find((t) => t.id === 'nss')!
  await page.goto(BASE)
  await page.getByPlaceholder(/Rechercher/).fill('NSS — Spectre narcissique')
  await page.waitForTimeout(150)
  const restrictedCards = await page.locator('[data-slot=card]').count()
  check(`restricted 30-item NSS shown as one public reference card (got ${restrictedCards})`, restrictedCards === 1)
  const nssCard = page.locator('[data-slot=card]').filter({ hasText: 'NSS — Spectre narcissique' }).first()
  check('restricted NSS card is a reference sheet', (await nssCard.innerText()).includes('Fiche de référence'))
  await nssCard.getByRole('button', { name: /Lire/ }).click()
  await page.getByText('ne sont pas reproduits dans la version publique').waitFor()
  check('restricted NSS shows the not-reproduced notice', true)
  check('restricted NSS shows its credit', (await page.getByText('Mentions et droits').count()) > 0)
  check('restricted NSS shows official/free test links', (await page.getByText('Passer le test (officiel ou gratuit)').count()) > 0)
  const nssBody = await page.locator('body').innerText()
  check(
    `restricted NSS reproduces no items (got ${nss.items.length} to check)`,
    !nssBody.includes(nss.items[0].text) && !nssBody.includes(nss.items[0].textFr),
  )
  check('restricted NSS has no questions', (await page.locator('[role=radiogroup]').count()) === 0)

  // 5c. The public NSS short form shows its summary, credit, further reading and guide
  await page.goto(BASE)
  await page.getByPlaceholder(/Rechercher/).fill('NSS court')
  await page.waitForTimeout(150)
  await page.locator('[data-slot=card]').filter({ hasText: 'NSS court' }).first().getByRole('button', { name: /Commencer/ }).click()
  await page.getByText('En bref').first().waitFor()
  check('NSS-9 summary shown', (await page.getByText('En bref').count()) > 0)
  check('NSS-9 credit shown', (await page.getByText('Mentions et droits').count()) > 0)
  check('NSS-9 further reading shown', (await page.getByText('Pour aller plus loin').count()) > 0)
  check(
    'NSS spectrum guide shown (ND/HN/EN + degrees)',
    (await page.getByText('Narcissisme sain').count()) > 0 &&
      (await page.getByText('Les degrés du spectre').count()) > 0 &&
      (await page.getByText('Addiction').count()) > 0,
  )

  // 6. No runtime errors
  check(`no console/page errors (${errors.length})`, errors.length === 0)
  if (errors.length) console.log(errors.slice(0, 5))

  await page.goto(BASE)
  await page.screenshot({ path: '/tmp/opencode/atp-home.png', fullPage: false })
  await page.getByRole('button', { name: 'Résultats', exact: true }).click()
  await page.screenshot({ path: '/tmp/opencode/atp-results.png', fullPage: false })

  await browser.close()
} finally {
  server.kill()
}

console.log(failures.length ? `\n${failures.length} failure(s)` : '\nAll smoke checks passed')
process.exit(failures.length ? 1 : 0)
