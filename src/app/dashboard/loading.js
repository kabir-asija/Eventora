import { Skeleton } from "@/components/ui/skelton";

export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex">
        {/* Sidebar skeleton */}
        <aside className="hidden min-h-screen w-64 border-r border-slate-200 bg-white p-6 md:block">
          <Skeleton className="mb-10 h-9 w-36" />

          <div className="space-y-5">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full rounded-lg" />
            ))}
          </div>
        </aside>

        {/* Main content skeleton */}
        <main className="min-w-0 flex-1 p-6 md:p-8">
          <div className="mb-8 flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-64" />
            </div>
            <Skeleton className="h-10 w-10 rounded-full" />
          </div>

          <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <Skeleton className="h-4 w-28" />
                <Skeleton className="mt-4 h-9 w-20" />
              </div>
            ))}
          </div>

          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <Skeleton className="h-5 w-48" />
                <Skeleton className="mt-4 h-4 w-72 max-w-full" />
                <Skeleton className="mt-3 h-4 w-56 max-w-full" />
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
