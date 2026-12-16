import styles from "@/components/wedding/events/events.module.css";

export default function LoadingEvents() {
  return <div role="status" className={styles.loading}>Loading wedding events…<div /><div /><div /></div>;
}
