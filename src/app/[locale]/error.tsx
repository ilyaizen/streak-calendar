"use client";

import { Button } from "@/components/ui/button";
import { useEffect } from "react";

/**
 * Route-level error boundary. Catches render and data errors inside the locale
 * segment and offers a retry without a full reload.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container mx-auto flex max-w-md flex-col items-center gap-4 pt-32 text-center">
      <h1 className="text-lg font-semibold">Something went wrong</h1>
      <p className="text-sm text-muted-foreground">
        The page failed to load. Try again — if it keeps happening, reload the app.
      </p>
      {error.digest && (
        <p className="font-mono text-xs text-muted-foreground">Reference: {error.digest}</p>
      )}
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
