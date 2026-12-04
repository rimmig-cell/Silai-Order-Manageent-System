"use client";

import {
  Clock,
  FileText,
  Hand,
  Heart,
  Package,
  Phone,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import type { Suggestion, SuggestionTopic } from "@/features/messages/suggestions";
import { cn } from "@/lib/utils";

const TOPICS: Record<SuggestionTopic, { icon: LucideIcon; color: string }> = {
  greeting: { icon: Hand, color: "text-amber-600" },
  reply: { icon: Clock, color: "text-sky-600" },
  products: { icon: Package, color: "text-lime-700" },
  delivery: { icon: Truck, color: "text-violet-600" },
  call: { icon: Phone, color: "text-teal-600" },
  thanks: { icon: Heart, color: "text-rose-600" },
  quotation: { icon: FileText, color: "text-emerald-700" },
  payment: { icon: Wallet, color: "text-orange-600" },
};

/**
 * Compact pills for ready-made Arabic messages, with a one-message preview above them showing the
 * Arabic and its English meaning for whichever pill is pointed at, focused or chosen.
 */
export function QuickReplies({
  id,
  open,
  suggestions,
  selected,
  onPick,
}: {
  id: string;
  open: boolean;
  suggestions: Suggestion[];
  /** The text now in the message box, so its pill can be marked. */
  selected: string;
  onPick: (text: string) => void;
}) {
  const [pointed, setPointed] = useState<string | null>(null);
  const preview = suggestions.find((item) => item.text === (pointed ?? selected));

  return (
    <div id={id} hidden={!open} className="bg-wa-bar shrink-0 border-t px-3 pt-2">
      <div
        aria-hidden
        className="flex h-11 flex-col justify-center rounded-lg bg-white/80 px-3 leading-tight"
      >
        {preview ? (
          <>
            <p lang="ar" dir="rtl" className="truncate text-sm font-medium">
              {preview.text}
            </p>
            <p className="text-muted-foreground truncate text-[11px]">{preview.meaning}</p>
          </>
        ) : (
          <p className="text-muted-foreground flex items-center justify-between gap-3 text-xs">
            <span className="truncate">Point at a reply to preview it</span>
            <span lang="ar" dir="rtl">
              ردود سريعة
            </span>
          </p>
        )}
      </div>

      <ul
        aria-label="Suggested messages in Arabic"
        className="relative flex max-h-[4.75rem] flex-wrap gap-1.5 overflow-y-auto py-2"
      >
        {suggestions.map((suggestion) => {
          const { icon: Icon, color } = TOPICS[suggestion.topic];
          const chosen = selected === suggestion.text;
          const filled = chosen || suggestion.featured;
          return (
            <li key={suggestion.text}>
              <button
                type="button"
                title={suggestion.meaning}
                aria-pressed={chosen}
                onClick={() => onPick(suggestion.text)}
                onMouseEnter={() => setPointed(suggestion.text)}
                onMouseLeave={() => setPointed(null)}
                onFocus={() => setPointed(suggestion.text)}
                onBlur={() => setPointed(null)}
                className={cn(
                  "focus-visible:ring-ring/50 flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium shadow-sm transition-colors focus-visible:ring-3 focus-visible:outline-none",
                  filled
                    ? "bg-wa-header border-wa-header text-white"
                    : "hover:bg-wa-out hover:border-wa-send bg-white",
                  chosen && "ring-wa-send/40 ring-2",
                )}
              >
                <Icon className={cn("size-3.5", filled ? "text-white" : color)} aria-hidden />
                {suggestion.title}
                <span lang="ar" className="sr-only">
                  {" "}
                  {suggestion.text}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
