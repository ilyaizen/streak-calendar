"use client";

import { useConvexAuth } from "convex/react";
import { PropsWithChildren } from "react";

/**
 * Renders its children only while the visitor is signed in. Renders nothing
 * while the session is still loading.
 */
export function Authenticated({ children }: PropsWithChildren) {
  const { isAuthenticated } = useConvexAuth();
  return isAuthenticated ? <>{children}</> : null;
}

/**
 * Renders its children only once the session is known to be signed out.
 */
export function Unauthenticated({ children }: PropsWithChildren) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  return !isLoading && !isAuthenticated ? <>{children}</> : null;
}
