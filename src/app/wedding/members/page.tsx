import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { MemberSettings } from "@/components/wedding/member-settings";
import { WeddingHeader } from "@/components/wedding/wedding-header";
import { WeddingUnavailable } from "@/components/wedding/wedding-unavailable";
import { getMemberSettings } from "@/modules/weddings/member-service";
import { WeddingError } from "@/modules/weddings/wedding-service";

export const metadata: Metadata = { title: "Wedding members | EasyMarriage" };

export default async function WeddingMembersPage() {
  let result: Awaited<ReturnType<typeof getMemberSettings>>;
  try {
    result = await getMemberSettings(await headers());
  } catch (error) {
    if (error instanceof WeddingError && error.status === 401) redirect("/login");
    if (error instanceof WeddingError && error.status === 403) redirect("/wedding");
    return <WeddingUnavailable message="Wedding members are temporarily unavailable." />;
  }
  const { accountName, ...settings } = result;
  return <>
    <WeddingHeader members account={{ name: accountName, admin: true }} />
    <MemberSettings {...settings} />
  </>;
}
