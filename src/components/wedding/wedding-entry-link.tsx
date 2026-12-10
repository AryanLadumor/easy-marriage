"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function WeddingEntryLink({ className }: { className: string }) {
  const [entry, setEntry] = useState<"create" | "open">();

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/weddings/current", { signal: controller.signal }).then((response) => {
      if (response.ok) setEntry("open");
      else if (response.status === 404) setEntry("create");
    }).catch(() => {
      // The workspace route can resolve access when navigation is still available.
    });
    return () => controller.abort();
  }, []);

  return (
    <Link className={className} href={entry === "create" ? "/wedding/new" : "/wedding"}>
      {entry === "create" ? "Create your wedding" : entry === "open" ? "Open your wedding" : "Wedding workspace"}
    </Link>
  );
}
