import { formatGuestCount } from "@/modules/guests/guest";
import { responsePercent, rsvpColors, type RsvpSummary } from "@/modules/invitations/invitation";
import styles from "./invitations.module.css";

export function RsvpChart({ summary }: { summary: RsvpSummary }) {
  const segments = [
    { label: "Attending", value: summary.attendingInvitations, color: rsvpColors.ATTENDING, offset: 0 },
    { label: "Pending", value: summary.pendingInvitations, color: rsvpColors.PENDING, offset: summary.attendingInvitations },
    { label: "Not attending", value: summary.notAttendingInvitations, color: rsvpColors.NOT_ATTENDING,
      offset: summary.attendingInvitations + summary.pendingInvitations },
  ];
  return <div className={styles.chart}>
    <div className={styles.ring}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="49" fill="none" stroke="#f1e6e9" strokeWidth="15" />
        {summary.totalGuests > 0 && segments.filter(segment => segment.value > 0).map(segment => (
          <circle key={segment.label} cx="60" cy="60" r="49" fill="none" stroke={segment.color} strokeWidth="15"
            pathLength={summary.totalGuests} strokeDasharray={segment.value + " " + (summary.totalGuests - segment.value)}
            strokeDashoffset={-segment.offset} transform="rotate(-90 60 60)" />
        ))}
      </svg>
      <div><b>{responsePercent(summary)}%</b><small>Replied</small></div>
    </div>
    <dl>{segments.map(segment => <div key={segment.label}>
      <dt><span style={{ background: segment.color }} />{segment.label}</dt><dd>{formatGuestCount(segment.value)}</dd>
    </div>)}</dl>
  </div>;
}
