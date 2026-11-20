import cn from "@/utils/cn";
import "./Badge.css";

/** Small label. tone: neutral | primary | success | warning | danger. Status tones always carry an icon or word, never colour alone. */
export default function Badge({ tone = "neutral", icon: Icon, className, children, ...rest }) {
  return (
    <span className={cn("ui-badge", `ui-badge--${tone}`, className)} {...rest}>
      {Icon && <Icon size={11} aria-hidden="true" />}
      {children}
    </span>
  );
}
