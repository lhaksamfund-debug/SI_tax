'use client';

import { useEffect, useState } from 'react';

interface SlideItem {
  src: string;
  alt: string;
  caption: string;
  panClass: string;
}

const SLIDES: SlideItem[] = [
  {
    src: '/images/slide-1.jpg',
    alt: 'Lhak-Sam Community Outreach in Bhutan',
    caption: 'Empowering & supporting affected communities across Bhutan',
    panClass: 'origin-top-left',
  },
  {
    src: '/images/slide-2.jpg',
    alt: 'Health Education & Peer Support',
    caption: 'Peer counseling, care, and stigma-free health advocacy',
    panClass: 'origin-bottom-right',
  },
  {
    src: '/images/slide-3.jpg',
    alt: 'Youth & Community Awareness Programs',
    caption: 'Building awareness and resilience with local partners',
    panClass: 'origin-top-right',
  },
  {
    src: '/images/slide-4.jpg',
    alt: 'Lhak-Sam Support Network',
    caption: 'Every monthly contribution sustains vital community services',
    panClass: 'origin-bottom-left',
  },
  {
    src: '/images/slide-5.jpg',
    alt: 'Altruism in Action - Lhak-Sam',
    caption: 'Lhak-Sam (Altruism) • Registered PBO (CSOA/PBO-10)',
    panClass: 'origin-center',
  },
];

export function HeroKenBurns() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="relative w-full overflow-hidden bg-[#1B1F1A]">
      {SLIDES.map((slide, idx) => {
        const isActive = idx === activeIndex;
        return (
          <div
            key={slide.src}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              isActive ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
          >
            <img
              src={slide.src}
              alt={slide.alt}
              loading={idx === 0 ? 'eager' : 'lazy'}
              decoding={idx === 0 ? 'sync' : 'async'}
              fetchPriority={idx === 0 ? 'high' : 'low'}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
              className={`h-full w-full object-cover will-change-transform transition-transform duration-[6500ms] ease-out ${
                slide.panClass
              } ${isActive ? 'scale-110' : 'scale-100'}`}
            />
        </div>
        );
      })}
      {/* Rich Dark Overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/65 to-black/45" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
      {/* Overlaid Hero Content matching reference banner height */}
      <div className="relative z-10 mx-auto flex min-h-[380px] max-w-7xl flex-col justify-between px-4 py-10 text-white sm:min-h-[480px] sm:px-6 sm:py-14 lg:min-h-[540px] lg:px-8 lg:py-16">
        <div className="my-auto w-full max-w-4xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#093C5D]/90 px-3.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/25 backdrop-blur-xs sm:text-xs">
            Standing Instruction (SI) Donors • Period 2026
          </span>
          <h1
            style={{
              fontFamily: 'var(--font-oswald), sans-serif',
              fontSize: 'clamp(1.85rem, 4.8vw, 3.75rem)',
            }}
            className="mt-4 font-light leading-[1.12] tracking-wide text-white sm:mt-5"
          >
            Thank You for Standing With Us
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/90 sm:text-base">
            Your monthly Bank of Bhutan standing instruction donation directly supports HIV/AIDS care, peer counseling, and community well-being across Bhutan. Request your official annual Tax Exemption Certificate below.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="rounded-lg bg-black/45 px-4 py-2 text-xs text-white ring-1 ring-white/20 backdrop-blur-xs">
              <span className="text-white/75">CSOA Reg. No.: </span>
              <strong className="font-semibold text-white">CSOA/PBO-10</strong>
            </div>
            <div className="rounded-lg bg-black/45 px-4 py-2 text-xs text-white ring-1 ring-white/20 backdrop-blur-xs">
              <span className="text-white/75">Tax Exempt No.: </span>
              <strong className="font-semibold text-white">LAX-00012</strong>
            </div>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4">
          <p className="text-xs font-medium text-white/85">
            {SLIDES[activeIndex].caption}
          </p>
          <div className="flex items-center gap-1.5">
            {SLIDES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === activeIndex
                    ? 'w-6 bg-white'
                    : 'w-2 bg-white/45 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
