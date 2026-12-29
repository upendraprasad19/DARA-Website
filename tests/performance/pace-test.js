import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1040, height: 640 } })
  await p.goto('http://127.0.0.1:' + (process.env.PORT || 4173) + '/', { waitUntil: 'networkidle' })
  for (const speed of [65, 900]) {
    await p.evaluate(() => scrollTo(0, (3 * (document.body.offsetHeight - innerHeight)) / 42))
    await p.waitForFunction(
      () => Math.abs(document.querySelector('#stage').dataset.position - 3) < 0.001,
    )
    const stats = await p.evaluate(async (velocity) => {
      const pos = () => Number(document.querySelector('#stage').dataset.position)
      const frame = () => new Promise(requestAnimationFrame)
      let start = await frame(),
        then = start,
        x = pos(),
        peak = 0,
        max = 0,
        pulse = -Infinity
      // Sample when the app paints. A separate animation callback can run
      // before or after the app's callback on a given frame.
      let paintedAt = start
      const observer = new MutationObserver(() => {
        const now = document.timeline.currentTime
        const next = pos()
        if (now > paintedAt) peak = Math.max(peak, ((next - x) * 1000) / (now - paintedAt))
        max = Math.max(max, next - x)
        x = next
        paintedAt = now
      })
      observer.observe(document.querySelector('#stage'), {
        attributes: true,
        attributeFilter: ['data-position'],
      })
      while (then - start < 1400) {
        if (then - pulse > 65) {
          dispatchEvent(new WheelEvent('wheel', { deltaY: velocity, cancelable: true }))
          pulse = then
        }
        then = await frame()
      }
      observer.disconnect()
      await new Promise((r) => setTimeout(r, 1000))
      return { peak, max, travel: pos() - 3, tail: pos() - x }
    }, speed)
    console.log(speed, stats)
    assert(
      stats.peak <= 1.34 &&
        stats.max < 0.057 &&
        stats.tail < 0.39 &&
        stats.travel < 2.4 &&
        stats.travel > 0,
    )
  }
} finally {
  await browser.close()
}
