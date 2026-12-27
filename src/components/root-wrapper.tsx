"use client";

import { AppFooter } from "@/components/app-footer";
import { AppHeader } from "@/components/app-header";
import { MotionWrapper } from "@/components/motion-wrapper";
import { AnimatePresence } from "framer-motion";

/**
 * Root application wrapper component that provides core functionality:
 * - Page transition animations
 * - Consistent layout structure
 *
 * Theme management lives in `src/app/providers.tsx` and the `<Toaster />` in
 * `src/app/[locale]/layout.tsx`; both were previously mounted twice.
 */

/**
 * Props interface for the RootWrapper component
 */
interface RootWrapperProps {
  /** Application content to be wrapped */
  children: React.ReactNode;
}

/**
 * Root wrapper component that provides application-wide layout.
 * Handles animations and layout structure, including header and footer.
 */
export function RootWrapper({ children }: RootWrapperProps) {
  return (
    <div className="flex min-h-screen w-full flex-col">
      {/* Application header with navigation */}
      <AppHeader />

      {/* Main content with page transition animations */}
      <AnimatePresence mode="wait">
        <MotionWrapper>{children}</MotionWrapper>
      </AnimatePresence>

      {/* Application footer with credits */}
      <AppFooter />
    </div>
  );
}
