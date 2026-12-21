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
  publicAllowed?: boolean
  items: { text: string; textFr: string }[]
}[]
const TOTAL_COUNT = ALL_TESTS.length
const isReference = (t: (typeof ALL_TESTS)[number]) => !!t.restricted && !t.publicAllowed
const INTERACTIVE_COUNT = ALL_TESTS.filter((t) => t.items.length > 0 && !isReference(t)).length
const REFERENCE_COUNT = ALL_TESTS.filter(isReference).length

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
  const homeBody = await page.locator('body').innerText()
  check(
    'footer reflects the self-test/history/sharing purpose',
    homeBody.includes('point de départ à partager avec un professionnel') &&
      !homeBody.includes('disponibilités et tarifs'),
  )
  const startButtons = await page.getByRole('button', { name: /Prendre le test/ }).count()
  check(`home shows ${INTERACTIVE_COUNT} "take the test" buttons (got ${startButtons})`, startButtons === INTERACTIVE_COUNT)
  const sheetButtons = await page.getByRole('button', { name: /^Fiche/ }).count()
  check(`home shows ${TOTAL_COUNT} sheet buttons (got ${sheetButtons})`, sheetButtons === TOTAL_COUNT)
  const infoSheets = ALL_TESTS.filter((t) => t.items.length === 0 || isReference(t)).length
  const onlineLinks = await page.getByRole('link', { name: /Test en ligne/ }).count()
  const resourceLinks = await page.getByRole('link', { name: /Ressource/ }).count()
  check(`home shows ${REFERENCE_COUNT} online-test links and ${infoSheets - REFERENCE_COUNT} resource links (got ${onlineLinks} / ${resourceLinks})`, onlineLinks === REFERENCE_COUNT && resourceLinks === infoSheets - REFERENCE_COUNT)
  check(`catalogue has ${REFERENCE_COUNT} restricted reference sheets`, REFERENCE_COUNT === 11)

  // 1b. Multi-select theme filter (several categories at once, responsive popover)
  await page.getByRole('combobox', { name: /Thèmes/ }).click()
  await page.getByRole('checkbox', { name: 'Autisme / ASD' }).click()
  await page.getByRole('checkbox', { name: 'Anxiété' }).click()
  await page.getByRole('button', { name: 'Valider' }).click()
  await page.waitForTimeout(150)
  const filteredCards = await page.locator('[data-slot=card]').count()
  check(
    `theme multi-select keeps several categories (got ${filteredCards} cards)`,
    filteredCards > 0 &&
      filteredCards < TOTAL_COUNT &&
      (await page.getByRole('combobox', { name: /Thèmes — 2 thèmes/ }).count()) === 1,
  )
  await page.getByRole('combobox', { name: /Thèmes/ }).click()
  await page.getByRole('button', { name: /Tout effacer/ }).click()
  await page.getByRole('button', { name: 'Valider' }).click()
  await page.waitForTimeout(150)
  const restoredCards = await page.locator('[data-slot=card]').count()
  check(`clearing theme filter restores ${TOTAL_COUNT} cards (got ${restoredCards})`, restoredCards === TOTAL_COUNT)

  // 2. Search + open the PHQ-9, answer everything, score
  await page.getByPlaceholder(/Rechercher/).fill('PHQ-9')
  await page.waitForTimeout(150)
  const phq = page.locator('[data-slot=card]').filter({ hasText: 'PHQ-9' }).first()
  await phq.getByRole('button', { name: /Prendre le test/ }).click()
  const answered = await answerAll(page)
  check(`PHQ-9 has 9 questions (got ${answered})`, answered === 9)
  await page.getByRole('button', { name: /Calculer mon score/ }).first().click()
  await page.getByText('Votre résultat').waitFor()
  check('result panel shown', await page.getByText('Votre résultat').isVisible())
  check('meaning box shown', (await page.getByText('Ce que ça veut dire', { exact: false }).count()) > 0)

  // 3. Save, take it again, save a second attempt and check history + Results grouping
  await page.getByRole('button', { name: /Enregistrer ce résultat/ }).click()
  await page.getByRole('button', { name: /Recommencer/ }).click()
  await answerAll(page)
  await page.getByRole('button', { name: /Calculer mon score/ }).first().click()
  await page.getByText('Votre résultat').waitFor()
  await page.getByRole('button', { name: /Enregistrer ce résultat/ }).click()
  await page.getByText('Historique de ce test').waitFor()
  const historyDetails = page.locator('details').filter({ hasText: '/ 27' })
  const attempts = await historyDetails.count()
  check(`test history shows 2 attempts (got ${attempts})`, attempts === 2)
  check('latest attempt is first', (await historyDetails.first().innerText()).includes('Dernier'))

  await page.getByRole('button', { name: 'Résultats', exact: true }).click()
  await page.getByText('PHQ-9').first().waitFor()
  check('results grouped view shows PHQ-9', (await page.getByText('PHQ-9').count()) > 0)
  check('results grouped view shows 2 attempts', (await page.getByText('2 tentative(s)').count()) > 0)

  // 4. Create a second profile
  await page.getByRole('button', { name: 'Profils', exact: true }).click()
  await page.getByRole('button', { name: /Créer un profil/ }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Nom').fill('Test E2E')
  await dialog.getByRole('button', { name: 'Enregistrer' }).click()
  await page.getByText('Test E2E').first().waitFor()
  check('second profile created', (await page.getByText('Test E2E').count()) > 0)

  // 5. Selection controls: include/exclude a test and pick an attempt (default latest)
  await page.getByRole('button', { name: 'Résultats', exact: true }).click()
  await page.getByText('PHQ-9').first().waitFor()
  check('default global share selects one test / one attempt', (await page.getByRole('button', { name: /^Partager \(1\)/ }).count()) > 0)
  check('PDF export label reflects selection count', (await page.getByRole('button', { name: /Exporter PDF \(1\)/ }).count()) > 0)
  const testCheckbox = page.getByRole('checkbox', { name: /Inclure ce test/ }).first()
  await testCheckbox.click()
  check('excluding the only test disables share (0)', (await page.getByRole('button', { name: /^Partager \(0\)/ }).isDisabled()))
  check('excluding the only test disables PDF (0)', (await page.getByRole('button', { name: /Exporter PDF \(0\)/ }).isDisabled()))
  check('checkbox click does not collapse the group', await page.locator('details').first().evaluate((el) => (el as HTMLDetailsElement).open))
  await testCheckbox.click()
  check('re-including the test restores selection', (await page.getByRole('button', { name: /^Partager \(1\)/ }).count()) > 0)
  check('latest attempt is selected by default', (await page.locator('button[aria-pressed="true"]').count()) === 1)
  const otherAttempt = page.locator('button[aria-pressed="false"]').first()
  await otherAttempt.click()
  check('an older attempt can be selected manually', (await page.locator('button[aria-pressed="true"]').count()) === 1)
  check('selection still one test after choosing older attempt', (await page.getByRole('button', { name: /^Partager \(1\)/ }).count()) > 0)

  // 5-pre. Export the filtered results as JSON and verify the payload
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    (async () => {
      await page.getByRole('button', { name: 'Exporter', exact: true }).click()
      await page.getByRole('menuitem', { name: 'Tous les résultats filtrés (JSON)' }).click()
    })(),
  ])
  const file = await download.path()
  const payload = JSON.parse(await Bun.file(file!).text())
  check('export JSON contains 2 results with scores', payload.length === 2 && typeof payload[0].score === 'number')
  check('export JSON has test name and band', Boolean(payload[0].test.fr) && Boolean(payload[0].band.fr))

  // 5a-pdf. Client-side PDF export (pdfmake) produces a real PDF file
  const [pdfDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Exporter PDF/ }).click(),
  ])
  const pdfPath = await pdfDownload.path()
  const pdfHead = new TextDecoder().decode(new Uint8Array(await Bun.file(pdfPath!).arrayBuffer()).slice(0, 5))
  check(`PDF export downloads a valid PDF (${pdfDownload.suggestedFilename()})`, pdfHead === '%PDF-')

  // 5a. Share modal -> shared URL -> decoded read-only page
  await page.getByRole('button', { name: /^Partager \(1\)/ }).click()
  const shareDialog = page.getByRole('dialog')
  await shareDialog.getByLabel(/Nom affiché/).fill('Sophie Martinez')
  const sharedUrl = await shareDialog.locator('#share-url').inputValue()
  check('share URL uses hash route and name', sharedUrl.includes('#/r/phq9/') && sharedUrl.includes('name=Sophie%20Martinez'))
  check(`share URL is compact (${sharedUrl.length} chars)`, sharedUrl.length < 130)
  await page.goto(sharedUrl)
  await page.getByText('Résultats de Sophie Martinez').waitFor()
  const sharedBody = await page.locator('body').innerText()
  check('shared page shows shared badge', sharedBody.includes('Résultat partagé'))
  check('shared page shows PHQ-9 result', sharedBody.includes('PHQ-9'))
  await page.getByRole('button', { name: /Retour à l’application/ }).first().click()

  // 5b. Restricted NSS is a reference sheet: credit + links, no reproduced items
  const nss = ALL_TESTS.find((t) => t.id === 'nss')!
  await page.goto(BASE)
  await page.getByPlaceholder(/Rechercher/).fill('NSS — Spectre narcissique')
  await page.waitForTimeout(150)
  const restrictedCards = await page.locator('[data-slot=card]').count()
  check(`restricted 30-item NSS shown as one public reference card (got ${restrictedCards})`, restrictedCards === 1)
  const nssCard = page.locator('[data-slot=card]').filter({ hasText: 'NSS — Spectre narcissique' }).first()
  check('restricted NSS card is a reference sheet', (await nssCard.innerText()).includes('Fiche de référence'))
  await nssCard.getByRole('button', { name: /Fiche/ }).click()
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

  // 5c. The in-test "?" dialog shows the sheet content, guide and online links
  await page.goto(BASE)
  await page.getByPlaceholder(/Rechercher/).fill('NSS court')
  await page.waitForTimeout(150)
  await page.locator('[data-slot=card]').filter({ hasText: 'NSS court' }).first().getByRole('button', { name: /Prendre le test/ }).click()
  await page.getByRole('button', { name: 'Aide et fiche du test' }).click()
  const helpDialog = page.getByRole('dialog')
  await helpDialog.getByText('En bref').first().waitFor()
  const helpText = (await helpDialog.innerText()).toLowerCase()
  check('help dialog shows NSS-9 summary', helpText.includes('en bref'))
  check('help dialog shows credit', helpText.includes('mentions et droits'))
  check('help dialog shows further reading', helpText.includes('pour aller plus loin'))
  check(
    'help dialog shows NSS spectrum guide (ND/HN/EN + degrees)',
    helpText.includes('narcissisme sain') &&
      helpText.includes('les degrés du spectre') &&
      helpText.includes('addiction'),
  )
  await page.keyboard.press('Escape')

  // 5d. Complete backup export + import dialog
  await page.goto(BASE)
  await page.getByRole('button', { name: 'Profils', exact: true }).click()
  const [backupDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Exporter profils \+ résultats/ }).click(),
  ])
  const backupFile = await backupDownload.path()
  const backupJson = JSON.parse(await Bun.file(backupFile!).text())
  check(
    'backup export is a single JSON with profiles + results',
    backupJson.format === 'auto-test-psy-backup' &&
      backupJson.profiles.length === 2 &&
      backupJson.results.length === 2,
  )
  await page.locator('input[type=file]').setInputFiles(backupFile!)
  await page.getByText('Importer une sauvegarde').last().waitFor()
  check('backup import conflict dialog shown', (await page.getByText('Conflit').count()) > 0)
  await page.getByRole('button', { name: 'Importer', exact: true }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  check('backup re-import completes', (await page.getByText('Test E2E').count()) > 0)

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
