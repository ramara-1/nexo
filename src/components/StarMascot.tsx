"use client";

import { useEffect, useState } from "react";
import { formatStars } from "@/lib/stars";

export function StarMascot({ stars = 0 }: { stars?: number }) {
  const [jump, setJump] = useState(false);

  useEffect(() => {
    function hop() {
      setJump(false);
      requestAnimationFrame(() => {
        setJump(true);
        window.setTimeout(() => setJump(false), 720);
      });
    }

    if (sessionStorage.getItem("nexo-star-jump") === "1") {
      sessionStorage.removeItem("nexo-star-jump");
      hop();
    }

    window.addEventListener("nexo:posted", hop);
    return () => window.removeEventListener("nexo:posted", hop);
  }, []);

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute left-[33.4%] top-[4.6%] z-[5] h-[34.2%] w-[33.2%] rounded-[50%] bg-[#f7f8fa] [filter:saturate(1.22)_contrast(1.06)_brightness(1.03)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-[59%] top-[27%] z-[5] h-[13%] w-[13%] rounded-[50%] bg-[#f7f8fa] [filter:saturate(1.22)_contrast(1.06)_brightness(1.03)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-[31%] top-[29%] z-[5] h-[10%] w-[10%] rounded-[50%] bg-[#f7f8fa] [filter:saturate(1.22)_contrast(1.06)_brightness(1.03)]"
      />
      <div
        aria-hidden
        className={`pointer-events-none absolute left-1/2 top-[7.6%] z-[6] w-[28%] ${
          jump ? "star-mascot-jump" : "star-mascot-float"
        }`}
      >
        <div className="relative">
          <img
            src="/estrela-capa.png?v=4"
            alt=""
            className="relative block w-full select-none"
            draggable={false}
          />
          <svg
            viewBox="0 0 80 36"
            className="absolute left-1/2 top-[46%] w-[38%] -translate-x-1/2 -translate-y-1/2 overflow-visible"
          >
            <g className="star-blink">
              <ellipse cx="24" cy="18" rx="13" ry="14.5" fill="#fff" />
              <ellipse cx="56" cy="18" rx="13" ry="14.5" fill="#fff" />
              <g className="star-pupils">
                <circle cx="24" cy="22" r="5.6" fill="#1b1833" />
                <circle cx="56" cy="22" r="5.6" fill="#1b1833" />
                <circle cx="26.4" cy="19.4" r="1.6" fill="#fff" />
                <circle cx="58.4" cy="19.4" r="1.6" fill="#fff" />
              </g>
            </g>
          </svg>
          <div
            className="absolute left-1/2 top-[86%] z-[7] min-w-[28%] -translate-x-1/2 rounded-full bg-ember px-2 py-0.5 text-center text-[clamp(10px,2.1vw,16px)] font-semibold leading-none text-white shadow-sm"
            title={`${stars} ${stars === 1 ? "estrela" : "estrelas"}`}
          >
            {formatStars(stars)}
          </div>
        </div>
      </div>
    </>
  );
}
