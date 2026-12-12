import Link from "next/link";

export function Empty({ title, text, action, href }: { title: string; text: string; action?: string; href?: string }) {
  return (
    <div className="sg-empty card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="sg-empty__art" src="/brand/empty-listening.svg" alt="" width={200} height={125} />
      <h2 className="sg-empty__title">{title}</h2>
      <p className="sg-empty__text">{text}</p>
      {action && href && <Link className="sg-btn sg-btn--primary sg-btn--small" href={href}>{action}</Link>}
    </div>
  );
}
