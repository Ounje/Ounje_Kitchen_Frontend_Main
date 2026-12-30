"use client";

import { WifiOff } from "lucide-react";

export function ConnectionErrorScreen() {
  return (
    <div
      role="alert"
      className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center bg-white"
    >
      <WifiOff className="h-12 w-12 text-[#1a3f1c]" />
      <h1 className="text-2xl font-bold text-gray-900">Can&apos;t reach the Ounje server</h1>
      <p className="max-w-md text-gray-500">
        You are still signed in. Check your connection and try again. If it keeps happening, try a
        different network.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="rounded-lg bg-[#1a3f1c] px-6 py-3 font-semibold text-white hover:opacity-90"
      >
        Try again
      </button>
    </div>
  );
}
