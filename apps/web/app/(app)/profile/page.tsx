"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Baby as BabyIcon, LogOut, Mail, Phone, Plus, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useBaby } from "@/lib/baby-context";
import { api } from "@/lib/api";
import type { ApiResponse, MotherHealth } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { formatBabyAge, formatDate } from "@/lib/utils/dates";

export default function ProfilePage() {
  const { parent, logout } = useAuth();
  const { babies } = useBaby();

  const { data: mother, isLoading: motherLoading } = useQuery({
    queryKey: ["mother"],
    queryFn: async () => {
      try {
        const res = await api.get<ApiResponse<MotherHealth>>("/mother");
        return res.data.data ?? null;
      } catch {
        return null;
      }
    },
  });

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-wider text-muted-foreground">Profile</p>
        <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
      </header>

      {/* Parent */}
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-primary-600">
              <UserRound className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold">
                {parent?.name} {parent?.surname ?? ""}
              </p>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                {parent?.relation?.toLowerCase()}
              </p>
            </div>
          </div>
          <Separator />
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Mail className="h-4 w-4" />
              {parent?.email}
            </div>
            {parent?.phone && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone className="h-4 w-4" />
                {parent.phone}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Babies */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Babies</h2>
          <Button asChild variant="ghost" size="sm">
            <Link href="/add-baby">
              <Plus className="h-4 w-4" />
              Add
            </Link>
          </Button>
        </div>
        {babies.length === 0 ? (
          <Card>
            <CardContent className="p-5 text-sm text-muted-foreground">
              No babies added yet.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {babies.map((b) => (
              <Card key={b.id}>
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-50 text-base">
                    👶
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{b.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatBabyAge(b.dateOfBirth)} ·{" "}
                      {b.gender.charAt(0) + b.gender.slice(1).toLowerCase()} ·{" "}
                      {b.birthCondition.replace("_", " ").toLowerCase()}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Mother health */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Mother health profile</h2>
        {motherLoading ? (
          <Skeleton className="h-24 w-full rounded-xl" />
        ) : !mother ? (
          <Card>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary-50 text-secondary-600">
                  <BabyIcon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium">Not added yet</p>
                  <p className="text-xs text-muted-foreground">
                    Add your health profile to get personalised guidance.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="space-y-2 p-5">
              <p className="text-sm font-medium">
                {mother.status === "PREGNANT"
                  ? "Pregnant"
                  : mother.status === "POSTPARTUM"
                    ? "Postpartum"
                    : "—"}
              </p>
              {mother.status === "PREGNANT" && mother.expectedDueDate && (
                <p className="text-xs text-muted-foreground">
                  Due {formatDate(mother.expectedDueDate)}
                  {mother.currentWeek ? ` · week ${mother.currentWeek}` : ""}
                </p>
              )}
              {mother.status === "POSTPARTUM" && (
                <p className="text-xs text-muted-foreground">
                  {mother.deliveryType ? `${mother.deliveryType.toLowerCase()} delivery` : ""}
                  {mother.deliveryDate ? ` on ${formatDate(mother.deliveryDate)}` : ""}
                  {mother.isBreastfeeding ? " · breastfeeding" : ""}
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </section>

      <Button
        variant="outline"
        size="lg"
        className="w-full text-rose-600 hover:bg-rose-50 hover:text-rose-700"
        onClick={() => logout()}
      >
        <LogOut className="h-4 w-4" />
        Sign out
      </Button>
    </div>
  );
}
