import { OrganiserInvitationPage } from "@/components/wedding/invitations/invitation-page";
export const metadata = { title: "Wedding invitations | EasyMarriage" };
export default async function Page({ searchParams }: PageProps<"/wedding/invitations">) {
  return <OrganiserInvitationPage mode="invitations" params={await searchParams} />;
}
