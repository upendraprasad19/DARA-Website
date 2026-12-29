export function initAudio() {
  const music = document.querySelector('#music'),
    button = document.querySelector('#sound'),
    sub = document.querySelector('#subtitle')
  const cues = {
    4: [['dentist', 'DARA, the examination tray, please.']],
    5: [['welcome', 'Good morning. Welcome to the clinic.']],
    6: [['answer', 'Here you are, Doctor.']],
  }
  const heard = new Set()
  const takes = {},
    playing = new Set()
  let ctx,
    gain,
    index = 0,
    timer,
    serial = 0,
    on = false,
    muted = false,
    attempt = 0
  const volume = (v) => {
    music.volume = v
  }
  function stop() {
    clearTimeout(timer)
    serial++
    for (const item of playing) {
      item.stop()
    }
    playing.clear()
    sub.textContent = ''
    volume(0.44)
  }
  async function speak() {
    if (!ctx || !on || !cues[index] || document.hidden || heard.has(index)) return
    const id = serial
    for (const [name, words] of cues[index]) {
      const buf = await takes[name]
      if (id !== serial || !buf) return
      heard.add(index)
      volume(0.18)
      sub.textContent = words
      const node = ctx.createBufferSource()
      node.buffer = buf
      node.connect(gain)
      playing.add(node)
      await new Promise((resolve) => {
        node.onended = resolve
        node.start()
      })
      playing.delete(node)
      if (id !== serial) return
      sub.textContent = ''
    }
    volume(0.44)
  }
  function sweep() {
    if (!ctx || !on) return
    const node = ctx.createBufferSource(),
      buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.64), ctx.sampleRate),
      samples = buf.getChannelData(0)
    for (let i = 0; i < samples.length; i++)
      samples[i] = (Math.random() * 2 - 1) * Math.sin((i / samples.length) * Math.PI) ** 3 * 0.07
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(220, ctx.currentTime)
    filter.frequency.exponentialRampToValueAtTime(2100, ctx.currentTime + 0.6)
    node.buffer = buf
    node.connect(filter).connect(gain)
    node.start()
  }
  function display(active, label) {
    on = active
    button.setAttribute('aria-pressed', String(active))
    button.querySelector('span').textContent = label
  }

  // The native player can start immediately on a Safari gesture. Keep optional
  // Web Audio effects independent so a blocked context cannot silence the score.
  function effects() {
    if (!window.AudioContext) return
    if (!ctx) {
      try {
        ctx = new AudioContext()
      } catch {
        return
      }
      gain = ctx.createGain()
      gain.connect(ctx.destination)
      for (const name of ['dentist', 'welcome', 'answer']) {
        takes[name] = fetch('/audio/' + name + '.mp3')
          .then((r) => r.arrayBuffer())
          .then((a) => ctx.decodeAudioData(a))
          .catch(() => null)
      }
    }
    gain.gain.value = 1
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  }

  function pause() {
    ++attempt
    music.pause()
    stop()
    if (gain) gain.gain.value = 0
    ctx?.suspend().catch(() => {})
    display(false, muted ? 'Sound off' : 'Tap sound')
  }

  function start() {
    if (muted || document.hidden) return
    if (navigator.audioSession) {
      try {
        navigator.audioSession.type = 'playback'
      } catch {
        // Some browser versions expose a read-only audio session.
      }
    }
    const id = ++attempt
    if (music.error) music.load()
    const playback = music.play()
    if (navigator.userActivation?.isActive) effects()
    playback
      .then(() => {
        if (id !== attempt || music.paused) return
        display(true, 'Sound on')
        effects()
        speak()
      })
      .catch(() => {
        if (id === attempt) pause()
      })
  }
  music.addEventListener('pause', () => {
    if (on && music.paused) pause()
  })
  music.addEventListener('error', () => {
    if (on) pause()
  })
  button.onclick = () => {
    muted = on
    if (muted) pause()
    else start()
  }
  function unlock(event) {
    if (muted || (event.target instanceof Node && button.contains(event.target))) return
    if (!on) start()
    else if (ctx && ctx.state !== 'running') effects()
  }
  // A wheel event alone may not grant user activation. Also handle the end
  // of a swipe, which can arrive without a click on the pinned stage.
  window.addEventListener('wheel', unlock, { passive: true, once: true })
  for (const event of ['touchend', 'click', 'keydown']) {
    window.addEventListener(event, unlock, { passive: true, capture: true })
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
    else start()
  })
  volume(0.44)
  start()
  return {
    scene(n) {
      if (n === 0) heard.clear()
      index = n
      stop()
      if (on) {
        sweep()
        timer = setTimeout(speak, 850)
      }
    },
    pauseVoice: stop,
  }
}
