import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const inbox = await mkdtemp(join(tmpdir(), 'dentara-test-'))
const server = spawn(process.execPath, ['scripts/server.js'], {
  env: { ...process.env, PORT: 4297, DENTARA_INBOX: inbox },
  windowsHide: true,
})
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  page.setDefaultTimeout(18000)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.goto('http://127.0.0.1:4297', { waitUntil: 'networkidle' })
  assert(await page.isVisible('#sound span'))
  const client = await page.context().newCDPSession(page)
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: 210, y: 540 }],
  })
  for (let k = 1; k <= 12; k++) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: 210, y: 540 - 35 * k }],
    })
    await page.waitForTimeout(26)
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.waitForFunction(() => Number(document.querySelector('#stage').dataset.position) > 0.08)
  await page.waitForTimeout(650)
  await page.waitForFunction(() => document.querySelector('#music').currentTime > 0.1)
  const position = () => page.locator('#stage').evaluate((el) => Number(el.dataset.position))
  const pausedAt = await position()
  await page.waitForSelector('#auto.playing')
  assert((await position()) >= pausedAt - 0.01)
  await page.waitForFunction(
    (x) => Number(document.querySelector('#stage').dataset.position) > x + 0.03,
    pausedAt,
  )
  await page.tap('#auto')
  await page.tap('#sound')
  await page.waitForTimeout(4400)
  assert.equal(await page.isVisible('#auto.playing'), false)
  assert(await page.$eval('#music', (a) => a.paused))
  console.log('idle tour, stop and mute passed')
  await page.tap('#next')
  await page.waitForTimeout(1900)
  const scene = Number(await page.getAttribute('#stage', 'data-scene'))
  console.log('touch swipe passed')
  await page.tap('#auto')
  await page.waitForSelector('[data-scene="' + (scene + 1) + '"]', { timeout: 14000 })
  await page.tap('#auto')
  console.log('tour passed')
  for (const kind of ['clinic', 'supplier']) {
    await page.tap('#contact')
    await page.tap('[data-kind=' + kind + ']')
    for (const [key, val] of Object.entries({
      name: 'Demo',
      company: 'Test',
      email: 'tester@example.com',
      message: 'Preview test',
    }))
      await page.fill('[name=' + key + ']', val)
    await page.tap('button[type=submit]')
    await page.waitForSelector('#receipt:not([hidden])')
    const result = JSON.parse(await readFile(join(inbox, kind + '.jsonl'), 'utf8'))
    assert.equal(result.kind, kind)
    await page.tap('#receipt button')
    console.log(kind + ' passed')
  }
  await page.setViewportSize({ width: 320, height: 568 })
  await page.keyboard.press('End')
  await page.waitForSelector('[data-scene="12"]')
  await page.waitForTimeout(1100)
  await page.screenshot({ path: 'test-results/small.jpg' })
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForTimeout(800)
  await page.screenshot({ path: 'test-results/landscape.jpg' })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.kill()
}
