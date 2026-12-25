'use client';

import { useEffect, useRef, useState } from 'react';

const STEPS = [
  {
    step: '01',
    title: 'Submit Donor Details',
    description:
      'Fill in your CID, monthly contribution, and email address.',
    cardBg: 'bg-[#E9EFEA] border-[#C8D6CB]',
    badgeBg: 'bg-[#093C5D] text-white',
    delay: '0ms',
  },
  {
    step: '02',
    title: 'Bank SI Verification',
    description:
      'Lhak-Sam secretariat verifies your monthly BoB standing instruction statement.',
    cardBg: 'bg-[#EEF1F6] border-[#CBD4E1]',
    badgeBg: 'bg-[#093C5D] text-white',
    delay: '150ms',
  },
  {
    step: '03',
    title: 'Receive Signed PDF',
    description:
      'Your official signed and sealed certificate (12-month total) is emailed directly to you.',
    cardBg: 'bg-[#F5EFE6] border-[#DFD3C1]',
    badgeBg: 'bg-[#093C5D] text-white',
    delay: '300ms',
  },
];

export function HowItWorksCards() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className="rounded-2xl border border-slate-200/90 bg-[#F1F3F7] p-6 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-[#093C5D]">How It Works</h3>
        <span className="rounded-full bg-[#093C5D] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
          3 Simple Steps
        </span>
      </div>
      <div className="mt-4 space-y-3">
        {STEPS.map((item) => (
          <div
            key={item.step}
            style={{
              clipPath: visible
                ? 'inset(0% 0% 0% 0% round 14px)'
                : 'inset(0% 0% 100% 0% round 14px)',
              opacity: visible ? 1 : 0,
              transform: visible ? 'translateY(0px)' : 'translateY(14px)',
              transitionProperty: 'clip-path, opacity, transform',
              transitionDuration: '700ms',
              transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
              transitionDelay: item.delay,
            }}
            className={`rounded-xl border p-4 shadow-2xs ${item.cardBg}`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${item.badgeBg}`}
              >
                {item.step}
              </span>
              <div>
                <h4 className="text-xs font-bold text-[#093C5D]">
                  {item.title}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  {item.description}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 border-t border-slate-200/90 pt-4 text-xs text-slate-600">
        <div className="font-semibold text-[#093C5D]">Need Assistance?</div>
        <div className="mt-1 leading-relaxed">
          Forgot your exact monthly amount? Enter your best estimate—our secretariat verifies and corrects it against bank records before issuing.
        </div>
        <div className="mt-2.5">
          Call <strong className="text-[#093C5D]">02-3337687</strong> or email{' '}
          <a
            href="mailto:lhaksamfund@gmail.com"
            className="font-medium text-[#093C5D] underline"
          >
            lhaksamfund@gmail.com
          </a>
        </div>
      </div>
    </div>
  );
}
