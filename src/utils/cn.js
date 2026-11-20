/** Join class names, skipping empty ones: cn("a", cond && "b") */
export default function cn(...parts) {
  return parts.filter(Boolean).join(" ");
}
