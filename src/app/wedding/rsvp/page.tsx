import { OrganiserInvitationPage } from "@/components/wedding/invitations/invitation-page";
export const metadata = { title: "RSVP overview | EasyMarriage" };
export default async function Page({ searchParams }: PageProps<"/wedding/rsvp">) {
  return <OrganiserInvitationPage mode="rsvp" params={await searchParams} />;
}
