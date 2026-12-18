import "server-only";
import { emailMessage, type EmailKind } from "./email";

export type EmailSnapshot = { guestName: string; brideName: string; groomName: string; date: string; origin: string; maxGuests: number };
const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

export function guestEmail(kind: EmailKind, snapshot: EmailSnapshot, token: string) {
  const { subject, greeting, message, action } = emailMessage(kind, snapshot.guestName, snapshot.brideName, snapshot.groomName, snapshot.date);
  const link = snapshot.origin + "/invite/" + token;
  const text = [greeting, message, action + ": " + link, "Includes up to " + snapshot.maxGuests + " guests.", "Sent with care via EasyMarriage."].join("\n\n");
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#fff8f9;color:#34242a;font-family:Arial,sans-serif"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" style="max-width:600px;background:white;border:1px solid #ead9df;border-radius:16px" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 22px"><img src="${escape(snapshot.origin)}/invitation-art.webp" alt="" width="260" style="display:block;width:100%;max-width:260px;height:auto;border:0;margin:0 auto 20px"><p style="color:#986e33;font-size:12px;letter-spacing:2px">${kind === "GUEST_INVITATION" ? "YOU ARE CORDIALLY INVITED" : "KINDLY RESPOND"}</p><h1 style="font-family:Georgia,serif;color:#702c40;font-size:32px;margin:12px 0">${escape(snapshot.brideName)} <span style="color:#986e33">&amp;</span> ${escape(snapshot.groomName)}</h1><p>${escape(snapshot.date)}</p><hr style="border:0;border-top:1px solid #ead9df;margin:24px 0"><p style="font-weight:bold">${escape(greeting)}</p><p style="font-size:16px;line-height:1.6">${escape(message)}</p><p style="margin:28px 0"><a href="${escape(link)}" style="display:inline-block;background:#702c40;color:white;text-decoration:none;padding:14px 24px;border-radius:8px;font-weight:bold">${escape(action)}</a></p><p style="font-size:13px;color:#69545b">Personalised for your household · Up to ${snapshot.maxGuests} guests</p><p style="font-size:12px;color:#69545b">Having trouble? <a href="${escape(link)}" style="color:#702c40">Open your invitation link</a></p></td></tr></table><p style="font-size:13px;color:#69545b">Sent with care via EasyMarriage</p></td></tr></table></body></html>`;
  return { subject, text, html };
}
