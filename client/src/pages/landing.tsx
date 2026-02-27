import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Campaign, Egg } from "@shared/schema";
import { Egg as EggIcon, MapPin, Gift, ArrowRight, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

function EasterEggDecor({ className, delay = 0 }: { className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay, duration: 0.6, type: "spring" }}
    >
      <div className="w-10 h-13 rounded-full bg-gradient-to-b from-yellow-300 to-amber-400 dark:from-yellow-400 dark:to-amber-500 relative overflow-hidden">
        <div className="absolute top-1/3 left-0 right-0 h-1.5 bg-pink-400 dark:bg-pink-300" />
        <div className="absolute top-1/2 left-0 right-0 h-1 bg-sky-400 dark:bg-sky-300" />
        <div className="absolute w-2 h-2 rounded-full bg-white/60 top-1.5 left-1.5" />
      </div>
    </motion.div>
  );
}

export default function LandingPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const pendingScan = localStorage.getItem("pending_scan");
  const [showForm, setShowForm] = useState(!!pendingScan);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const existingToken = localStorage.getItem("hunt_token");
  if (existingToken && !pendingScan) {
    navigate("/hunt");
    return null;
  }

  const { data: campaign, isLoading } = useQuery<Campaign>({
    queryKey: ["/api/campaign/active"],
  });

  const { data: eggsList } = useQuery<Egg[]>({
    queryKey: ["/api/campaign", campaign?.id, "eggs"],
    enabled: !!campaign?.id,
  });

  const registerMutation = useMutation({
    mutationFn: async (data: { name: string; email: string; phone?: string; campaignId: number }) => {
      const res = await apiRequest("POST", "/api/participants/register", data);
      return res.json();
    },
    onSuccess: (data) => {
      localStorage.setItem("hunt_token", data.sessionToken);
      const pendingScan = localStorage.getItem("pending_scan");
      if (pendingScan) {
        localStorage.removeItem("pending_scan");
        navigate(`/scan/${pendingScan}`);
      } else {
        navigate(`/hunt`);
      }
    },
    onError: (err: Error) => {
      toast({ title: "Registration failed", description: err.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaign) return;
    registerMutation.mutate({ name, email, phone: phone || undefined, campaignId: campaign.id });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
        >
          <EggIcon className="w-12 h-12 text-primary" />
        </motion.div>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card>
          <CardContent className="p-8 text-center">
            <EggIcon className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2" data-testid="text-no-campaign">No Active Hunt</h2>
            <p className="text-muted-foreground">There's no Easter Egg Hunt running right now. Check back soon!</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 via-background to-amber-50/30 dark:from-green-950/30 dark:via-background dark:to-amber-950/20">
      <div className="max-w-lg mx-auto px-4 py-8 min-h-screen flex flex-col">
        <div className="flex justify-center gap-3 mb-2">
          <EasterEggDecor delay={0} />
          <EasterEggDecor delay={0.15} />
          <EasterEggDecor delay={0.3} />
        </div>

        <motion.div
          className="text-center mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          <h1 className="text-4xl font-bold tracking-tight mb-2" data-testid="text-campaign-title">
            {campaign.name}
          </h1>
          <p className="text-muted-foreground text-lg" data-testid="text-campaign-description">
            {campaign.description}
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
          {!showForm ? (
            <motion.div
              key="info"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
              className="flex-1 flex flex-col"
            >
              <div className="space-y-4 mb-8">
                <Card>
                  <CardContent className="p-5 flex items-start gap-4">
                    <div className="w-11 h-11 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <MapPin className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">Explore & Discover</h3>
                      <p className="text-sm text-muted-foreground">
                        Walk through the centre and find {campaign.totalEggs} hidden Easter eggs at different locations.
                        Each egg has a QR code waiting to be scanned!
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-5 flex items-start gap-4">
                    <div className="w-11 h-11 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <EggIcon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">Scan Each Egg</h3>
                      <p className="text-sm text-muted-foreground">
                        Scan the QR code at each location to collect your virtual Easter egg.
                        Each one reveals a fun surprise message!
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-5 flex items-start gap-4">
                    <div className="w-11 h-11 rounded-md bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Gift className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">Win a Prize</h3>
                      <p className="text-sm text-muted-foreground">
                        {campaign.rewardDescription}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {eggsList && eggsList.length > 0 && (
                <div className="mb-8">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                    Locations to Visit
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {eggsList.map((egg) => (
                      <div
                        key={egg.id}
                        className="px-3 py-1.5 rounded-md bg-card text-sm border border-border"
                        data-testid={`text-location-${egg.id}`}
                      >
                        {egg.locationName}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-auto">
                <Button
                  size="lg"
                  className="w-full text-base"
                  onClick={() => setShowForm(true)}
                  data-testid="button-start-hunt"
                >
                  Start the Hunt
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
              className="flex-1 flex flex-col"
            >
              <Card className="mb-6">
                <CardContent className="p-6">
                  <h2 className="text-xl font-semibold mb-1">Join the Hunt</h2>
                  <p className="text-sm text-muted-foreground mb-6">
                    Enter your details to start collecting eggs
                  </p>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Your Name</Label>
                      <Input
                        id="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter your name"
                        required
                        data-testid="input-name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="your@email.com"
                        required
                        data-testid="input-email"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number (optional)</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+971 50 000 0000"
                        data-testid="input-phone"
                      />
                    </div>
                    <Button
                      type="submit"
                      size="lg"
                      className="w-full text-base"
                      disabled={registerMutation.isPending}
                      data-testid="button-submit-register"
                    >
                      {registerMutation.isPending ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Joining...
                        </>
                      ) : (
                        <>
                          Let's Go!
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
              <Button
                variant="ghost"
                className="mx-auto"
                onClick={() => setShowForm(false)}
                data-testid="button-back"
              >
                Back to info
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
