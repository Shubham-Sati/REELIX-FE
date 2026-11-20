import { Moon, Sun } from "lucide-react";
import { IconButton } from "@/components/ui";
import useTheme from "@/hooks/useTheme";

/** One-click switch between light and dark (the palette stays the same). */
export default function ThemeToggle(props) {
  const { resolved, toggleMode } = useTheme();
  const dark = resolved.mode === "dark";
  return <IconButton icon={dark ? Sun : Moon} label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={toggleMode} {...props} />;
}
