"use client";

import { useEffect, useRef } from "react";

/**
 * Client-only visual effects for the IELTS Reading landing page:
 *  - background canvas with floating particles
 *  - sticky-nav "scrolled" toggle
 *  - on-scroll reveal animation
 *
 * The effects are scoped to a wrapper element passed via `containerSelector`
 * so they don't reach into the rest of the site.
 */
export default function IeltsReadingEffects({
  containerSelector,
}: {
  containerSelector: string;
}) {
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const container = document.querySelector<HTMLElement>(containerSelector);
    if (!container) return;

    // ---------- Sticky nav ----------
    const navEl = container.querySelector<HTMLElement>(".ielts-nav");
    const onScroll = () => {
      if (!navEl) return;
      navEl.classList.toggle("scrolled", window.scrollY > 60);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // ---------- Reveal observer ----------
    const reveals = container.querySelectorAll<HTMLElement>(".ielts-reveal");
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("up");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    reveals.forEach((el) => obs.observe(el));

    // ---------- Particle canvas ----------
    const canvas = container.querySelector<HTMLCanvasElement>("canvas.ielts-bg");
    type Particle = {
      x: number;
      y: number;
      r: number;
      dx: number;
      dy: number;
      alpha: number;
      gold: boolean;
    };
    let particles: Particle[] = [];
    let W = 0;
    let H = 0;
    let ctx: CanvasRenderingContext2D | null = null;

    function resize() {
      if (!canvas) return;
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    }

    function drawParticles() {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, W, H);
      particles.forEach((p) => {
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx!.fillStyle = p.gold
          ? `rgba(232,197,109,${p.alpha})`
          : `rgba(56,189,248,${p.alpha * 0.5})`;
        ctx!.fill();
        p.x += p.dx;
        p.y += p.dy;
        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H;
        if (p.y > H) p.y = 0;
      });
      rafRef.current = requestAnimationFrame(drawParticles);
    }

    if (canvas) {
      ctx = canvas.getContext("2d");
      if (ctx) {
        resize();
        for (let i = 0; i < 80; i += 1) {
          particles.push({
            x: Math.random() * (W || 2000),
            y: Math.random() * (H || 1200),
            r: Math.random() * 1.5 + 0.3,
            dx: (Math.random() - 0.5) * 0.25,
            dy: (Math.random() - 0.5) * 0.25,
            alpha: Math.random() * 0.5 + 0.1,
            gold: Math.random() > 0.6,
          });
        }
        window.addEventListener("resize", resize);
        rafRef.current = requestAnimationFrame(drawParticles);
      }
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      obs.disconnect();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      particles = [];
    };
  }, [containerSelector]);

  return null;
}
