import { Check, Copy } from "lucide-react";
import Button from "./Button";
import useCopy from "@/hooks/useCopy";

/** Copies `text`. With children it is a labelled button, without it is an icon button. */
export default function CopyButton({ text, label = "Copy", children, size = "sm", variant = "ghost", ...rest }) {
  const [copied, copy] = useCopy();
  return (
    <Button size={size} variant={variant} icon={copied ? Check : Copy} onClick={(e) => { e.stopPropagation(); copy(text); }}
      aria-label={children ? undefined : label} title={copied ? "Copied" : label} {...rest}>
      {children ? (copied ? "Copied" : children) : null}
    </Button>
  );
}
