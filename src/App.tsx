import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildQuizRound,
  getWordsByMode,
  POINTS_PER_CORRECT,
  type PlayStyle,
  type QuizMode,
  type QuizQuestion,
} from './data/quizData';
import {
  playBonusCorrectSound,
  playCompleteSound,
  playCorrectSound,
  playHeartRecoverSound,
  playHintSound,
  playNextSound,
  playResetSound,
  playRestartSound,
  playShieldSound,
  playTickSound,
  playToggleSoundOn,
  playWrongSound,
} from './utils/sound';
import { isSpeechSupported, speakEnglishWord } from './utils/speech';
import {
  loadHighScore,
  resetStoredHighScore,
  saveHighScore,
} from './utils/storage';

type GameScreen = 'cover' | 'playing' | 'result';
type CoverTab = 'guide' | 'words';
type ResultTab = 'wrong' | 'all';
type StageResult = 'pending' | 'correct' | 'wrong';
type SpecialStageType = 'normal' | 'meteor' | 'boss';

interface AnswerRecord {
  readonly question: QuizQuestion;
  readonly chosenIndex: number | null;
  readonly isCorrect: boolean;
  readonly earnedPoints: number;
}

const INITIAL_ELIMINATE_HINTS = 2;
const INITIAL_CONTEXT_HINTS = 2;
const INITIAL_SURVIVAL_HEARTS = 3;
const SPEED_SECONDS_PER_QUESTION = 10;

const MODE_LABELS: Record<QuizMode, string> = {
  all: '종합 단어',
  elementary: '초등 단어',
  middle: '중등 단어',
};

const MODE_DESCRIPTIONS: Record<QuizMode, string> = {
  all: '초등·중등 36개 단어장에서 무작위로 출제됩니다.',
  elementary: '기초를 다지는 초등 필수 18개 단어로 구성됩니다.',
  middle: '한 단계 도약하는 중등 핵심 18개 단어로 구성됩니다.',
};

function getComboBonus(nextStreak: number): number {
  if (nextStreak >= 4) {
    return 10;
  }
  if (nextStreak >= 2) {
    return 5;
  }
  return 0;
}

function getRankLabel(accuracy: number): string {
  if (accuracy === 100) return '완벽 마스터';
  if (accuracy >= 85) return '별빛 우등생';
  if (accuracy >= 65) return '성실한 도전자';
  return '꾸준한 연습생';
}

function pickMeteorStageIndex(total: number): number {
  if (total < 6) {
    return -1;
  }
  const min = 2;
  const max = total - 2;
  return min + Math.floor(Math.random() * (max - min));
}

function maskTargetWord(sentence: string, word: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`\\b${escaped}\\b`, 'gi');
  return sentence.replace(pattern, '_____');
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4.5 10.5l3.5 3.5 7.5-8" />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
    </svg>
  );
}

function SoundIcon({ enabled }: { readonly enabled: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8v4h3.5L11 15.5v-11L6.5 8H3z" />
      {enabled ? (
        <path d="M14 7.2a4.2 4.2 0 010 5.6M16.2 5a7.2 7.2 0 010 10" />
      ) : (
        <path d="M14 7.5l4 5M18 7.5l-4 5" />
      )}
    </svg>
  );
}

function SpeakIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8v4h3.5L11 15.5v-11L6.5 8H3z" />
      <path d="M14 7.2a4.2 4.2 0 010 5.6" />
    </svg>
  );
}

function ShieldIcon({ active }: { readonly active: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      viewBox="0 0 20 20"
      fill={active ? 'currentColor' : 'none'}
      fillOpacity={active ? 0.25 : 0}
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 2.5l6 2.5v4.8c0 3.7-2.6 6.8-6 7.7-3.4-.9-6-4-6-7.7V5l6-2.5z" />
    </svg>
  );
}

function HeartIcon({ filled }: { readonly filled: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={`h-4 w-4 shrink-0 ${
        filled ? 'text-rose-400' : 'text-slate-600'
      }`}
      viewBox="0 0 20 20"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <path d="M10 17.2l-1.2-1.1C4.6 12.3 2 9.9 2 6.9 2 4.6 3.8 2.8 6.1 2.8c1.4 0 2.8.7 3.9 1.9 1.1-1.2 2.5-1.9 3.9-1.9 2.3 0 4.1 1.8 4.1 4.1 0 3-2.6 5.4-6.8 9.2L10 17.2z" />
    </svg>
  );
}

function StarNodeIcon({ filled }: { readonly filled: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="h-3.5 w-3.5"
      viewBox="0 0 20 20"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <path d="M10 2.5l2.3 4.7 5.2.8-3.8 3.6.9 5.2L10 14.3l-4.6 2.5.9-5.2L2.5 8l5.2-.8L10 2.5z" />
    </svg>
  );
}

function CoverConstellationEmblem() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 220 72"
      className="h-14 w-44 text-sky-300 sm:h-16 sm:w-48"
      fill="none"
    >
      <path
        d="M22 48L66 24L110 42L156 18L198 36"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <circle cx="22" cy="48" r="4" fill="#38BDF8" />
      <circle cx="66" cy="24" r="5" fill="#7DD3FC" />
      <circle cx="110" cy="42" r="4.5" fill="#FCD34D" />
      <circle cx="156" cy="18" r="5.5" fill="#34D399" />
      <circle cx="198" cy="36" r="4" fill="#38BDF8" />
      <circle
        cx="156"
        cy="18"
        r="10"
        stroke="#34D399"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function NightSkyBackdrop() {
  const stars = [
    { left: '8%', top: '12%', delay: '0s', size: 'h-1 w-1' },
    { left: '19%', top: '28%', delay: '0.8s', size: 'h-1.5 w-1.5' },
    { left: '34%', top: '9%', delay: '1.5s', size: 'h-1 w-1' },
    { left: '66%', top: '14%', delay: '0.4s', size: 'h-1.5 w-1.5' },
    { left: '83%', top: '22%', delay: '1.2s', size: 'h-1 w-1' },
    { left: '91%', top: '42%', delay: '2.1s', size: 'h-1.5 w-1.5' },
    { left: '12%', top: '68%', delay: '1.8s', size: 'h-1 w-1' },
    { left: '76%', top: '76%', delay: '0.9s', size: 'h-1 w-1' },
    { left: '48%', top: '86%', delay: '2.4s', size: 'h-1.5 w-1.5' },
  ];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {stars.map((star, idx) => (
        <span
          key={idx}
          className={`animate-twinkle absolute rounded-full bg-sky-200 ${star.size}`}
          style={{
            left: star.left,
            top: star.top,
            animationDelay: star.delay,
          }}
        />
      ))}
    </div>
  );
}

