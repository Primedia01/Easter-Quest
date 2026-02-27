import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Campaign, Participant } from "@shared/schema";
import { Trophy, Gift, Star, PartyPopper, Egg as EggIcon } from "lucide-react";
import { motion } from "framer-motion";

const STAR_POSITIONS = [
  { x: "10%", y: "15%", size: 12, delay: 0 },
  { x: "85%", y: "10%", size: 16, delay: 0.2 },
  { x: "15%", y: "80%", size: 10, delay: 0.4 },
  { x: "90%", y: "75%", size: 14, delay: 0.6 },
  { x: "50%", y: "5%", size: 12, delay: 0.1 },
  { x: "5%", y: "50%", size: 8, delay: 0.3 },
  { x: "95%", y: "45%", size: 10, delay: 0.5 },
];

interface CompleteData {
  participant: Participant;
  campaign: Campaign;
}

export default function CompletePage() {
  const [, navigate] = useLocation();
  const token = localStorage.getItem("hunt_token");

  const { data, isLoading } = useQuery<CompleteData>({
    queryKey: ["/api/hunt/complete", token],
    enabled: !!token,
  });

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card>
          <CardContent className="p-8 text-center">
            <EggIcon className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Session Found</h2>
            <Button onClick={() => navigate("/")} data-testid="button-go-home">Go to Start</Button>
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

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card>
          <CardContent className="p-8 text-center">
            <h2 className="text-xl font-semibold mb-2">Hunt Not Complete</h2>
            <p className="text-sm text-muted-foreground mb-4">Keep hunting to collect all the eggs!</p>
            <Button onClick={() => navigate("/hunt")} data-testid="button-back-to-hunt">Back to Hunt</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { participant, campaign } = data;

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-background to-green-50/30 dark:from-amber-950/30 dark:via-background dark:to-green-950/20 relative overflow-hidden">
      {STAR_POSITIONS.map((star, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ left: star.x, top: star.y }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1.2, 1], opacity: [0, 1, 0.6] }}
          transition={{ delay: star.delay, duration: 0.8, repeat: Infinity, repeatType: "reverse", repeatDelay: 2 }}
        >
          <Star className="text-amber-400 dark:text-amber-300" style={{ width: star.size, height: star.size }} fill="currentColor" />
        </motion.div>
      ))}

      <div className="max-w-lg mx-auto px-4 py-8 min-h-screen flex flex-col items-center justify-center relative z-10">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 15 }}
          className="mb-6"
        >
          <div className="w-28 h-28 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 dark:from-amber-500 dark:to-yellow-600 flex items-center justify-center mx-auto">
            <Trophy className="w-14 h-14 text-white drop-shadow-md" />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-center mb-8"
        >
          <h1 className="text-3xl font-bold tracking-tight mb-2" data-testid="text-hunt-complete">
            Hunt Complete!
          </h1>
          <p className="text-muted-foreground text-lg" data-testid="text-congrats">
            Congratulations, {participant.name}!
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="w-full mb-6"
        >
          <Card>
            <CardContent className="p-6 text-center">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Gift className="w-7 h-7 text-primary" />
              </div>
              <Badge variant="default" className="mb-3">
                {campaign.rewardType === "lucky_draw" ? "Lucky Draw Entry" : "Instant Reward"}
              </Badge>
              <h2 className="text-xl font-semibold mb-2">Your Reward</h2>
              <p className="text-muted-foreground" data-testid="text-reward-description">
                {campaign.rewardDescription}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="w-full"
        >
          <Card>
            <CardContent className="p-6 text-center">
              <PartyPopper className="w-8 h-8 text-primary mx-auto mb-3" />
              <p className="text-sm text-muted-foreground" data-testid="text-thank-you">
                {campaign.rewardType === "lucky_draw"
                  ? "You've been entered into the lucky draw! Winners will be contacted by email. Thank you for participating!"
                  : "Show this screen at the information desk to collect your reward. Thank you for participating!"}
              </p>
              <div className="mt-4 p-3 bg-muted rounded-md">
                <p className="text-xs text-muted-foreground">Confirmation ID</p>
                <p className="font-mono text-sm font-semibold" data-testid="text-confirmation-id">
                  {participant.sessionToken.slice(0, 12).toUpperCase()}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
