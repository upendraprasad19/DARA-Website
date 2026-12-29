import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
await mkdir('test-results', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 4173) + '/', { waitUntil: 'networkidle' })
  const stage = p.locator('#stage')
  const position = async () => Number(await stage.getAttribute('data-position'))
  assert(await p.locator('.modelPass').count())
  const frames = await p.evaluate(async () => {
    const s = document.querySelector('#stage'),
      log = []
    const t = performance.now()
    for (let i = 0; i < 1960; i += 32) {
      const delay = t + i - performance.now()
      if (delay > 0) await new Promise((r) => setTimeout(r, delay))
      window.dispatchEvent(
        new WheelEvent('wheel', { deltaY: 100 * Math.exp(-i / 600), cancelable: true }),
      )
      if (log.at(-1) !== s.dataset.scene) log.push(s.dataset.scene)
    }
    return log
  })
  await p.waitForTimeout(850)
  console.log('Flick:', frames, 'stopped at', await position())
  assert((await position()) > 1 && (await position()) < 5.38)
  // Compare still frames in manual mode. The idle tour and sound meter move independently.
  await p.keyboard.press('Escape')
  await p.waitForSelector('#sound[aria-pressed="true"]')
  await p.click('#sound')
  assert.equal(await p.getAttribute('#sound', 'aria-pressed'), 'false')
  const seek = async (n) => {
    await p.evaluate(
      (x) => scrollTo(0, Math.round((x * (document.body.offsetHeight - innerHeight)) / 42)),
      n,
    )
    await p.waitForFunction(
      () =>
        Math.abs(
          +document.querySelector('#stage').dataset.position -
            (scrollY * 42) / (document.body.offsetHeight - innerHeight),
        ) < 0.00001,
    )
    await p.waitForTimeout(160)
  }
  const capture = async () => p.screenshot()
  const pose = () =>
    p.evaluate(() => [
      document.getElementById('stage').dataset.position,
      ...Array.from(document.querySelectorAll('.plane,.modelPass,.copy.active,#counter'), (e) => {
        if (getComputedStyle(e).display === 'none') return null
        const s = getComputedStyle(e)
        return [
          e.src || '',
          s.transform,
          s.opacity,
          s.maskImage,
          e.getBoundingClientRect().toJSON(),
        ]
      }),
    ])
  // GPU text antialiasing, mask texture filtering and alpha rounding can differ
  // between composited layers. Require identical geometry and compare the pixels too.
  async function pixels(first, second) {
    return p.evaluate(
      async (images) => {
        const [a, b] = await Promise.all(
          images.map(async (raw) => {
            const img = new Image()
            img.src = 'data:image/png;base64,' + raw
            await img.decode()
            const canvas = document.createElement('canvas')
            canvas.width = img.width
            canvas.height = img.height
            const context = canvas.getContext('2d')
            context.drawImage(img, 0, 0)
            return context.getImageData(0, 0, img.width, img.height).data
          }),
        )
        let sum = 0,
          changed = 0
        for (let i = 0; i < a.length; i += 4) {
          let d = Math.max(
            Math.abs(a[i] - b[i]),
            Math.abs(a[i + 1] - b[i + 1]),
            Math.abs(a[i + 2] - b[i + 2]),
          )
          sum += d
          if (d > 12) changed++
        }
        return { mean: (sum * 4) / a.length, large: (changed * 4) / a.length }
      },
      [first, second].map((data) => data.toString('base64')),
    )
  }
  for (const n of [
    0.66, 4.88, 6.08, 9.64, 16.18, 18.14, 22.22, 25.07, 28.63, 30.23, 34.22, 37.08, 40.78,
  ]) {
    await seek(n)
    const before = await pose(),
      first = await capture()
    await p.waitForTimeout(320)
    assert(first.equals(await capture()), 'pose moved after release ' + n)
    await seek(n + 0.95)
    assert(!first.equals(await capture()), 'unchanged pose ' + n)
    await seek(n)
    assert.deepEqual(await pose(), before, 'camera or mask changed after reverse ' + n)
    const reverse = await capture()
    if (!first.equals(reverse)) {
      const stats = await pixels(first, reverse)
      console.log('Raster deltas', n, stats)
      if (stats.mean > 0.6 || stats.large > 0.003) {
        for (const [suffix, img] of [
          ['forward', first],
          ['reverse', reverse],
        ])
          await writeFile('test-results/' + n + suffix + '.png', img)
        errors.push('pose changed after reverse ' + n)
      }
    }
    console.log('Checked pause and return', n)
  }
  await seek(0)
  const box = await p.locator('#steps').boundingBox()
  await p.mouse.move(box.x + 1, box.y + 12)
  await p.mouse.down()
  await p.mouse.move(box.x + box.width * 0.68, box.y + 12, { steps: 12 })
  await p.mouse.up()
  await p.waitForTimeout(850)
  assert((await position()) > 26 && (await position()) < 31)
  assert.deepEqual(errors, [])
  console.log('Scrub strip passed')
} finally {
  await browser.close()
}
