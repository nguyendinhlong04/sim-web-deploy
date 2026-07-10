import { setRequestLocale } from "next-intl/server";
import { getLandingData } from "@/lib/landing-cache";
import DienContent from "./DienContent";

export const revalidate = 60;

export default async function DienPage({
  params,
}: {
  params: { locale: string };
}) {
  setRequestLocale(params.locale);
  const landing = await getLandingData(params.locale);
  return <DienContent landing={landing} />;
}
