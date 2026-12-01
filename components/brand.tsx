import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="brand" aria-label="PAIR home">
      <span className="brand-word">PAIR</span>
      <span className="brand-rule" />
      <span className="brand-sub">stock paired</span>
    </Link>
  );
}
