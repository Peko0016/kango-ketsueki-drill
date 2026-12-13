import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const ROOT = path.resolve(import.meta.dirname, '..')
const DIST = path.join(ROOT, 'dist')
const SHOTS = path.join(ROOT, 'data-raw', 'shots')
fs.mkdirSync(SHOTS, { recursive: true })

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0]
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '')
  const fp = path.join(DIST, rel)
  if (!fp.startsWith(DIST) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
    res.writeHead(404)
    res.end('Not found')
    return
  }
  const ext = path.extname(fp)
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
  fs.createReadStream(fp).pipe(res)
})

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const port = server.address().port
const baseUrl = `http://127.0.0.1:${port}/`

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const browser = await chromium.launch({
  executablePath: chromePath,
  headless: true,
})

const errors = []
try {
  // 1. Mobile viewport (390x844)
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await mobileCtx.newPage()
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`mobile console.error: ${m.text()}`)
  })
  page.on('pageerror', (err) => errors.push(`mobile pageerror: ${err.message}`))

  await page.goto(baseUrl, { waitUntil: 'networkidle' })
  await page.locator('.nd-horizon').waitFor()
  await page.screenshot({ path: path.join(SHOTS, 'home-mobile.png'), fullPage: false })

  const hOverflowMobile = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  if (hOverflowMobile) errors.push('Mobile home has horizontal overflow')

  // Answer 1 quick question and verify inline per-option why + explain + point + note modal
  await page.locator('.nd-today .nd-btn--primary').click()
  await page.locator('.nd-opt').first().waitFor()
  const isMulti = await page.locator('.nd-badge', { hasText: '2つ選択' }).count()
  if (isMulti > 0) {
    await page.locator('.nd-opt').nth(0).click()
    await page.locator('.nd-opt').nth(1).click()
    await page.getByRole('button', { name: /答え合わせ/ }).click()
  } else {
    await page.locator('.nd-opt').nth(0).click()
  }
  await page.locator('.nd-verdict').waitFor()
  await page.screenshot({ path: path.join(SHOTS, 'quiz-after-mobile.png'), fullPage: false })

  const whyCount = await page.locator('.nd-opt__why').count()
  if (whyCount < 4) errors.push(`Expected >=4 inline .nd-opt__why explanations, got ${whyCount}`)

  await page.getByRole('button', { name: 'この内容の要点ノートを見る' }).click()
  await page.locator('.nd-modal').waitFor()
  await page.getByRole('button', { name: '問題に戻る' }).click()

  const hOverflowQuiz = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  if (hOverflowQuiz) errors.push('Mobile quiz view has horizontal overflow')

  // Test Notes search ('フェリチン')
  await page.getByRole('button', { name: 'やめる' }).click()
  await page.locator('.nd-bottom-nav__btn', { hasText: 'ノート' }).click()
  await page.locator('input[type="search"]').fill('フェリチン')
  const noteCount = await page.locator('article.nd-card').count()
  if (noteCount < 1) errors.push('Notes search for フェリチン returned 0 notes')

  // Test Cards flip
  await page.goto(`${baseUrl}#/cards`, { waitUntil: 'networkidle' })
  await page.locator('.nd-flashcard').waitFor()
  await page.locator('.nd-flashcard').click()
  const flipped = await page.locator('.nd-flashcard.is-flipped').count()
  if (flipped !== 1) errors.push('Flashcard did not flip on click')

  // Test Mock start & submit
  await page.goto(`${baseUrl}#/mock`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: '開始する' }).first().click()
  await page.locator('.nd-opt').first().click()
  await page.getByRole('button', { name: '採点する' }).click()
  await page.locator('h1', { hasText: '結果' }).waitFor()

  // Test Settings theme toggle & backup code
  await page.goto(`${baseUrl}#/settings`, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'ダーク' }).click()
  const themeAttr = await page.evaluate(() => document.documentElement.getAttribute('data-theme'))
  if (themeAttr !== 'dark') errors.push(`Expected data-theme=dark, got ${themeAttr}`)
  const backupVal = await page.locator('textarea[aria-label="現在の引き継ぎコード"]').inputValue()
  if (backupVal.length < 20) errors.push('Backup code is unexpectedly empty')

  await mobileCtx.close()

  // 2. Desktop viewport (1440x800) + screenshots
  const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 800 } })
  const dpage = await desktopCtx.newPage()
  dpage.on('console', (m) => {
    if (m.type() === 'error') errors.push(`desktop console.error: ${m.text()}`)
  })
  dpage.on('pageerror', (err) => errors.push(`desktop pageerror: ${err.message}`))

  await dpage.goto(baseUrl, { waitUntil: 'networkidle' })
  await dpage.locator('.nd-horizon').waitFor()
  await dpage.screenshot({ path: path.join(SHOTS, 'home-desktop.png'), fullPage: true })
  const hOverflowHomeDesktop = await dpage.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  if (hOverflowHomeDesktop) errors.push('Desktop home has horizontal overflow')

  await dpage.goto(`${baseUrl}#/practice`, { waitUntil: 'networkidle' })
  await dpage.locator('.nd-prac-hero').waitFor()
  await dpage.screenshot({ path: path.join(SHOTS, 'practice-desktop.png'), fullPage: false })
  const hOverflowDesktop = await dpage.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  if (hOverflowDesktop) errors.push('Desktop practice has horizontal overflow')

  await dpage.getByRole('button', { name: '5肢択二（2つ選べ）' }).click()
  await dpage.getByRole('button', { name: 'おまかせ10問を始める' }).click()
  await dpage.locator('.nd-verdict--wait').waitFor()
  await dpage.screenshot({ path: path.join(SHOTS, 'quiz-before-desktop.png'), fullPage: false })

  await dpage.locator('.nd-opt').nth(0).click()
  await dpage.locator('.nd-opt').nth(1).click()
  await dpage.getByRole('button', { name: /答え合わせ/ }).click()
  await dpage.locator('.nd-verdict').waitFor()
  await dpage.screenshot({ path: path.join(SHOTS, 'quiz-after-desktop.png'), fullPage: false })

  const multiWhyCount = await dpage.locator('.nd-opt__why').count()
  if (multiWhyCount !== 5) errors.push(`Expected 5 .nd-opt__why on multi question, got ${multiWhyCount}`)

  await desktopCtx.close()
} finally {
  await browser.close()
  server.close()
}

if (errors.length > 0) {
  console.error('BROWSER SMOKE TEST FAILED:')
  for (const e of errors) console.error(' - ' + e)
  process.exit(1)
}
console.log('BROWSER SMOKE TEST PASSED & 6 SCREENSHOTS SAVED!')
