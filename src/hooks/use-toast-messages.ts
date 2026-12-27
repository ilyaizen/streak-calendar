import { toast } from "@/hooks/use-toast";
import { useTranslations } from "next-intl";

/**
 * Translated toasts for calendar and habit mutations.
 *
 * Uses the Radix toast system (`@/components/ui/toaster`). These previously
 * called `react-hot-toast`, whose `<Toaster />` was never mounted — so none of
 * these messages ever appeared.
 */
export function useToastMessages() {
  const t = useTranslations("toast");

  return {
    calendar: {
      created: () => toast({ description: t("calendar.created") }),
      updated: () => toast({ description: t("calendar.updated") }),
      deleted: () => toast({ description: t("calendar.deleted") }),
    },
    habit: {
      created: () => toast({ description: t("habit.created") }),
      updated: () => toast({ description: t("habit.updated") }),
      deleted: () => toast({ description: t("habit.deleted") }),
    },
  };
}
