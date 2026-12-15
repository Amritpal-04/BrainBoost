import JoinTest from "../components/tests/JoinTest";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Calculator,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  Clock3,
  BookOpen,
  Lightbulb,
  Snowflake,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useOutletContext,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { fetchSummary } from "../services/quizApi";
import { useTheme } from "../context/ThemeContext";

export const practiceModes = [
  {
    id: "mathematics",
    name: "Mathematics",
    description: "Practise arithmetic, averages, number systems, HCF and LCM, and remainders.",
    icon: Calculator,
    tint: "bg-violet-100 text-violet-700",
    topics: ["Mixed maths", "Addition", "Subtraction", "Multiplication", "Division", "HCF & LCM", "Number System", "Remainder Theorem", "Average"],
  },
  {
    id: "logical-thinking",
    name: "Logical Thinking",
    description: "Practise patterns, blood and coded relations, directions, analogies, and logic.",
    icon: Lightbulb,
    tint: "bg-amber-100 text-amber-800",
    topics: ["Mixed puzzles", "Patterns", "Number sequences", "Blood Relations", "Coded Relations", "Direction Sense", "Analogy"],
  },
  {
    id: "fast-calculation",
    name: "Fast Calculation",
    description: "Get quicker at solving short mental maths problems.",
    icon: Zap,
    tint: "bg-teal-100 text-teal-800",
  },
];

const difficulties = ["Easy", "Medium", "Hard"];
const questionCounts = ["10", "20", "30"];
const quizTimeModes = ["Untimed", "Timed (30 sec/question)"];
const panelClass = "rounded-2xl border border-violet-100 bg-white";
const practiceLinkClass = "inline-flex min-h-11 w-fit items-center gap-2 rounded-lg text-sm font-bold text-violet-700 hover:text-violet-900 hover:underline";
const genderLabels = {
  male: "Male",
  female: "Female",
  woman: "Woman",
  man: "Man",
  nonbinary: "Non-binary",
  other: "Other",
  "prefer-not-to-say": "Prefer not to say",
};
const educationLevelLabels = {
  primary: "Primary school",
  middle: "Middle school",
  high: "High school",
  college: "College or university",
  other: "Other",
};
const learningGoalLabels = {
  math: "Improve math skills",
  logic: "Build logical thinking",
  calculation: "Improve calculation speed",
  confidence: "Build learning confidence",
  other: "Other",
};
const aptitudeLessons = [
  {
    id: "blood-relations",
    topic: "Blood Relations",
    area: "logical-thinking",
    description: "Translate family clues one generation at a time.",
    shortcut: "Start with the person speaking, mark each relationship, and move outward. Keep each clue’s point of view clear.",
    question: "Maya says, “He is the son of my mother’s only daughter.” How is he related to Maya?",
    answer: "Her son. Maya is her mother’s only daughter, so the boy is Maya’s son.",
  },
  {
    id: "coded-relations",
    topic: "Coded Relations",
    area: "logical-thinking",
    description: "Decode symbols by replacing each one with its meaning.",
    shortcut: "Rewrite the expression in plain words first, then connect the people. Don’t assume a relation is reciprocal unless the code says so.",
    question: "If P + Q means “P is the mother of Q” and Q × R means “Q is the brother of R,” how is P related to R?",
    answer: "P is R’s mother: Q and R are siblings, and P is Q’s mother.",
  },
  {
    id: "direction-sense",
    topic: "Direction Sense",
    area: "logical-thinking",
    description: "Track turns on a simple compass before calculating distance.",
    shortcut: "Sketch N/E/S/W. Cancel opposite movements, then use a right triangle for the shortest distance.",
    question: "Walk 4 m east, then 3 m north. How far are you from the start?",
    answer: "5 m. The legs are 4 and 3, so the shortest distance is √(4² + 3²) = 5 m.",
  },
  {
    id: "analogy",
    topic: "Analogy",
    area: "logical-thinking",
    description: "Find the exact relationship in the first pair and apply it to the second.",
    shortcut: "Say the pair as a sentence (for example, “a bird lives in a nest”). Check that the same sentence fits the answer pair.",
    question: "Bird : nest :: bee : ?",
    answer: "Hive. A nest is the home of a bird; a hive is the home of a bee.",
  },
  {
    id: "hcf-lcm",
    topic: "HCF & LCM",
    area: "numerical-aptitude",
    description: "Use prime factors to find the greatest common factor and least common multiple.",
    shortcut: "HCF uses only shared primes at their smallest powers; LCM uses every prime at its largest power.",
    question: "Find the HCF and LCM of 18 and 24.",
    answer: "18 = 2 × 3² and 24 = 2³ × 3. HCF = 2 × 3 = 6; LCM = 2³ × 3² = 72.",
  },
  {
    id: "number-system",
    topic: "Number System",
    area: "numerical-aptitude",
    description: "Use place-value patterns and divisibility rules to avoid long division.",
    shortcut: "For divisibility by 3 or 9, add the digits. For 11, find the difference between alternating digit sums.",
    question: "Is 5,913 divisible by 9?",
    answer: "Yes. Its digit sum is 5 + 9 + 1 + 3 = 18, which is divisible by 9.",
  },
  {
    id: "remainders",
    topic: "Remainder Theorem",
    area: "numerical-aptitude",
    description: "Reduce powers and products modulo the divisor instead of calculating huge numbers.",
    shortcut: "Look for a repeating remainder cycle; replace a whole cycle with remainder 1 (or 0) before finishing.",
    question: "What is the remainder when 2¹⁰ is divided by 7?",
    answer: "2³ leaves remainder 1 when divided by 7. Since 2¹⁰ = (2³)³ × 2, the remainder is 2.",
  },
  {
    id: "averages",
    topic: "Average",
    area: "numerical-aptitude",
    description: "Balance values around a convenient middle number to calculate quickly.",
    shortcut: "Pair low and high values, or use average = total ÷ number of values. Small deviations from a round number are easy to sum.",
    question: "Find the average of 18, 22, 25, and 27.",
    answer: "23. Pair to get 18 + 27 = 45 and 22 + 25 = 47; (45 + 47) ÷ 4 = 23.",
  },
];
const lessonRecommendations = {
  math: ["hcf-lcm", "number-system", "remainders", "averages"],
  logic: ["blood-relations", "coded-relations", "direction-sense", "analogy"],
  calculation: ["averages", "hcf-lcm", "number-system", "remainders"],
  confidence: ["analogy", "averages", "blood-relations", "number-system"],
};

