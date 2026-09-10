import Link from "next/link";

/**
 * Global 404. Also backs the `notFound()` call in the locale layout, which
 * previously fell through to the framework default.
 */
export default function NotFound() {
  return (
    <div className="container mx-auto flex max-w-md flex-col items-center gap-4 pt-32 text-center">
      <h1 className="text-lg font-semibold">Page not found</h1>
      <p className="text-sm text-muted-foreground">That page does not exist or has moved.</p>
      <Link
        href="/"
        className="text-sm font-medium underline underline-offset-4 hover:text-foreground"
      >
        Back to home
      </Link>
    </div>
  );
}
