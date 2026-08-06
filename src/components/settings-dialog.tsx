"use client";

import { useState } from "react";
import { useSettings } from "@/contexts/settings-context";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Settings as SettingsIcon } from "lucide-react";
import { toast } from "sonner";

export function SettingsDialog() {
  const { settings, updateSettings } = useSettings();
  const [isOpen, setIsOpen] = useState(false);
  
  const [localSettings, setLocalSettings] = useState({
    nvidiaApiKey: settings.nvidiaApiKey,
    googleClientId: settings.googleClientId,
    googleClientSecret: settings.googleClientSecret,
  });

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setLocalSettings({
        nvidiaApiKey: settings.nvidiaApiKey,
        googleClientId: settings.googleClientId,
        googleClientSecret: settings.googleClientSecret,
      });
    }
    setIsOpen(open);
  };

  const handleSave = () => {
    updateSettings(localSettings);
    toast.success("Settings saved locally");
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {/* @ts-expect-error - asChild type issue with React 19 */}
      <DialogTrigger asChild>
        <Button id="settings-trigger" variant="outline" className="rounded-full shadow-md font-semibold bg-background border-primary/20 hover:bg-primary/5">
          <SettingsIcon className="w-4 h-4 mr-2 text-primary" />
          API Keys / Settings
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Configuration</DialogTitle>
          <DialogDescription>
            Enter your API keys. These are stored locally in your browser and never sent to our servers, only proxied directly to Google/Gemini.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="nvidiaApiKey">NVIDIA API Key</Label>
            <Input
              id="nvidiaApiKey"
              type="password"
              value={localSettings.nvidiaApiKey}
              onChange={(e) => setLocalSettings({ ...localSettings, nvidiaApiKey: e.target.value })}
              placeholder="nvapi-..."
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="googleClientId">Google OAuth Client ID</Label>
            <Input
              id="googleClientId"
              value={localSettings.googleClientId}
              onChange={(e) => setLocalSettings({ ...localSettings, googleClientId: e.target.value })}
              placeholder="1234567890-xxx.apps.googleusercontent.com"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="googleClientSecret">Google OAuth Client Secret</Label>
            <Input
              id="googleClientSecret"
              type="password"
              value={localSettings.googleClientSecret}
              onChange={(e) => setLocalSettings({ ...localSettings, googleClientSecret: e.target.value })}
              placeholder="GOCSPX-xxx"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <Button onClick={handleSave}>Save Settings</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
