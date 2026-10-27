export function Button({ variant = "primary", className = "", type = "button", href, ...props }) {
  const styles = {
    primary: "bg-amber text-ink hover:brightness-110",
    ghost: "border border-line bg-transparent text-foam hover:bg-panel-2",
    danger: "bg-danger/15 text-danger hover:bg-danger/25",
  };
  const classes = `inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`;

  if (href) {
    return <a href={href} className={classes} {...props} />;
  }

  return (
    <button
      type={type}
      className={classes}
      {...props}
    />
  );
}

export function Field({ label, children }) {
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="font-medium text-mist">{label}</span>
      {children}
    </label>
  );
}

export const fieldClass = "w-full rounded-lg border border-line bg-ink px-3 py-2 text-sm text-foam outline-none transition placeholder:text-mist/50 focus:border-amber";

export function ErrorText({ children }) {
  if (!children) return null;
  return <p className="text-sm text-danger">{children}</p>;
}

export function PageHeader({ title, text, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {text ? <p className="mt-1 max-w-2xl text-sm text-mist">{text}</p> : null}
      </div>
      {action}
    </div>
  );
}
