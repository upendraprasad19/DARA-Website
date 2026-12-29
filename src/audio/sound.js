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
    bed,
    level
  const volume = (v) => {
    if (level) level.gain.setTargetAtTime(v, ctx.currentTime, 0.13)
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
    if (!on || !cues[index] || document.hidden || heard.has(index)) return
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
  function display() {
    button.setAttribute('aria-pressed', on)
    button.querySelector('span').textContent = on ? 'Sound on' : 'Sound off'
  }
  button.onclick = async () => {
    on = !on
    stop()
    display()
    if (!on) {
      if (gain) gain.gain.value = 0
      ctx?.suspend()
      return
    }
    try {
      if (!ctx) {
        ctx = new AudioContext()
        gain = ctx.createGain()
        gain.connect(ctx.destination)
        level = ctx.createGain()
        level.gain.value = 0.44
        level.connect(gain)
        bed = ctx.createBufferSource()
        bed.connect(level)
        bed.loop = true
        fetch(music.src)
          .then((r) => r.arrayBuffer())
          .then((a) => ctx.decodeAudioData(a))
          .then((b) => {
            bed.buffer = b
            bed.start()
            music.dataset.loaded = 'yes'
          })
          .catch(() => {
            on = false
            display()
          })
        for (const name of ['dentist', 'welcome', 'answer'])
          takes[name] = fetch('/audio/' + name + '.mp3')
            .then((r) => r.arrayBuffer())
            .then((a) => ctx.decodeAudioData(a))
            .catch(() => null)
      }
      gain.gain.value = 1
      await ctx.resume()
      speak()
    } catch {
      on = false
      display()
    }
  }
  document.addEventListener('visibilitychange', () => {
    stop()
    if (document.hidden) ctx?.suspend()
    else if (on)
      ctx.resume().catch(() => {
        on = false
        display()
      })
  })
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
