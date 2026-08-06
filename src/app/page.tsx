"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SettingsDialog } from "@/components/settings-dialog";
import { useSettings } from "@/contexts/settings-context";
import { toast } from "sonner";
import { motion } from "framer-motion";

export default function Home() {
  const { settings, isLoaded } = useSettings();
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = () => {
    if (!settings.googleClientId || !settings.googleClientSecret) {
      toast.error("Please enter your Google OAuth credentials first.");
      document.getElementById("settings-trigger")?.click();
      return;
    }
    
    setIsLoggingIn(true);
    
    // Redirect to Google OAuth
    const redirectUri = typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : "";
    const scope = encodeURIComponent("https://www.googleapis.com/auth/business.manage profile email");
    
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${settings.googleClientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${scope}&access_type=offline&prompt=consent`;
    
    window.location.href = authUrl;
  };

  if (!isLoaded) return null;

  return (
    <main className="flex-1 flex flex-col items-center justify-center p-4 min-h-screen bg-background text-foreground relative overflow-hidden">
      {/* Background glowing effects */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-primary/20 rounded-full blur-[100px] pointer-events-none" />

      <div className="absolute top-4 right-4 z-10">
        <SettingsDialog />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="w-full max-w-md z-10"
      >
        <Card className="border-border/50 bg-card backdrop-blur-xl shadow-2xl">
          <CardContent className="flex flex-col items-center pt-10 pb-8 px-8 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-yellow-600 flex items-center justify-center shadow-[0_0_30px_rgba(212,175,55,0.4)] mb-2">
              <span className="text-2xl font-serif text-black font-bold">GM</span>
            </div>
            
            <div className="space-y-2">
              <h1 className="text-3xl font-bold tracking-tight text-foreground">Google Review Reply AI</h1>
              <p className="text-muted-foreground text-sm">
                Login with your Google Business account to manage review replies.
              </p>
            </div>

            <Button 
              size="lg" 
              className="w-full font-semibold mt-4 transition-all hover:scale-[1.02]"
              onClick={handleLogin}
              disabled={isLoggingIn}
            >
              {isLoggingIn ? "Redirecting..." : "Continue with Google"}
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </main>
  );
}
