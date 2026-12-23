// Polyphonic Web Audio Music Box for Christmas Melodies (zero external assets required)

const NOTE_FREQ = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
};

// [melodyNote, bassNote, beats]
const MELODIES = {
  weWish: {
    name: 'We Wish You',
    bpm: 132,
    notes: [
      ['D4', 'G3', 1],
      ['G4', 'B3', 1], ['G4', null, 0.5], ['A4', null, 0.5], ['G4', null, 0.5], ['Fs4', null, 0.5],
      ['E4', 'C3', 1], ['E4', null, 1], ['E4', 'E3', 1],
      ['A4', 'A3', 1], ['A4', null, 0.5], ['B4', null, 0.5], ['A4', null, 0.5], ['G4', null, 0.5],
      ['Fs4', 'D3', 1], ['D4', null, 1], ['D4', 'D3', 1],
      ['B4', 'G3', 1], ['B4', null, 0.5], ['C5', null, 0.5], ['B4', null, 0.5], ['A4', null, 0.5],
      ['G4', 'E3', 1], ['E4', null, 1], ['D4', 'C3', 0.5], ['D4', null, 0.5],
      ['E4', 'C3', 1], ['A4', 'D3', 1], ['Fs4', 'D3', 1],
      ['G4', 'G3', 2.5], ['D4', null, 0.5],
      ['G4', 'G3', 1], ['G4', null, 1], ['G4', 'B3', 1],
      ['Fs4', 'D3', 2], ['Fs4', null, 1],
      ['G4', 'E3', 1], ['Fs4', 'B3', 1], ['E4', 'C3', 1],
      ['D4', 'D3', 2], ['A4', 'D3', 1],
      ['B4', 'G3', 1], ['A4', 'D3', 1], ['G4', 'E3', 1],
      ['D5', 'B3', 1], ['D4', 'D3', 1], ['D4', null, 0.5], ['D4', null, 0.5],
      ['E4', 'C3', 1], ['A4', 'D3', 1], ['Fs4', 'D3', 1],
      ['G4', 'G3', 2.5], [null, null, 0.5],
    ],
  },
  jingleBells: {
    name: 'Jingle Bells',
    bpm: 138,
    notes: [
      ['E5', 'C4', 1], ['E5', null, 1], ['E5', 'G3', 2],
      ['E5', 'C4', 1], ['E5', null, 1], ['E5', 'G3', 2],
      ['E5', 'C4', 1], ['G5', 'E4', 1], ['C5', 'G3', 1.5], ['D5', null, 0.5],
      ['E5', 'C4', 4],
      ['F5', 'F3', 1], ['F5', null, 1], ['F5', 'A3', 1.5], ['F5', null, 0.5],
      ['F5', 'C4', 1], ['E5', null, 1], ['E5', 'G3', 1], ['E5', null, 0.5], ['E5', null, 0.5],
      ['E5', 'D3', 1], ['D5', null, 1], ['D5', 'F3', 1], ['E5', null, 1],
      ['D5', 'G3', 2], ['G5', 'G3', 2],
      ['E5', 'C4', 1], ['E5', null, 1], ['E5', 'G3', 2],
      ['E5', 'C4', 1], ['E5', null, 1], ['E5', 'G3', 2],
      ['E5', 'C4', 1], ['G5', 'E4', 1], ['C5', 'G3', 1.5], ['D5', null, 0.5],
      ['E5', 'C4', 4],
      ['F5', 'F3', 1], ['F5', null, 1], ['F5', 'A3', 1.5], ['F5', null, 0.5],
      ['F5', 'C4', 1], ['E5', null, 1], ['E5', 'G3', 1], ['E5', null, 0.5], ['E5', null, 0.5],
      ['G5', 'G3', 1], ['G5', null, 1], ['F5', 'B3', 1], ['D5', null, 1],
      ['C5', 'C4', 3.5], [null, null, 0.5],
    ],
  },
};

export class ChristmasMusicBox {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.reverbNode = null;
    this.isPlaying = false;
    this.currentKey = 'weWish';
    this.stepIndex = 0;
    this.timerId = null;
  }

  _initContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.36;

    // Gentle synthesized shimmer reverb
    const duration = 2.0;
    const length = this.ctx.sampleRate * duration;
    const impulse = this.ctx.createBuffer(2, length, this.ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.8);
      }
    }
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = impulse;

    const wetGain = this.ctx.createGain();
    wetGain.gain.value = 0.28;

    this.masterGain.connect(this.ctx.destination);
    this.masterGain.connect(this.reverbNode);
    this.reverbNode.connect(wetGain);
    wetGain.connect(this.ctx.destination);
  }

  _playBell(freq, durationSec, volume = 0.28, isBass = false) {
    if (!this.ctx || !freq) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overtoneGain = this.ctx.createGain();

    osc.type = isBass ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const attack = 0.012;
    const decay = Math.max(durationSec * 1.4, isBass ? 0.65 : 0.9);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    overtoneGain.gain.setValueAtTime(0.0001, now);
    overtoneGain.gain.linearRampToValueAtTime(volume * (isBass ? 0.08 : 0.16), now + attack);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + decay * 0.55);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + decay + 0.05);
    overtone.stop(now + decay + 0.05);
  }

  _scheduleNext() {
    if (!this.isPlaying) return;
    const melody = MELODIES[this.currentKey];
    const [lead, bass, beats] = melody.notes[this.stepIndex];
    const beatSec = 60 / melody.bpm;
    const durationSec = beats * beatSec;

    if (lead && NOTE_FREQ[lead]) {
      this._playBell(NOTE_FREQ[lead], durationSec, 0.26, false);
    }
    if (bass && NOTE_FREQ[bass]) {
      this._playBell(NOTE_FREQ[bass], durationSec * 1.2, 0.15, true);
    }

    this.stepIndex = (this.stepIndex + 1) % melody.notes.length;
    this.timerId = setTimeout(() => this._scheduleNext(), durationSec * 1000);
  }

  async play() {
    this._initContext();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    if (this.isPlaying) return;
    this.isPlaying = true;
    this._scheduleNext();
  }

  pause() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
    return this.isPlaying;
  }

  switchMelody() {
    const keys = Object.keys(MELODIES);
    const nextIdx = (keys.indexOf(this.currentKey) + 1) % keys.length;
    this.currentKey = keys[nextIdx];
    this.stepIndex = 0;
    if (this.isPlaying) {
      clearTimeout(this.timerId);
      this._scheduleNext();
    }
    return MELODIES[this.currentKey].name;
  }

  getCurrentName() {
    return MELODIES[this.currentKey].name;
  }
}
