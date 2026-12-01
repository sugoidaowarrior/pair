export function Avatar({
  name,
  src,
  className = ""
}: {
  name: string;
  src?: string | null;
  className?: string;
}) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "P";

  return (
    <span className={`avatar ${className}`.trim()}>
      {src ? <img src={src} alt="" referrerPolicy="no-referrer" /> : initials}
    </span>
  );
}
