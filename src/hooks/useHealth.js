import { useEffect, useState } from "react";
import { fetchHealth } from "@/api/health";

/** Is the REELIX folder reachable? { status: loading | ok | missing, root } */
export default function useHealth() {
  const [health, setHealth] = useState({ status: "loading", root: "" });
  useEffect(() => {
    const controller = new AbortController();
    fetchHealth({ signal: controller.signal })
      .then((h) => setHealth({ status: h.ok ? "ok" : "missing", root: h.root }))
      .catch((err) => { if (err.name !== "AbortError") setHealth({ status: "missing", root: "" }); });
    return () => controller.abort();
  }, []);
  return health;
}
