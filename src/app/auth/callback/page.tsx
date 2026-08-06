"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSettings } from "@/contexts/settings-context";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { settings, isLoaded } = useSettings();
  const [status, setStatus] = useState("Authenticating...");

  useEffect(() => {
    if (!isLoaded) return;

    const code = searchParams.get("code");
    const error = searchParams.get("error");

    if (error) {
      toast.error(`Authentication failed: ${error}`);
      router.push("/");
      return;
    }

    if (!code) {
      toast.error("No authorization code found");
      router.push("/");
      return;
    }

    if (!settings.googleClientId || !settings.googleClientSecret) {
      toast.error("Missing Google API credentials");
      router.push("/");
      return;
    }

    const exchangeToken = async () => {
      try {
        setStatus("Exchanging token...");
        const redirectUri = window.location.origin + "/auth/callback";
        
        const res = await fetch("/api/auth/exchange", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            clientId: settings.googleClientId,
            clientSecret: settings.googleClientSecret,
            redirectUri,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to exchange token");
        }

        // Store token in LocalStorage
        localStorage.setItem("gm_access_token", data.access_token);
        if (data.refresh_token) {
          localStorage.setItem("gm_refresh_token", data.refresh_token);
        }

        toast.success("Login successful!");
        router.push("/dashboard");
      } catch (err: any) {
        toast.error(err.message || "Failed to authenticate");
        router.push("/");
      }
    };

    exchangeToken();
  }, [isLoaded, searchParams, settings, router]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground">
      <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
      <p className="text-lg font-medium">{status}</p>
    </div>
  );
}

export default function AuthCallback() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="w-12 h-12 animate-spin text-primary" /></div>}>
      <CallbackContent />
    </Suspense>
  );
}
