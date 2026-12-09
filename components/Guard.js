"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/app/providers";

export default function Guard({ role, children }) {
  const { user, ready } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login");
    else if (role && user.role !== role) {
      router.replace(user.role === "driver" ? "/driver" : "/farmer");
    }
  }, [user, ready, role, router]);

  if (!ready || !user || (role && user.role !== role)) {
    return <div className="p-10 text-center text-green-700">লোড হচ্ছে…</div>;
  }
  return children;
}
