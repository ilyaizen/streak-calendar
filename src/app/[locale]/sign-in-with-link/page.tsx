import { MagicLinkExchange } from "@/components/magic-link-exchange";
import { getTranslations } from "next-intl/server";

export default async function SignInWithLinkPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  const t = await getTranslations("auth");

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4 px-4 py-16">
      {code ? (
        <MagicLinkExchange emailCode={code} />
      ) : (
        <p role="alert" className="text-sm text-destructive">
          {t("linkInvalid")}
        </p>
      )}
    </div>
  );
}
