"use client";

import * as React from "react";
import { EmblemCoin, type CoinMetal } from "@/components/ui/emblem-coin";

const BRAND_COINS: Array<{
  id: string;
  label: string;
  logoSrc: string;
  topText: string;
  bottomText: string;
  leftText: string;
  rightText: string;
  tagline: string;
}> = [
  {
    id: "crest",
    label: "Royal Crest",
    logoSrc: "/assets/brand-logo.jpg",
    topText: "MAHA PANCHALOHA",
    bottomText: "FIVE METALS",
    leftText: "PURE GLOW",
    rightText: "HANDCRAFTED",
    tagline: "ROYAL SEAL",
  },
  {
    id: "collar",
    label: "Maharani Collar",
    logoSrc: "/assets/necklace-maharani.jpg",
    topText: "MAHARANI COLLAR",
    bottomText: "HERITAGE",
    leftText: "EMERALD",
    rightText: "RUBY DROP",
    tagline: "MAHA PANCHALOHA",
  },
  {
    id: "ring",
    label: "Maharaja Ring",
    logoSrc: "/assets/hero-ring.jpg",
    topText: "MAHARAJA RING",
    bottomText: "LOTUS CUT",
    leftText: "SOLID CORE",
    rightText: "ZERO FADE",
    tagline: "MAHA PANCHALOHA",
  },
  {
    id: "chakra",
    label: "Chakra Pendant",
    logoSrc: "/assets/pendant-chakra.jpg",
    topText: "SACRED CHAKRA",
    bottomText: "MANDALA",
    leftText: "5 METALS",
    rightText: "BLESSED",
    tagline: "MAHA PANCHALOHA",
  },
];

export default function MahaPanchalohaCoinShowcase() {
  const [metal, setMetal] = React.useState<CoinMetal>("gold");
  const [selected, setSelected] = React.useState(BRAND_COINS[0]);

  return (
    <section className="flex w-full flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.26em] text-[#f2cf72]">
        Royal Seal &amp; Hallmark
      </p>
      <h2 className="mt-2 font-serif text-3xl font-semibold text-[#fbf6ec] sm:text-5xl">
        Tap &amp; Spin Our Sacred Coin
      </h2>
      <p className="mt-2 max-w-xl text-sm text-[#e3d6c0] sm:text-base">
        Every Maha Panchaloha jewel carries the strength of five sacred metals. Choose our crest or any product below and tap the coin to spin it.
      </p>

      <div className="mt-6 w-full max-w-[30rem]">
        <EmblemCoin
          logoSrc={selected.logoSrc}
          topText={selected.topText}
          bottomText={selected.bottomText}
          leftText={selected.leftText}
          rightText={selected.rightText}
          tagline={selected.tagline}
          metal={metal}
          roundness={3.2}
          logoScale={1.18}
          sparkles
          spinOnClick
        />
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {BRAND_COINS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelected(item)}
            className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
              selected.id === item.id
                ? "border-[#fce69d] bg-[#fce69d] text-[#240004]"
                : "border-[#fce69d]/30 bg-black/30 text-[#e3d6c0]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {(["gold", "silver", "rose-gold", "bronze"] as CoinMetal[]).map((finish) => (
          <button
            key={finish}
            type="button"
            onClick={() => setMetal(finish)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize transition ${
              metal === finish
                ? "border-[#fce69d] bg-[#fce69d]/20 text-[#fce69d]"
                : "border-white/15 bg-black/25 text-[#e3d6c0]"
            }`}
          >
            {finish.replace("-", " ")}
          </button>
        ))}
      </div>
    </section>
  );
}
