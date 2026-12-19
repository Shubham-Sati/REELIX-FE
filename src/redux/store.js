import { configureStore } from "@reduxjs/toolkit";
import library from "./librarySlice";
import studio from "./studioSlice";
import extras from "./extrasSlice";
import channels from "./channelSlice";

// App data lives here: library (videos, experiments, filters) studio (making a video), extras (thumbnail choices, Hindi version, clips)
// and channels (the list and the open channel). The theme lives in React context.
export const store = configureStore({ reducer: { library, studio, extras, channels } });
