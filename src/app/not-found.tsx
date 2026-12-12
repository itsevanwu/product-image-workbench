"use client";

import Link from "next/link";
import { useStudio } from "@/i18n/provider";

export default function NotFound() {
  const { t } = useStudio();
  return (
    <main className="workbench-width workbench-page">
      <div className="workbench-title">
        <h1>{t.nav.notFound}</h1>
      </div>
      <Link href="/" className="studio-button">
        {t.nav.home}
      </Link>
    </main>
  );
}
