// The voice of the counter bell, made on the spot: no sound file to download.
// frequency in Hz, loudness, seconds until it has died away. The first two lie a few
// Hz apart, which gives struck brass its shimmer.
const PARTIALS = [[2090, 0.5, 1.7], [2096, 0.25, 1.5], [4870, 0.22, 0.8], [8420, 0.1, 0.35]]
const LOUDNESS = 0.22

export const createChime = () => {
    let sound = null
    let out = null

    const strike = (when) => {
        for (const [frequency, gain, length] of PARTIALS) {
            const tone = new OscillatorNode(sound, { frequency })
            const level = new GainNode(sound, { gain: 0 })
            level.gain.setValueAtTime(0, when)
            level.gain.linearRampToValueAtTime(gain * LOUDNESS, when + 0.002)
            level.gain.exponentialRampToValueAtTime(0.0001, when + length)
            tone.connect(level).connect(out)
            tone.start(when)
            tone.stop(when + length)
        }
    }

    return {
        // Browsers only allow sound after a click, so call this from one.
        ring(strikes) {
            if (!sound) {
                sound = new AudioContext()
                // keeps an impatient customer from getting too loud
                out = new DynamicsCompressorNode(sound)
                out.connect(sound.destination)
            }
            if (sound.state !== "running") sound.resume().catch(() => {})
            for (const after of strikes) strike(sound.currentTime + after)
        },
        dispose() {
            sound?.close()
            sound = out = null
        },
    }
}
