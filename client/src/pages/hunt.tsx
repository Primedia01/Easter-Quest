import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import type { Campaign, Egg, Scan, Participant } from "@shared/schema";
import { Check, MapPin, Egg as EggIcon, Trophy, QrCode, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

interface HuntData {
  participant: Participant;
  campaign: Campaign;
  eggs: Egg[];
  scans: Scan[];
}

const EGG_COLORS = [
  "from-pink-400 to-rose-500",
  "from-sky-400 to-blue-500",
  "from-amber-400 to-orange-500",
  "from-emerald-400 to-green-500",
  "from-violet-400 to-purple-500",
  "from-cyan-400 to-teal-500",
  "from-yellow-400 to-amber-500",
  "from-fuchsia-400 to-pink-500",
];

function EggShape({ found, index }: { found: boolean; index: number }) {
  const colorClass = EGG_COLORS[index % EGG_COLORS.length];
  return (
    <motion.div
      className="relative"
      initial={found ? { scale: 0 } : {}}
      animate={found ? { scale: 1 } : {}}
      transition={{ type: "spring", stiffness: 300, damping: 15 }}
    >
      <div
        className={`w-14 h-[4.5rem] rounded-[50%_50%_50%_50%/60%_60%_40%_40%] relative overflow-hidden ${
          found
            ? `bg-gradient-to-b ${colorClass}`
            : "bg-muted border-2 border-dashed border-muted-foreground/30"
        }`}
      >
        {found && (
          <>
            <div className="absolute top-1/3 left-0 right-0 h-1 bg-white/30" />
            <div className="absolute top-1/2 left-1/4 w-2 h-2 rounded-full bg-white/40" />
            <div className="absolute top-[60%] left-1/2 w-1.5 h-1.5 rounded-full bg-white/30" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Check className="w-6 h-6 text-white drop-shadow-md" />
            </div>
          </>
        )}
        {!found && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-lg text-muted-foreground/50 font-bold">?</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function HuntPage() {
  const [, navigate] = useLocation();
  const token = localStorage.getItem("hunt_token");

  const { data, isLoading, error } = useQuery<HuntData>({
    queryKey: ["/api/hunt", token],
    enabled: !!token,
    refetchInterval: 5000,
  });

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card>
          <CardContent className="p-8 text-center">
            <QrCode className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Active Session</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Scan the "Start Here" QR code to begin your Easter Egg Hunt!
            </p>
            <Button onClick={() => navigate("/")} data-testid="button-go-start">
              Go to Start
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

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

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card>
          <CardContent className="p-8 text-center">
            <h2 className="text-xl font-semibold mb-2">Session Error</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Something went wrong loading your hunt. Try starting over.
            </p>
            <Button onClick={() => { localStorage.removeItem("hunt_token"); navigate("/"); }} data-testid="button-restart">
              Start Over
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { participant, campaign, eggs, scans } = data;
  const scannedEggIds = new Set(scans.map(s => s.eggId));
  const found = scannedEggIds.size;
  const total = eggs.length;
  const progress = total > 0 ? (found / total) * 100 : 0;

  if (participant.isComplete) {
    navigate("/complete");
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 via-background to-amber-50/30 dark:from-green-950/30 dark:via-background dark:to-amber-950/20">
      <div className="max-w-lg mx-auto px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-6"
        >
          <p className="text-sm text-muted-foreground mb-1">
            Welcome, <span className="font-medium text-foreground" data-testid="text-participant-name">{participant.name}</span>
          </p>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-hunt-title">{campaign.name}</h1>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="mb-6"
        >
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-1 mb-3">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-primary" />
                  <span className="font-semibold">Progress</span>
                </div>
                <Badge variant="secondary" data-testid="text-progress-count">
                  {found} / {total}
                </Badge>
              </div>
              <Progress value={progress} className="h-3 mb-2" data-testid="progress-bar" />
              <p className="text-xs text-muted-foreground text-center">
                {found === 0 && "Start scanning QR codes to collect eggs!"}
                {found > 0 && found < total && `${total - found} more egg${total - found > 1 ? 's' : ''} to find!`}
                {found === total && "All eggs found! Claiming your reward..."}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 px-1">
            Your Eggs
          </h2>
          <div className="flex flex-wrap justify-center gap-4 mb-6">
            {eggs.map((egg, i) => (
              <div key={egg.id} className="flex flex-col items-center gap-1.5">
                <EggShape found={scannedEggIds.has(egg.id)} index={i} />
                <span className="text-[10px] text-muted-foreground max-w-[60px] text-center truncate">
                  {scannedEggIds.has(egg.id) ? egg.locationName : "???"}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 px-1">
            Locations
          </h2>
          <div className="space-y-3">
            {eggs.map((egg, i) => {
              const isFound = scannedEggIds.has(egg.id);
              return (
                <Card key={egg.id}>
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-md flex items-center justify-center flex-shrink-0 ${
                      isFound
                        ? "bg-primary/10"
                        : "bg-muted"
                    }`}>
                      {isFound ? (
                        <Check className="w-5 h-5 text-primary" />
                      ) : (
                        <MapPin className="w-5 h-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`font-medium text-sm ${isFound ? "" : ""}`} data-testid={`text-egg-location-${egg.id}`}>
                          {isFound ? egg.locationName : egg.locationHint}
                        </span>
                        {isFound && (
                          <Badge variant="default" className="text-[10px]">Found</Badge>
                        )}
                      </div>
                      {isFound && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {egg.eggMessage}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-8 text-center"
        >
          <Card>
            <CardContent className="p-5">
              <QrCode className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="text-sm font-medium mb-1">How to find eggs</p>
              <p className="text-xs text-muted-foreground">
                Look for Easter-themed signage around the centre. Each sign has a QR code - scan it with your phone camera to collect that egg!
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
