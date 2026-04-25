"use client";

import { Check, ChevronsUpDown, Plus } from "lucide-react";
import Link from "next/link";
import { useBaby } from "@/lib/baby-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { formatBabyAge } from "@/lib/utils/dates";

export function BabySwitcher({ compact = false }: { compact?: boolean }) {
  const { babies, selectedBaby, setSelectedBabyId } = useBaby();

  if (!selectedBaby) {
    return (
      <Link
        href="/add-baby"
        className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground hover:border-primary/40 hover:text-primary"
      >
        <Plus className="h-4 w-4" />
        Add a baby
      </Link>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "flex w-full items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-left transition hover:border-primary/40",
            compact && "px-2 py-1.5",
          )}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-base">
            👶
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{selectedBaby.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {formatBabyAge(selectedBaby.dateOfBirth)}
            </p>
          </div>
          <ChevronsUpDown className="h-4 w-4 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          Switch baby
        </DropdownMenuLabel>
        {babies.map((b) => (
          <DropdownMenuItem
            key={b.id}
            onClick={() => setSelectedBabyId(b.id)}
            className="flex items-center justify-between gap-2"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{b.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {formatBabyAge(b.dateOfBirth)}
              </p>
            </div>
            {b.id === selectedBaby.id && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/add-baby" className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add baby
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
