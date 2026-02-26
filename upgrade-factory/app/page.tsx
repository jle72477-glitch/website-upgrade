import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import ProgressBar from "@/components/ProgressBar";
import {
  COMMUNITY_MISSION_GOAL,
  getCommunityMissionSnapshot,
  isMissionComplete,
} from "@/lib/community";

export const dynamic = "force-dynamic";

const headingFont = Outfit({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-outfit",
});

const bodyFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const FALLBACK_AFTER_IMAGE =
  "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=80";

function buildCalendarPreview() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const cells: Array<number | null> = Array.from({ length: firstWeekday }, () => null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(day);
  }

  return { monthLabel, cells };
}

export default async function HomePage() {
  const { completedCount, projects } = await getCommunityMissionSnapshot(24);
  const missionComplete = isMissionComplete(completedCount);
  const progressRemaining = Math.max(0, COMMUNITY_MISSION_GOAL - completedCount);
  const { monthLabel, cells } = buildCalendarPreview();

  return (
    <main
      className={`${headingFont.variable} ${bodyFont.variable} min-h-screen bg-white text-[#0F172A]`}
      style={{ fontFamily: "var(--font-jakarta), sans-serif" }}
    >
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-28 -left-24 h-72 w-72 rounded-full bg-[#FF7E67]/15 blur-3xl" />
        <div className="absolute top-20 right-[-6rem] h-80 w-80 rounded-full bg-[#00A8E8]/15 blur-3xl" />
      </div>

      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[linear-gradient(135deg,#FF7E67,#00A8E8)] text-lg font-black text-white">
              100
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#00A8E8]">Community Mission</p>
              <p className="font-bold" style={{ fontFamily: "var(--font-outfit), sans-serif" }}>
                UpgradeFactory
              </p>
            </div>
          </div>
          <Link
            href="#locked-booking"
            className="rounded-full bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#1E293B]"
          >
            View Locked Portal
          </Link>
        </div>
      </header>

      <section className="mx-auto grid w-full max-w-6xl gap-8 px-5 py-10 md:px-8 md:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div>
          <p className="mb-3 inline-flex rounded-full bg-[#FF7E67]/15 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#FF7E67]">
            Community Block Party Mission
          </p>
          <h1
            className="text-4xl font-extrabold leading-[1.05] tracking-[-0.02em] sm:text-5xl lg:text-6xl"
            style={{ fontFamily: "var(--font-outfit), sans-serif" }}
          >
            I&apos;m Upgrading 100 Local Businesses For Free.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 md:text-lg">
            Before I take a single paid client, I am giving back to my community by modernizing 100 outdated
            websites. Follow the journey.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#wall-of-fame"
              className="rounded-full bg-[#00A8E8] px-5 py-3 text-sm font-bold text-white shadow-[0_12px_24px_-14px_rgba(0,168,232,0.8)] transition hover:bg-[#0096ce]"
            >
              Explore The Wall of Fame
            </a>
            <a
              href="#locked-booking"
              className="rounded-full border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
            >
              See Booking Lock
            </a>
          </div>
        </div>

        <ProgressBar current={completedCount} goal={COMMUNITY_MISSION_GOAL} />
      </section>

      <section className="border-y border-slate-200 bg-[#F8FAFC]">
        <div className="mx-auto grid w-full max-w-6xl gap-4 px-5 py-6 md:grid-cols-3 md:px-8">
          <article className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-[0.13em] text-[#00A8E8]">Completed So Far</p>
            <p className="mt-1 text-3xl font-extrabold" style={{ fontFamily: "var(--font-outfit), sans-serif" }}>
              {completedCount}
            </p>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-[0.13em] text-[#FF7E67]">Remaining To Unlock</p>
            <p className="mt-1 text-3xl font-extrabold" style={{ fontFamily: "var(--font-outfit), sans-serif" }}>
              {progressRemaining}
            </p>
          </article>
          <article className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-[0.13em] text-[#0F172A]">Portal Status</p>
            <p className="mt-1 text-lg font-extrabold" style={{ fontFamily: "var(--font-outfit), sans-serif" }}>
              {missionComplete ? "Unlocked" : "Locked Until 100"}
            </p>
          </article>
        </div>
      </section>

      <section id="wall-of-fame" className="mx-auto w-full max-w-6xl px-5 py-12 md:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#00A8E8]">Wall of Fame</p>
            <h2
              className="mt-1 text-3xl font-extrabold tracking-[-0.02em] md:text-4xl"
              style={{ fontFamily: "var(--font-outfit), sans-serif" }}
            >
              Local Business Makeovers Completed
            </h2>
          </div>
          <p className="max-w-lg text-sm leading-relaxed text-slate-600">
            Every card represents a real community upgrade. As each project lands, this wall updates and the mission
            bar climbs.
          </p>
        </div>

        {projects.length > 0 ? (
          <div className="columns-1 [column-gap:1.1rem] md:columns-2 lg:columns-3">
            {projects.map((project) => (
              <article
                key={project.id}
                className="mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_35px_-30px_rgba(15,23,42,0.45)]"
              >
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element -- user-provided URLs are not pre-whitelisted for next/image */}
                  <img
                    src={project.afterImageUrl || FALLBACK_AFTER_IMAGE}
                    alt={`${project.businessName} redesign preview`}
                    className="h-56 w-full object-cover"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-[#0F172A]/90 px-3 py-1 text-xs font-bold uppercase tracking-[0.13em] text-white">
                    Project #{project.projectNumber} Completed
                  </span>
                </div>
                <div className="space-y-3 p-4">
                  <h3 className="text-xl font-extrabold leading-tight" style={{ fontFamily: "var(--font-outfit), sans-serif" }}>
                    {project.businessName}
                  </h3>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                    Before website:
                    <a
                      href={project.beforeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-1 break-all font-semibold text-[#00A8E8] underline decoration-[#00A8E8]/40 underline-offset-2"
                    >
                      {project.beforeUrl}
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
            <p className="text-sm font-semibold text-slate-600">No community projects published yet.</p>
            <p className="mt-2 text-sm text-slate-500">
              The wall automatically populates as soon as new free redesigns are completed.
            </p>
          </div>
        )}
      </section>

      <section id="locked-booking" className="mx-auto w-full max-w-6xl px-5 pb-16 md:px-8">
        <div className="mb-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF7E67]">Paid Booking Portal</p>
          <h2
            className="mt-1 text-3xl font-extrabold tracking-[-0.02em] md:text-4xl"
            style={{ fontFamily: "var(--font-outfit), sans-serif" }}
          >
            Booking Engine Stays Locked Until The Community Goal Is Hit
          </h2>
        </div>

        <div className="relative overflow-hidden rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-[0_24px_44px_-28px_rgba(15,23,42,0.35)] md:p-7">
          <div className="mb-4 rounded-2xl border border-[#FF7E67]/35 bg-[#FF7E67]/12 px-4 py-3 text-sm font-bold text-[#7C2D12]">
            🔒 PAID BOOKINGS LOCKED. This portal will automatically unlock the moment I hit 100 community upgrades.
          </div>

          <div className="grid gap-5 lg:grid-cols-[1fr_1.05fr]">
            <article className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-slate-700">{monthLabel}</h3>
                <div className="flex gap-2 text-xs font-bold text-slate-500">
                  <span className="rounded-md border border-slate-300 px-2 py-1">Prev</span>
                  <span className="rounded-md border border-slate-300 px-2 py-1">Next</span>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                {DAY_LABELS.map((label) => (
                  <div key={label} className="py-1">
                    {label}
                  </div>
                ))}
                {cells.map((day, index) => (
                  <div
                    key={`${day ?? "empty"}-${index}`}
                    className={`rounded-lg py-2 text-sm font-semibold ${
                      day === null
                        ? "bg-transparent"
                        : day % 6 === 0
                          ? "bg-slate-200 text-slate-400 line-through"
                          : "bg-white text-slate-700"
                    }`}
                  >
                    {day ?? ""}
                  </div>
                ))}
              </div>
            </article>

            <article className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="text-base font-extrabold" style={{ fontFamily: "var(--font-outfit), sans-serif" }}>
                Booking Form (Currently Locked)
              </h3>
              <p className="mt-1 text-sm text-slate-500">The full paid checkout flow appears here once the mission is complete.</p>
              <div className="mt-4 space-y-3">
                <label className="block text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                  Current Website URL
                  <input
                    disabled
                    placeholder="https://yourbusiness.com"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-400"
                  />
                </label>
                <label className="block text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                  Your Email
                  <input
                    disabled
                    placeholder="owner@business.com"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-400"
                  />
                </label>
                <label className="block text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                  Notes
                  <textarea
                    disabled
                    rows={4}
                    placeholder="What should we improve first?"
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-400"
                  />
                </label>
                <button
                  disabled
                  className="w-full rounded-xl bg-slate-300 px-4 py-3 text-sm font-extrabold uppercase tracking-[0.12em] text-slate-500"
                >
                  Checkout Locked
                </button>
              </div>
            </article>
          </div>

          {!missionComplete && (
            <div className="absolute inset-0 z-20 grid place-items-center rounded-[1.75rem] border border-white/60 bg-white/55 p-6 backdrop-blur-md">
              <div className="max-w-2xl rounded-3xl border border-white/70 bg-white/70 p-6 text-center shadow-[0_16px_28px_-22px_rgba(15,23,42,0.5)]">
                <p className="mb-2 text-5xl leading-none">🔒</p>
                <p
                  className="text-xl font-extrabold leading-tight text-[#0F172A]"
                  style={{ fontFamily: "var(--font-outfit), sans-serif" }}
                >
                  PAID BOOKINGS LOCKED. This portal will automatically unlock the moment I hit 100 community upgrades.
                </p>
                <p className="mt-3 text-sm font-semibold text-slate-600">
                  Current progress: {completedCount} / {COMMUNITY_MISSION_GOAL} free upgrades completed.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
