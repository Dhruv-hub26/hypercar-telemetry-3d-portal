import React, { useEffect, useRef } from 'react';

/**
 * AudioController manages the synthesis of the Lamborghini V12 cinematic roar & low-frequency rumble.
 * Upgraded with exponential interpolation schedules for buttery-smooth RPM acceleration curves.
 *
 * @param {boolean} active - Starts the engine audio (e.g. triggered when dragging or >80% reveal).
 * @param {number} progress - The current reveal progress (0 to 1), maps to pitch/frequency.
 */
export default function AudioController({ active, progress }) {
  const audioCtxRef = useRef(null);
  const oscillatorsRef = useRef([]);
  const noiseSourceRef = useRef(null);
  const mainGainRef = useRef(null);
  const filterRef = useRef(null);
  const baseFreqRef = useRef(42); // Base pitch of the V12 rumble (around E1 note)

  // Initialize Audio Context on demand
  const initAudio = () => {
    if (audioCtxRef.current) return;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    audioCtxRef.current = ctx;

    // Main Gain Node (with zero-pop fading)
    const mainGain = ctx.createGain();
    mainGain.gain.setValueAtTime(0, ctx.currentTime);
    mainGain.connect(ctx.destination);
    mainGainRef.current = mainGain;

    // Resonant Lowpass Filter to create a warm, deep mechanical rumble
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(3.0, ctx.currentTime); // Smoothed resonance down to avoid harsh whistling peaks
    filter.frequency.setValueAtTime(140, ctx.currentTime); // Cutoff
    filter.connect(mainGain);
    filterRef.current = filter;

    // Set up V12 Engine Oscillators (Low frequency harmonics)
    const frequencies = [1.0, 1.5, 2.0, 3.0, 4.0]; // Harmonics relative to base frequency
    const types = ['sawtooth', 'triangle', 'sawtooth', 'triangle', 'sine'];
    const gains = [0.20, 0.30, 0.12, 0.08, 0.45]; // Attenuated buzz components to smooth out the raw timber

    oscillatorsRef.current = frequencies.map((multiplier, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();

      osc.type = types[idx];
      osc.frequency.setValueAtTime(baseFreqRef.current * multiplier, ctx.currentTime);
      oscGain.gain.setValueAtTime(gains[idx], ctx.currentTime);

      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();

      return { osc, gain: oscGain, multiplier };
    });

    // Create exhaust/intake white noise buffer
    const bufferSize = ctx.sampleRate * 2; // 2 seconds of noise
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    // Dynamic noise bandpass filter to simulate exhaust huffing
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(80, ctx.currentTime);
    noiseFilter.Q.setValueAtTime(1.5, ctx.currentTime);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.04, ctx.currentTime); // Lowered slightly for cleaner acoustic texture

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(filter);
    noiseSource.start();

    noiseSourceRef.current = noiseSource;
  };

  // Handle Playback State changes with smooth logarithmic fades
  useEffect(() => {
    if (active) {
      if (!audioCtxRef.current) {
        initAudio();
      }

      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }

      if (mainGainRef.current) {
        const now = audioCtxRef.current.currentTime;
        mainGainRef.current.gain.cancelScheduledValues(now);
        // Exponential ramp for a more natural sound volume build-up
        mainGainRef.current.gain.setTargetAtTime(0.85, now, 0.2);
      }
    } else {
      if (mainGainRef.current && audioCtxRef.current) {
        const now = audioCtxRef.current.currentTime;
        mainGainRef.current.gain.cancelScheduledValues(now);
        // Clean linear fade-out preventing popping clicks
        mainGainRef.current.gain.setTargetAtTime(0, now, 0.15);
      }
    }
  }, [active]);

  // Enhanced Dynamic Frequency / Modulations based on user progress interaction
  useEffect(() => {
    if (!audioCtxRef.current || oscillatorsRef.current.length === 0) return;

    const ctx = audioCtxRef.current;
    const now = ctx.currentTime;

    // Base frequency goes from 42Hz (idle) up to 74Hz (high-pitch growl) when fully swiped.
    const targetBaseFreq = baseFreqRef.current + progress * 32;

    // Smooth out the pitch curve using a high-fidelity time constant
    oscillatorsRef.current.forEach(({ osc, multiplier }) => {
      osc.frequency.setTargetAtTime(targetBaseFreq * multiplier, now, 0.25); // Increased time constant to 0.25 for acoustic damping
    });

    // Dynamically open up lowpass exhaust sound filter based on tracking timelines
    if (filterRef.current) {
      const filterCutoff = 130 + progress * 260; // Opens filter smoothly up to 390Hz
      filterRef.current.frequency.setTargetAtTime(filterCutoff, now, 0.2);
    }
  }, [progress]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        oscillatorsRef.current.forEach(({ osc }) => {
          try {
            osc.stop();
            osc.disconnect();
          } catch { }
        });

        if (noiseSourceRef.current) {
          try {
            noiseSourceRef.current.stop();
            noiseSourceRef.current.disconnect();
          } catch { }
        }
        audioCtxRef.current.close();
      }
    };
  }, []);

  return null;
}