function formatBirthDate(value) {
  if (!value) {
    return "Unavailable";
  }

  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { dateStyle: "long" })
    .format(new Date(year, month - 1, day));
}

function getAge(value) {
  if (!value) {
    return null;
  }

  const [year, month, day] = String(value).slice(0, 10).split("-").map(Number);
  const today = new Date();
  let age = today.getFullYear() - year;
  if (
    today.getMonth() + 1 < month ||
    (today.getMonth() + 1 === month && today.getDate() < day)
  ) {
    age -= 1;
  }

  return Number.isFinite(age) && age >= 0 ? age : null;
}

function PracticeLink() {
  return (
    <Link className={practiceLinkClass} to="/home#practice">
      Explore practice modes <ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}

function useQuizSummary(enabled = true) {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [enabled]);

  return summary;
}

function modeLabel(modeId) {
  return practiceModes.find((mode) => mode.id === modeId)?.name || "Practice";
}

function ProgressPanel({ summary }) {
  const stats = [
    { label: "Rounds completed", value: String(summary?.roundsCompleted ?? 0) },
    {
      label: "Average accuracy",
      value: summary?.averageAccuracy == null ? "—" : `${summary.averageAccuracy}%`,
    },
    { label: "Latest score", value: summary?.latestScore ?? "—" },
  ];

  return (
    <section aria-labelledby="progress-heading" className={`${panelClass} p-5 sm:p-6`}>
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700">
          <ChartNoAxesColumnIncreasing size={20} aria-hidden="true" />
        </span>
        <h2 id="progress-heading" className="text-lg font-extrabold">Progress at a glance</h2>
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-2">
        {stats.map(({ label, value }) => (
          <div key={label} className="flex flex-col gap-1 rounded-xl bg-slate-50 px-2 py-3 sm:px-3">
            <dt className="order-2 text-xs font-medium text-slate-600 sm:text-sm">{label}</dt>
            <dd className="text-2xl font-extrabold">
              {value === "—" ? <><span aria-hidden="true">—</span><span className="sr-only">Unavailable</span></> : value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm leading-6 text-slate-600">
        {summary?.roundsCompleted
          ? "Your accuracy and latest score update after each quiz."
          : "Complete a round to see your accuracy and score here."}
      </p>
    </section>
  );
}

function ActivityPanel({ showViewAll = false, summary }) {
  const recent = summary?.recent ?? [];

  return (
    <section aria-labelledby="activity-heading" className={`${panelClass} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-teal-100 text-teal-800">
            <Clock3 size={20} aria-hidden="true" />
          </span>
          <h2 id="activity-heading" className="text-lg font-extrabold">
            {showViewAll ? "Recent activity" : "Practice history"}
          </h2>
        </div>
        {showViewAll && (
          <Link to="/home/progress" className={practiceLinkClass} aria-label="View all practice activity">
            View all <ChevronRight size={16} aria-hidden="true" />
          </Link>
        )}
      </div>
      {recent.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-4">
          <p className="text-sm font-bold">No completed rounds yet</p>
          <p className="mt-1 text-sm leading-6 text-slate-600">Your completed rounds will show up here.</p>
        </div>
      ) : (
        <ul className="mt-5 grid gap-2">
          {recent.map((attempt) => (
            <li key={attempt.id} className="rounded-xl bg-slate-50 px-4 py-3">
              <p className="text-sm font-bold">
                {modeLabel(attempt.modeId)}
                {attempt.topic ? ` · ${attempt.topic}` : ""}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {attempt.score}/{attempt.total} · {attempt.difficulty} · {attempt.timed ? "Timed" : "Untimed"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function StreakFire({ intense = false }) {
  return (
    <svg
      viewBox="0 0 160 188"
      width={intense ? 88 : 80}
      height={intense ? 103 : 94}
      className={`streak-fire-art ${intense ? "streak-fire-art--intense" : ""}`}
      aria-hidden="true"
      focusable="false"
    >
      <ellipse className="streak-fire-shadow" cx="80" cy="178" rx="49" ry="4" fill="#94a3b8" />
      <g className="streak-fire-body">
        <path
          className="streak-fire-outer"
          fill="#dc3a45"
          d="M80 7C74 28 86 43 105 57c23 17 39 41 32 66-7 28-30 47-58 48-30 1-55-14-62-39-7-24 7-54 22-75-2 21 9 32 20 27 12-5 5-22 6-35C66 32 71 18 80 7Z"
        />
        <path
          className="streak-fire-middle"
          fill="#fb873c"
          d="M82 56c-9 19 0 32-14 47-7 8-17 8-25 1-11 18-8 36 4 49 11 12 33 16 52 8 20-8 27-25 21-43-5-16-20-27-28-39-5-8-8-15-10-23Z"
        />
        <path
          className="streak-fire-core"
          fill="#ffd45c"
          d="M81 103c-9 13-5 23-14 32-6 6-11 4-16-1-3 13 4 24 16 28 13 5 28-1 32-11 5-12-8-24-14-33-2-5-4-10-4-15Z"
        />
      </g>
    </svg>
  );
}

function ActivityStreak({ summary }) {
  const [activeMonthKey, setActiveMonthKey] = useState(null);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - 364);
  const counts = new Map();
  (summary?.activityDates ?? []).forEach((value) => {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      date.setHours(0, 0, 0, 0);
      const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  });
  const keyFor = (date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  const activeDates = [...counts.keys()].map((key) => {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month, day);
  });
  const sortedDates = [...activeDates].sort((a, b) => a - b);
  const dayDifference = (later, earlier) => Math.round((later - earlier) / 86400000);
  const lastPracticeDate = sortedDates[sortedDates.length - 1];
  const daysSinceLastPractice = lastPracticeDate ? dayDifference(today, lastPracticeDate) : Infinity;
  const hasPracticeHistory = sortedDates.length > 0;
  const practicedToday = daysSinceLastPractice === 0;
  let currentStreak = 0;
  if (daysSinceLastPractice >= 0 && daysSinceLastPractice <= 3) {
    currentStreak = 1;
    for (let index = sortedDates.length - 1; index > 0; index -= 1) {
      if (dayDifference(sortedDates[index], sortedDates[index - 1]) > 3) break;
      currentStreak += 1;
    }
  }
  const isStreakFrozen = currentStreak > 0 && !practicedToday;
  const graceDaysLeft = isStreakFrozen ? 4 - daysSinceLastPractice : 0;
  const streakExpired = hasPracticeHistory && currentStreak === 0;
  let maxStreak = 0;
  let run = 0;
  sortedDates.forEach((date, index) => {
    run = index > 0 && dayDifference(date, sortedDates[index - 1]) <= 3 ? run + 1 : 1;
    maxStreak = Math.max(maxStreak, run);
  });
  const days = Array.from({ length: 365 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
  const firstWeekday = start.getDay();
  const weekCount = Math.ceil((firstWeekday + days.length) / 7);
  const activeDays = [...new Set(activeDates.filter((date) => date >= start && date <= today).map(keyFor))].length;
  const weeklyActivity = Array.from({ length: weekCount }, () => ({ activeDays: 0, rounds: 0, start: null, end: null }));
  const practiceDaysByWeekday = Array(7).fill(0);
  const monthlyActivity = new Map();
  days.forEach((date, index) => {
    const week = Math.floor((firstWeekday + index) / 7);
    const activity = weeklyActivity[week];
    const rounds = counts.get(keyFor(date)) ?? 0;
    const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
    if (!monthlyActivity.has(monthKey)) {
      monthlyActivity.set(monthKey, {
        key: monthKey,
        monthIndex: date.getMonth(),
        label: new Intl.DateTimeFormat(undefined, { month: "short" }).format(date),
        year: date.getFullYear(),
        activeDays: 0,
        rounds: 0,
      });
    }
    const month = monthlyActivity.get(monthKey);
    month.rounds += rounds;
    if (rounds > 0) {
      month.activeDays += 1;
      practiceDaysByWeekday[date.getDay()] += 1;
    }
    activity.start ??= date;
    activity.end = date;
    activity.rounds += rounds;
    if (rounds > 0) activity.activeDays += 1;
  });
  const monthlyActivityList = [...monthlyActivity.values()];
  const selectedMonthKey = activeMonthKey ?? monthlyActivityList[monthlyActivityList.length - 1]?.key;
  const selectedMonth = monthlyActivityList.find((month) => month.key === selectedMonthKey);
  const selectedMonthStart = new Date(selectedMonth.year, selectedMonth.monthIndex, 1);
  const selectedMonthDays = Array.from(
    { length: new Date(selectedMonth.year, selectedMonth.monthIndex + 1, 0).getDate() },
    (_, index) => {
      const date = new Date(selectedMonth.year, selectedMonth.monthIndex, index + 1);
      const inPeriod = date >= start && date <= today;
      return {
        day: index + 1,
        date,
        inPeriod,
        rounds: inPeriod ? counts.get(keyFor(date)) ?? 0 : 0,
      };
    },
  );
  const maxMonthDays = Math.max(1, ...monthlyActivityList.map((month) => month.activeDays));
  const busiestMonth = monthlyActivityList.reduce(
    (best, month) => (month.activeDays > (best?.activeDays ?? 0) ? month : best),
    null,
  );
  const mostConsistentWeekday = practiceDaysByWeekday.indexOf(Math.max(...practiceDaysByWeekday));
  const roundsInPastYear = weeklyActivity.reduce((total, week) => total + week.rounds, 0);
  const averageActiveDaysPerWeek = activeDays / 52.14;
  const arcPathForWeek = (index) => {
    const segmentAngle = (360 / weekCount) * 0.7;
    const startAngle = -90 + (360 / weekCount) * index + (360 / weekCount - segmentAngle) / 2;
    const endAngle = startAngle + segmentAngle;
    const point = (angle) => {
      const radians = (angle * Math.PI) / 180;
      return [100 + 78 * Math.cos(radians), 100 + 78 * Math.sin(radians)];
    };
    const [startX, startY] = point(startAngle);
    const [endX, endY] = point(endAngle);
    return `M ${startX} ${startY} A 78 78 0 0 1 ${endX} ${endY}`;
  };
  const weekColor = (activeWeekDays) => {
    if (activeWeekDays === 0) return "#334155";
    if (activeWeekDays < 3) return "#8b5cf6";
    if (activeWeekDays < 5) return "#f97316";
    return "#fbbf24";
  };

  return (
    <section aria-labelledby="streak-heading" className="learning-rhythm relative isolate overflow-hidden rounded-[1.5rem] border border-slate-800 bg-[#101827] p-5 text-white shadow-lg shadow-slate-900/10 sm:p-7">
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-20 size-64 rounded-full bg-violet-500/15 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/4 size-64 rounded-full bg-orange-400/10 blur-3xl" />
      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-orange-300/20 bg-orange-400/10 text-amber-300">
              <Sparkles size={21} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-extrabold tracking-[0.2em] text-amber-300">YOUR LEARNING RHYTHM</p>
              <h2 id="streak-heading" className="mt-1 text-xl font-black tracking-tight sm:text-2xl">Small wins, adding up</h2>
            </div>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold tracking-wide text-slate-300">
            LAST 365 DAYS
          </span>
        </div>
        <div className="mt-7 grid items-center gap-7 sm:grid-cols-[minmax(12rem,0.9fr)_minmax(0,1.1fr)] sm:gap-8">
          <div className="mx-auto w-full max-w-[15rem]">
            <div className="relative aspect-square" role="img" aria-label={`Weekly practice rhythm for the past year: ${activeDays} active days, current streak ${currentStreak} ${currentStreak === 1 ? "day" : "days"}${isStreakFrozen ? ", frozen" : ""}, longest streak ${maxStreak} ${maxStreak === 1 ? "day" : "days"}.`}>
              <svg viewBox="0 0 200 200" className="size-full" aria-hidden="true">
                <circle cx="100" cy="100" r="78" fill="none" stroke="#1e293b" strokeWidth="9" />
                {weeklyActivity.map((week, index) => (
                  <path
                    key={index}
                    d={arcPathForWeek(index)}
                    fill="none"
                    stroke={weekColor(week.activeDays)}
                    strokeWidth="9"
                    strokeLinecap="round"
                  >
                    <title>
                      {week.start?.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – {week.end?.toLocaleDateString(undefined, { month: "short", day: "numeric" })}: {week.activeDays} active {week.activeDays === 1 ? "day" : "days"}, {week.rounds} {week.rounds === 1 ? "round" : "rounds"}
                    </title>
                  </path>
                ))}
              </svg>
              <div className="absolute inset-0 grid place-items-center text-center">
                <div>
                  <p className="text-5xl font-black leading-none tracking-tighter text-white">{activeDays}</p>
                  <p className="mt-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-400">active days</p>
                </div>
              </div>
            </div>
            <p className="mt-2 text-center text-xs font-medium text-slate-400">Each orbit segment is one week</p>
          </div>
          <div className="grid gap-3">
            <div className={`rounded-2xl border p-4 sm:p-5 ${isStreakFrozen ? "border-cyan-300/20 bg-linear-to-br from-cyan-400/15 to-blue-400/5" : "border-orange-300/15 bg-linear-to-br from-orange-400/15 to-rose-400/5"}`}>
              <p className={`text-center text-xs font-extrabold uppercase tracking-[0.16em] ${isStreakFrozen ? "text-cyan-200" : "text-orange-200"}`}>
                {isStreakFrozen ? "Streak frozen" : streakExpired ? "Start a new streak" : "Current streak"}
              </p>
              <div className="mt-2 flex flex-col items-center text-center">
                {isStreakFrozen
                  ? <Snowflake size={48} className="streak-freeze-animation text-cyan-200" aria-hidden="true" />
                  : <StreakFire intense={currentStreak === 0} />}
                <p className="mt-1 text-4xl font-black tracking-tight text-white">
                  {currentStreak}<span className={`ml-2 text-base font-bold ${isStreakFrozen ? "text-cyan-100" : "text-orange-100"}`}>{currentStreak === 1 ? "day" : "days"}</span>
                </p>
              </div>
              <p className={`mt-3 text-center text-sm leading-6 ${isStreakFrozen ? "text-cyan-50/80" : "text-orange-50/80"}`}>
                {isStreakFrozen
                  ? `Your ${currentStreak}-day streak is frozen. Practice within ${graceDaysLeft} ${graceDaysLeft === 1 ? "day" : "days"} to keep it.`
                  : currentStreak > 0
                    ? practicedToday
                      ? "Today's practice added to your streak—keep it burning!"
                      : "Practice today to keep your streak burning."
                    : streakExpired
                      ? "Your grace period ended. Practice today to start a new streak."
                      : "Complete a practice today to ignite your first streak."}
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3.5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">Personal best</p>
                <p className="mt-1 text-sm text-slate-300">Your longest run so far</p>
              </div>
              <p className="whitespace-nowrap text-xl font-black text-white">
                {maxStreak}<span className="ml-1.5 text-sm font-bold text-slate-400">{maxStreak === 1 ? "day" : "days"}</span>
              </p>
            </div>
          </div>
        </div>
        <div className="mt-7 grid gap-5 border-t border-white/10 pt-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">Rounds in 365 days</p>
              <p className="mt-1 text-2xl font-black text-white">{roundsInPastYear}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">Active days / week</p>
              <p className="mt-1 text-2xl font-black text-white">{averageActiveDaysPerWeek.toFixed(2)}</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">Most consistent day</p>
              <p className="mt-1 text-2xl font-black text-white">
                {activeDays > 0
                  ? new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(new Date(2024, 0, 7 + mostConsistentWeekday))
                  : "—"}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                {activeDays > 0 ? `${practiceDaysByWeekday[mostConsistentWeekday]} practice days` : "No activity yet"}
              </p>
            </div>
          </div>
          <div>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-white">Practice days by month</h3>
                <p className="mt-1 text-xs text-slate-400">
                  {busiestMonth
                    ? `Your busiest month was ${busiestMonth.label} ${busiestMonth.year} with ${busiestMonth.activeDays} active ${busiestMonth.activeDays === 1 ? "day" : "days"}.`
                    : "Your monthly activity will appear here."}
                </p>
              </div>
              <span className="text-xs font-semibold text-slate-400">Hover or select a month for daily details</span>
            </div>
            <div className="flex items-end gap-1.5 sm:gap-2">
              {monthlyActivityList.map((month) => {
                const barHeight = month.activeDays === 0 ? 3 : Math.max(8, (month.activeDays / maxMonthDays) * 100);
                return (
                  <button
                    type="button"
                    key={`${month.year}-${month.label}`}
                    className={`min-w-0 flex-1 rounded-lg px-0.5 pb-1 text-center outline-none transition-colors hover:bg-white/[0.05] focus-visible:ring-2 focus-visible:ring-amber-300 ${selectedMonth.key === month.key ? "bg-white/[0.06]" : ""}`}
                    title={`${month.label} ${month.year}: ${month.activeDays} active ${month.activeDays === 1 ? "day" : "days"}, ${month.rounds} ${month.rounds === 1 ? "round" : "rounds"}`}
                    aria-label={`${month.label} ${month.year}: ${month.activeDays} active ${month.activeDays === 1 ? "day" : "days"}, ${month.rounds} practice ${month.rounds === 1 ? "round" : "rounds"}. Show daily details.`}
                    aria-pressed={selectedMonth.key === month.key}
                    onMouseEnter={() => setActiveMonthKey(month.key)}
                    onFocus={() => setActiveMonthKey(month.key)}
                    onClick={() => setActiveMonthKey(month.key)}
                  >
                    <div className="flex h-20 items-end justify-center rounded-lg bg-white/[0.03] px-1 pb-1">
                      <span
                        className="w-full max-w-5 rounded-full bg-linear-to-t from-violet-500 to-amber-300 transition-[height]"
                        style={{ height: `${barHeight}%` }}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="mt-2 block truncate text-[10px] font-semibold text-slate-400">{month.label}</span>
                    <span className="mt-0.5 block text-[10px] font-bold text-slate-300">{month.activeDays}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3 sm:p-4">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-extrabold text-white">
                  Daily practice · {selectedMonth.label} {selectedMonth.year}
                </h4>
                <span className="text-xs font-semibold text-slate-400">
                  {selectedMonth.rounds} {selectedMonth.rounds === 1 ? "round" : "rounds"} total
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1" aria-label={`Daily practice rounds for ${selectedMonth.label} ${selectedMonth.year}`}>
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((weekday) => (
                  <span key={weekday} className="pb-1 text-center text-[10px] font-bold text-slate-500">{weekday}</span>
                ))}
                {Array.from({ length: selectedMonthStart.getDay() }, (_, index) => (
                  <span key={`blank-${index}`} aria-hidden="true" />
                ))}
                {selectedMonthDays.map((day) => {
                  const activityClass = day.rounds === 0
                    ? "bg-white/[0.04] text-slate-400"
                    : day.rounds === 1
                      ? "bg-violet-500/25 text-violet-100"
                      : day.rounds < 4
                        ? "bg-orange-500/25 text-orange-100"
                        : "bg-amber-400/25 text-amber-100";
                  const dateLabel = day.date.toLocaleDateString(undefined, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  });
                  return (
                    <button
                      key={day.day}
                      type="button"
                      disabled={!day.inPeriod}
                      title={day.inPeriod
                        ? `${dateLabel}: ${day.rounds} practice ${day.rounds === 1 ? "round" : "rounds"}`
                        : `${dateLabel}: outside the last 365 days`}
                      aria-label={day.inPeriod
                        ? `${dateLabel}: ${day.rounds} practice ${day.rounds === 1 ? "round" : "rounds"}`
                        : `${dateLabel}: outside the tracked period`}
                      className={`flex min-h-10 flex-col items-center justify-center rounded-md text-[10px] font-bold leading-tight transition-colors ${day.inPeriod ? `${activityClass} hover:ring-1 hover:ring-white/50` : "cursor-not-allowed bg-white/[0.02] text-slate-600"}`}
                    >
                      <span>{day.day}</span>
                      <span className="mt-0.5 text-[9px] opacity-80">{day.inPeriod ? day.rounds : "·"}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-[11px] text-slate-500">
                Hover a date to see its exact practice count. Dates outside the 365-day window are dimmed.
              </p>
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-white/10 pt-4 text-xs font-semibold text-slate-400 sm:justify-end" aria-label="Weekly activity legend">
          <span>Days practiced per week</span>
          {[["#334155", "0"], ["#8b5cf6", "1–2"], ["#f97316", "3–4"], ["#fbbf24", "5–7"]].map(([color, label]) => (
            <span key={label} className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { name, user } = useOutletContext();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const practiceSection = useRef(null);
  const questionTabRef = useRef(null);
  const learnTabRef = useRef(null);
  const dashboardTab = hash === "#learn" ? "learn" : "questions";
  const summary = useQuizSummary();
  const firstName = name.split(/\s+/)[0];
  const recommendedLessons = lessonRecommendations[user?.learningGoal] || [];

  useEffect(() => {
    if (hash === "#practice" && dashboardTab === "questions") {
      practiceSection.current?.scrollIntoView();
    }
  }, [hash, dashboardTab]);

  function selectDashboardTab(tab) {
    navigate(
      { pathname: "/home", hash: tab === "learn" ? "#learn" : "#questions" },
      { replace: true },
    );
  }

  function handleDashboardTabKeyDown(event) {
    const tabs = [
      { id: "questions", ref: questionTabRef },
      { id: "learn", ref: learnTabRef },
    ];
    const currentIndex = tabs.findIndex(({ id }) => id === dashboardTab);
    let nextIndex = currentIndex;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    selectDashboardTab(tabs[nextIndex].id);
    tabs[nextIndex].ref.current?.focus();
  }

  return (
    <>
      <section aria-labelledby="welcome-heading" className="relative isolate overflow-hidden rounded-[1.75rem] bg-linear-to-br from-violet-700 via-violet-700 to-indigo-800 px-6 py-8 text-white sm:px-10 sm:py-11">
        <div className="relative z-10 max-w-xl md:max-w-[65%]">
          <h1 id="welcome-heading" className="wrap-anywhere text-3xl leading-tight font-black tracking-tight sm:text-5xl">Welcome, {firstName}!</h1>
          <p className="mt-3 max-w-md text-base leading-7 text-violet-100 sm:text-lg">
            Choose a question set to practise or open a lesson to learn each topic step by step.
          </p>
          <a href="#dashboard-tabs" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-violet-800 hover:bg-violet-100 sm:px-5">
            Choose a learning path <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-[36%] place-items-center md:grid">
          <div className="dashboard-hero-ring dashboard-hero-ring--outer absolute size-64 rounded-full border border-white/15" />
          <div className="dashboard-hero-ring dashboard-hero-ring--inner absolute size-52 rounded-full border border-white/20" />
          <div className="dashboard-hero-card pointer-events-auto relative grid size-32 rotate-6 place-items-center rounded-4xl border border-white/30 bg-white/15 text-white shadow-xl shadow-indigo-950/20">
            <Brain className="dashboard-hero-brain" size={76} strokeWidth={1.5} />
            <Sparkles className="dashboard-hero-sparkle absolute -top-4 -right-5 text-amber-200" size={29} />
          </div>
        </div>
      </section>

      <JoinTest />

      <div id="dashboard-tabs" className="mt-8 scroll-mt-6 sm:mt-10">
        <div role="tablist" aria-label="Dashboard learning options" className="grid grid-cols-2 gap-2 rounded-2xl border border-violet-100 bg-white p-2">
          <button
            id="questions-tab"
            type="button"
            role="tab"
            ref={questionTabRef}
            tabIndex={dashboardTab === "questions" ? 0 : -1}
            aria-selected={dashboardTab === "questions"}
            aria-controls="questions-panel"
            onClick={() => selectDashboardTab("questions")}
            onKeyDown={handleDashboardTabKeyDown}
            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-extrabold transition-colors motion-reduce:transition-none ${
              dashboardTab === "questions" ? "bg-violet-700 text-white shadow-sm" : "text-slate-600 hover:bg-violet-50 hover:text-violet-900"
            }`}
          >
            <Lightbulb size={17} aria-hidden="true" /> Practice questions
          </button>
          <button
            id="learn-tab"
            type="button"
            role="tab"
            ref={learnTabRef}
            tabIndex={dashboardTab === "learn" ? 0 : -1}
            aria-selected={dashboardTab === "learn"}
            aria-controls="learn-panel"
            onClick={() => selectDashboardTab("learn")}
            onKeyDown={handleDashboardTabKeyDown}
            className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-extrabold transition-colors motion-reduce:transition-none ${
              dashboardTab === "learn" ? "bg-violet-700 text-white shadow-sm" : "text-slate-600 hover:bg-violet-50 hover:text-violet-900"
            }`}
          >
            <BookOpen size={17} aria-hidden="true" /> Learn topics
          </button>
        </div>

        <section
          id="questions-panel"
          role="tabpanel"
          aria-labelledby="questions-tab"
          tabIndex={0}
          hidden={dashboardTab !== "questions"}
          className="mt-6 scroll-mt-6"
        >
          <section aria-labelledby="practice-heading" id="practice" ref={practiceSection}>
            <h2 id="practice-heading" className="text-2xl font-extrabold tracking-tight">Practice modes</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Choose a subject, topic, difficulty, and session length. Each aptitude topic has 30 questions per difficulty, enough for a full practice session.
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {practiceModes.map(({ id, name: modeName, description, icon: Icon, tint }) => (
                <Link
                  key={id}
                  to={`/home/practice/${id}`}
                  className={`group flex flex-col items-start p-5 transition hover:border-violet-300 hover:shadow-md hover:shadow-violet-900/5 sm:p-6 ${panelClass}`}
                >
                  <span className={`grid size-12 place-items-center rounded-xl ${tint}`}>
                    <Icon size={24} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-extrabold">{modeName}</h3>
                  <p className="mt-1 mb-4 text-sm leading-6 text-slate-600">{description}</p>
                  <span className="mt-auto inline-flex items-center gap-2 text-sm font-bold text-violet-700 group-hover:underline">
                    Set up practice <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </section>

        <section
          id="learn-panel"
          role="tabpanel"
          aria-labelledby="learn-tab"
          tabIndex={0}
          hidden={dashboardTab !== "learn"}
          className="mt-6 scroll-mt-6"
        >
        <section aria-labelledby="lessons-heading" id="learn">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="lessons-heading" className="text-2xl font-extrabold tracking-tight">Question-solving lessons</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
              {recommendedLessons.length
                ? `Based on your goal to ${learningGoalLabels[user.learningGoal].toLowerCase()}, we’ve put the most relevant lessons first.`
                : "Explore quick methods and worked examples for numerical aptitude and logical thinking."}
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1.5 text-xs font-bold text-violet-800">
            <BookOpen size={15} aria-hidden="true" />
            {recommendedLessons.length ? "Personalized for you" : "8 topic lessons"}
          </span>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[...aptitudeLessons].sort((first, second) =>
            Number(recommendedLessons.includes(second.id)) - Number(recommendedLessons.includes(first.id))
          ).map((lesson) => {
            const isRecommended = recommendedLessons.includes(lesson.id);
            return (
              <article
                key={lesson.id}
                className={`rounded-2xl border bg-white p-5 ${isRecommended ? "border-violet-300 ring-1 ring-violet-100" : "border-violet-100"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-violet-700">
                      {lesson.area === "numerical-aptitude" ? "Numerical aptitude" : "Logical thinking"}
                    </p>
                    <h3 className="mt-1 text-lg font-extrabold">{lesson.topic}</h3>
                  </div>
                  {isRecommended && (
                    <span className="shrink-0 rounded-full bg-violet-100 px-2.5 py-1 text-[11px] font-bold text-violet-800">
                      Recommended
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{lesson.description}</p>
                <p className="mt-3 rounded-xl bg-violet-50 px-3 py-2.5 text-sm leading-6 text-violet-950">
                  <span className="font-bold">Shortcut: </span>{lesson.shortcut}
                </p>
                <Link
                  className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-violet-700 px-4 text-sm font-bold text-white hover:bg-violet-800"
                  to={`/home/lessons/${lesson.id}`}
                >
                  Open full lesson <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <details className="group mt-3">
                  <summary className="min-h-11 cursor-pointer list-none rounded-lg py-2 text-sm font-bold text-violet-700 hover:text-violet-900 [&::-webkit-details-marker]:hidden">
                    Try a worked example <span aria-hidden="true" className="ml-1 inline-block transition-transform group-open:rotate-90">›</span>
                  </summary>
                  <div className="border-t border-slate-100 pt-3">
                    <p className="text-sm leading-6">{lesson.question}</p>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      <span className="font-bold text-slate-800">Answer: </span>{lesson.answer}
                    </p>
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      </section>
        </section>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <ProgressPanel summary={summary} />
        <ActivityPanel showViewAll summary={summary} />
      </div>
    </>
  );
}

export function StudentProgress() {
  const summary = useQuizSummary();

  return (
    <>
      <h1 className="text-3xl font-black tracking-tight">My Progress</h1>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <ProgressPanel summary={summary} />
        <ActivityPanel summary={summary} />
      </div>
      <div className="mt-3"><PracticeLink /></div>
    </>
  );
}

export function StudentProfile() {
  const { user, name, initials } = useOutletContext();
  const { theme, setTheme } = useTheme();
  const age = getAge(user?.birthDate);
  const isTeacher = user?.role === "teacher";
  const summary = useQuizSummary(!isTeacher);

  return (
    <>
      <h1 className="text-3xl font-black tracking-tight">Profile</h1>
      <div className={`mt-5 grid items-start gap-5 ${isTeacher ? "max-w-5xl" : "xl:grid-cols-[minmax(18rem,0.72fr)_minmax(0,1.6fr)]"}`}>
        <section aria-label="Account details" className={`p-6 ${panelClass}`}>
          <div>
            <span aria-hidden="true" className="grid size-14 place-items-center rounded-full bg-violet-100 text-xl font-extrabold text-violet-800">{initials}</span>
            <dl className={`mt-5 grid gap-4 ${isTeacher ? "sm:grid-cols-2 xl:grid-cols-3" : ""}`}>
              <div>
                <dt className="text-sm font-medium text-slate-600">Display name</dt>
                <dd className="mt-1 wrap-anywhere font-bold">{name}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-slate-600">Email address</dt>
                <dd className="mt-1 wrap-anywhere font-bold">{user?.email || "Unavailable"}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-slate-600">Username</dt>
                <dd className="mt-1 wrap-anywhere font-bold">{user?.username ? `@${user.username}` : "Unavailable"}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-slate-600">Birthday</dt>
                <dd className="mt-1 wrap-anywhere font-bold">{formatBirthDate(user?.birthDate)}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-slate-600">Age</dt>
                <dd className="mt-1 wrap-anywhere font-bold">
                  {age == null ? "Unavailable" : `${age} years old`}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-slate-600">Gender</dt>
                <dd className="mt-1 wrap-anywhere font-bold">{genderLabels[user?.gender] || "Unavailable"}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-slate-600">Phone number</dt>
                <dd className="mt-1 wrap-anywhere font-bold">{user?.phoneNumber || "Unavailable"}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-slate-600">Phone country</dt>
                <dd className="mt-1 wrap-anywhere font-bold">{user?.phoneCountry || "Unavailable"}</dd>
              </div>
              {!isTeacher && user?.educationLevel && (
                <div>
                  <dt className="text-sm font-medium text-slate-600">Education level</dt>
                  <dd className="mt-1 wrap-anywhere font-bold">{educationLevelLabels[user.educationLevel] || user.educationLevel}</dd>
                </div>
              )}
              {!isTeacher && user?.learningGoal && (
                <div>
                  <dt className="text-sm font-medium text-slate-600">Learning goal</dt>
                  <dd className="mt-1 wrap-anywhere font-bold">{learningGoalLabels[user.learningGoal] || user.learningGoal}</dd>
                </div>
              )}
            </dl>
            <div className={`mt-6 border-t border-slate-200 pt-5 ${isTeacher ? "max-w-md" : ""}`}>
              <h2 className="text-lg font-extrabold">Appearance</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Choose how BrainBoost looks on this device.
              </p>
              <label htmlFor="theme-preference" className="mt-5 block text-sm font-medium text-slate-600">
                Website theme
              </label>
              <select
                id="theme-preference"
                value={theme}
                onChange={(event) => setTheme(event.target.value)}
                className="mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              >
                <option value="default">Default (recommended)</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Default follows your device’s appearance setting.
              </p>
            </div>
          </div>
        </section>
        {!isTeacher && <ActivityStreak summary={summary} />}
      </div>
      <footer className="mt-8 border-t border-slate-200 pt-4 text-center text-sm text-slate-600">
        © 2026 BrainBoost. All rights reserved.
      </footer>
    </>
  );
}

function PracticeOptions({ label, name, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="text-base font-extrabold">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              className="peer sr-only"
              checked={value === option}
              onChange={() => onChange(name, option)}
            />
            <span className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:border-violet-300 peer-checked:border-violet-600 peer-checked:bg-violet-100 peer-checked:text-violet-900 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-violet-700">
              {option}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function PracticeSetup() {
  const { modeId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const mode = practiceModes.find(({ id }) => id === modeId);
  if (!mode) {
    return <Navigate to="/home#practice" replace />;
  }

  const { icon: Icon, tint, topics } = mode;
  const topic = topics?.find((option) => option === searchParams.get("topic")) ?? topics?.[0];
  const difficulty = difficulties.find((option) => option === searchParams.get("difficulty")) ?? difficulties[0];
  const count = questionCounts.find((option) => option === searchParams.get("count")) ?? questionCounts[0];
  const timeMode = quizTimeModes.find((option) => option === searchParams.get("timeMode")) ?? quizTimeModes[0];

  function updateOption(name, option) {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set(name, option);
    setSearchParams(nextParams, { replace: true });
  }

  return (
    <>
      <Link className={practiceLinkClass} to="/home#practice">
        <ArrowLeft size={16} aria-hidden="true" /> Back to practice modes
      </Link>
      <section aria-labelledby="setup-heading" className={`mt-3 max-w-2xl p-6 sm:p-8 ${panelClass}`}>
        <span className={`grid size-12 place-items-center rounded-xl ${tint}`}>
          <Icon size={24} aria-hidden="true" />
        </span>
        <h1 id="setup-heading" className="mt-4 text-3xl font-black tracking-tight">{mode.name}</h1>
        <p className="mt-2 text-slate-600">{mode.description}</p>
        <div className="mt-6 space-y-5">
          {topics && <PracticeOptions label="Topic" name="topic" options={topics} value={topic} onChange={updateOption} />}
          <PracticeOptions label="Difficulty" name="difficulty" options={difficulties} value={difficulty} onChange={updateOption} />
          <PracticeOptions label="Number of questions" name="count" options={questionCounts} value={count} onChange={updateOption} />
          <PracticeOptions label="Time limit" name="timeMode" options={quizTimeModes} value={timeMode} onChange={updateOption} />
        </div>
        <Link
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-bold text-white hover:bg-violet-800"
          to={`/home/practice/${mode.id}/quiz?${new URLSearchParams({
            ...(topic ? { topic } : {}),
            difficulty,
            count,
            timeMode,
          })}`}
        >
          Start quiz <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>
    </>
  );
}
