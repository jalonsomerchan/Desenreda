let context: AudioContext | undefined
export function sound(win: boolean) {
  try {
    const ctx = (context ??= new AudioContext())
    void ctx.resume()
    const ping = (frequency: number, delay: number, length: number) => {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain(),
        t = ctx.currentTime + delay
      osc.frequency.setValueAtTime(frequency, t)
      osc.frequency.exponentialRampToValueAtTime(
        frequency * (win ? 1 : 0.4),
        t + length,
      )
      gain.gain.setValueAtTime(0.13, t)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + length)
    }
    if (win) [523, 784, 1046, 1318].forEach((f, i) => ping(f, i * 0.083, 0.52))
    else {
      ping(880, 0, 0.052)
      ping(320, 0.012, 0.09)
    }
  } catch {
    /* audio unavailable */
  }
}
