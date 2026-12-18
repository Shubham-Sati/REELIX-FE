import { configureStore } from "@reduxjs/toolkit";
import library from "./librarySlice";
import studio from "./studioSlice";
import extras from "./extrasSlice";

// App data lives here: library (videos, experiments, filters) studio (making a video) and extras (thumbnail choices, Hindi version, clips). The theme lives in React context.
export const store = configureStore({ reducer: { library, studio, extras } });
