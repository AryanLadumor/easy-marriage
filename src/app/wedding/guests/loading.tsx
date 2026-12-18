import styles from "@/components/wedding/events/events.module.css";

export default function LoadingGuests() {
  return <div className={styles.loading} role="status">Loading guest list…<div /><div /><div /></div>;
}
