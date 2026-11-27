"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { filtersToQuery, type Filters } from "@/lib/filters";
import type { PeriodKey } from "@/lib/periods";

export function useFilterNav(basePath: string, filters: Filters, defaultPeriod: PeriodKey) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const go = (patch: Partial<Filters>) =>
    startTransition(() => {
      router.replace(`${basePath}${filtersToQuery({ ...filters, page: 1, ...patch }, defaultPeriod)}`, { scroll: false });
    });
  return { go, pending };
}
