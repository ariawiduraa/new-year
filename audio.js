/**
 * Procedural Web Audio API sound engine for fireworks.
 * Synthesizes launch whooshes, layered low-end booms, and stereo-panned crackle
 * pops with zero external audio file dependencies.
 */
(function () {
  "use strict";

  class FireworksAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.noiseBuffer = null;
      this.enabled = false;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(function () {});
        }
        return true;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        return false;
      }

      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.25, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.85, this.ctx.currentTime);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(2.0);
      return true;
    }

    createNoiseBuffer(durationSec) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * durationSec);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    setEnabled(nextState) {
      if (nextState) {
        const ready = this.init();
        this.enabled = ready;
      } else {
        this.enabled = false;
      }
      return this.enabled;
    }

    isEnabled() {
      return this.enabled;
    }

    createPanner(panValue) {
      if (typeof this.ctx.createStereoPanner === "function") {
        const panner = this.ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, panValue)), this.ctx.currentTime);
        panner.connect(this.compressor);
        return panner;
      }
      return this.compressor;
    }

    playLaunch(panX) {
      if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;

      const now = this.ctx.currentTime;
      const out = this.createPanner(panX || 0);

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(1750, now + 0.34);
      filter.Q.setValueAtTime(3.2, now);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      src.start(now, Math.random() * 0.4, 0.38);
    }

    playBurst(panX, intensity, withCrackle) {
      if (!this.enabled || !this.ctx || this.ctx.state !== "running") return;

      const now = this.ctx.currentTime;
      const level = Math.max(0.4, Math.min(1.25, intensity || 0.85));
      const out = this.createPanner(panX || 0);

      // 1. Sub-bass chest thump
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(125 + Math.random() * 25, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.34);

      const oscGain = this.ctx.createGain();
      oscGain.gain.setValueAtTime(0.42 * level, now);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      osc.connect(oscGain);
      oscGain.connect(out);
      osc.start(now);
      osc.stop(now + 0.4);

      // 2. Warm echoing explosion roar
      const boomSrc = this.ctx.createBufferSource();
      boomSrc.buffer = this.noiseBuffer;

      const boomFilter = this.ctx.createBiquadFilter();
      boomFilter.type = "lowpass";
      boomFilter.frequency.setValueAtTime(1600, now);
      boomFilter.frequency.exponentialRampToValueAtTime(210, now + 1.25);

      const boomGain = this.ctx.createGain();
      boomGain.gain.setValueAtTime(0.001, now);
      boomGain.gain.linearRampToValueAtTime(0.48 * level, now + 0.014);
      boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

      boomSrc.connect(boomFilter);
      boomFilter.connect(boomGain);
      boomGain.connect(out);
      boomSrc.start(now, 0, 1.5);

      // 3. Secondary glitter crackle pops
      if (withCrackle !== false) {
        const crackleCount = Math.floor(6 + Math.random() * 7);
        for (let i = 0; i < crackleCount; i++) {
          const delay = 0.14 + Math.random() * 0.65;
          const t = now + delay;

          const popSrc = this.ctx.createBufferSource();
          popSrc.buffer = this.noiseBuffer;

          const popFilter = this.ctx.createBiquadFilter();
          popFilter.type = "bandpass";
          popFilter.frequency.setValueAtTime(2600 + Math.random() * 2800, t);
          popFilter.Q.setValueAtTime(1.8, t);

          const popGain = this.ctx.createGain();
          const peak = (0.08 + Math.random() * 0.1) * level;
          popGain.gain.setValueAtTime(0.0001, t);
          popGain.gain.linearRampToValueAtTime(peak, t + 0.004);
          popGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

          popSrc.connect(popFilter);
          popFilter.connect(popGain);
          popGain.connect(out);

          popSrc.start(t, Math.random() * 1.2, 0.07);
        }
      }
    }
  }

  window.FireworksAudio = FireworksAudio;
})();
