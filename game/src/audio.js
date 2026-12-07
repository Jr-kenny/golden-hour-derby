// Golden Hour Derby — every sound is synthesised with WebAudio at run time.
// No audio files ship with the game: the whistle, the kick thump and the crowd
// roar are all built from oscillators and filtered noise here.

let audioContext = null;
let crowdGain = null;
let crowdSource = null;

export function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    return;
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  audioContext = new AudioCtx();
  startCrowdBed();
}

// A quiet bed of crowd murmur that runs under the whole match.
function startCrowdBed() {
  const length = audioContext.sampleRate * 2;
  const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
  crowdSource = audioContext.createBufferSource();
  crowdSource.buffer = buffer;
  crowdSource.loop = true;
  const filter = audioContext.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 480;
  filter.Q.value = 0.6;
  crowdGain = audioContext.createGain();
  crowdGain.gain.value = 0.018;
  crowdSource.connect(filter).connect(crowdGain).connect(audioContext.destination);
  crowdSource.start();
}

// The crowd rises to its feet: the murmur swells, then settles back down.
export function playCrowdCheer(big) {
  if (!audioContext || !crowdGain) return;
  const now = audioContext.currentTime;
  const peak = big ? 0.16 : 0.07;
  crowdGain.gain.cancelScheduledValues(now);
  crowdGain.gain.setValueAtTime(crowdGain.gain.value, now);
  crowdGain.gain.linearRampToValueAtTime(peak, now + 0.25);
  crowdGain.gain.exponentialRampToValueAtTime(0.018, now + (big ? 3.4 : 1.6));
}

function playTone(frequency, seconds, type, volume, slideTo) {
  if (!audioContext) return;
  const now = audioContext.currentTime;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain).connect(audioContext.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

// A kicked ball: a low thump that drops in pitch.
export function playKick(hard) {
  playTone(hard ? 150 : 120, 0.12, 'sine', hard ? 0.5 : 0.3, 55);
}

// The referee's whistle: two sharp peeps for kick-off and half-time, three for full time.
export function playWhistle(peeps) {
  if (!audioContext) return;
  for (let i = 0; i < peeps; i++) {
    const start = audioContext.currentTime + i * 0.32;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2350, start);
    osc.frequency.setValueAtTime(2450, start + 0.08);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.12, start + 0.02);
    gain.gain.setValueAtTime(0.12, start + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.26);
    osc.connect(gain).connect(audioContext.destination);
    osc.start(start);
    osc.stop(start + 0.3);
  }
}

// A soft click for menu buttons.
export function playClick() {
  playTone(660, 0.06, 'triangle', 0.15);
}
