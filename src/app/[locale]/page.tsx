import { Authenticated, Unauthenticated } from "@/components/auth-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { Activity, CalendarDays, Check, ListChecks, Palette, Smartphone, Timer } from "lucide-react";
import { useTranslations } from "next-intl";

const FEATURES = [
  { key: "markDays", icon: CalendarDays },
  { key: "calendars", icon: Palette },
  { key: "habits", icon: ListChecks },
  { key: "timer", icon: Timer },
  { key: "yearly", icon: Activity },
  { key: "devices", icon: Smartphone },
] as const;

/** Decorative month grid: 28 days, filled days form a streak with a gap. */
const PREVIEW_DAYS = Array.from({ length: 28 }, (_, i) => i < 11 || (i > 12 && i < 19) || i === 21);
const PREVIEW_HABITS = [
  { width: "72%", fill: "bg-coral" },
  { width: "46%", fill: "bg-coral-soft" },
  { width: "88%", fill: "bg-coral" },
];

/** Static product illustration. Hidden from assistive tech; it carries no information. */
function HeroPreview() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <div className="rounded-lg bg-card p-5 shadow-sheet">
        <div className="mb-4 h-3 w-24 rounded-full bg-rule" />
        <div className="grid grid-cols-7 gap-2">
          {PREVIEW_DAYS.map((filled, i) => (
            <span
              key={i}
              className={cn(
                "aspect-square rounded-sm",
                filled ? "bg-coral" : "bg-secondary",
              )}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3 rounded-lg bg-card p-5 shadow-edge">
        {PREVIEW_HABITS.map((habit) => (
          <div key={habit.width} className="h-2.5 w-full overflow-hidden rounded-full bg-rule">
            <div className={cn("h-full rounded-full", habit.fill)} style={{ width: habit.width }} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  const t = useTranslations("home");
  const tPricing = useTranslations("pricing.tiers");

  return (
    <div className="flex flex-col">
      <section className="mx-auto grid w-full max-w-5xl items-center gap-12 px-4 pb-16 pt-12 md:pt-20 lg:grid-cols-2">
        <div className="flex flex-col gap-6">
          <p className="text-sm font-medium text-coral">{t("eyebrow")}</p>
          <h1 className="max-w-2xl text-balance text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
            {t("title")}
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">{t("subtitle")}</p>
          <div className="flex flex-wrap gap-3">
            <Unauthenticated>
              <Button asChild size="lg">
                <Link href="/sign-in">{t("getStarted")}</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/pricing">{t("seePricing")}</Link>
              </Button>
            </Unauthenticated>
            <Authenticated>
              <Button asChild size="lg">
                <Link href="/calendar">{t("goToCalendar")}</Link>
              </Button>
            </Authenticated>
          </div>
        </div>
        <HeroPreview />
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 pb-16">
        <h2 className="mb-6 text-2xl font-semibold tracking-tight">{t("featuresTitle")}</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ key, icon: Icon }) => (
            <li key={key}>
              <Card className="h-full p-6">
                <Icon className="mb-3 h-6 w-6 text-coral" aria-hidden="true" />
                <h3 className="mb-2 font-semibold">{t(`features.${key}.title`)}</h3>
                <p className="text-sm text-muted-foreground">
                  {t(`features.${key}.description`)}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 pb-20">
        <h2 className="mb-6 text-2xl font-semibold tracking-tight">{t("plansTitle")}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="flex flex-col gap-4 p-6">
            <h3 className="text-lg font-semibold">{tPricing("free.name")}</h3>
            <p className="text-3xl font-semibold">{t("plans.free")}</p>
            <ul className="flex flex-col gap-2 text-sm">
              {[0, 1, 2].map((i) => (
                <li key={i} className="flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
                  <span>{tPricing(`free.features.${i}`)}</span>
                </li>
              ))}
            </ul>
            <Button asChild variant="outline" className="mt-auto self-start">
              <Link href="/sign-in">{t("getStarted")}</Link>
            </Button>
          </Card>
          <Card className="flex flex-col gap-4 p-6">
            <h3 className="text-lg font-semibold">{tPricing("premium.name")}</h3>
            <p className="text-3xl font-semibold">
              {t("plans.premium")}
              <span className="ml-1 text-base font-normal text-muted-foreground">
                {t("plans.perMonth")}
              </span>
            </p>
            <ul className="flex flex-col gap-2 text-sm">
              {[0, 1, 2].map((i) => (
                <li key={i} className="flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-coral" aria-hidden="true" />
                  <span>{tPricing(`premium.features.${i}`)}</span>
                </li>
              ))}
            </ul>
            <Button asChild variant="link" className="mt-auto self-start px-0">
              <Link href="/pricing">{t("plans.details")}</Link>
            </Button>
          </Card>
        </div>
      </section>
    </div>
  );
}
