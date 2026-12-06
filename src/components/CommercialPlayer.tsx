import React, { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { GENERATED_ASSET_IMAGES } from '../utils/catalog.ts';

interface AdScene {
  id: number;
  startSec: number;
  endSec: number;
  headline: string;
  subline: string;
  voiceover: string;
  image: string;
  presenterMode: 'full' | 'pip';
}

const AD_SCENES: AdScene[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 3,
    headline: 'DESIREBOXX — Global Digital Marketplace',
    subline: 'Buy, Sell, Create, Earn and Grow Globally.',
    voiceover: 'Welcome to DesireBoxx, your global digital marketplace.',
    image: GENERATED_ASSET_IMAGES.femalePresenter,
    presenterMode: 'full',
  },
  {
    id: 2,
    startSec: 3,
    endSec: 6,
    headline: 'Creators & Buyers Connected Worldwide',
    subline: 'Seamless cross-border trade across 200+ regions and local currencies.',
    voiceover: 'Creators and buyers trade digital products across borders in seconds.',
    image: GENERATED_ASSET_IMAGES.globalCreators,
    presenterMode: 'pip',
  },
  {
    id: 3,
    startSec: 6,
    endSec: 9,
    headline: 'Templates, Source Code, Software & Design',
    subline: '100 specialized categories—from Next.js & SaaS kits to 3D models & AI packs.',
    voiceover: 'Explore website templates, full source code, software, and graphics.',
    image: GENERATED_ASSET_IMAGES.webTemplates,
    presenterMode: 'pip',
  },
  {
    id: 4,
    startSec: 9,
    endSec: 12,
    headline: 'Transparent Earnings & Verified Dashboards',
    subline: '2.9% introductory first-sale commission · 5.4% standard · Verified payouts.',
    voiceover: 'Track sales, transparent fees, and verified payouts in real time.',
    image: GENERATED_ASSET_IMAGES.codeSoftware,
    presenterMode: 'pip',
  },
  {
    id: 5,
    startSec: 12,
    endSec: 15,
    headline: 'Your Digital World. Your Marketplace. Your Opportunity.',
    subline: 'Join DesireBoxx Today!',
    voiceover: 'Your Digital World. Your Marketplace. Your Opportunity. Join DesireBoxx Today!',
    image: GENERATED_ASSET_IMAGES.femalePresenter,
    presenterMode: 'full',
  },
];

const DURATION = 15;
const FULL_AD_SCRIPT = AD_SCENES.map((s) => s.voiceover).join(' ');

