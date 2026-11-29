// Ember Clash — synthesized sound effects, no audio files.
// Every sound is built from oscillators and filtered noise at run time,
// so the game ships no samples and makes no network request.
export class SoundBank {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
  }

  /** Create the audio context on the first user gesture (autoplay rule). */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.context.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  tone(freqStart, freqEnd, seconds, type, volume) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  noise(seconds, filterFreq, volume) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
  }

  /** A punch landing: low thump plus a short noise crack. */
  hit(strength) {
    const hard = strength > 12;
    this.tone(hard ? 160 : 200, 55, hard ? 0.22 : 0.14, 'sine', hard ? 0.9 : 0.6);
    this.noise(hard ? 0.16 : 0.09, hard ? 2400 : 3200, hard ? 0.5 : 0.3);
  }

  block() {
    this.tone(520, 340, 0.08, 'square', 0.18);
    this.noise(0.06, 5000, 0.2);
  }

  swing() {
    this.noise(0.09, 1800, 0.12);
  }

  jump() {
    this.tone(280, 520, 0.14, 'sine', 0.22);
  }

  land() {
    this.noise(0.07, 900, 0.2);
  }

  special() {
    this.tone(180, 900, 0.35, 'sawtooth', 0.25);
    this.noise(0.3, 3600, 0.25);
  }

  bell() {
    this.tone(1240, 1230, 0.5, 'sine', 0.35);
    this.tone(1860, 1840, 0.35, 'sine', 0.15);
  }

  ko() {
    this.tone(220, 40, 0.7, 'sawtooth', 0.5);
    this.noise(0.5, 1200, 0.45);
    this.tone(90, 45, 0.8, 'sine', 0.6);
  }
}
