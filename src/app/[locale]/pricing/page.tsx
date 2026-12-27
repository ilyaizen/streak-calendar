"use client";

import { Authenticated, Unauthenticated } from "@/components/auth-state";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import NumberFlow from "@number-flow/react";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

interface PricingTier {
  name: "free" | "premium";
  price: number;
  featureCount: number;
}

const PRICING_TIERS: PricingTier[] = [
  { name: "free", price: 0, featureCount: 3 },
  { name: "premium", price: 3, featureCount: 3 },
];

/** Pricing page with the Free plan and the $3/month Premium plan. */
export default function PricingPage() {
  const t = useTranslations("pricing");
  const tTiers = useTranslations("pricing.tiers");

  return (
    <section className="flex flex-col items-center gap-10 py-16">
      <div className="space-y-4 text-center">
        <h1 className="text-4xl font-medium md:text-5xl">{t("title")}</h1>
        <p className="text-lg text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="container mx-auto grid max-w-5xl gap-8 px-4 md:grid-cols-2">
        {PRICING_TIERS.map((tier) => (
          <Card key={tier.name} className="flex flex-col">
            <CardHeader>
              <CardTitle className="text-2xl">{tTiers(`${tier.name}.name`)}</CardTitle>
              <CardDescription>{tTiers(`${tier.name}.description`)}</CardDescription>
            </CardHeader>

            <CardContent className="grow">
              <div className="mb-6 text-4xl font-medium">
                <NumberFlow
                  format={{
                    style: "currency",
                    currency: "USD",
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 2,
                    currencyDisplay: "narrowSymbol",
                  }}
                  value={tier.price}
                />
                <span className="text-lg font-normal text-muted-foreground">
                  /{t("billing.monthly")}
                </span>
              </div>

              <ul className="space-y-3">
                {Array.from({ length: tier.featureCount }, (_, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-green-500" />
                    <span>{tTiers(`${tier.name}.features.${i}`)}</span>
                  </li>
                ))}
              </ul>
            </CardContent>

            <CardFooter className="flex flex-col">
              <Unauthenticated>
                <Button size="lg" className="w-full" asChild>
                  <Link href="/sign-in">{tTiers(`${tier.name}.cta`)}</Link>
                </Button>
                {tier.name === "free" && (
                  <p className="mt-4 text-center text-sm text-muted-foreground">
                    {tTiers(`${tier.name}.noCreditCard`)}
                  </p>
                )}
              </Unauthenticated>
              <Authenticated>
                <Button size="lg" className="w-full" asChild>
                  <Link href="/calendar">{t("goToCalendar")}</Link>
                </Button>
              </Authenticated>
            </CardFooter>
          </Card>
        ))}
      </div>
    </section>
  );
}
