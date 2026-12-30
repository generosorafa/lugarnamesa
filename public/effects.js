// Filtered noise shaped like paper brushing and tapping the table.
const sounds = {
  play: [[0, .066, 2000, .1], [.054, .05, 470, .18]],
  pass: [[0, .075, 570, .07]],
  deal: [[0, .056, 2700, .075], [.083, .054, 2200, .08], [.168, .061, 1850, .085]],
  exchange: [[0, .13, 1750, .09], [.16, .105, 2400, .08]],
};

let context;
let output;
let noise;
let resume;
let muted = false;

export function unlockEffects() {
  const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Audio || muted || context?.state === 'running' || resume) return;
  try {
    if (!context) {
      context = new Audio({ latencyHint: 'interactive' });
      output = context.createGain();
      output.gain.value = .55;
      output.connect(context.destination);
      noise = context.createBuffer(1, Math.ceil(context.sampleRate * .15), context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
    }
    resume = context.resume().catch(() => {}).finally(() => { resume = undefined; });
  } catch {
    context = undefined;
  }
}

export function muteEffects(value) {
  muted = value;
  if (context && output) output.gain.setTargetAtTime(value ? 0 : .55, context.currentTime, .012);
}

export function cardEffect(name) {
  if (muted || !context) return;
  if (context.state !== 'running') {
    resume?.then(() => {
      if (context?.state === 'running') cardEffect(name);
    });
    return;
  }

  const now = context.currentTime;
  for (const [delay, duration, frequency, level] of sounds[name]) {
    const at = now + delay;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = noise;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = .75;
    envelope.gain.setValueAtTime(.0001, at);
    envelope.gain.linearRampToValueAtTime(level, at + .006);
    envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
    source.connect(filter).connect(envelope).connect(output);
    source.start(at, 0, duration);
  }
}
