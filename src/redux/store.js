import { configureStore } from "@reduxjs/toolkit";
import library from "./librarySlice";

// App data lives here (videos, experiments, filters). The theme lives in React context (src/context).
export const store = configureStore({ reducer: { library } });
