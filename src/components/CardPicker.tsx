"use client";

import { SPACE_CARDS, type SpaceCardId } from "@/lib/catalog";

export function CardPicker({
  value,
  onChange,
}: {
  value: SpaceCardId | "";
  onChange: (id: SpaceCardId) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-mute">Em qual card vai essa foto ou vídeo?</p>
      <div className="grid grid-cols-2 gap-2">
        {SPACE_CARDS.map((card) => {
          const on = value === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onChange(card.id)}
              className={`rounded-2xl border px-3 py-2 text-left text-sm leading-5 ${
                on ? "border-ember bg-brand-soft text-ember" : "border-line bg-white text-cream hover:border-ember/40"
              }`}
            >
              {card.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
