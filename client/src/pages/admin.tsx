import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient as qc } from "@/lib/queryClient";
import type { Campaign, Egg, Participant } from "@shared/schema";
import {
  Plus, Trash2, QrCode, Users, Trophy, Egg as EggIcon,
  Download, MapPin, Settings, BarChart3, Loader2, ExternalLink
} from "lucide-react";
import { motion } from "framer-motion";

interface AdminStats {
  totalParticipants: number;
  completedHunts: number;
  totalEggs: number;
}

function CampaignForm({
  campaign,
  onClose,
}: {
  campaign?: Campaign;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [name, setName] = useState(campaign?.name || "");
  const [description, setDescription] = useState(campaign?.description || "");
  const [totalEggs, setTotalEggs] = useState(campaign?.totalEggs?.toString() || "5");
  const [rewardType, setRewardType] = useState(campaign?.rewardType || "lucky_draw");
  const [rewardDescription, setRewardDescription] = useState(campaign?.rewardDescription || "");

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      if (campaign) {
        const res = await apiRequest("PATCH", `/api/admin/campaigns/${campaign.id}`, data);
        return res.json();
      } else {
        const res = await apiRequest("POST", "/api/admin/campaigns", data);
        return res.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/campaigns"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: campaign ? "Campaign updated" : "Campaign created" });
      onClose();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate({
          name,
          description,
          totalEggs: parseInt(totalEggs),
          rewardType,
          rewardDescription,
          isActive: true,
        });
      }}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label>Campaign Name</Label>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Easter Egg Hunt 2025" required data-testid="input-campaign-name" />
      </div>
      <div className="space-y-2">
        <Label>Description</Label>
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Find all the hidden Easter eggs..." required data-testid="input-campaign-desc" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Total Eggs</Label>
          <Input type="number" min="1" max="50" value={totalEggs} onChange={(e) => setTotalEggs(e.target.value)} required data-testid="input-total-eggs" />
        </div>
        <div className="space-y-2">
          <Label>Reward Type</Label>
          <Select value={rewardType} onValueChange={setRewardType}>
            <SelectTrigger data-testid="select-reward-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lucky_draw">Lucky Draw</SelectItem>
              <SelectItem value="instant">Instant Reward</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Reward Description</Label>
        <Textarea value={rewardDescription} onChange={(e) => setRewardDescription(e.target.value)} placeholder="What can participants win?" required data-testid="input-reward-desc" />
      </div>
      <Button type="submit" className="w-full" disabled={mutation.isPending} data-testid="button-save-campaign">
        {mutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
        {campaign ? "Update Campaign" : "Create Campaign"}
      </Button>
    </form>
  );
}

function EggForm({
  campaignId,
  egg,
  onClose,
}: {
  campaignId: number;
  egg?: Egg;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [locationName, setLocationName] = useState(egg?.locationName || "");
  const [locationHint, setLocationHint] = useState(egg?.locationHint || "");
  const [eggMessage, setEggMessage] = useState(egg?.eggMessage || "");
  const [code, setCode] = useState(egg?.code || "");

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      if (egg) {
        const res = await apiRequest("PATCH", `/api/admin/eggs/${egg.id}`, data);
        return res.json();
      } else {
        const res = await apiRequest("POST", "/api/admin/eggs", data);
        return res.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/campaigns"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/eggs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: egg ? "Egg updated" : "Egg created" });
      onClose();
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        mutation.mutate({
          campaignId,
          code: code || locationName.toLowerCase().replace(/\s+/g, "-").slice(0, 15),
          locationName,
          locationHint,
          eggMessage,
          eggColor: "#FFD700",
          orderIndex: 0,
        });
      }}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label>Location Name</Label>
        <Input value={locationName} onChange={(e) => setLocationName(e.target.value)} placeholder="Coffee Corner" required data-testid="input-location-name" />
      </div>
      <div className="space-y-2">
        <Label>Location Hint (shown before scan)</Label>
        <Input value={locationHint} onChange={(e) => setLocationHint(e.target.value)} placeholder="Near the fountain on Level 1..." required data-testid="input-location-hint" />
      </div>
      <div className="space-y-2">
        <Label>Fun Message (shown after scan)</Label>
        <Textarea value={eggMessage} onChange={(e) => setEggMessage(e.target.value)} placeholder="You found the golden egg!" required data-testid="input-egg-message" />
      </div>
      <div className="space-y-2">
        <Label>Unique Code</Label>
        <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Auto-generated if empty" data-testid="input-egg-code" />
        <p className="text-xs text-muted-foreground">Used in the QR code URL. Auto-generated from location name if left empty.</p>
      </div>
      <Button type="submit" className="w-full" disabled={mutation.isPending} data-testid="button-save-egg">
        {mutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
        {egg ? "Update Egg" : "Add Egg"}
      </Button>
    </form>
  );
}

