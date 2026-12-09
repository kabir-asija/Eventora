
"use client";

import { useState } from "react";
import { UserButton } from "@clerk/nextjs";
import { Menu } from "lucide-react";

import DashboardSidebar from "@/components/dashboard/dashboard-sidebar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export default function DashboardShell({ children, organizationName }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="fixed inset-y-0 left-0 z-30 hidden lg:block">
        <DashboardSidebar />
      </div>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-transparent hover:bg-slate-100 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu size={21} />
              </SheetTrigger>

              <SheetContent side="left" className="w-64 p-0">
                <SheetTitle className="sr-only">
                  Dashboard navigation
                </SheetTitle>
                <DashboardSidebar onNavigate={() => setOpen(false)} />
              </SheetContent>
            </Sheet>

            <div>
              <p className="text-sm font-semibold text-slate-900">
                {organizationName}
              </p>
              <p className="text-xs text-slate-500">
                Organization workspace
              </p>
            </div>
          </div>

          <UserButton />
        </header>

        <main className="mx-auto max-w-7xl p-5 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
