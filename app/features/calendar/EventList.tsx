"use client";

import { ReactNode, useState } from "react";

import { formatSystemYear } from "@/app/lib/calendar/formatWorldDate";
import { groupEventsByYearAndMonth } from "@/app/lib/calendar/groupEventsByYearAndMonth";
import { systemYearFromUniversalYear } from "@/app/lib/calendar/systemYear";
import DateSystem from "@/app/lib/definitions/interfaces/calendar/DateSystem";
import usePendingDelete from "@/app/lib/hooks/usePendingDelete";
import ConfirmDeleteDialog from "@/app/features/records/dialogs/ConfirmDeleteDialog";
import { Button } from "@/app/components/buttons/Button";
import EventListItem from "./EventListItem";

/** What the list needs of an item: where it sorts, and a name to confirm. */
interface ListedEvent {
  startDay: number;
  title: string;
}

/** How one item is drawn: its `<li>`'s classes and test id. */
export interface EventItemAttributes {
  className: string;
  testId: string;
  /** Read by tests and styling hooks, e.g. "past" (SPEC-014 §5.5). */
  timing?: string | undefined;
}

interface EventListProps<Event extends ListedEvent> {
  /** In order of start; grouped here by the year and month they start in. */
  events: readonly Event[];
  displaySystem: DateSystem;
  itemKey: (event: Event) => string | number;
  itemAttributes: (event: Event) => EventItemAttributes;
  /** The item's read-only body — usually an `EventSummary`. */
  renderDetails: (event: Event) => ReactNode;
  /** The add (no event) or edit form; `close` ends either. */
  renderForm: (event: Event | undefined, close: () => void) => ReactNode;
  /** Whether the item has edit and delete buttons; all do when absent. */
  isEditable?: ((event: Event) => boolean) | undefined;
  onDelete: (event: Event) => Promise<void>;
  addLabel: string;
  emptyMessage: string;
}

/**
 * A chronological list of events with add, edit and delete (SPEC-014 §5.6):
 * events grouped by the year and month they start in, the year read in the
 * displayed system. Generalised from T5's world history list so the
 * campaign calendar (T6) is the same list with its own items — including
 * read-only ones (`isEditable`), the world history it shows beside its own
 * events.
 *
 * Add and edit happen inline, delete through the confirm dialog — the same
 * shape as the campaign pages' bespoke lists (ADR-0011).
 */
export default function EventList<Event extends ListedEvent>({
  events,
  displaySystem,
  itemKey,
  itemAttributes,
  renderDetails,
  renderForm,
  isEditable = () => true,
  onDelete,
  addLabel,
  emptyMessage,
}: EventListProps<Event>) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingKey, setEditingKey] = useState<string | number | null>(null);
  const { pendingDelete, setPendingDelete, isDeleting, confirmDelete } =
    usePendingDelete(onDelete, (event) => event.title);

  return (
    <div className="mt-6">
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setIsAdding(true)}>{addLabel}</Button>
      </div>

      {isAdding && (
        <div className="mb-6 rounded-md border border-rule bg-surface-alt p-4">
          {renderForm(undefined, () => setIsAdding(false))}
        </div>
      )}

      {events.length === 0 ? (
        <p>{emptyMessage}</p>
      ) : (
        groupEventsByYearAndMonth(events).map((year) => (
          <section key={year.universalYear} className="mb-8">
            <h2 className="mb-3 border-b border-rule pb-1 font-display text-xl font-semibold">
              {formatSystemYear(
                systemYearFromUniversalYear(
                  year.universalYear,
                  displaySystem.anchorYear
                ),
                displaySystem
              )}
            </h2>
            {year.months.map((month) => (
              <section key={month.monthIndex} className="mb-4">
                <h3 className="mb-2 font-display text-lg font-medium text-ink-muted">
                  {displaySystem.monthNames[month.monthIndex]}
                </h3>
                <ul className="space-y-3">
                  {month.events.map((event) => {
                    const key = itemKey(event);
                    return (
                      <EventListItem
                        key={key}
                        attributes={itemAttributes(event)}
                        isEditing={editingKey === key}
                        isEditable={isEditable(event)}
                        details={renderDetails(event)}
                        renderForm={() =>
                          renderForm(event, () => setEditingKey(null))
                        }
                        onEdit={() => setEditingKey(key)}
                        onDelete={() => setPendingDelete(event)}
                      />
                    );
                  })}
                </ul>
              </section>
            ))}
          </section>
        ))
      )}

      {pendingDelete !== null && (
        <ConfirmDeleteDialog
          name={pendingDelete.title}
          isPending={isDeleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </div>
  );
}
