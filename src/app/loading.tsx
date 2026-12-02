import React from "react";

export default function Loading() {
  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar skeleton */}
      <div className="hidden w-72 border-r border-slate-200 bg-white p-5 lg:block">
        <div className="h-10 w-40 animate-pulse rounded-2xl bg-slate-200" />
        <div className="mt-8 space-y-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-11 w-full animate-pulse rounded-2xl bg-slate-100"
            />
          ))}
        </div>
      </div>

      {/* Main skeleton */}
      <div className="flex-1 p-6 sm:p-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="h-52 w-full animate-pulse rounded-3xl bg-slate-200" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl bg-slate-200/80"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="h-64 animate-pulse rounded-3xl bg-slate-200/70" />
            <div className="h-64 animate-pulse rounded-3xl bg-slate-200/70" />
          </div>
        </div>
      </div>
    </div>
  );
}
