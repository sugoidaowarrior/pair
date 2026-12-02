export function Brand({ href = "/" }: { href?: string }) {
  return (
    <a href={href} className="brand" aria-label="PAIR home">
      <span className="brand-word">PAIR</span>
      <span className="brand-rule" />
      <span className="brand-sub">stock paired</span>
    </a>
  );
}
