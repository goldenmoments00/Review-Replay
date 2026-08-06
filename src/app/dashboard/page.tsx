"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, MapPin, Star, X } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

interface Location {
  name: string;
  title: string;
  storeCode?: string;
}

interface Account {
  name: string;
  accountName: string;
  type: string;
  locations?: Location[];
}

export default function Dashboard() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [hiddenLocations, setHiddenLocations] = useState<string[]>([]);

  useEffect(() => {
    const hidden = JSON.parse(localStorage.getItem("gm_hidden_locations") || "[]");
    setHiddenLocations(hidden);
  }, []);

  const hideLocation = (locId: string) => {
    const newHidden = [...hiddenLocations, locId];
    setHiddenLocations(newHidden);
    localStorage.setItem("gm_hidden_locations", JSON.stringify(newHidden));
    toast.success("Location removed from dashboard");
  };

  const fetchedRef = useRef(false);

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;

    const fetchAccountsAndLocations = async () => {
      const token = localStorage.getItem("gm_access_token");
      if (!token) {
        toast.error("Not authenticated");
        router.push("/");
        return;
      }

      // Check cache first to avoid rate limits on reload
      const cachedData = sessionStorage.getItem("gm_accounts_data");
      const cacheTime = sessionStorage.getItem("gm_accounts_time");
      if (cachedData && cacheTime && Date.now() - parseInt(cacheTime) < 5 * 60 * 1000) {
        setAccounts(JSON.parse(cachedData));
        setLoading(false);
        return;
      }

      try {
        // Fetch accounts
        const accountsRes = await fetch("/api/google/accounts", {
          headers: { Authorization: `Bearer ${token}` },
        });
        
        if (accountsRes.status === 401) {
          localStorage.removeItem("gm_access_token");
          toast.error("Session expired. Please login again.");
          router.push("/");
          return;
        }

        const accountsData = await accountsRes.json();
        
        if (!accountsRes.ok) {
          throw new Error(accountsData.error || "Failed to fetch accounts");
        }

        const accountsList: Account[] = accountsData.accounts || [];

        // For each account, fetch locations
        const accountsWithLocations = await Promise.all(
          accountsList.map(async (acc) => {
            const accId = acc.name.split("/").pop();
            const locRes = await fetch(`/api/google/locations?accountId=${accId}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (locRes.ok) {
              const locData = await locRes.json();
              return { ...acc, locations: locData.locations || [] };
            }
            return acc;
          })
        );

        setAccounts(accountsWithLocations);
        sessionStorage.setItem("gm_accounts_data", JSON.stringify(accountsWithLocations));
        sessionStorage.setItem("gm_accounts_time", Date.now().toString());
      } catch (err: any) {
        toast.error(err.message || "An error occurred");
      } finally {
        setLoading(false);
      }
    };

    fetchAccountsAndLocations();
  }, [router]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen bg-background text-foreground">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex justify-between items-center pb-6 border-b border-border">
          <div>
            <h1 className="text-3xl font-bold text-foreground tracking-tight">Business Profiles</h1>
            <p className="text-muted-foreground mt-1">Select a location to manage reviews</p>
          </div>
          <Button variant="outline" onClick={() => {
            localStorage.removeItem("gm_access_token");
            router.push("/");
          }}>
            Logout
          </Button>
        </header>

        {accounts.length === 0 ? (
          <div className="text-center py-20 bg-muted rounded-xl border border-border backdrop-blur-md">
            <p className="text-xl text-muted-foreground">No Google Business Profiles found.</p>
          </div>
        ) : (
          <div className="space-y-12">
            {accounts.map((account) => (
              <div key={account.name} className="space-y-6">
                <h2 className="text-2xl font-semibold text-primary">{account.accountName}</h2>
                {(!account.locations || account.locations.length === 0) ? (
                  <p className="text-muted-foreground">No locations found for this account.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {account.locations
                      .filter((loc) => !hiddenLocations.includes(loc.name.split("/").pop()!))
                      .map((loc, idx) => {
                      const accountId = account.name.split("/").pop();
                      const locationId = loc.name.split("/").pop()!;

                      return (
                        <motion.div
                          key={loc.name}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.1 }}
                        >
                          <Card className="bg-card border-border backdrop-blur-md hover:border-primary/50 transition-colors h-full flex flex-col shadow-xl relative">
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="absolute top-2 right-2 h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={(e) => {
                                e.stopPropagation();
                                hideLocation(locationId);
                              }}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                            <CardHeader>
                              <CardTitle className="text-xl font-bold line-clamp-1 pr-6">{loc.title}</CardTitle>
                              <div className="flex items-center text-sm text-muted-foreground mt-2">
                                <MapPin className="w-4 h-4 mr-1" />
                                {loc.storeCode ? `Store Code: ${loc.storeCode}` : "Location"}
                              </div>
                            </CardHeader>
                            <CardContent className="mt-auto pt-6">
                              <Button 
                                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                                onClick={() => router.push(`/dashboard/${accountId}/${locationId}?title=${encodeURIComponent(loc.title)}`)}
                              >
                                Manage Reviews
                              </Button>
                            </CardContent>
                          </Card>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
