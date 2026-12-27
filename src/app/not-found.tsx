import messages from "@/messages/en.json";
import Link from "next/link";

/**
 * Global 404. Also backs the `notFound()` call in the locale layout, which
 * previously fell through to the framework default. Rendered outside the
 * i18n provider, so it reads the English catalog directly.
 */
export default function NotFound() {
  const t = messages.notFound;
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 pt-32 text-center">
      <div className="flex w-full flex-col items-center gap-4 rounded-lg bg-card p-8 shadow-edge">
        <h1 className="text-xl font-semibold tracking-tight">{t.title}</h1>
        <p className="text-sm text-muted-foreground">{t.description}</p>
        <Link
          href="/"
          className="text-sm font-medium text-coral underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {t.backHome}
        </Link>
      </div>
    </div>
  );
}