export default function AdminPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [showEggForm, setShowEggForm] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | undefined>();

  const { data: campaignsList } = useQuery<Campaign[]>({
    queryKey: ["/api/admin/campaigns"],
  });

  const activeCampaign = campaignsList?.find(c => c.isActive);

  const { data: eggsList } = useQuery<Egg[]>({
    queryKey: ["/api/admin/eggs", activeCampaign?.id],
    enabled: !!activeCampaign,
  });

  const { data: participantsList } = useQuery<Participant[]>({
    queryKey: ["/api/admin/participants", activeCampaign?.id],
    enabled: !!activeCampaign,
  });

  const { data: stats } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats", activeCampaign?.id],
    enabled: !!activeCampaign,
  });

  const deleteEggMutation = useMutation({
    mutationFn: async (eggId: number) => {
      await apiRequest("DELETE", `/api/admin/eggs/${eggId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/eggs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Egg deleted" });
    },
  });

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b bg-card">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-1 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center">
              <Settings className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold" data-testid="text-admin-title">Easter Egg Hunt Admin</h1>
              <p className="text-xs text-muted-foreground">Manage campaigns, eggs, and participants</p>
            </div>
          </div>
          <Dialog open={showCampaignForm} onOpenChange={setShowCampaignForm}>
            <DialogTrigger asChild>
              <Button data-testid="button-new-campaign">
                <Plus className="w-4 h-4 mr-2" />
                New Campaign
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Campaign</DialogTitle>
              </DialogHeader>
              <CampaignForm onClose={() => setShowCampaignForm(false)} />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {!activeCampaign ? (
          <Card>
            <CardContent className="p-12 text-center">
              <EggIcon className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2" data-testid="text-no-campaign-admin">No Active Campaign</h2>
              <p className="text-muted-foreground mb-4">Create a campaign to get started with your Easter Egg Hunt.</p>
              <Button onClick={() => setShowCampaignForm(true)} data-testid="button-create-first">
                <Plus className="w-4 h-4 mr-2" />
                Create Campaign
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Card>
                  <CardContent className="p-5 flex items-center gap-4">
                    <div className="w-11 h-11 rounded-md bg-sky-100 dark:bg-sky-900/30 flex items-center justify-center">
                      <Users className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold" data-testid="text-stat-participants">{stats?.totalParticipants ?? 0}</p>
                      <p className="text-xs text-muted-foreground">Participants</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                <Card>
                  <CardContent className="p-5 flex items-center gap-4">
                    <div className="w-11 h-11 rounded-md bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                      <Trophy className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold" data-testid="text-stat-completed">{stats?.completedHunts ?? 0}</p>
                      <p className="text-xs text-muted-foreground">Completed</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <Card>
                  <CardContent className="p-5 flex items-center gap-4">
                    <div className="w-11 h-11 rounded-md bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                      <EggIcon className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold" data-testid="text-stat-eggs">{stats?.totalEggs ?? 0}</p>
                      <p className="text-xs text-muted-foreground">Eggs Placed</p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            <Tabs defaultValue="eggs">
              <TabsList className="mb-4">
                <TabsTrigger value="eggs" data-testid="tab-eggs">
                  <EggIcon className="w-4 h-4 mr-1.5" />
                  Eggs & QR Codes
                </TabsTrigger>
                <TabsTrigger value="participants" data-testid="tab-participants">
                  <Users className="w-4 h-4 mr-1.5" />
                  Participants
                </TabsTrigger>
                <TabsTrigger value="settings" data-testid="tab-settings">
                  <Settings className="w-4 h-4 mr-1.5" />
                  Campaign
                </TabsTrigger>
              </TabsList>

              <TabsContent value="eggs">
                <div className="flex items-center justify-between gap-1 mb-4 flex-wrap">
                  <h2 className="text-lg font-semibold">Egg Locations</h2>
                  <Dialog open={showEggForm} onOpenChange={setShowEggForm}>
                    <DialogTrigger asChild>
                      <Button data-testid="button-add-egg">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Egg
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add Egg Location</DialogTitle>
                      </DialogHeader>
                      <EggForm campaignId={activeCampaign.id} onClose={() => setShowEggForm(false)} />
                    </DialogContent>
                  </Dialog>
                </div>

                {(!eggsList || eggsList.length === 0) ? (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <MapPin className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                      <p className="text-muted-foreground">No eggs added yet. Add egg locations to generate QR codes.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {eggsList.map((egg) => (
                      <Card key={egg.id}>
                        <CardContent className="p-4">
                          <div className="flex items-start gap-4">
                            <div className="w-10 h-10 rounded-md bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
                              <EggIcon className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <span className="font-medium" data-testid={`text-admin-egg-${egg.id}`}>{egg.locationName}</span>
                                <Badge variant="secondary" className="font-mono text-xs">
                                  {egg.code}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground mb-1">Hint: {egg.locationHint}</p>
                              <p className="text-xs text-muted-foreground">Message: {egg.eggMessage}</p>
                              <div className="mt-2 flex items-center gap-2 flex-wrap">
                                <a
                                  href={`${baseUrl}/scan/${egg.code}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-primary flex items-center gap-1"
                                  data-testid={`link-scan-url-${egg.id}`}
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  {baseUrl}/scan/{egg.code}
                                </a>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <a
                                href={`/api/admin/eggs/${egg.id}/qr`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Button size="icon" variant="ghost" data-testid={`button-qr-${egg.id}`}>
                                  <QrCode className="w-4 h-4" />
                                </Button>
                              </a>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => deleteEggMutation.mutate(egg.id)}
                                data-testid={`button-delete-egg-${egg.id}`}
                              >
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}

                {eggsList && eggsList.length > 0 && (
                  <div className="mt-4">
                    <a href={`/api/admin/campaigns/${activeCampaign.id}/qr-all`} target="_blank" rel="noopener noreferrer">
                      <Button variant="secondary" className="w-full" data-testid="button-download-all-qr">
                        <Download className="w-4 h-4 mr-2" />
                        Download All QR Codes
                      </Button>
                    </a>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="participants">
                <h2 className="text-lg font-semibold mb-4">Participants</h2>
                {(!participantsList || participantsList.length === 0) ? (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                      <p className="text-muted-foreground">No participants yet. Share the campaign link to get started!</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-2">
                    {participantsList.map((p) => (
                      <Card key={p.id}>
                        <CardContent className="p-4 flex items-center justify-between gap-2 flex-wrap">
                          <div>
                            <p className="font-medium" data-testid={`text-participant-${p.id}`}>{p.name}</p>
                            <p className="text-xs text-muted-foreground">{p.email}</p>
                          </div>
                          <Badge variant={p.isComplete ? "default" : "secondary"}>
                            {p.isComplete ? "Completed" : "In Progress"}
                          </Badge>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="settings">
                <h2 className="text-lg font-semibold mb-4">Campaign Settings</h2>
                <Card>
                  <CardContent className="p-6">
                    <CampaignForm campaign={activeCampaign} onClose={() => {}} />
                  </CardContent>
                </Card>

                <div className="mt-6">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                    Campaign Link
                  </h3>
                  <Card>
                    <CardContent className="p-4">
                      <p className="text-sm mb-2">Share this link as your "Start Here" QR code:</p>
                      <div className="p-3 bg-muted rounded-md font-mono text-sm break-all" data-testid="text-campaign-link">
                        {baseUrl}/
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </div>
  );
}
