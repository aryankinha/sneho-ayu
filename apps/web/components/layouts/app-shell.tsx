"use client";

import { Sidebar } from "./sidebar";
import { BottomNav } from "./bottom-nav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="lg:ml-60">
        <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4 sm:px-6 sm:pt-6 lg:max-w-5xl lg:px-10 lg:pb-10">
          {children}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
