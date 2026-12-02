import { ORDER_EVENT_LABELS } from "@/features/orders/constants";
import type { OrderEvent } from "@/features/orders/types";
import { formatDateTime } from "@/lib/date";

/** Append-only history of an order: who did what, and when (UAE time). */
export function OrderHistory({ events }: { events: OrderEvent[] }) {
  if (events.length === 0) return null;

  return (
    <section
      aria-labelledby="history-heading"
      className="bg-card shadow-soft rounded-3xl border p-6"
    >
      <h2 id="history-heading" className="font-display mb-4 text-xl font-semibold">
        History
      </h2>
      <ol className="relative grid gap-5 border-l pl-6">
        {events.map((event) => (
          <li key={event.id} className="relative">
            <span
              aria-hidden
              className="bg-primary ring-card absolute top-1.5 -left-[1.9rem] size-2.5 rounded-full ring-4"
            />
            <p className="font-medium">{ORDER_EVENT_LABELS[event.event]}</p>
            <p className="text-muted-foreground text-xs">
              {formatDateTime(event.at)} · {event.actorName}
            </p>
            {event.comment ? (
              <p className="mt-1 text-sm whitespace-pre-wrap">{event.comment}</p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
