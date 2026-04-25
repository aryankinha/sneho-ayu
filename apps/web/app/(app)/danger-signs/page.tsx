"use client";

import { AlertTriangle, Phone } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const SIGNS = [
  {
    icon: "🌡️",
    title: "High fever",
    description: "Temperature above 38°C (100.4°F) in babies under 3 months.",
  },
  {
    icon: "💨",
    title: "Trouble breathing",
    description: "Fast breathing, grunting, chest pulling in, or blue lips.",
  },
  {
    icon: "🍽️",
    title: "Refusing feeds",
    description: "Not feeding well or vomiting all feeds for several hours.",
  },
  {
    icon: "💧",
    title: "Few wet diapers",
    description: "Less than 6 wet diapers in 24 hours — sign of dehydration.",
  },
  {
    icon: "😴",
    title: "Very lethargic",
    description: "Hard to wake, floppy, or unusually quiet.",
  },
  {
    icon: "🟡",
    title: "Yellow skin or eyes",
    description: "Worsening jaundice after the first week.",
  },
  {
    icon: "🤢",
    title: "Persistent vomiting",
    description: "Forceful or green vomit, or vomiting for more than a few hours.",
  },
  {
    icon: "🩸",
    title: "Bleeding or seizures",
    description: "Any unexplained bleeding, jerky movements, or convulsions.",
  },
];

export default function DangerSignsPage() {
  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-wider text-muted-foreground">Emergency</p>
        <h1 className="text-2xl font-semibold tracking-tight">Danger signs</h1>
        <p className="text-sm text-muted-foreground">
          If you notice any of these in your baby, call your doctor or visit a hospital
          immediately.
        </p>
      </header>

      <Card className="border-2 border-rose-200 bg-rose-50">
        <CardContent className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-rose-700">Need help right now?</p>
              <p className="text-xs text-rose-600/80">India ambulance — 108</p>
            </div>
          </div>
          <Button asChild variant="destructive" size="sm">
            <a href="tel:108">
              <Phone className="h-4 w-4" />
              Call 108
            </a>
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        {SIGNS.map((s) => (
          <Card key={s.title}>
            <CardContent className="flex items-start gap-3 p-4">
              <div className="text-2xl leading-none">{s.icon}</div>
              <div>
                <p className="text-sm font-semibold">{s.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{s.description}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Always trust your instincts. If you feel something is wrong, seek care.
      </p>
    </div>
  );
}
