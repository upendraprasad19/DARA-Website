import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({
    viewport: { width: 393, height: 659 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  const base = process.env.EVOLUTION_BASE || 'http://127.0.0.1:' + (process.env.PORT || 4173)
  await p.goto(base + '/evolution', { waitUntil: 'networkidle' })
  const position = async () => Number(await p.getAttribute('#film', 'data-position'))
  const input = await p.context().newCDPSession(p)
  const touch = (type, y) =>
    input.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 190, y }] : [] })
  await touch('touchStart', 450)
  for (const y of [410, 305, 100]) await touch('touchMove', y)
  await touch('touchEnd')
  await p.waitForTimeout(900)
  const after = await position()
  assert(after > 0 && after < 0.54)
  await p.waitForFunction(() => document.querySelector('#tour span').textContent === 'Stop tour')
  await p.waitForFunction(
    (x) => Number(document.querySelector('#film').dataset.position) > x + 0.02,
    after,
  )
  await p.tap('#tour')
  const stopped = await position()
  await p.waitForTimeout(260)
  assert.equal(await position(), stopped)
  if ((await p.getAttribute('#sound', 'aria-pressed')) !== 'true') await p.tap('#sound')
  await p.waitForFunction(() => document.querySelector('#music').currentTime > 0.05)
  await p.tap('#sound')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.keyboard.press('Home')
  for (let i = 0; i < 13; i++) {
    if (i) await p.keyboard.press('ArrowRight')
    assert.equal(await position(), i)
    assert(await p.isVisible('h1'))
  }
  for (const kind of ['clinic', 'supplier']) {
    await p.tap('[data-kind=' + kind + ']')
    assert(await p.isVisible('dialog h2'))
    await p.tap('#close')
  }
  await p.tap('#menu')
  assert.equal(await p.locator('#contents button').count(), 13)
  await p.locator('#contents button').nth(5).click()
  assert.equal(await position(), 5)
  assert.deepEqual(errors, [])
  console.log('Evolution passed including swipe, idle tour, stop, audio and 13 scenes')
} finally {
  await browser.close()
}
