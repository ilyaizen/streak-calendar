"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useRouter } from "@/i18n/routing";
import { useTranslations } from "next-intl";

import { Id } from "@server/convex/_generated/dataModel";

interface CalendarHabitsListProps {
  habits:
    | Array<{
        _id: Id<"habits">;
        name: string;
      }>
    | undefined;
}

export function CalendarHabitsList({ habits }: CalendarHabitsListProps) {
  const router = useRouter();
  const t = useTranslations("calendar");

  return (
    <Card className="mx-auto my-8 w-full max-w-xl border p-2 shadow-edge">
      <div className="p-4">
        <h2 className="mb-6 text-lg font-semibold">{t("habitsList.title")}</h2>
        <ul className="space-y-2">
          {habits?.map((habit) => (
            <li
              key={habit._id}
              className="flex items-center justify-between gap-2 rounded-lg bg-secondary p-3"
            >
              <span className="min-w-0 truncate">{habit.name}</span>
              <Button variant="ghost" size="sm" onClick={() => router.push(`/habits/${habit._id}`)}>
                {t("habitsList.viewDetails")}
              </Button>
            </li>
          ))}
        </ul>
        {habits?.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">{t("habitsList.empty")}</p>
        )}
      </div>
    </Card>
  );
}
