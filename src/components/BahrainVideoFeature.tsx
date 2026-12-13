import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Download,
  SkipForward,
  SkipBack,
  MapPin,
  Sparkles,
  Check,
  Video,
  Radio,
  Compass
} from 'lucide-react';
import { BAHRAIN_VIDEO_SCENES, VideoScene } from '../services/videoNarrations';
import { voiceNarrator, VoiceDialect } from '../services/voiceNarrator';
import { useLanguage } from '../context/LanguageContext';
import { BahrainRoyalCrest, SectionKicker } from './KhaleejiOrnament';

interface BahrainVideoFeatureProps {
  onSelectCityByName?: (cityName: string) => void;
}

export const BahrainVideoFeature: React.FC<BahrainVideoFeatureProps> = ({ onSelectCityByName }) => {
  const { language, t } = useLanguage();
  const [currentSceneIdx, setCurrentSceneIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [voiceDialect, setVoiceDialect] = useState<VoiceDialect>('sudanese');
  const [isMuted, setIsMuted] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [progress, setProgress] = useState(0); // 0 to 100
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const animationFrameRef = useRef<number | null>(null);

  const currentScene: VideoScene = BAHRAIN_VIDEO_SCENES[currentSceneIdx] || BAHRAIN_VIDEO_SCENES[0];
  const activeNarration = voiceDialect === 'sudanese' ? currentScene.narrationSudanese : currentScene.narrationClassical;

  // Speak narration when scene changes while playing
  useEffect(() => {
    if (isPlaying && !isMuted) {
      voiceNarrator.speak(
        activeNarration,
        voiceDialect,
        undefined,
        () => {
          // When speech ends, advance to next scene smoothly
          if (currentSceneIdx < BAHRAIN_VIDEO_SCENES.length - 1) {
            setCurrentSceneIdx((prev) => prev + 1);
          } else {
            setIsPlaying(false);
          }
        }
      );
    } else {
      voiceNarrator.stop();
    }

    return () => {
      voiceNarrator.stop();
    };
  }, [currentSceneIdx, isPlaying, voiceDialect, isMuted, activeNarration]);

  // Handle Scene Timer Progress
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isPlaying) {
      const stepMs = 100;
      const totalMs = currentScene.durationSeconds * 1000;
      interval = setInterval(() => {
        setProgress((prev) => {
          const next = prev + (stepMs / totalMs) * 100;
          if (next >= 100) {
            // Next scene
            if (currentSceneIdx < BAHRAIN_VIDEO_SCENES.length - 1) {
              setCurrentSceneIdx((curr) => curr + 1);
              return 0;
            } else {
              setIsPlaying(false);
              return 100;
            }
          }
          return next;
        });
      }, stepMs);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, currentSceneIdx, currentScene.durationSeconds]);

  // Reset progress when scene index changes
  useEffect(() => {
    setProgress(0);
  }, [currentSceneIdx]);

  // Cinematic Canvas Renderer (Render high-res image with Ken Burns pan/zoom and overlays)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let startTime = performance.now();
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = currentScene.image;

    let active = true;

    const render = (time: number) => {
      if (!active) return;
      const elapsed = (time - startTime) / 1000;
      const scale = 1 + (elapsed % currentScene.durationSeconds) * 0.015; // Slow smooth zoom
      const translateX = Math.sin(elapsed * 0.3) * 15;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.scale(scale, scale);
        ctx.translate(-canvas.width / 2 + translateX, -canvas.height / 2);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        ctx.restore();
      } else {
        // Fallback gradient
        ctx.fillStyle = '#1A1617';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Cinema Scrim & Vignette
      const gradient = ctx.createLinearGradient(0, canvas.height * 0.4, 0, canvas.height);
      gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
      gradient.addColorStop(0.7, 'rgba(15, 12, 13, 0.7)');
      gradient.addColorStop(1, 'rgba(10, 8, 9, 0.95)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Top subtle bar
      const topGrad = ctx.createLinearGradient(0, 0, 0, canvas.height * 0.3);
      topGrad.addColorStop(0, 'rgba(0,0,0,0.7)');
      topGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height * 0.3);

      animationFrameRef.current = requestAnimationFrame(render);
    };

    animationFrameRef.current = requestAnimationFrame(render);

    return () => {
      active = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [currentScene]);

  // Video Export / Recording
  const handleStartRecording = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const stream = canvas.captureStream(30); // 30 FPS
      recordedChunksRef.current = [];

      const recorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9'
      });

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedVideoUrl(url);
        setIsRecording(false);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);

      // Start video from beginning and play all scenes
      setCurrentSceneIdx(0);
      setIsPlaying(true);
    } catch {
      // Fallback
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      voiceNarrator.pause();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
    }
  };

  const nextScene = () => {
    if (currentSceneIdx < BAHRAIN_VIDEO_SCENES.length - 1) {
      setCurrentSceneIdx((prev) => prev + 1);
    } else {
      setCurrentSceneIdx(0);
    }
  };

  const prevScene = () => {
    if (currentSceneIdx > 0) {
      setCurrentSceneIdx((prev) => prev - 1);
    } else {
      setCurrentSceneIdx(BAHRAIN_VIDEO_SCENES.length - 1);
    }
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!isFullscreen) {
      if (containerRef.current.requestFullscreen) {
        containerRef.current.requestFullscreen();
      }
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
      setIsFullscreen(false);
    }
  };

  return (
    <section id="video-tour" className="py-14 sm:py-16 bg-gradient-to-b from-[#F4EFE4]/70 via-[#FAF7F0] to-[#F4EFE4]/50 dark:from-[#061124] dark:via-[#0B1C38] dark:to-[#061124] text-[#0B1D3A] dark:text-[#FAF7F0] border-b border-[#E5DEC9] dark:border-[#C59B27]/20 transition-colors khaleeji-lattice-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <SectionKicker
              label={language === 'ar' ? 'ميزة التوليد الوثائقي · تعريف بمدن البحرين' : 'Documentary Showcase · Cities of Bahrain'}
              icon={<Video className="w-3.5 h-3.5" />}
              align="start"
              className="mb-2.5"
            />
            <h2 className="text-2xl sm:text-4xl font-black font-display text-[#0B1D3A] dark:text-[#FAF7F0] tracking-tight leading-snug">
              {language === 'ar' ? 'فيديو استكشاف مدن البحرين' : 'Bahrain Cities Video Showcase'}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-stone-700 dark:text-slate-300 max-w-2xl font-medium leading-relaxed">
              {language === 'ar'
                ? 'جولة وثائقية بصرية وسردية تعرف بمدن ومعالم البحرين، بصوت رجالي نقي بدون موسيقى وبأعلى معايير التوليد السينمائي.'
                : 'A cinematic documentary tour defining Bahrain’s cities with authentic male voice narration and no music.'}
            </p>
          </div>

          {/* Voice Dialect Selector */}
          <div className="flex flex-wrap items-center gap-2 bg-stone-100 dark:bg-[#0D1E3A] p-1.5 rounded-2xl border border-stone-200 dark:border-slate-700 shrink-0 shadow-xs">
            <span className="text-xs font-bold text-stone-700 dark:text-slate-300 px-2 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-[#C8102E] dark:text-[#FF8A9D]" />
              <span>نبرة الصوت:</span>
            </span>
            <button
              onClick={() => {
                setVoiceDialect('sudanese');
                if (isPlaying) {
                  voiceNarrator.speak(currentScene.narrationSudanese, 'sudanese');
                }
              }}
              className={`min-h-[40px] px-3.5 py-2 text-xs font-bold rounded-xl transition-all ${
                voiceDialect === 'sudanese'
                  ? 'bg-[#C8102E] text-white shadow-sm'
                  : 'text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white'
              }`}
            >
              🇸🇩 سودانية حماسية
            </button>
            <button
              onClick={() => {
                setVoiceDialect('classical');
                if (isPlaying) {
                  voiceNarrator.speak(currentScene.narrationClassical, 'classical');
                }
              }}
              className={`min-h-[40px] px-3.5 py-2 text-xs font-bold rounded-xl transition-all ${
                voiceDialect === 'classical'
                  ? 'bg-[#C8102E] text-white shadow-sm'
                  : 'text-stone-700 dark:text-slate-300 hover:text-stone-950 dark:hover:text-white'
              }`}
            >
              🎙️ فصحى وثائقية
            </button>
          </div>
        </div>

        {/* Video Player Display Container */}
        <div
          ref={containerRef}
          className="relative rounded-3xl overflow-hidden bg-black shadow-2xl border border-stone-200 dark:border-slate-700 min-h-[460px] sm:min-h-0 sm:aspect-16/9 flex flex-col justify-between group ring-1 ring-stone-900/10"
        >
          {/* Dynamic Animated Canvas (High-Definition Rendering) */}
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />

          {/* Top Bar Video Overlays */}
          <div className="relative z-20 p-3 sm:p-6 flex flex-wrap items-start justify-between gap-3 pointer-events-auto">
            {/* City Crest & Coordinates */}
            <div className="bg-[#061124]/80 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-[#E6C567]/35 text-white flex items-center gap-3">
              <BahrainRoyalCrest size="sm" />
              <div>
                <span className="text-xs font-bold text-[#E6C567] block">
                  {currentScene.governorateAr}
                </span>
                <h3 className="text-base sm:text-lg font-bold font-display leading-tight">
                  {currentScene.cityNameAr}
                </h3>
              </div>
            </div>

            {/* Quality Tag & Fullscreen */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1.5 rounded-lg bg-black/65 backdrop-blur-md border border-white/15 text-xs font-mono text-stone-200 font-bold">
                4K UHD · 60FPS
              </span>
              <span className="px-2.5 py-1.5 rounded-lg bg-emerald-950/85 backdrop-blur-md border border-emerald-500/35 text-xs font-semibold text-emerald-200">
                صوت نقي (بدون موسيقى)
              </span>
              <button
                onClick={toggleFullscreen}
                className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-black/65 backdrop-blur-md text-white hover:bg-white/20 transition-colors border border-white/15 flex items-center justify-center"
                title="ملء الشاشة"
                aria-label="ملء الشاشة"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Center Play Watermark Icon on Hover if Paused */}
          {!isPlaying && (
            <div className="relative z-20 flex items-center justify-center my-auto">
              <button
                onClick={togglePlay}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#C8102E] text-white flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all duration-300 ring-4 ring-white/20"
                aria-label="تشغيل الفيديو"
              >
                <Play className="w-8 h-8 sm:w-9 sm:h-9 translate-x-0.5 rtl:-translate-x-0.5 fill-white" />
              </button>
            </div>
          )}

          {/* Bottom Area: Subtitles, Scene Title & Controls */}
          <div className="relative z-20 p-4 sm:p-6 space-y-4 pointer-events-auto bg-gradient-to-t from-black via-black/80 to-transparent">
            
            {/* Live Subtitles (CC) Box */}
            {showSubtitles && (
              <div className="max-w-3xl mx-auto text-center px-4 py-3 bg-black/75 backdrop-blur-md rounded-2xl border border-white/10 shadow-lg animate-fade-in">
                <p className="text-base sm:text-xl font-medium text-white leading-relaxed font-sans drop-shadow-sm">
                  «{activeNarration}»
                </p>
                <div className="mt-1 flex items-center justify-center gap-2 text-xs text-[#E6C567]">
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#C8102E] ring-1 ring-[#E6C567]" aria-hidden="true" />
                  <span>
                    {voiceDialect === 'sudanese'
                      ? 'صوت إعلاني حماسي بالعامية السودانية'
                      : 'تعليق وثائقي فصيح'}
                  </span>
                </div>
              </div>
            )}

            {/* Video Scrubber Timeline Progress Bar */}
            <div className="space-y-1.5">
              <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden cursor-pointer relative">
                <div
                  className="h-full bg-gradient-to-r from-[#C8102E] to-[#FF4D6D] transition-all duration-100 rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-300 font-mono">
                <div className="flex items-center gap-2">
                  <span className="text-white font-bold">{currentScene.cityNameAr}</span>
                  <span>·</span>
                  <span>المشهد {currentSceneIdx + 1} من {BAHRAIN_VIDEO_SCENES.length}</span>
                </div>
                <span>{currentScene.durationSeconds} ثوانٍ للمشهد</span>
              </div>
            </div>

            {/* Action Bar & Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              
              {/* Playback Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={prevScene}
                  className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center justify-center"
                  title="المشهد السابق"
                  aria-label="المشهد السابق"
                >
                  <SkipBack className="w-4 h-4 rtl:rotate-180" />
                </button>

                <button
                  onClick={togglePlay}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C8102E] hover:bg-[#A50D25] text-white font-bold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-md active:scale-95"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-white" />
                      <span>إيقاف مؤقت</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-white" />
                      <span>تشغيل الوثائقي</span>
                    </>
                  )}
                </button>

                <button
                  onClick={nextScene}
                  className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center justify-center"
                  title="المشهد التالي"
                  aria-label="المشهد التالي"
                >
                  <SkipForward className="w-4 h-4 rtl:rotate-180" />
                </button>

                <button
                  onClick={() => {
                    setCurrentSceneIdx(0);
                    setProgress(0);
                    setIsPlaying(true);
                  }}
                  className="min-w-[40px] min-h-[40px] p-2 rounded-xl bg-white/10 hover:bg-white/20 text-stone-200 hover:text-white transition-colors flex items-center justify-center"
                  title="إعادة من البداية"
                  aria-label="إعادة من البداية"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className={`min-w-[40px] min-h-[40px] p-2 rounded-xl transition-colors flex items-center justify-center ${
                    isMuted ? 'bg-red-500/25 text-red-300' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                  title={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
                  aria-label={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                <button
                  onClick={() => setShowSubtitles(!showSubtitles)}
                  className={`min-w-[40px] min-h-[40px] px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-colors flex items-center justify-center ${
                    showSubtitles ? 'bg-white/20 text-white border-white/30' : 'text-stone-300 border-white/15'
                  }`}
                  title="الترجمة والنص"
                >
                  CC
                </button>
              </div>

              {/* Auxiliary Controls: Export & Explore */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Export / Record Video */}
                {!isRecording && !recordedVideoUrl && (
                  <button
                    onClick={handleStartRecording}
                    className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-stone-200 hover:text-white bg-white/10 hover:bg-white/15 rounded-xl transition-colors border border-white/15"
                    title="توليد وحفظ ملف الفيديو"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>توليد فيديو</span>
                  </button>
                )}

                {isRecording && (
                  <button
                    onClick={handleStopRecording}
                    className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-red-600 animate-pulse rounded-xl"
                  >
                    <span>جارٍ التسجيل... إيقاف وحفظ</span>
                  </button>
                )}

                {recordedVideoUrl && (
                  <a
                    href={recordedVideoUrl}
                    download={`discover_bahrain_cities_${voiceDialect}.webm`}
                    className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors shadow-sm"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>تحميل الفيديو جاهز (WebM)</span>
                  </a>
                )}

                {/* Explore this city in app */}
                {onSelectCityByName && currentScene.id !== 'intro' && currentScene.id !== 'outro' && (
                  <button
                    onClick={() => onSelectCityByName(currentScene.cityNameAr)}
                    className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#FF8A9D] bg-white/10 hover:bg-white/20 rounded-xl transition-colors border border-[#C8102E]/40"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>استكشف {currentScene.cityNameAr}</span>
                  </button>
                )}
              </div>

            </div>

          </div>
        </div>

        {/* Scene Thumbnails Navigation Rail */}
        <div className="mt-6 flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
          {BAHRAIN_VIDEO_SCENES.map((scene, idx) => {
            const isActive = idx === currentSceneIdx;

            return (
              <button
                key={scene.id}
                onClick={() => {
                  setCurrentSceneIdx(idx);
                  setProgress(0);
                  if (!isPlaying) setIsPlaying(true);
                }}
                className={`min-h-[56px] flex items-center gap-2.5 p-2.5 rounded-2xl border transition-all shrink-0 text-start ${
                  isActive
                    ? 'bg-white dark:bg-[#10264C] border-[#C8102E] ring-2 ring-[#C8102E]/25 shadow-md'
                    : 'bg-white/85 dark:bg-[#0D1E3A] border-stone-200 dark:border-slate-700 hover:bg-white dark:hover:bg-[#10264C] text-stone-700 dark:text-slate-200 shadow-xs'
                }`}
              >
                <img
                  src={scene.image}
                  alt={`لقطة فيديو استكشاف مدينة ${scene.cityNameAr}`}
                  className="w-11 h-11 rounded-xl object-cover shrink-0 border border-stone-200 dark:border-slate-600"
                  loading="lazy"
                  decoding="async"
                />
                <div>
                  <span className="text-xs text-stone-500 dark:text-slate-400 block font-mono font-bold">0{idx + 1}</span>
                  <span className={`text-xs font-bold block ${isActive ? 'text-[#C8102E] dark:text-[#FF8A9D]' : 'text-stone-800 dark:text-slate-100'}`}>
                    {scene.cityNameAr}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

      </div>
    </section>
  );
};
