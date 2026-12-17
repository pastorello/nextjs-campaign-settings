"use client";

import { createContext } from "react";

/**
 * Closes the quick-reference panel, for a control inside it that navigates
 * ("Apri nell'elenco", SPEC-040 §5.3 step 6). The drawer provides it; outside
 * the drawer it does nothing.
 */
const QuickReferenceClose = createContext<() => void>(() => {});

export default QuickReferenceClose;
