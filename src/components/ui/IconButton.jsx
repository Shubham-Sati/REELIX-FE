import Button from "./Button";

/** Square button with only an icon. `label` is required: it is the tooltip and the screen-reader name. */
export default function IconButton({ icon, label, variant = "ghost", ...rest }) {
  return <Button variant={variant} icon={icon} aria-label={label} title={label} {...rest} />;
}
