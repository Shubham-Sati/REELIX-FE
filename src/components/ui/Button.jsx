import { Link } from "react-router-dom";
import cn from "@/utils/cn";
import "./Button.css";

/**
 * The only button in the app. variant: primary | secondary | ghost | danger. size: sm | md | lg.
 * Pass `to` for an in-app link, `href` for an outside link. No children = square icon button.
 */
export default function Button({ variant = "secondary", size = "md", icon: Icon, iconRight: IconRight, to, href, active, className, children, ...rest }) {
  const classes = cn("ui-btn", `ui-btn--${variant}`, `ui-btn--${size}`, !children && "ui-btn--icon", active && "is-active", className);
  const iconSize = size === "lg" ? 16 : 14;
  const body = (
    <>
      {Icon && <Icon size={iconSize} aria-hidden="true" />}
      {children != null && children !== false && <span>{children}</span>}
      {IconRight && <IconRight size={iconSize} aria-hidden="true" />}
    </>
  );
  if (to) return <Link className={classes} to={to} {...rest}>{body}</Link>;
  if (href) return <a className={classes} href={href} {...rest}>{body}</a>;
  return <button type="button" className={classes} {...rest}>{body}</button>;
}
