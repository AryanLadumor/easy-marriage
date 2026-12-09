import Image from "next/image";
import Link from "next/link";

export function BrandLink({ className, href = "/" }: { className: string; href?: string }) {
  return (
    <Link className={className} href={href}>
      <Image src="/home/logo.png" alt="" width={34} height={34} />
      EasyMarriage
    </Link>
  );
}
