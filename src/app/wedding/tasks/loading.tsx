import styles from "@/components/wedding/events/events.module.css";

export default function LoadingTasks() {
  return <div className={styles.loading} role="status">Loading wedding tasks…<div /><div /><div /></div>;
}
