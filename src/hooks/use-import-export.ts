import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { format } from "date-fns";
import { useState } from "react";

import { api } from "@server/convex/_generated/api";

import { useToast } from "@/hooks/use-toast";

import { countImportCompletions, parseImportFile } from "./import-file";

/**
 * Custom hook for handling calendar data import/export functionality.
 * Manages dialog states and provides methods for importing/exporting JSON data.
 *
 * Import is chunked (STR-04): calendars + habits land in the public
 * `importData` mutation, which returns per-habit completion timestamps; the
 * client then writes history through `importCompletionsChunk` in bounded
 * slices with progress and per-chunk retry, so large accounts round-trip
 * instead of being rejected by the import caps.
 */

const CHUNK_SIZE = 1000; // must stay <= COMPLETIONS_PER_CHUNK on the backend
const CHUNK_RETRIES = 3;

export function useImportExport() {
  const { isAuthenticated } = useConvexAuth();
  const { toast } = useToast();
  // Dialog visibility states
  const [showImportExportDialog, setShowImportExportDialog] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  // Currently selected file for import
  const [importFile, setImportFile] = useState<File | null>(null);
  // Chunked-import progress: rows written / rows to write (null when idle)
  const [importProgress, setImportProgress] = useState<{
    imported: number;
    total: number;
  } | null>(null);

  // Fetch data when authenticated
  const calendarsAndHabits = useQuery(
    api.calendar_sync.exportCalendarsAndHabits,
    isAuthenticated ? undefined : "skip"
  );
  const completions = useQuery(
    api.calendar_sync.exportCompletions,
    isAuthenticated ? undefined : "skip"
  );

  /**
   * Fail loudly before any file is produced (STR-02): a failed history
   * retrieval must surface as an error toast, never as a plausible-but-empty
   * export file — that file is the user's only backup path.
   */
  const handleExportConfirm = async () => {
    setShowExportDialog(false);

    // A null result while authenticated means the backend refused the export.
    if (calendarsAndHabits === null) {
      toast({
        title: "Export failed",
        description: "Failed to fetch calendars from the server",
        variant: "destructive",
      });
      return;
    }
    if (completions === null) {
      toast({
        title: "Export failed",
        description: "Failed to fetch completion history from the server",
        variant: "destructive",
      });
      return;
    }
    if (!calendarsAndHabits?.calendars || !completions?.completionsByHabit) {
      toast({
        title: "Export failed",
        description: "Export data is still loading — try again in a moment",
        variant: "destructive",
      });
      return;
    }

    if (!calendarsAndHabits.calendars.length) {
      toast({
        title: "Export failed",
        description: "No calendars found to export",
        variant: "destructive",
      });
      return;
    }

    try {
      const data = calendarsAndHabits.calendars.map((calendar) => ({
        ...calendar,
        habits: calendar.habits.map((habit) => ({
          name: habit.name,
          position: habit.position,
          timerDuration: habit.timerDuration,
          completions: completions.completionsByHabit[encodeURIComponent(habit.name)] || [],
        })),
      }));

      const blob = new Blob([JSON.stringify({ calendars: data }, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `streak-calendar-export-${format(new Date(), "yyyy-MM-dd")}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      toast({
        title: "Export failed",
        description: "Failed to create export file",
        variant: "destructive",
      });
    }
  };

  /**
   * Handles file selection for import.
   * Updates the importFile state and shows the import confirmation dialog.
   */
  const handleImportSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImportFile(file);
      setShowImportDialog(true);
    }
    e.target.value = "";
  };

  /**
   * Processes the selected file for import (STR-04):
   * 1. `importData` creates calendars + habits in one transaction and returns
   *    per-habit completion timestamps.
   * 2. Timestamps are written back through `importCompletionsChunk` in slices
   *    of CHUNK_SIZE, with a progress indicator and up to CHUNK_RETRIES
   *    retries per slice. Parse errors above are terminal and never retried.
   */
  const handleImportConfirm = async () => {
    if (!importFile) return;

    const finish = () => {
      setImportProgress(null);
      setImportFile(null);
      setShowImportDialog(false);
    };

    if (!isAuthenticated) {
      toast({
        title: "Import failed",
        description: "Not signed in",
        variant: "destructive",
      });
      finish();
      return;
    }

    // Parsing runs away from the React state path so a malformed file can
    // throw without ever touching component state; rejection maps to one toast.
    const importText = await importFile.text();
    const parsedImportFile = parseImportPromise();
    if (parsedImportFile === null) {
      toast({
        title: "Import failed",
        description: "Invalid file format",
        variant: "destructive",
      });
      finish();
      return;
    }

    try {
      const total = countImportCompletions(parsedImportFile);
      setImportProgress(total > 0 ? { imported: 0, total } : null);

      // 1. Calendars + habits; the backend hands back the history to chunk.
      const result = await importData({ data: parsedImportFile });
      if (!result) {
        throw new Error("Import was rejected by the server");
      }

      // 2. Chunked history write with progress and bounded retry per slice.
      let imported = 0;
      for (const habit of result.habits) {
        for (let offset = 0; offset < habit.completedAt.length; offset += CHUNK_SIZE) {
          const slice = habit.completedAt.slice(offset, offset + CHUNK_SIZE);
          let retries = 0;
          for (;;) {
            try {
              const chunk = await importCompletionsChunk({
                habitId: habit.habitId,
                completedAt: slice,
              });
              imported += chunk.imported;
              break;
            } catch (error) {
              retries += 1;
              if (retries >= CHUNK_RETRIES) {
                throw error;
              }
            }
          }
          setImportProgress({ imported, total });
        }
      }

      toast({
        title: "Import successful",
        description:
          imported > 0
            ? `Your data has been imported (${imported} completions)`
            : "Your data has been imported",
      });
    } catch {
      toast({
        title: "Import failed",
        description: "Failed to import data — try again",
        variant: "destructive",
      });
    }
    finish();

    function parseImportPromise() {
      try {
        return parseImportFile(JSON.parse(importText));
      } catch {
        return null;
      }
    }
  };

  const importData = useMutation(api.calendar_sync.importData);
  const importCompletionsChunk = useMutation(api.calendar_sync.importCompletionsChunk);

  return {
    // Dialog visibility controls
    showImportExportDialog,
    setShowImportExportDialog,
    showExportDialog,
    setShowExportDialog,
    showImportDialog,
    setShowImportDialog,
    // Import file state
    importFile,
    setImportFile,
    // Chunked-import progress (imported/total completion rows), null when idle
    importProgress,
    // Handler functions
    handleExportConfirm,
    handleImportSelect,
    handleImportConfirm,
  };
}
