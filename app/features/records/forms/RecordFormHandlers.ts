"use client";

import { createContext, useContext } from "react";

export interface RecordFormHandlers {
  onCancel?: (() => void) | undefined;
  /** Where "Annulla" leads, as a link, when there is a page to go back to. */
  cancelHref?: string | undefined;
  onSaveFinished: (record: object) => void;
}

const RecordFormHandlersContext = createContext<RecordFormHandlers | null>(
  null
);

/** What a record form does on cancel and after a save, when its owner did not pass them. */
export const RecordFormHandlersProvider = RecordFormHandlersContext.Provider;

export function useRecordFormHandlers(): RecordFormHandlers | null {
  return useContext(RecordFormHandlersContext);
}