export const CommercialPlayer: React.FC = () => {
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [voiceReady, setVoiceReady] = useState<'loading' | 'gemini' | 'speech'>('loading');

  const lastSpokenSceneRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsBlobUrlRef = useRef<string | null>(null);

  const currentScene =
    AD_SCENES.find((s) => elapsed >= s.startSec && elapsed < s.endSec) ?? AD_SCENES[AD_SCENES.length - 1];

  // Prefetch the Gemini female spokesperson WAV track cleanly on mount
  useEffect(() => {
    let active = true;
    const loadVoiceover = async () => {
      try {
        const res = await fetch('/api/ad/voiceover', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: FULL_AD_SCRIPT,
            cacheKey: 'desireboxx-15s-presenter-v1',
          }),
        });
        if (!res.ok) {
          if (active) setVoiceReady('speech');
          return;
        }
        const data = await res.json();
        if (!active || !data?.audioBase64) {
          if (active) setVoiceReady('speech');
          return;
        }
        const bin = atob(data.audioBase64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
        const url = URL.createObjectURL(blob);
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        ttsBlobUrlRef.current = url;
        const audio = new Audio(url);
        audio.preload = 'auto';
        audio.addEventListener('loadedmetadata', () => {
          if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 14.5) {
            audio.playbackRate = Math.min(1.3, audio.duration / 14.5);
          }
        });
        ttsAudioRef.current = audio;
        setVoiceReady('gemini');
      } catch {
        if (active) setVoiceReady('speech');
      }
    };
    loadVoiceover();

    return () => {
      active = false;
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
        ttsAudioRef.current = null;
      }
      if (ttsBlobUrlRef.current) {
        URL.revokeObjectURL(ttsBlobUrlRef.current);
        ttsBlobUrlRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // 15.0s precision animation frame clock
  useEffect(() => {
    if (!playing) return;
    let lastTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setElapsed((prev) => {
        const next = prev + dt;
        if (next >= DURATION) {
          setPlaying(false);
          if (ttsAudioRef.current) {
            ttsAudioRef.current.pause();
          }
          return DURATION;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing]);

  // Sync Gemini WAV voiceover OR fallback Web Speech + soft ambient music
  useEffect(() => {
    const audioEl = ttsAudioRef.current;

    if (!playing || !audioEnabled) {
      if (audioEl && !audioEl.paused) audioEl.pause();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    if (voiceReady === 'gemini' && audioEl) {
      const rate = audioEl.playbackRate || 1;
      const targetTime = Math.min(audioEl.duration || DURATION, elapsed * rate);
      if (Math.abs(audioEl.currentTime - targetTime) > 0.45) {
        audioEl.currentTime = targetTime;
      }
      if (audioEl.paused) {
        audioEl.play().catch(() => {});
      }
    } else if (lastSpokenSceneRef.current !== currentScene.id) {
      lastSpokenSceneRef.current = currentScene.id;
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(currentScene.voiceover);
          const voices = window.speechSynthesis.getVoices();
          const femaleVoice =
            voices.find((v) => /female|samantha|victoria|karen|zira|google uk english female/i.test(v.name)) ||
            voices.find((v) => v.lang.startsWith('en'));
          if (femaleVoice) utter.voice = femaleVoice;
          utter.rate = 1.08;
          utter.pitch = 1.08;
          window.speechSynthesis.speak(utter);
        }
      } catch {
        // Ignore if speech synthesis unavailable
      }
    }
  }, [playing, audioEnabled, voiceReady, currentScene, elapsed]);

  // Soft ambient chord pad per scene when playing with audio enabled
  useEffect(() => {
    if (!playing || !audioEnabled) return;
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        const freqs = [220, 277.18, 329.63, 293.66, 440];
        const freq = freqs[(currentScene.id - 1) % freqs.length];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.025, ctx.currentTime + 0.35);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.7);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 2.8);
      }
    } catch {
      // Ignore audio hardware restrictions
    }
  }, [playing, audioEnabled, currentScene.id]);

  const handleRestart = () => {
    lastSpokenSceneRef.current = null;
    if (ttsAudioRef.current) {
      ttsAudioRef.current.currentTime = 0;
    }
    setElapsed(0);
    setPlaying(true);
  };

  const handleTogglePlay = () => {
    if (elapsed >= DURATION) {
      handleRestart();
      return;
    }
    if (playing && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setPlaying((p) => !p);
  };

  const handleJumpScene = (startSec: number) => {
    lastSpokenSceneRef.current = null;
    if (ttsAudioRef.current) {
      const rate = ttsAudioRef.current.playbackRate || 1;
      ttsAudioRef.current.currentTime = startSec * rate;
    }
    setElapsed(startSec);
  };

  const progressPct = Math.min(100, (elapsed / DURATION) * 100);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold" style={{ color: 'var(--dbx-text)' }}>
            DesireBoxx 15-Second Global Brand Film
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--dbx-text-muted)' }}>
            Choreographed 5-scene commercial (exact 15.0s duration) hosted by an on-camera presenter with female voiceover.
          </p>
        </div>
        <span className="font-mono-num text-sm font-semibold" style={{ color: 'var(--dbx-accent)' }}>
          {elapsed.toFixed(1)}s / 15.0s
        </span>
      </div>

      {/* Cinematic 16:9 Stage */}
      <div
        className="relative aspect-video rounded-2xl border overflow-hidden"
        style={{ backgroundColor: '#0e0e0e', borderColor: 'var(--dbx-border)' }}
      >
        <img
          key={currentScene.id}
          src={currentScene.image}
          alt={currentScene.headline}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover transition-transform duration-[3000ms] ease-out ${
            currentScene.presenterMode === 'full' ? 'object-[50%_18%] opacity-90' : 'object-center opacity-70'
          } ${playing ? 'scale-105' : 'scale-100'}`}
        />

        {/* Measured Scrim Overlay preserving presenter clarity */}
        <div
          className={`absolute inset-0 flex flex-col justify-between p-5 sm:p-8 ${
            currentScene.presenterMode === 'full'
              ? 'bg-gradient-to-t from-black/95 via-black/35 to-black/25'
              : 'bg-gradient-to-t from-black/90 via-black/45 to-black/30'
          }`}
        >
          {/* Top Stage Bar */}
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <span className="font-display font-bold tracking-wider text-sm text-white block">
                DESIRE<span className="text-[#FFC928]">BOXX</span>
              </span>
              <span className="font-mono-num text-xs text-white/80 block">
                Scene {currentScene.id} of 5 · {currentScene.startSec}s–{currentScene.endSec}s
              </span>
            </div>

            {/* Picture-in-Picture Live Lady Presenter Window during Scenes 2–4 */}
            {currentScene.presenterMode === 'pip' && (
              <div className="w-36 sm:w-52 rounded-xl overflow-hidden border border-white/25 bg-black/80 shadow-2xl shrink-0">
                <div className="relative aspect-video overflow-hidden">
                  <img
                    src={GENERATED_ASSET_IMAGES.femalePresenter}
                    alt="DesireBoxx studio presenter speaking on camera"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover object-[50%_16%] transition-transform duration-1000 ${
                      playing ? 'scale-105' : 'scale-100'
                    }`}
                  />
                  <div className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 bg-gradient-to-t from-black/90 to-transparent flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-white">Elena · Host</span>
                    <div className="flex items-end gap-0.5 h-3" aria-hidden="true">
                      <span
                        className={`w-0.5 bg-[#FFC928] transition-all ${
                          playing ? 'h-3 animate-bounce' : 'h-1'
                        }`}
                      />
                      <span
                        className={`w-0.5 bg-[#FFC928] transition-all ${
                          playing ? 'h-2 animate-pulse' : 'h-1.5'
                        }`}
                      />
                      <span
                        className={`w-0.5 bg-[#FFC928] transition-all ${
                          playing ? 'h-3 animate-bounce' : 'h-1'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Lower-Third Presenter Speech & Headline */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-black/70 border border-white/15 text-[11px] font-medium text-[#FFC928]">
                <Mic className="w-3.5 h-3.5" />
                <span>
                  {playing ? 'Presenter Speaking Live' : 'On-Camera Presenter: Elena'}
                </span>
              </div>
              <h2 className="font-display text-xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight text-balance">
                {currentScene.headline}
              </h2>
              <p className="text-xs sm:text-base text-white/90">{currentScene.subline}</p>
              <p className="text-xs sm:text-sm italic text-[#FFC928] bg-black/55 inline-block px-3 py-1.5 rounded-lg border border-white/10">
                “{currentScene.voiceover}”
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Playback Controls & Scene Timeline */}
      <div
        className="p-4 rounded-xl border space-y-4"
        style={{ backgroundColor: 'var(--dbx-surface)', borderColor: 'var(--dbx-border)' }}
      >
        <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--dbx-surface-alt)' }}>
          <div
            className="h-full transition-all duration-75"
            style={{ width: `${progressPct}%`, backgroundColor: 'var(--dbx-accent)' }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              style={{ backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }}
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{playing ? 'Pause' : elapsed >= DURATION ? 'Replay 15s Ad' : 'Play 15s Ad'}</span>
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restart</span>
            </button>
            <button
              type="button"
              onClick={() => setAudioEnabled((a) => !a)}
              aria-label={audioEnabled ? 'Mute audio' : 'Unmute audio'}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              style={{ borderColor: 'var(--dbx-border)', color: 'var(--dbx-text)' }}
            >
              {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{audioEnabled ? 'Female Voiceover On' : 'Muted'}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {AD_SCENES.map((scene) => (
              <button
                key={scene.id}
                type="button"
                onClick={() => handleJumpScene(scene.startSec)}
                className="px-2.5 py-1.5 rounded text-xs font-mono-num whitespace-nowrap shrink-0 cursor-pointer"
                style={
                  currentScene.id === scene.id
                    ? { backgroundColor: 'var(--dbx-accent)', color: 'var(--dbx-accent-ink)' }
                    : { backgroundColor: 'var(--dbx-surface-alt)', color: 'var(--dbx-text-muted)' }
                }
              >
                {scene.startSec}–{scene.endSec}s
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
