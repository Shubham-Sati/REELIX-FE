import cn from "@/utils/cn";
import "./PhoneFrame.css";

/** A phone-shaped frame (9:16) for showing a Short. */
export default function PhoneFrame({ className, children, ...rest }) {
  return (
    <div className={cn("ui-phone", className)} {...rest}>
      <div className="ui-phone__screen">{children}</div>
    </div>
  );
}
