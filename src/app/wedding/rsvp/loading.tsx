import styles from "@/components/wedding/events/events.module.css";
export default function Loading() {
  return <div className={styles.loading} role="status">Loading RSVPs…<div /><div /><div /></div>;
}
