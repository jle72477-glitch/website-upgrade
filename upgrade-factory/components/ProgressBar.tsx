"use client";

import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import { useEffect, useState } from "react";

type ProgressBarProps = {
  current: number;
  goal: number;
};

function clampProgress(value: number, goal: number): number {
  return Math.max(0, Math.min(value, goal));
}

export default function ProgressBar({ current, goal }: ProgressBarProps) {
  const safeGoal = Math.max(1, goal);
  const boundedCurrent = clampProgress(current, safeGoal);
  const progressPercent = (boundedCurrent / safeGoal) * 100;

  const counter = useMotionValue(0);
  const rounded = useTransform(counter, (latest) => Math.round(latest));
  const [displayedCount, setDisplayedCount] = useState(0);

  useEffect(() => {
    const unsubscribe = rounded.on("change", (value) => setDisplayedCount(value));
    return () => unsubscribe();
  }, [rounded]);

  useEffect(() => {
    const controls = animate(counter, boundedCurrent, {
      duration: 1.2,
      ease: [0.16, 1, 0.3, 1],
    });

    return () => controls.stop();
  }, [boundedCurrent, counter]);

  return (
    <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_20px_45px_-28px_rgba(15,23,42,0.24)] md:p-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#00A8E8]">Mission Progress</p>
          <p className="text-sm text-slate-500">Every completed redesign gets us one step closer to unlocking paid bookings.</p>
        </div>
        <p className="text-3xl font-black leading-none text-[#0F172A] md:text-4xl">
          {displayedCount}
          <span className="text-[#64748B]"> / {safeGoal}</span>
          <span className="block pt-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#FF7E67]">
            Websites Upgraded
          </span>
        </p>
      </div>

      <div className="relative h-8 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#FF7E67_0%,#00A8E8_100%)]"
          initial={{ width: "0%" }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
        />
        <div className="absolute inset-0 flex items-center justify-center text-xs font-extrabold uppercase tracking-[0.14em] text-[#0F172A]">
          {progressPercent.toFixed(0)}% Complete
        </div>
      </div>
    </section>
  );
}
