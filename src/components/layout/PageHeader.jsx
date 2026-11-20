import "./layout.css";

/** Title row at the top of a page: title, small subtitle, badges next to the title, actions on the right. */
export default function PageHeader({ title, subtitle, badges, actions }) {
  return (
    <div className="page-head">
      <div className="grow">
        <div className="row-wrap">
          <h1>{title}</h1>
          {badges}
        </div>
        {subtitle && <p className="page-head__sub">{subtitle}</p>}
      </div>
      {actions && <div className="row-wrap page-head__actions">{actions}</div>}
    </div>
  );
}
