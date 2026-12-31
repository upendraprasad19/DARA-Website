import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
await mkdir('test-results', { recursive: true })
const env = { ...process.env, PORT: process.env.TEST_PORT || '4296' }
const server = spawn(process.execPath, ['scripts/server.js'], {
  env,
  stdio: ['ignore', 'pipe', 'inherit'],
})
try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      if (!server.killed) throw Error('Preview exited')
    }),
  ])
  const suites = process.argv.includes('--motion')
    ? ['performance/pace-test', 'performance/scrub-test']
    : ['e2e/check', 'e2e/flows', 'e2e/evolution']
  for (const suite of suites) {
    const child = spawn(process.execPath, ['tests/' + suite + '.js'], { env, stdio: 'inherit' })
    const [code] = await once(child, 'exit')
    if (code !== 0) throw Error(suite + ' failed')
  }
} finally {
  server.kill()
}
