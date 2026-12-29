import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const out = 'test-results/'
await mkdir(out, { recursive: true })
try {
  const phone = process.argv[2] === 'm'
  const page = await browser.newPage({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: phone,
    hasTouch: phone,
  })
  page.on('pageerror', (e) => console.error(e))
  page.on('console', (e) => console.log(e.text().slice(0, 800)))
  await page.goto('http://127.0.0.1:' + (process.env.PORT || 4173) + '/', {
    waitUntil: 'networkidle',
  })
  await page.waitForTimeout(900)
  const values = process.argv.slice(3).map(Number)
  for (const t of values.length
    ? values
    : [
        0, 1, 2, 3, 4, 6, 7, 8, 10, 11, 12, 13, 14, 16, 18, 20, 22, 23, 25, 26, 27, 28, 29, 31, 32,
        34, 36, 38, 39, 40, 42,
      ]) {
    await page.evaluate(
      (t) => scrollTo(0, Math.round((t * (document.body.offsetHeight - innerHeight)) / 42)),
      t,
    )
    await page.waitForFunction(
      (t) => Math.abs(+document.querySelector('#stage').dataset.position - t) < 0.002,
      t,
      { timeout: 15000 },
    )
    await page.waitForTimeout(150)
    await page.screenshot({ path: out + (phone ? 'm' : 'd') + t + '.jpg', quality: 85 })
    console.log(t)
  }
} finally {
  await browser.close()
}