function StageEncounterBar({
  streak,
  hasShield,
  specialStage,
  isAnswered,
  isCorrect,
  shieldSavedLastMiss,
}: {
  readonly streak: number;
  readonly hasShield: boolean;
  readonly specialStage: SpecialStageType;
  readonly isAnswered: boolean;
  readonly isCorrect: boolean;
  readonly shieldSavedLastMiss: boolean;
}) {
  const feverSteps = Math.min(streak, 4);
  const targetColor =
    isAnswered && isCorrect
      ? '#34D399'
      : isAnswered && !isCorrect
        ? '#FB7185'
        : specialStage === 'boss'
          ? '#FBBF24'
          : specialStage === 'meteor'
            ? '#38BDF8'
            : '#94A3B8';

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-900/70 px-3.5 py-2.5">
      <div className="flex items-center gap-2.5">
        <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-800">
          <svg
            aria-hidden="true"
            viewBox="0 0 32 32"
            className="h-7 w-7"
            fill="none"
          >
            {hasShield && (
              <circle
                cx="16"
                cy="16"
                r="14"
                stroke="#34D399"
                strokeWidth="1.8"
                strokeDasharray="3 2"
              />
            )}
            <circle cx="16" cy="13" r="6.5" fill="#E2E8F0" />
            <rect x="12" y="10.5" width="8" height="5" rx="2.5" fill="#0F172A" />
            <circle cx="14.5" cy="13" r="0.9" fill="#38BDF8" />
            <circle cx="17.5" cy="13" r="0.9" fill="#38BDF8" />
            <path d="M10 25c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" fill="#38BDF8" />
          </svg>
        </div>
        <div>
          <p className="text-xs font-bold text-white">
            {shieldSavedLastMiss
              ? '실드 방어 성공'
              : hasShield
                ? '탐험가 (실드 보호)'
                : '별빛 탐험가'}
          </p>
          <p className="text-[11px] font-medium text-slate-400 tabular-nums">
            {streak >= 4
              ? '피버 x2.0 활성화'
              : streak >= 2
                ? '콤보 보너스 활성'
                : '도전 진행 중'}
          </p>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center gap-1.5 px-1 sm:max-w-[190px]">
        {[1, 2, 3, 4].map((step) => {
          const lit = feverSteps >= step;
          const barColor = !lit
            ? 'bg-slate-700/80'
            : step === 4
              ? 'bg-sky-400'
              : step === 3
                ? 'bg-emerald-400'
                : 'bg-amber-400';
          return (
            <div
              key={step}
              className={`h-2 flex-1 rounded-full transition-colors duration-150 ${barColor}`}
            />
          );
        })}
      </div>

      <div className="flex items-center gap-2.5">
        <div className="text-right">
          <p
            className="text-xs font-bold"
            style={{ color: targetColor }}
          >
            {isAnswered && isCorrect
              ? '스테이지 클리어'
              : isAnswered && !isCorrect
                ? '도전 실패'
                : specialStage === 'boss'
                  ? '보스 수호별 (2배)'
                  : specialStage === 'meteor'
                    ? '별똥별 찬스 (2배)'
                    : '목표 별'}
          </p>
          <p className="text-[11px] text-slate-400">
            {isAnswered && isCorrect
              ? '별빛 획득 완료'
              : specialStage === 'boss'
                ? '최종 관문'
                : '정답을 맞춰 돌파'}
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-800">
          <svg
            aria-hidden="true"
            viewBox="0 0 32 32"
            className="h-7 w-7"
            fill="none"
          >
            {specialStage === 'boss' && (
              <path
                d="M10 8l3-3 3 2.5L19 5l3 3"
                stroke="#FBBF24"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            <path
              d="M16 7l2.6 5.3 5.9.9-4.3 4.1 1 5.9L16 20.4l-5.2 2.8 1-5.9-4.3-4.1 5.9-.9L16 7z"
              fill={targetColor}
              fillOpacity={isAnswered && !isCorrect ? 0.25 : 0.9}
              stroke={targetColor}
              strokeWidth="1.4"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}

function ResultMedalSvg({ accuracy }: { readonly accuracy: number }) {
  const medalColor =
    accuracy >= 85 ? '#FBBF24' : accuracy >= 60 ? '#38BDF8' : '#34D399';
  const medalTitle =
    accuracy >= 85 ? '골드' : accuracy >= 60 ? '실버' : '도전';

  return (
    <div className="flex items-center gap-2.5">
      <svg
        aria-hidden="true"
        viewBox="0 0 44 44"
        className="h-11 w-11 shrink-0"
        fill="none"
      >
        <path d="M15 4h14l-3 11h-8L15 4z" fill="#0284C7" />
        <circle
          cx="22"
          cy="26"
          r="13"
          fill="#0F172A"
          stroke={medalColor}
          strokeWidth="2.5"
        />
        <path
          d="M22 18l2.3 4.7 5.2.8-3.8 3.6.9 5.2L22 29.8l-4.6 2.5.9-5.2-3.8-3.6 5.2-.8L22 18z"
          fill={medalColor}
        />
      </svg>
      <span className="text-xs font-bold text-slate-200">
        {medalTitle} 메달
      </span>
    </div>
  );
}

function ResultConstellationArt({
  results,
}: {
  readonly results: readonly StageResult[];
}) {
  const visibleNodes = results.slice(0, 12);
  const count = Math.max(visibleNodes.length, 2);

  const points = visibleNodes.map((state, idx) => {
    const x = 18 + (idx / (count - 1)) * 284;
    const y = idx % 2 === 0 ? 22 + (idx % 3) * 8 : 48 - (idx % 3) * 7;
    return { x, y, state };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 68"
      className="h-14 w-full max-w-xs"
      fill="none"
    >
      <polyline
        points={polylinePoints}
        stroke="#38BDF8"
        strokeOpacity="0.35"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      {points.map((pt, idx) => {
        const fill =
          pt.state === 'correct'
            ? '#34D399'
            : pt.state === 'wrong'
              ? '#FB7185'
              : '#475569';
        const r = pt.state === 'correct' ? 4.5 : 3.2;
        return (
          <g key={idx}>
            <circle cx={pt.x} cy={pt.y} r={r} fill={fill} />
            {pt.state === 'correct' && (
              <circle
                cx={pt.x}
                cy={pt.y}
                r={8}
                stroke="#34D399"
                strokeOpacity="0.25"
                strokeWidth="1.2"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

export default function App() {
  const [gameScreen, setGameScreen] = useState<GameScreen>('cover');
  const [coverTab, setCoverTab] = useState<CoverTab>('guide');
  const [resultTab, setResultTab] = useState<ResultTab>('wrong');
  const [quizMode, setQuizMode] = useState<QuizMode>('all');
  const [playStyle, setPlayStyle] = useState<PlayStyle>('normal');
  const [questions, setQuestions] = useState<QuizQuestion[]>(() =>
    buildQuizRound('all', 'normal')
  );
  const [meteorStageIndex, setMeteorStageIndex] = useState<number>(() =>
    pickMeteorStageIndex(12)
  );
  const [isReviewMode, setIsReviewMode] = useState<boolean>(false);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isTimedOut, setIsTimedOut] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(SPEED_SECONDS_PER_QUESTION);
  const [hearts, setHearts] = useState<number>(INITIAL_SURVIVAL_HEARTS);
  const [heartRecoveredNow, setHeartRecoveredNow] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [hasShield, setHasShield] = useState<boolean>(false);
  const [shieldSavedLastMiss, setShieldSavedLastMiss] = useState<boolean>(false);
  const [shieldEarnedNow, setShieldEarnedNow] = useState<boolean>(false);
  const [lastEarnedPoints, setLastEarnedPoints] = useState<number>(0);
  const [lastSpeedBonus, setLastSpeedBonus] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => loadHighScore());
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);
  const [stageResults, setStageResults] = useState<StageResult[]>(() =>
    Array<StageResult>(questions.length).fill('pending')
  );
  const [answerHistory, setAnswerHistory] = useState<AnswerRecord[]>([]);
  const [eliminateHintsLeft, setEliminateHintsLeft] = useState<number>(
    INITIAL_ELIMINATE_HINTS
  );
  const [contextHintsLeft, setContextHintsLeft] = useState<number>(
    INITIAL_CONTEXT_HINTS
  );
  const [contextHintShown, setContextHintShown] = useState<boolean>(false);
  const [eliminatedOption, setEliminatedOption] = useState<number | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);
  const [speechAvailable] = useState<boolean>(() => isSpeechSupported());
  const [coverImageError, setCoverImageError] = useState<boolean>(false);

  const coverHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const wordHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const confirmCancelRef = useRef<HTMLButtonElement | null>(null);

  const totalQuestions = questions.length;
  const currentQuestion = questions[currentIndex];
  const isAnswered = selectedOption !== null || isTimedOut;
  const isCorrect =
    selectedOption !== null && selectedOption === currentQuestion.correctIndex;
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const isCompleted = gameScreen === 'result';
  const isSpeedActive =
    gameScreen === 'playing' && playStyle === 'speed' && !isReviewMode;
  const isSurvivalActive =
    gameScreen === 'playing' && playStyle === 'survival' && !isReviewMode;
  const isSurvivalOut = isSurvivalActive && hearts <= 0;

  const specialStage: SpecialStageType = isReviewMode
    ? 'normal'
    : playStyle === 'survival'
      ? (currentIndex + 1) % 6 === 0
        ? 'meteor'
        : 'normal'
      : isLastQuestion
        ? 'boss'
        : currentIndex === meteorStageIndex
          ? 'meteor'
          : 'normal';

  const stageMultiplier = specialStage === 'normal' ? 1 : 2;
  const wrongAnswers = answerHistory.filter((record) => !record.isCorrect);

  const progressPercent = isCompleted
    ? 100
    : Math.round(((currentIndex + (isAnswered ? 1 : 0)) / totalQuestions) * 100);

  const answeredTotal = isReviewMode
    ? totalQuestions
    : isSurvivalActive || (playStyle === 'survival' && isCompleted)
      ? Math.max(answerHistory.length, 1)
      : totalQuestions;

  const accuracy =
    answeredTotal > 0 ? Math.round((correctCount / answeredTotal) * 100) : 0;

  useEffect(() => {
    try {
      const origin = window.location.origin;
      const pageUrl = `${origin}${window.location.pathname}`;
      const ogImageUrl = `${origin}/assets/aistudio/Gemini_Generated_Image_j1bym2j1bym2j1by_824c6a21.png`;

      let canonical = document.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', pageUrl);

      let ogUrl = document.querySelector('meta[property="og:url"]');
      if (!ogUrl) {
        ogUrl = document.createElement('meta');
        ogUrl.setAttribute('property', 'og:url');
        document.head.appendChild(ogUrl);
      }
      ogUrl.setAttribute('content', pageUrl);

      const ogImage = document.querySelector('meta[property="og:image"]');
      if (ogImage) {
        ogImage.setAttribute('content', ogImageUrl);
      }

      const twitterImage = document.querySelector('meta[name="twitter:image"]');
      if (twitterImage) {
        twitterImage.setAttribute('content', ogImageUrl);
      }
    } catch {
      // Ignore DOM metadata errors in restricted environments
    }
  }, []);

  useEffect(() => {
    if (showResetConfirm) {
      confirmCancelRef.current?.focus();
    }
  }, [showResetConfirm]);

  const handleMissOutcome = useCallback(
    (chosenIndex: number | null, timedOut: boolean) => {
      if (timedOut) {
        setIsTimedOut(true);
      }
      setLastEarnedPoints(0);
      setLastSpeedBonus(0);
      setShieldEarnedNow(false);
      setHeartRecoveredNow(false);

      if (hasShield) {
        setHasShield(false);
        setShieldSavedLastMiss(true);
        if (soundEnabled) {
          playShieldSound();
        }
      } else {
        setStreak(0);
        setShieldSavedLastMiss(false);
        if (isSurvivalActive) {
          setHearts((prev) => Math.max(0, prev - 1));
        }
        if (soundEnabled) {
          playWrongSound();
        }
      }

      setStageResults((prev) =>
        prev.map((item, idx) => (idx === currentIndex ? 'wrong' : item))
      );
      setAnswerHistory((prev) => [
        ...prev,
        {
          question: currentQuestion,
          chosenIndex,
          isCorrect: false,
          earnedPoints: 0,
        },
      ]);
    },
    [currentIndex, currentQuestion, hasShield, isSurvivalActive, soundEnabled]
  );

  useEffect(() => {
    if (!isSpeedActive || isAnswered || showResetConfirm) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          return 0;
        }
        const next = prev - 1;
        if (next <= 3 && soundEnabled) {
          playTickSound();
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isAnswered, isSpeedActive, showResetConfirm, soundEnabled]);

  useEffect(() => {
    if (isSpeedActive && timeLeft === 0 && !isAnswered) {
      handleMissOutcome(null, true);
    }
  }, [handleMissOutcome, isAnswered, isSpeedActive, timeLeft]);

  const startFreshRound = useCallback(
    (
      nextMode: QuizMode,
      nextStyle: PlayStyle,
      customPool?: QuizQuestion[],
      reviewOnly = false,
      playToneOnStart = true
    ) => {
      const nextQuestions = customPool ?? buildQuizRound(nextMode, nextStyle);
      if (playToneOnStart && soundEnabled) {
        playRestartSound();
      }
      setQuestions(nextQuestions);
      setMeteorStageIndex(
        reviewOnly || nextStyle === 'survival'
          ? -1
          : pickMeteorStageIndex(nextQuestions.length)
      );
      setIsReviewMode(reviewOnly);
      setResultTab('wrong');
      setCurrentIndex(0);
      setSelectedOption(null);
      setIsTimedOut(false);
      setTimeLeft(SPEED_SECONDS_PER_QUESTION);
      setHearts(INITIAL_SURVIVAL_HEARTS);
      setHeartRecoveredNow(false);
      setScore(0);
      setCorrectCount(0);
      setStreak(0);
      setBestStreak(0);
      setHasShield(false);
      setShieldSavedLastMiss(false);
      setShieldEarnedNow(false);
      setLastEarnedPoints(0);
      setLastSpeedBonus(0);
      setIsNewRecord(false);
      setStageResults(Array<StageResult>(nextQuestions.length).fill('pending'));
      setAnswerHistory([]);
      setEliminateHintsLeft(
        nextStyle === 'survival' ? 3 : INITIAL_ELIMINATE_HINTS
      );
      setContextHintsLeft(nextStyle === 'survival' ? 3 : INITIAL_CONTEXT_HINTS);
      setContextHintShown(false);
      setEliminatedOption(null);
      setGameScreen('playing');
      setShowResetConfirm(false);
      window.requestAnimationFrame(() => {
        wordHeadingRef.current?.focus();
      });
    },
    [soundEnabled]
  );

  const handleStartFromCover = () => {
    startFreshRound(quizMode, playStyle, undefined, false, true);
  };

  const handleGoToCover = () => {
    if (soundEnabled) {
      playNextSound();
    }
    const nextQuestions = buildQuizRound(quizMode, playStyle);
    setQuestions(nextQuestions);
    setMeteorStageIndex(
      playStyle === 'survival' ? -1 : pickMeteorStageIndex(nextQuestions.length)
    );
    setIsReviewMode(false);
    setCoverTab('guide');
    setResultTab('wrong');
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsTimedOut(false);
    setTimeLeft(SPEED_SECONDS_PER_QUESTION);
    setHearts(INITIAL_SURVIVAL_HEARTS);
    setHeartRecoveredNow(false);
    setScore(0);
    setCorrectCount(0);
    setStreak(0);
    setBestStreak(0);
    setHasShield(false);
    setShieldSavedLastMiss(false);
    setShieldEarnedNow(false);
    setLastEarnedPoints(0);
    setLastSpeedBonus(0);
    setIsNewRecord(false);
    setStageResults(Array<StageResult>(nextQuestions.length).fill('pending'));
    setAnswerHistory([]);
    setEliminateHintsLeft(INITIAL_ELIMINATE_HINTS);
    setContextHintsLeft(INITIAL_CONTEXT_HINTS);
    setContextHintShown(false);
    setEliminatedOption(null);
    setShowResetConfirm(false);
    setGameScreen('cover');
    window.requestAnimationFrame(() => {
      coverHeadingRef.current?.focus();
    });
  };

  const handleModeChange = (nextMode: QuizMode) => {
    setQuizMode(nextMode);
    if (gameScreen === 'cover') {
      const nextQuestions = buildQuizRound(nextMode, playStyle);
      setQuestions(nextQuestions);
      setStageResults(Array<StageResult>(nextQuestions.length).fill('pending'));
      if (soundEnabled) {
        playNextSound();
      }
      return;
    }
    startFreshRound(nextMode, playStyle, undefined, false, true);
  };

  const handlePlayStyleChange = (nextStyle: PlayStyle) => {
    setPlayStyle(nextStyle);
    if (gameScreen === 'cover') {
      const nextQuestions = buildQuizRound(quizMode, nextStyle);
      setQuestions(nextQuestions);
      setStageResults(Array<StageResult>(nextQuestions.length).fill('pending'));
      if (soundEnabled) {
        playNextSound();
      }
    }
  };

  const handleSelectOption = useCallback(
    (optionIndex: number) => {
      if (
        gameScreen !== 'playing' ||
        isAnswered ||
        eliminatedOption === optionIndex
      ) {
        return;
      }

      setSelectedOption(optionIndex);

      if (optionIndex === currentQuestion.correctIndex) {
        const nextStreak = streak + 1;
        const comboBonus = getComboBonus(nextStreak);
        const speedBonus = isSpeedActive ? Math.ceil(timeLeft / 2) : 0;
        const baseAndCombo = (POINTS_PER_CORRECT + comboBonus) * stageMultiplier;
        const earned = baseAndCombo + speedBonus;
        const nextScore = score + earned;
        const grantedShield = nextStreak % 3 === 0 && !hasShield;
        const recoveredHeart =
          isSurvivalActive &&
          nextStreak % 5 === 0 &&
          hearts < INITIAL_SURVIVAL_HEARTS;

        setStreak(nextStreak);
        setBestStreak((prev) => Math.max(prev, nextStreak));
        setLastEarnedPoints(earned);
        setLastSpeedBonus(speedBonus);
        setShieldSavedLastMiss(false);
        setShieldEarnedNow(grantedShield);
        setHeartRecoveredNow(recoveredHeart);

        if (grantedShield) {
          setHasShield(true);
        }
        if (recoveredHeart) {
          setHearts((prev) => Math.min(INITIAL_SURVIVAL_HEARTS, prev + 1));
        }

        setScore(nextScore);
        setCorrectCount((prev) => prev + 1);
        setStageResults((prev) =>
          prev.map((item, idx) => (idx === currentIndex ? 'correct' : item))
        );
        setAnswerHistory((prev) => [
          ...prev,
          {
            question: currentQuestion,
            chosenIndex: optionIndex,
            isCorrect: true,
            earnedPoints: earned,
          },
        ]);

        if (!isReviewMode && nextScore > highScore) {
          setHighScore(nextScore);
          setIsNewRecord(true);
          saveHighScore(nextScore);
        }

        if (soundEnabled) {
          if (recoveredHeart) {
            playHeartRecoverSound();
          } else if (stageMultiplier > 1) {
            playBonusCorrectSound();
          } else {
            playCorrectSound(nextStreak);
          }
        }
      } else {
        handleMissOutcome(optionIndex, false);
      }
    },
    [
      currentIndex,
      currentQuestion,
      eliminatedOption,
      gameScreen,
      handleMissOutcome,
      hasShield,
      hearts,
      highScore,
      isAnswered,
      isReviewMode,
      isSpeedActive,
      isSurvivalActive,
      score,
      soundEnabled,
      stageMultiplier,
      streak,
      timeLeft,
    ]
  );

  const handleUseEliminateHint = useCallback(() => {
    if (
      gameScreen !== 'playing' ||
      isAnswered ||
      eliminateHintsLeft <= 0 ||
      eliminatedOption !== null
    ) {
      return;
    }

    const wrongIndices = currentQuestion.options
      .map((_, index) => index)
      .filter((index) => index !== currentQuestion.correctIndex);

    if (wrongIndices.length === 0) {
      return;
    }

    const chosenWrongIndex =
      wrongIndices[(currentIndex + eliminateHintsLeft) % wrongIndices.length];

    setEliminatedOption(chosenWrongIndex);
    setEliminateHintsLeft((prev) => prev - 1);

    if (soundEnabled) {
      playHintSound();
    }
  }, [
    currentIndex,
    currentQuestion.correctIndex,
    currentQuestion.options,
    eliminateHintsLeft,
    eliminatedOption,
    gameScreen,
    isAnswered,
    soundEnabled,
  ]);

  const handleUseContextHint = useCallback(() => {
    if (
      gameScreen !== 'playing' ||
      isAnswered ||
      contextHintsLeft <= 0 ||
      contextHintShown
    ) {
      return;
    }

    setContextHintShown(true);
    setContextHintsLeft((prev) => prev - 1);

    if (soundEnabled) {
      playHintSound();
    }
  }, [contextHintShown, contextHintsLeft, gameScreen, isAnswered, soundEnabled]);

  const handleNext = useCallback(() => {
    if (gameScreen !== 'playing' || !isAnswered) {
      return;
    }

    if (isLastQuestion || isSurvivalOut) {
      setGameScreen('result');
      setSelectedOption(null);
      setIsTimedOut(false);
      setEliminatedOption(null);
      setContextHintShown(false);
      if (soundEnabled) {
        playCompleteSound(wrongAnswers.length === 0, isNewRecord);
      }
      window.requestAnimationFrame(() => {
        resultHeadingRef.current?.focus();
      });
      return;
    }

    if (soundEnabled) {
      playNextSound();
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedOption(null);
    setIsTimedOut(false);
    setTimeLeft(SPEED_SECONDS_PER_QUESTION);
    setEliminatedOption(null);
    setContextHintShown(false);
    setLastEarnedPoints(0);
    setLastSpeedBonus(0);
    setShieldSavedLastMiss(false);
    setShieldEarnedNow(false);
    setHeartRecoveredNow(false);
    window.requestAnimationFrame(() => {
      wordHeadingRef.current?.focus();
    });
  }, [
    gameScreen,
    isAnswered,
    isLastQuestion,
    isNewRecord,
    isSurvivalOut,
    soundEnabled,
    wrongAnswers.length,
  ]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        showResetConfirm ||
        gameScreen !== 'playing'
      ) {
        return;
      }

      const lowerKey = event.key.toLowerCase();
      if (lowerKey === 's' && speechAvailable) {
        event.preventDefault();
        speakEnglishWord(currentQuestion.word);
        return;
      }

      if (!isAnswered) {
        if (lowerKey === 'h') {
          event.preventDefault();
          handleUseEliminateHint();
          return;
        }
        if (lowerKey === 'e') {
          event.preventDefault();
          handleUseContextHint();
          return;
        }
        const keyNum = Number(event.key);
        if (keyNum >= 1 && keyNum <= 4) {
          const targetIndex = keyNum - 1;
          if (eliminatedOption !== targetIndex) {
            event.preventDefault();
            handleSelectOption(targetIndex);
          }
        }
      } else if (
        event.key === 'Enter' &&
        document.activeElement?.tagName !== 'BUTTON'
      ) {
        event.preventDefault();
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    currentQuestion.word,
    eliminatedOption,
    gameScreen,
    handleNext,
    handleSelectOption,
    handleUseContextHint,
    handleUseEliminateHint,
    isAnswered,
    showResetConfirm,
    speechAvailable,
  ]);

  const handleRestart = () => {
    startFreshRound(quizMode, playStyle, undefined, false, true);
  };

  const handleRetryWrongOnly = () => {
    if (wrongAnswers.length === 0) {
      return;
    }
    const missedPool = wrongAnswers.map((item) => item.question);
    startFreshRound(quizMode, 'normal', missedPool, true, true);
  };

  const handleRequestResetHighScore = () => {
    setShowResetConfirm(true);
  };

  const handleConfirmResetHighScore = () => {
    if (soundEnabled) {
      playResetSound();
    }
    setHighScore(0);
    setIsNewRecord(false);
    resetStoredHighScore();
    setShowResetConfirm(false);
  };

  const handleCancelResetHighScore = () => {
    setShowResetConfirm(false);
  };

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        playToggleSoundOn();
      }
      return next;
    });
  };

  const handleSpeakWord = (word: string) => {
    speakEnglishWord(word);
  };

  const streakTierLabel =
    streak >= 4
      ? `피버 콤보 ${streak}회 (+10점)`
      : streak >= 2
        ? `연속 정답 ${streak}회 (+5점)`
        : `연속 정답 ${streak}회`;

  const previewWords = getWordsByMode(quizMode);

  const getModeCountLabel = (mode: QuizMode) => {
    if (playStyle === 'survival') {
      return mode === 'all' ? '36문제' : '18문제';
    }
    return mode === 'all' ? '12문제' : '10문제';
  };

  return (
    <div className="relative min-h-screen w-full bg-slate-900 text-slate-100">
      <NightSkyBackdrop />
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-between gap-4 px-4 py-4 sm:gap-5 sm:px-6 sm:py-6">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                단어 퀴즈 스튜디오
              </h1>
              <p className="mt-0.5 text-sm text-slate-300 sm:text-base">
                알맞은 뜻을 골라 보세요
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {gameScreen !== 'cover' && (
                <div className="text-right">
                  <p className="text-sm font-bold text-sky-300 tabular-nums sm:text-base">
                    {isCompleted
                      ? `${answerHistory.length}문제 완료`
                      : `문제 ${currentIndex + 1} / ${totalQuestions}`}
                  </p>
                  <p
                    className={`text-xs font-medium tabular-nums ${
                      streak >= 4
                        ? 'text-sky-300'
                        : streak >= 2
                          ? 'text-amber-300'
                          : 'text-slate-300'
                    }`}
                  >
                    {streakTierLabel}
                  </p>
                </div>
              )}

              {gameScreen !== 'cover' && (
                <button
                  type="button"
                  onClick={handleGoToCover}
                  className="min-h-[48px] rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors duration-150 hover:bg-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 cursor-pointer whitespace-nowrap shrink-0 sm:text-sm"
                >
                  앞표지
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleSound}
                aria-pressed={soundEnabled}
                aria-label={soundEnabled ? '효과음 끄기' : '효과음 켜기'}
                className="min-h-[48px] inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors duration-150 hover:bg-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 cursor-pointer whitespace-nowrap shrink-0 sm:text-sm"
              >
                <SoundIcon enabled={soundEnabled} />
                <span>{soundEnabled ? '소리 켜짐' : '소리 꺼짐'}</span>
              </button>
            </div>
          </div>

          {gameScreen !== 'cover' && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`inline-flex items-center gap-1.5 ${
                      hasShield ? 'text-emerald-300' : 'text-slate-400'
                    }`}
                  >
                    <ShieldIcon active={hasShield} />
                    <span>
                      {hasShield
                        ? '콤보 실드 1개 보유'
                        : '3연속 정답 시 실드 획득'}
                    </span>
                  </span>

                  {isSurvivalActive && (
                    <span className="inline-flex items-center gap-1 text-rose-300">
                      <span>하트</span>
                      {Array.from(
                        { length: INITIAL_SURVIVAL_HEARTS },
                        (_, idx) => (
                          <HeartIcon key={idx} filled={idx < hearts} />
                        )
                      )}
                      <span className="tabular-nums">
                        ({hearts}/{INITIAL_SURVIVAL_HEARTS})
                      </span>
                    </span>
                  )}
                </div>

                {isSpeedActive && (
                  <span
                    className={`tabular-nums ${
                      timeLeft <= 3 ? 'text-rose-300' : 'text-amber-300'
                    }`}
                  >
                    남은 시간 {timeLeft}초
                  </span>
                )}
              </div>

              {totalQuestions <= 12 && (
                <div
                  aria-hidden="true"
                  className={`grid gap-1.5 ${
                    isReviewMode
                      ? 'grid-cols-6 sm:grid-cols-12'
                      : totalQuestions === 10
                        ? 'grid-cols-5 sm:grid-cols-10'
                        : 'grid-cols-6 sm:grid-cols-12'
                  }`}
                >
                  {stageResults.map((result, idx) => {
                    const isCurrent = !isCompleted && idx === currentIndex;
                    let nodeStyle =
                      'border-slate-700 bg-slate-800/80 text-slate-500';
                    if (result === 'correct') {
                      nodeStyle =
                        'border-emerald-400/70 bg-emerald-950/80 text-emerald-300';
                    } else if (result === 'wrong') {
                      nodeStyle =
                        'border-rose-400/70 bg-rose-950/80 text-rose-300';
                    } else if (isCurrent) {
                      nodeStyle = 'border-sky-400 bg-sky-950/80 text-sky-300';
                    }

                    return (
                      <div
                        key={idx}
                        className={`flex h-7 items-center justify-center rounded-lg border text-xs font-bold tabular-nums transition-colors duration-150 ${nodeStyle}`}
                      >
                        {result === 'correct' ? (
                          <StarNodeIcon filled />
                        ) : result === 'wrong' ? (
                          <span className="text-[11px] font-bold">X</span>
                        ) : (
                          <span>{idx + 1}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div
                aria-label="퀴즈 진행률"
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={progressPercent}
                role="progressbar"
                className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800"
              >
                <div
                  className="h-full origin-left rounded-full bg-sky-400 transition-transform duration-200 ease-out"
                  style={{ transform: `scaleX(${progressPercent / 100})` }}
                />
              </div>
            </div>
          )}
        </header>

        <main className="flex flex-1 flex-col justify-center">
          {gameScreen === 'cover' ? (
            <section
              aria-label="게임 앞표지"
              className="w-full rounded-2xl border border-slate-700/80 bg-slate-800/90 p-5 sm:p-7"
            >
              <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-12">
                <div className="md:col-span-5">
                  <div className="mx-auto aspect-[4/3] w-full max-w-xs overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900 md:max-w-none">
                    {!coverImageError ? (
                      <img
                        src="/assets/aistudio/Gemini_Generated_Image_j1bym2j1bym2j1by_824c6a21.png"
                        alt="밤하늘 별자리를 따라 영어 단어 퀴즈를 탐험하는 두 학생 일러스트"
                        referrerPolicy="no-referrer"
                        onError={() => setCoverImageError(true)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-slate-900 p-4">
                        <CoverConstellationEmblem />
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-center md:col-span-7 md:text-left">
                  <p className="text-xs font-semibold text-sky-300 sm:text-sm">
                    초·중등 영단어 마스터 게임
                  </p>

                  <h2
                    ref={coverHeadingRef}
                    tabIndex={-1}
                    className="mt-1.5 text-3xl font-bold tracking-tight text-white outline-none sm:text-4xl"
                  >
                    별빛 단어 탐험을 시작할까요
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
                    알맞은 한국어 뜻을 골라 별똥별 2배 찬스와 최종 보스
                    스테이지까지 돌파해 보세요.
                  </p>
                </div>
              </div>

              <div
                role="tablist"
                aria-label="앞표지 메뉴"
                className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-slate-700/80 bg-slate-900/60 p-1.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={coverTab === 'guide'}
                  onClick={() => setCoverTab('guide')}
                  className={`min-h-[48px] rounded-lg px-3 py-2 text-sm font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer ${
                    coverTab === 'guide'
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  게임 설정
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={coverTab === 'words'}
                  onClick={() => setCoverTab('words')}
                  className={`min-h-[48px] rounded-lg px-3 py-2 text-sm font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer ${
                    coverTab === 'words'
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  단어 노트 ({previewWords.length}개)
                </button>
              </div>

              {coverTab === 'guide' ? (
                <>
                  <div className="mt-5 space-y-4">
                    <div className="space-y-2">
                      <p className="text-center text-xs font-semibold text-slate-300 sm:text-sm">
                        1. 난이도 선택
                      </p>
                      <div
                        role="group"
                        aria-label="난이도 선택"
                        className="grid grid-cols-1 gap-2 rounded-xl border border-slate-700/80 bg-slate-900/60 p-1.5 sm:grid-cols-3"
                      >
                        {(['all', 'elementary', 'middle'] as const).map(
                          (mode) => {
                            const active = quizMode === mode;
                            return (
                              <button
                                key={mode}
                                type="button"
                                onClick={() => handleModeChange(mode)}
                                aria-pressed={active}
                                className={`min-h-[48px] rounded-lg px-3 py-2 text-sm font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer ${
                                  active
                                    ? 'bg-sky-400 text-slate-950'
                                    : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                                }`}
                              >
                                {MODE_LABELS[mode]} ({getModeCountLabel(mode)})
                              </button>
                            );
                          }
                        )}
                      </div>
                      <p className="text-center text-xs text-slate-400 sm:text-sm">
                        {MODE_DESCRIPTIONS[quizMode]}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <p className="text-center text-xs font-semibold text-slate-300 sm:text-sm">
                        2. 플레이 방식 선택
                      </p>
                      <div
                        role="group"
                        aria-label="플레이 방식 선택"
                        className="grid grid-cols-1 gap-2 rounded-xl border border-slate-700/80 bg-slate-900/60 p-1.5 sm:grid-cols-3"
                      >
                        <button
                          type="button"
                          onClick={() => handlePlayStyleChange('normal')}
                          aria-pressed={playStyle === 'normal'}
                          className={`min-h-[48px] rounded-lg px-3 py-2 text-sm font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer ${
                            playStyle === 'normal'
                              ? 'bg-emerald-400 text-slate-950'
                              : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          일반 탐험
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePlayStyleChange('speed')}
                          aria-pressed={playStyle === 'speed'}
                          className={`min-h-[48px] rounded-lg px-3 py-2 text-sm font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer ${
                            playStyle === 'speed'
                              ? 'bg-amber-400 text-slate-950'
                              : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          스피드 10초
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePlayStyleChange('survival')}
                          aria-pressed={playStyle === 'survival'}
                          className={`min-h-[48px] rounded-lg px-3 py-2 text-sm font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer ${
                            playStyle === 'survival'
                              ? 'bg-rose-400 text-slate-950'
                              : 'text-slate-200 hover:bg-slate-800 hover:text-white'
                          }`}
                        >
                          서바이벌 하트 3개
                        </button>
                      </div>
                      <p className="text-center text-xs text-slate-400 sm:text-sm">
                        {playStyle === 'normal'
                          ? '시간 제한 없이 차분하게 콤보와 2배 보너스를 노리는 모드입니다.'
                          : playStyle === 'speed'
                            ? '문제당 10초 안에 빠르게 맞혀 추가 스피드 점수를 얻는 모드입니다.'
                            : '하트 3개로 전체 단어에 끝까지 도전하며 5연속마다 하트를 회복합니다.'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 border-y border-slate-700/80 py-4 text-center sm:grid-cols-3 sm:text-left">
                    <div>
                      <p className="text-sm font-bold text-amber-300">
                        2배 보너스 · 보스
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                        별똥별 찬스와 최종 보스 문제에서는 점수가 2배가 됩니다.
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-emerald-300">
                        아이템 2종 · 실드
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                        오답 지우기와 예문 빈칸 힌트, 3연속 실드로 위기를 넘기세요.
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-sky-300">
                        발음과 예문 복습
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                        영어 발음 듣기와 문맥 예문으로 단어를 오래 기억합니다.
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="mt-5 space-y-3">
                  <p className="text-xs text-slate-300 sm:text-sm">
                    선택한 난이도({MODE_LABELS[quizMode]})에 포함된 단어를 미리
                    살펴보세요.
                  </p>
                  <ul className="max-h-72 divide-y divide-slate-700/70 overflow-y-auto pr-1">
                    {previewWords.map((item) => (
                      <li key={item.id} className="py-3 first:pt-1 last:pb-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-lg font-bold text-white">
                              {item.word}
                            </span>
                            <span className="text-xs text-slate-400">
                              {item.level === 'elementary' ? '초등' : '중등'} ·{' '}
                              {item.partOfSpeech}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-emerald-300">
                              {item.meaning}
                            </span>
                            {speechAvailable && (
                              <button
                                type="button"
                                onClick={() => handleSpeakWord(item.word)}
                                aria-label={`${item.word} 발음 듣기`}
                                className="min-h-[48px] inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
                              >
                                <SpeakIcon />
                                <span>듣기</span>
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                          {item.exampleEn} — {item.exampleKo}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-6 flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={handleStartFromCover}
                  className="min-h-[56px] w-full rounded-xl bg-sky-400 px-8 py-3.5 text-lg font-bold text-slate-950 shadow-[0_4px_0_0_rgba(2,132,199,0.9)] transition-all duration-150 hover:bg-sky-300 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 cursor-pointer sm:w-auto sm:min-w-[240px]"
                >
                  게임 시작
                </button>
                <p className="text-xs text-slate-400">
                  단축키: 1~4 선택 · S 발음 · H 오답 지우기 · E 예문 힌트
                </p>
              </div>
            </section>
          ) : gameScreen === 'playing' ? (
            <section
              aria-label="영어 단어 문제 스테이지"
              className={`w-full rounded-2xl border p-5 sm:p-7 ${
                isAnswered && !isCorrect && !shieldSavedLastMiss
                  ? 'animate-card-shake '
                  : ''
              }${
                specialStage === 'boss'
                  ? 'border-amber-400/60 bg-slate-800/95'
                  : specialStage === 'meteor'
                    ? 'border-sky-400/60 bg-slate-800/95'
                    : 'border-slate-700/80 bg-slate-800/90'
              }`}
            >
              <StageEncounterBar
                streak={streak}
                hasShield={hasShield}
                specialStage={specialStage}
                isAnswered={isAnswered}
                isCorrect={isCorrect}
                shieldSavedLastMiss={shieldSavedLastMiss}
              />

              {isSpeedActive && (
                <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-slate-900">
                  <div
                    className={`h-full origin-left rounded-full transition-transform duration-300 ease-linear ${
                      timeLeft <= 3
                        ? 'bg-rose-400'
                        : timeLeft <= 6
                          ? 'bg-amber-400'
                          : 'bg-sky-400'
                    }`}
                    style={{
                      transform: `scaleX(${timeLeft / SPEED_SECONDS_PER_QUESTION})`,
                    }}
                  />
                </div>
              )}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                  <p className="text-xs font-medium text-slate-300 sm:text-sm">
                    <span>
                      {isReviewMode
                        ? '오답 복습 스테이지'
                        : `스테이지 ${currentIndex + 1}`}
                    </span>
                    <span aria-hidden="true" className="mx-2 text-slate-500">
                      ·
                    </span>
                    <span>
                      {currentQuestion.level === 'elementary' ? '초등' : '중등'}
                    </span>
                    <span aria-hidden="true" className="mx-2 text-slate-500">
                      ·
                    </span>
                    <span>{currentQuestion.partOfSpeech}</span>
                    {specialStage === 'boss' && (
                      <>
                        <span aria-hidden="true" className="mx-2 text-slate-500">
                          ·
                        </span>
                        <span className="font-bold text-amber-300">
                          최종 보스 스테이지 (점수 2배)
                        </span>
                      </>
                    )}
                    {specialStage === 'meteor' && (
                      <>
                        <span aria-hidden="true" className="mx-2 text-slate-500">
                          ·
                        </span>
                        <span className="font-bold text-sky-300">
                          별똥별 찬스 (점수 2배)
                        </span>
                      </>
                    )}
                  </p>
                  <h2
                    ref={wordHeadingRef}
                    tabIndex={-1}
                    className="text-4xl font-bold tracking-tight text-white outline-none break-words sm:text-5xl"
                  >
                    {currentQuestion.word}
                  </h2>
                </div>

                <div className="flex flex-wrap gap-2">
                  {speechAvailable && (
                    <button
                      type="button"
                      onClick={() => handleSpeakWord(currentQuestion.word)}
                      aria-label={`${currentQuestion.word} 발음 듣기`}
                      className="min-h-[48px] inline-flex items-center gap-1.5 rounded-xl border border-sky-400/60 bg-sky-950/60 px-3.5 py-2 text-sm font-semibold text-sky-200 transition-colors duration-150 hover:bg-sky-900/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      <SpeakIcon />
                      <span>발음</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={
                      isAnswered ||
                      eliminateHintsLeft <= 0 ||
                      eliminatedOption !== null
                    }
                    onClick={handleUseEliminateHint}
                    className={`min-h-[48px] shrink-0 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 whitespace-nowrap ${
                      isAnswered ||
                      eliminateHintsLeft <= 0 ||
                      eliminatedOption !== null
                        ? 'border-slate-700 bg-slate-900/50 text-slate-500 cursor-default'
                        : 'border-amber-400/70 bg-amber-950/60 text-amber-200 hover:bg-amber-900/60 cursor-pointer'
                    }`}
                  >
                    오답 지우기 ({eliminateHintsLeft})
                  </button>

                  <button
                    type="button"
                    disabled={
                      isAnswered || contextHintsLeft <= 0 || contextHintShown
                    }
                    onClick={handleUseContextHint}
                    className={`min-h-[48px] shrink-0 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 whitespace-nowrap ${
                      isAnswered || contextHintsLeft <= 0 || contextHintShown
                        ? 'border-slate-700 bg-slate-900/50 text-slate-500 cursor-default'
                        : 'border-emerald-400/70 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/60 cursor-pointer'
                    }`}
                  >
                    예문 힌트 ({contextHintsLeft})
                  </button>
                </div>
              </div>

              {contextHintShown && !isAnswered && (
                <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-950/35 px-4 py-3 text-sm text-emerald-100">
                  <p className="font-semibold">
                    문맥 힌트: {maskTargetWord(currentQuestion.exampleEn, currentQuestion.word)}
                  </p>
                </div>
              )}

              <div
                role="group"
                aria-label={`${currentQuestion.word} 뜻 선택지`}
                className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                {currentQuestion.options.map((optionText, index) => {
                  const isOptionSelected = selectedOption === index;
                  const isOptionCorrect = index === currentQuestion.correctIndex;
                  const isEliminated = eliminatedOption === index;
                  const isDisabled = isAnswered || isEliminated;

                  let buttonStyle =
                    'bg-slate-900/80 border-slate-600 text-slate-100 shadow-[0_3px_0_0_rgba(15,23,42,0.95)] hover:bg-slate-700/85 hover:border-sky-400 active:translate-y-0.5 cursor-pointer';
                  let statusLabel: string | null = null;
                  let statusIcon: 'check' | 'cross' | null = null;

                  if (isEliminated && !isAnswered) {
                    buttonStyle =
                      'bg-slate-900/35 border-slate-700/60 text-slate-500 line-through cursor-default';
                    statusLabel = '제외됨';
                  } else if (isAnswered) {
                    if (isOptionCorrect) {
                      buttonStyle =
                        'bg-emerald-950/80 border-emerald-400 text-emerald-100 cursor-default';
                      statusLabel = '정답';
                      statusIcon = 'check';
                    } else if (isOptionSelected) {
                      buttonStyle =
                        'bg-rose-950/80 border-rose-400 text-rose-100 cursor-default';
                      statusLabel = '내 선택';
                      statusIcon = 'cross';
                    } else {
                      buttonStyle =
                        'bg-slate-900/40 border-slate-700/70 text-slate-400 cursor-default';
                    }
                  }

                  return (
                    <button
                      key={`${currentQuestion.id}-${index}`}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleSelectOption(index)}
                      aria-pressed={isOptionSelected}
                      className={`min-h-[56px] w-full rounded-xl border px-4 py-3 text-left text-base font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 sm:text-lg ${buttonStyle}`}
                    >
                      <span className="flex items-center justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-sm font-bold text-slate-200 tabular-nums">
                            {index + 1}
                          </span>
                          <span className="break-words">{optionText}</span>
                        </span>

                        {statusLabel && (
                          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold sm:text-sm">
                            {statusIcon === 'check' && <CheckIcon />}
                            {statusIcon === 'cross' && <CrossIcon />}
                            <span>{statusLabel}</span>
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="mt-3 text-xs text-slate-400">
                단축키: 1~4 선택 · S 발음 · H 오답 지우기 · E 예문 힌트 · Enter 다음
              </p>

              <div aria-live="polite" className="mt-5">
                {isAnswered && (
                  <div className="animate-pop-badge space-y-3 border-t border-slate-700/80 pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 text-lg font-bold ${
                            isCorrect ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {isCorrect ? <CheckIcon /> : <CrossIcon />}
                          <span>
                            {isCorrect
                              ? '정답입니다'
                              : isTimedOut
                                ? '시간 초과 · 오답입니다'
                                : '오답입니다'}
                          </span>
                        </span>
                        <span aria-hidden="true" className="text-slate-500">
                          ·
                        </span>
                        <span className="text-base font-semibold text-white">
                          뜻: {currentQuestion.meaning}
                        </span>
                      </div>

                      <span
                        className={`text-sm font-bold tabular-nums ${
                          isCorrect
                            ? 'text-amber-300'
                            : shieldSavedLastMiss
                              ? 'text-emerald-300'
                              : 'text-slate-400'
                        }`}
                      >
                        {isCorrect
                          ? stageMultiplier > 1
                            ? `+${lastEarnedPoints}점 (2배 스테이지 보너스)`
                            : lastSpeedBonus > 0
                              ? `+${lastEarnedPoints}점 (콤보 + 스피드 +${lastSpeedBonus})`
                              : streak >= 2
                                ? `+${lastEarnedPoints}점 (연속 ${streak}회 보너스)`
                                : `+${lastEarnedPoints}점`
                          : shieldSavedLastMiss
                            ? '+0점 · 실드 발동으로 연속 기록 유지'
                            : isSurvivalOut
                              ? '하트 모두 소진 · 결과로 이동하세요'
                              : '+0점 · 연속 정답 초기화'}
                      </span>
                    </div>

                    {shieldEarnedNow && (
                      <p className="text-xs font-bold text-emerald-300 sm:text-sm">
                        3연속 정답 달성으로 콤보 실드 1개를 획득했습니다.
                      </p>
                    )}

                    {heartRecoveredNow && (
                      <p className="text-xs font-bold text-rose-300 sm:text-sm">
                        5연속 정답 달성으로 하트 1개를 회복했습니다.
                      </p>
                    )}

                    <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
                      설명: {currentQuestion.explanation}
                    </p>

                    <div className="rounded-xl bg-slate-900/70 px-4 py-3 text-sm text-slate-200">
                      <p className="font-semibold text-sky-200">
                        예문: {currentQuestion.exampleEn}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">
                        해석: {currentQuestion.exampleKo}
                      </p>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={handleNext}
                        className="min-h-[48px] w-full rounded-xl bg-sky-400 px-6 py-3 text-base font-bold text-slate-950 shadow-[0_3px_0_0_rgba(2,132,199,0.9)] transition-all duration-150 hover:bg-sky-300 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 cursor-pointer sm:w-auto"
                      >
                        {isLastQuestion || isSurvivalOut
                          ? '결과 보기'
                          : '다음 문제'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          ) : (
            <section
              aria-label="최종 퀴즈 결과"
              className="w-full rounded-2xl border border-slate-700/80 bg-slate-800/90 p-5 sm:p-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-sky-300">
                    {isReviewMode
                      ? '오답 집중 복습 완료'
                      : playStyle === 'survival' && hearts <= 0
                        ? `서바이벌 종료 · ${getRankLabel(accuracy)}`
                        : getRankLabel(accuracy)}
                  </p>
                  <h2
                    ref={resultHeadingRef}
                    tabIndex={-1}
                    className="text-2xl font-bold tracking-tight text-white outline-none sm:text-3xl"
                  >
                    퀴즈 결과
                  </h2>
                  {!isReviewMode && isNewRecord && score > 0 && (
                    <p className="mt-1 text-sm font-bold text-amber-300">
                      새 최고 점수 달성
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <ResultMedalSvg accuracy={accuracy} />
                  <ResultConstellationArt results={stageResults} />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-y border-slate-700/80 py-5 sm:grid-cols-4">
                <div>
                  <p className="text-sm text-slate-300">총점</p>
                  <p className="mt-1 text-2xl font-bold text-white tabular-nums sm:text-3xl">
                    {score}점
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {isReviewMode
                      ? '복습 점수'
                      : playStyle === 'speed'
                        ? '스피드 포함 점수'
                        : '보너스 포함 점수'}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-300">정답 개수</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-300 tabular-nums sm:text-3xl">
                    {correctCount} / {answeredTotal}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">맞힌 문제 수</p>
                </div>

                <div>
                  <p className="text-sm text-slate-300">정답률</p>
                  <p className="mt-1 text-2xl font-bold text-sky-300 tabular-nums sm:text-3xl">
                    {accuracy}%
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">풀이 기준</p>
                </div>

                <div>
                  <p className="text-sm text-slate-300">최대 연속</p>
                  <p className="mt-1 text-2xl font-bold text-amber-300 tabular-nums sm:text-3xl">
                    {bestStreak}회
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">최고 콤보</p>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    role="tablist"
                    aria-label="결과 목록 전환"
                    className="grid grid-cols-2 gap-2 rounded-xl border border-slate-700/80 bg-slate-900/60 p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={resultTab === 'wrong'}
                      onClick={() => setResultTab('wrong')}
                      className={`min-h-[48px] rounded-lg px-3 py-2 text-xs font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer sm:text-sm ${
                        resultTab === 'wrong'
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      틀린 문제 ({wrongAnswers.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={resultTab === 'all'}
                      onClick={() => setResultTab('all')}
                      className={`min-h-[48px] rounded-lg px-3 py-2 text-xs font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer sm:text-sm ${
                        resultTab === 'all'
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      전체 풀이 ({answerHistory.length})
                    </button>
                  </div>

                  {wrongAnswers.length > 0 && (
                    <button
                      type="button"
                      onClick={handleRetryWrongOnly}
                      className="min-h-[48px] rounded-xl border border-amber-400/70 bg-amber-950/60 px-4 py-2 text-sm font-bold text-amber-200 transition-colors duration-150 hover:bg-amber-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 cursor-pointer"
                    >
                      틀린 문제만 다시 풀기 ({wrongAnswers.length}개)
                    </button>
                  )}
                </div>

                {resultTab === 'wrong' && wrongAnswers.length === 0 ? (
                  <p className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-4 text-sm font-medium text-emerald-200 sm:text-base">
                    틀린 문제가 없습니다. 모든 단어를 정확하게 맞혔습니다.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-700/70">
                    {(resultTab === 'wrong' ? wrongAnswers : answerHistory).map(
                      ({ question, chosenIndex, isCorrect: wasCorrect }) => (
                        <li
                          key={question.id}
                          className="py-4 first:pt-2 last:pb-0"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-xl font-bold text-white">
                                {question.word}
                              </span>
                              <span className="text-xs text-slate-400">
                                {question.partOfSpeech}
                              </span>
                              {speechAvailable && (
                                <button
                                  type="button"
                                  onClick={() => handleSpeakWord(question.word)}
                                  aria-label={`${question.word} 발음 듣기`}
                                  className="min-h-[48px] inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
                                >
                                  <SpeakIcon />
                                  <span>듣기</span>
                                </button>
                              )}
                            </div>
                            <span className="text-sm font-semibold text-emerald-300">
                              정답: {question.meaning}
                            </span>
                          </div>
                          <p
                            className={`mt-1 text-xs sm:text-sm ${
                              wasCorrect ? 'text-emerald-300' : 'text-rose-300'
                            }`}
                          >
                            {wasCorrect
                              ? '결과: 정답입니다'
                              : chosenIndex === null
                                ? '결과: 시간 초과'
                                : `고른 답: ${question.options[chosenIndex]}`}
                          </p>
                          <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                            {question.explanation}
                          </p>
                          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                            예문: {question.exampleEn} ({question.exampleKo})
                          </p>
                        </li>
                      )
                    )}
                  </ul>
                )}
              </div>
            </section>
          )}
        </main>

        <footer className="space-y-3">
          <section
            aria-label="점수 기록"
            className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-700/80 bg-slate-800/80 p-4 sm:gap-4 sm:p-5"
          >
            <div className="text-center sm:text-left">
              <p className="text-xs text-slate-300 sm:text-sm">현재 점수</p>
              <p className="mt-1 text-lg font-bold text-white tabular-nums sm:text-2xl">
                {score}점
              </p>
            </div>

            <div className="border-x border-slate-700/70 px-2 text-center sm:px-4 sm:text-left">
              <p className="text-xs text-slate-300 sm:text-sm">맞힌 문제</p>
              <p className="mt-1 text-lg font-bold text-emerald-300 tabular-nums sm:text-2xl">
                {correctCount} / {totalQuestions}
              </p>
            </div>

            <div className="text-center sm:text-left">
              <p className="text-xs text-slate-300 sm:text-sm">최고 점수</p>
              <p className="mt-1 text-lg font-bold text-amber-300 tabular-nums sm:text-2xl">
                {highScore}점
              </p>
            </div>
          </section>

          {showResetConfirm && (
            <div
              role="alertdialog"
              aria-labelledby="reset-confirm-title"
              className="flex flex-col gap-3 rounded-2xl border border-amber-400/50 bg-slate-800 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <p
                id="reset-confirm-title"
                className="text-sm font-medium text-amber-100 sm:text-base"
              >
                저장된 최고 점수를 0점으로 초기화할까요?
              </p>
              <div className="flex shrink-0 gap-2">
                <button
                  ref={confirmCancelRef}
                  type="button"
                  onClick={handleCancelResetHighScore}
                  className="min-h-[48px] flex-1 rounded-xl border border-slate-600 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 cursor-pointer sm:flex-none"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleConfirmResetHighScore}
                  className="min-h-[48px] flex-1 rounded-xl bg-rose-500 px-5 py-2.5 text-sm font-bold text-white transition-colors duration-150 hover:bg-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-800 cursor-pointer sm:flex-none"
                >
                  확인
                </button>
              </div>
            </div>
          )}

          <div
            className={`grid grid-cols-1 gap-3 ${
              gameScreen === 'cover' ? 'sm:grid-cols-1' : 'sm:grid-cols-2'
            }`}
          >
            {gameScreen !== 'cover' && (
              <button
                type="button"
                onClick={handleRestart}
                className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-800 px-5 py-3 text-base font-semibold text-white transition-colors duration-150 hover:border-slate-500 hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 cursor-pointer"
              >
                다시 풀기
              </button>
            )}
            <button
              type="button"
              onClick={handleRequestResetHighScore}
              className="min-h-[48px] w-full rounded-xl border border-slate-700 bg-slate-800/70 px-5 py-3 text-base font-semibold text-slate-200 transition-colors duration-150 hover:bg-slate-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 cursor-pointer"
            >
              기록 초기화
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
