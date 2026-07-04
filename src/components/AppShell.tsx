"use client";

import { usePathname } from "next/navigation";
import BottomNav from "./BottomNav";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  return (
    <div
      className={
        isAdmin
          ? "flex min-h-dvh w-full flex-col"
          : "mx-auto flex min-h-dvh w-full max-w-md flex-col"
      }
    >
      <main
        className={
          isAdmin
            ? "mx-auto w-full max-w-7xl flex-1 px-4 pb-8 pt-4 sm:px-6"
            : "flex-1 px-4 pb-28 pt-4"
        }
      >
        {children}
      </main>
      {!isAdmin && <BottomNav />}
    </div>
  );
}
