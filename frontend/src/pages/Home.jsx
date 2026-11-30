import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Calculator,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  Clock3,
  Flame,
  Lightbulb,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  Link,
  Navigate,
  useLocation,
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
    description: "Practise addition, subtraction, multiplication, and division.",
    icon: Calculator,
    tint: "bg-violet-100 text-violet-700",
    topics: ["Mixed maths", "Addition", "Subtraction", "Multiplication", "Division"],
  },
  {
    id: "logical-thinking",
    name: "Logical Thinking",
    description: "Spot patterns, follow clues, and work out what comes next.",
    icon: Lightbulb,
    tint: "bg-amber-100 text-amber-800",
    topics: ["Mixed puzzles", "Patterns", "Number sequences"],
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

function useQuizSummary() {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    let active = true;
    fetchSummary()
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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
                {attempt.score}/{attempt.total} · {attempt.difficulty}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ActivityStreak({ summary }) {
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
  const activeDates = [...counts.keys()].map((key) => new Date(key));
  const hasActivity = (date) => (counts.get(keyFor(date)) ?? 0) > 0;
  let currentStreak = 0;
  const streakCursor = new Date(today);
  if (!hasActivity(streakCursor)) streakCursor.setDate(streakCursor.getDate() - 1);
  while (hasActivity(streakCursor)) {
    currentStreak += 1;
    streakCursor.setDate(streakCursor.getDate() - 1);
  }
  let maxStreak = 0;
  let run = 0;
  const sortedDates = [...activeDates].sort((a, b) => a - b);
  sortedDates.forEach((date, index) => {
    run = index > 0 && (date - sortedDates[index - 1]) / 86400000 === 1 ? run + 1 : 1;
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
    <section aria-labelledby="streak-heading" className="relative isolate overflow-hidden rounded-[1.5rem] border border-slate-800 bg-[#101827] p-5 text-white shadow-lg shadow-slate-900/10 sm:p-7">
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-20 size-64 rounded-full bg-violet-500/15 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 left-1/4 size-64 rounded-full bg-orange-400/10 blur-3xl" />
      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-orange-300/20 bg-orange-400/10 text-amber-300">
              <Flame size={21} aria-hidden="true" />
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
            <div className="relative aspect-square" role="img" aria-label={`Weekly practice rhythm for the past year: ${activeDays} active days, current streak ${currentStreak} days, longest streak ${maxStreak} days.`}>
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
            <div className="rounded-2xl border border-orange-300/15 bg-linear-to-br from-orange-400/15 to-rose-400/5 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-orange-200">Current streak</p>
                  <p className="mt-2 text-4xl font-black tracking-tight text-white">
                    {currentStreak}<span className="ml-2 text-base font-bold text-orange-100">{currentStreak === 1 ? "day" : "days"}</span>
                  </p>
                </div>
                <span className="grid size-11 place-items-center rounded-xl bg-orange-300/15 text-amber-300">
                  <Flame size={22} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-sm leading-6 text-orange-50/80">
                {currentStreak > 0
                  ? "You're building a great rhythm. Keep the momentum going!"
                  : "One quick practice is all it takes to start a new streak."}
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
              <p className="mt-1 text-2xl font-black text-white">{averageActiveDaysPerWeek.toFixed(1)}</p>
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
              <span className="text-xs font-semibold text-slate-400">Active days</span>
            </div>
            <div className="flex items-end gap-1.5 sm:gap-2">
              {monthlyActivityList.map((month) => {
                const maxMonthDays = Math.max(1, ...monthlyActivityList.map((item) => item.activeDays));
                const barHeight = month.activeDays === 0 ? 3 : Math.max(8, (month.activeDays / maxMonthDays) * 100);
                return (
                  <div
                    key={`${month.year}-${month.label}`}
                    className="min-w-0 flex-1 text-center"
                    title={`${month.label} ${month.year}: ${month.activeDays} active ${month.activeDays === 1 ? "day" : "days"}, ${month.rounds} ${month.rounds === 1 ? "round" : "rounds"}`}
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
                  </div>
                );
              })}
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
  const { name } = useOutletContext();
  const { hash } = useLocation();
  const practiceSection = useRef(null);
  const summary = useQuizSummary();
  const firstName = name.split(/\s+/)[0];

  useEffect(() => {
    if (hash === "#practice") {
      practiceSection.current?.scrollIntoView();
    }
  }, [hash]);

  return (
    <>
      <section aria-labelledby="welcome-heading" className="relative isolate overflow-hidden rounded-[1.75rem] bg-linear-to-br from-violet-700 via-violet-700 to-indigo-800 px-6 py-8 text-white sm:px-10 sm:py-11">
        <div className="relative z-10 max-w-xl md:max-w-[65%]">
          <h1 id="welcome-heading" className="wrap-anywhere text-3xl leading-tight font-black tracking-tight sm:text-5xl">Welcome, {firstName}!</h1>
          <p className="mt-3 max-w-md text-base leading-7 text-violet-100 sm:text-lg">
            Pick a practice mode to work on your maths, logic, or calculation speed.
          </p>
          <a href="#practice" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-violet-800 hover:bg-violet-100 sm:px-5">
            Explore practice modes <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-[36%] place-items-center md:grid">
          <div className="dashboard-hero-ring dashboard-hero-ring--outer absolute size-64 rounded-full border border-white/15" />
          <div className="dashboard-hero-ring dashboard-hero-ring--inner absolute size-52 rounded-full border border-white/20" />
          <div className="dashboard-hero-card relative grid size-32 rotate-6 place-items-center rounded-4xl border border-white/30 bg-white/15 text-white shadow-xl shadow-indigo-950/20">
            <Brain className="dashboard-hero-brain" size={76} strokeWidth={1.5} />
            <Sparkles className="dashboard-hero-sparkle absolute -top-4 -right-5 text-amber-200" size={29} />
          </div>
        </div>
      </section>

      <section aria-labelledby="practice-heading" id="practice" ref={practiceSection} className="mt-8 scroll-mt-6 sm:mt-10">
        <h2 id="practice-heading" className="text-2xl font-extrabold tracking-tight">Practice modes</h2>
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
  const summary = useQuizSummary();

  return (
    <>
      <h1 className="text-3xl font-black tracking-tight">Profile</h1>
      <div className="mt-5 grid items-start gap-5 xl:grid-cols-[minmax(18rem,0.72fr)_minmax(0,1.6fr)]">
      <section aria-label="Account details" className={`p-6 ${panelClass}`}>
        <span aria-hidden="true" className="grid size-14 place-items-center rounded-full bg-violet-100 text-xl font-extrabold text-violet-800">{initials}</span>
        <dl className="mt-5 grid gap-4">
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
          {user?.educationLevel && (
            <div>
              <dt className="text-sm font-medium text-slate-600">Education level</dt>
              <dd className="mt-1 wrap-anywhere font-bold">{educationLevelLabels[user.educationLevel] || user.educationLevel}</dd>
            </div>
          )}
          {user?.learningGoal && (
            <div>
              <dt className="text-sm font-medium text-slate-600">Learning goal</dt>
              <dd className="mt-1 wrap-anywhere font-bold">{learningGoalLabels[user.learningGoal] || user.learningGoal}</dd>
            </div>
          )}
        </dl>
        <div className="mt-6 border-t border-slate-200 pt-5">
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
      </section>
      <ActivityStreak summary={summary} />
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
        </div>
        <Link
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-violet-700 px-5 text-sm font-bold text-white hover:bg-violet-800"
          to={`/home/practice/${mode.id}/quiz?${new URLSearchParams({
            ...(topic ? { topic } : {}),
            difficulty,
          })}`}
        >
          Start quiz <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>
    </>
  );
}
