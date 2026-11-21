import { configureStore } from "@reduxjs/toolkit";
import library from "./librarySlice";
import studio from "./studioSlice";

// App data lives here: library (videos, experiments, filters) and studio (making a video). The theme lives in React context.
export const store = configureStore({ reducer: { library, studio } });
