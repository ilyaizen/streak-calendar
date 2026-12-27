import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useImportExport } from "@/hooks/use-import-export";
import { ArrowUpDown, Download, Upload } from "lucide-react";
import { useTranslations } from "next-intl";

/**
 * ImportExport Component
 * Provides UI and functionality for importing and exporting calendar data
 * Uses a multi-dialog approach:
 * 1. Main dialog for choosing between import/export
 * 2. Confirmation dialogs for both import and export actions
 * 3. A progress bar during chunked import (STR-04)
 */

export function ImportExport() {
  const t = useTranslations("calendar.importExport");
  // Custom hook managing all import/export state and handlers
  const {
    handleExportConfirm, // Handles the actual export operation
    handleImportConfirm, // Handles the actual import operation
    handleImportSelect, // Handles file selection for import
    importProgress, // Chunked import progress (imported/total rows, STR-04)
    setImportFile, // Sets the file to be imported
    setShowExportDialog, // Controls export confirmation dialog
    setShowImportDialog, // Controls import confirmation dialog
    setShowImportExportDialog, // Controls main dialog visibility
    showExportDialog,
    showImportDialog,
    showImportExportDialog,
  } = useImportExport();

  return (
    <>
      {/* Main Dialog: Initial import/export selection screen */}
      <Dialog open={showImportExportDialog} onOpenChange={setShowImportExportDialog}>
        <DialogTrigger asChild>
          {/* TODO: 2025-01-04 - remove or add md:hidden back one day */}
          <Button variant="ghost" size="sm" className="text-muted-foreground">
            <ArrowUpDown className="h-4 w-4" />
            {t("button")}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("title")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex flex-col gap-4">
              {/* Export button - Opens export confirmation dialog */}
              <Button onClick={() => setShowExportDialog(true)}>
                <Download className="h-4 w-4" />
                {t("export.button")}
              </Button>
              {/* Import button - Hidden file input with custom styled label */}
              <Button asChild>
                <label className="flex cursor-pointer items-center justify-center focus-within:outline-2 focus-within:outline-ring">
                  <Upload className="h-4 w-4" />
                  {t("import.button")}
                  <input
                    type="file"
                    accept=".json"
                    className="sr-only"
                    onChange={handleImportSelect}
                  />
                </label>
              </Button>
            </div>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setShowImportExportDialog(false)}>
                {t("import.cancel")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Export Confirmation Dialog */}
      <AlertDialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("export.title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("export.description")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("export.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleExportConfirm}>
              {t("export.continue")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Import Confirmation Dialog - Shown after file selection */}
      <AlertDialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("import.title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("import.description")}</AlertDialogDescription>
          </AlertDialogHeader>
          {importProgress && (
            <div className="flex flex-col gap-1">
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={importProgress.total}
                aria-valuenow={importProgress.imported}
                className="h-2 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full bg-primary transition-all"
                  style={{
                    width: `${Math.round((importProgress.imported / Math.max(importProgress.total, 1)) * 100)}%`,
                  }}
                />
              </div>
              <span className="font-mono text-xs text-muted-foreground" aria-live="polite">
                {t("import.progress", { imported: importProgress.imported, total: importProgress.total })}
              </span>
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setImportFile(null)}>{t("import.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleImportConfirm}>{t("import.continue")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
