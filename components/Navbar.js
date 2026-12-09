"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "./Logo";
import { useApp } from "@/app/providers";

export default function Navbar() {
  const { user, logout } = useApp();
  const router = useRouter();

  function handleLogout() {
    logout();
    router.push("/");
  }

  const home = user ? (user.role === "driver" ? "/driver" : "/farmer") : "/";

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur border-b border-green-100">
      <div className="mx-auto max-w-5xl px-4 h-16 flex items-center justify-between">
        <Link href={home} className="text-lg">
          <Logo size={34} textClass="text-lg" />
        </Link>

        {user ? (
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end leading-tight">
              <span className="text-sm font-semibold text-green-900">{user.name}</span>
              <span className="text-xs text-green-600">
                {user.role === "driver" ? "🚚 চালক" : "👨‍🌾 কৃষক"}
              </span>
            </div>
            <div className="h-9 w-9 rounded-full bg-green-600 text-white grid place-items-center font-bold">
              {user.name?.[0] || "?"}
            </div>
            <button onClick={handleLogout} className="btn-ghost !px-3 !py-2 text-sm">
              লগআউট
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost !px-4 !py-2 text-sm">
              লগইন
            </Link>
            <Link href="/signup" className="btn-primary !px-4 !py-2 text-sm">
              শুরু করুন
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
