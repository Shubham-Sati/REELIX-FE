import { createContext } from "react";

/** Shared by the charts inside one <ChartGroup>: which things (for example videos) are pointed at or picked right now. */
export const ChartLinkContext = createContext(null);
