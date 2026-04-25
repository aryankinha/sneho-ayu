"use client";

import { BookOpen, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const TOPICS = [
  { emoji: "🤱", title: "Breastfeeding basics", desc: "Latching, positions and pumping." },
  { emoji: "🌙", title: "Safe sleep for newborns", desc: "Reduce SIDS risk with simple steps." },
  { emoji: "🌡️", title: "Reading baby's temperature", desc: "When numbers matter most." },
  { emoji: "👨‍👩‍👧", title: "Kangaroo Mother Care", desc: "Skin-to-skin care for preterm babies." },
];

export default function LearnPage() {
  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-wider text-muted-foreground">Learn</p>
        <h1 className="text-2xl font-semibold tracking-tight">For new caregivers</h1>
        <p className="text-sm text-muted-foreground">
          Short, practical guides — written with paediatricians.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        {TOPICS.map((t) => (
          <Card key={t.title}>
            <CardContent className="flex items-start gap-3 p-4">
              <div className="text-2xl leading-none">{t.emoji}</div>
              <div className="flex-1">
                <p className="text-sm font-semibold">{t.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{t.desc}</p>
                <Badge className="mt-2 rounded-full border-0 bg-muted text-muted-foreground">
                  Coming soon
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-dashed bg-surface">
        <CardContent className="flex items-center gap-3 p-5 text-sm text-muted-foreground">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-50 text-primary-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <p>
            <span className="font-medium text-foreground">More content on the way.</span> We&rsquo;re
            building a library of bite-sized guides in English and Hindi.
          </p>
        </CardContent>
      </Card>

      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <BookOpen className="h-3.5 w-3.5" />
        Knowledge — coming this season
      </div>
    </div>
  );
}
