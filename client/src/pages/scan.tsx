import { useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Egg as EggIcon, PartyPopper, ArrowRight, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const CONFETTI_COLORS = [
  "bg-pink-400", "bg-yellow-400", "bg-sky-400", "bg-emerald-400",
  "bg-violet-400", "bg-orange-400", "bg-cyan-400", "bg-rose-400",
];

function ConfettiPiece({ delay, x, color }: { delay: number; x: number; color: string }) {
  return (
    <motion.div
      className={`absolute w-2 h-2 rounded-sm ${color}`}
      initial={{ y: -20, x, opacity: 1, rotate: 0 }}
      animate={{
        y: [0, 300],
        x: [x, x + (Math.random() - 0.5) * 100],
        opacity: [1, 0],
        rotate: [0, Math.random() * 720],
      }}
      transition={{ delay, duration: 2, ease: "easeOut" }}
    />
  );
}

export default function ScanPage() {
  const [, params] = useRoute("/scan/:code");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [result, setResult] = useState<{
    eggMessage: string;
    locationName: string;
    found: number;
    total: number;
    alreadyScanned: boolean;
    isComplete: boolean;
  } | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  const scanMutation = useMutation({
    mutationFn: async (code: string) => {
      const token = localStorage.getItem("hunt_token");
      if (!token) throw new Error("No active session");
      const res = await apiRequest("POST", "/api/scan", { code, token });
      return res.json();
    },
    onSuccess: (data) => {
      setResult(data);
      if (!data.alreadyScanned) {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 3000);
      }
      queryClient.invalidateQueries({ queryKey: ["/api/hunt"] });
    },
    onError: (err: Error) => {
      toast({ title: "Scan Error", description: err.message, variant: "destructive" });
    },
  });

  useEffect(() => {
    if (params?.code) {
      const token = localStorage.getItem("hunt_token");
      if (!token) {
        localStorage.setItem("pending_scan", params.code);
        navigate("/");
        return;
      }
      scanMutation.mutate(params.code);
    }
  }, [params?.code]);

  if (scanMutation.isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-green-50 via-background to-amber-50/30 dark:from-green-950/30 dark:via-background dark:to-amber-950/20">
        <motion.div
          className="flex flex-col items-center gap-4"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <motion.div
            animate={{
              scale: [1, 1.2, 1],
              rotate: [0, 10, -10, 0],
            }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            <EggIcon className="w-16 h-16 text-primary" />
          </motion.div>
          <p className="text-lg font-medium">Revealing your egg...</p>
        </motion.div>
      </div>
    );
  }

  if (scanMutation.isError && !result) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card>
          <CardContent className="p-8 text-center">
            <EggIcon className="w-16 h-16 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2" data-testid="text-scan-error">Oops!</h2>
            <p className="text-sm text-muted-foreground mb-4">
              {scanMutation.error?.message || "Something went wrong scanning this egg."}
            </p>
            <Button onClick={() => navigate("/hunt")} data-testid="button-back-hunt">
              Back to Hunt
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!result) return null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 via-background to-amber-50/30 dark:from-green-950/30 dark:via-background dark:to-amber-950/20 relative overflow-hidden">
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none z-50">
          {Array.from({ length: 40 }).map((_, i) => (
            <ConfettiPiece
              key={i}
              delay={Math.random() * 0.5}
              x={Math.random() * window.innerWidth}
              color={CONFETTI_COLORS[i % CONFETTI_COLORS.length]}
            />
          ))}
        </div>
      )}

      <div className="max-w-lg mx-auto px-4 py-8 min-h-screen flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key="result"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 20 }}
            className="w-full"
          >
            {result.alreadyScanned ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <div className="w-20 h-20 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mx-auto mb-4">
                    <EggIcon className="w-10 h-10 text-amber-500" />
                  </div>
                  <h2 className="text-2xl font-bold mb-2" data-testid="text-already-scanned">Already Found!</h2>
                  <p className="text-muted-foreground mb-1">
                    You've already collected the egg at
                  </p>
                  <p className="font-semibold text-lg mb-4">{result.locationName}</p>
                  <p className="text-sm text-muted-foreground mb-6">
                    {result.found} of {result.total} eggs collected
                  </p>
                  <Button onClick={() => navigate("/hunt")} className="w-full" data-testid="button-continue-hunt">
                    Continue Hunting
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
                    className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4"
                  >
                    <PartyPopper className="w-12 h-12 text-primary" />
                  </motion.div>
                  <motion.h2
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="text-2xl font-bold mb-2"
                    data-testid="text-egg-found"
                  >
                    Egg Found!
                  </motion.h2>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                  >
                    <p className="text-muted-foreground mb-1">
                      You found the egg at
                    </p>
                    <p className="font-semibold text-lg mb-3" data-testid="text-found-location">{result.locationName}</p>
                    <Card className="mb-4">
                      <CardContent className="p-4">
                        <p className="text-sm italic" data-testid="text-egg-message">"{result.eggMessage}"</p>
                      </CardContent>
                    </Card>
                    <p className="text-sm text-muted-foreground mb-6">
                      {result.found} of {result.total} eggs collected
                    </p>
                  </motion.div>
                  {result.isComplete ? (
                    <Button onClick={() => navigate("/complete")} className="w-full" data-testid="button-claim-reward">
                      Claim Your Reward!
                      <PartyPopper className="w-4 h-4 ml-2" />
                    </Button>
                  ) : (
                    <Button onClick={() => navigate("/hunt")} className="w-full" data-testid="button-keep-hunting">
                      Keep Hunting ({result.total - result.found} left)
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
