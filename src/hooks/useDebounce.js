import { useEffect, useState } from "react";

/** The value, but only after it has stopped changing for `ms`. */
export default function useDebounce(value, ms = 180) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}
