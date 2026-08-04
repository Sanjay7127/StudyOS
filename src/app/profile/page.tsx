"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  User,
  Mail,
  Camera,
  Bell,
  Shield,
  Palette,
  Globe,
  Save,
  Loader2,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";

function getInitials(name: string | null | undefined): string {
  if (!name) return "U";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function formatDate(dateString: string | undefined): string {
  if (!dateString) return "Unknown";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

export default function ProfilePage() {
  const { user, loading } = useAuth();

  // Extract user metadata with useMemo
  const userMetadata = React.useMemo(() => {
    const fullName = user?.user_metadata?.full_name || user?.user_metadata?.name || "User";
    const nameParts = fullName.split(" ");
    return {
      fullName,
      email: user?.email || "",
      avatarUrl: user?.user_metadata?.avatar_url || user?.user_metadata?.picture,
      createdAt: user?.created_at,
      defaultFirstName: nameParts[0] || "",
      defaultLastName: nameParts.slice(1).join(" ") || "",
    };
  }, [user]);

  // Form state
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [isInitialized, setIsInitialized] = React.useState(false);

  // Sync form state when user data becomes available (one-time initialization)
  React.useEffect(() => {
    if (user && !isInitialized) {
      setFirstName(userMetadata.defaultFirstName);
      setLastName(userMetadata.defaultLastName);
      setIsInitialized(true);
    }
  }, [user, isInitialized, userMetadata.defaultFirstName, userMetadata.defaultLastName]);

  const { fullName, email, avatarUrl, createdAt } = userMetadata;

  if (loading) {
    return (
      <DashboardShell title="Profile" subtitle="Manage your account settings">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Profile" subtitle="Manage your account settings">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Profile Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="relative">
                  <Avatar className="h-24 w-24 border-4 border-primary/20">
                    <AvatarImage src={avatarUrl} alt={fullName} />
                    <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                      {getInitials(fullName)}
                    </AvatarFallback>
                  </Avatar>
                  <Button
                    size="icon"
                    variant="secondary"
                    className="absolute -bottom-2 -right-2 h-8 w-8 rounded-full"
                  >
                    <Camera className="h-4 w-4" />
                  </Button>
                </div>
                <div className="text-center sm:text-left">
                  <h2 className="text-2xl font-bold">{fullName}</h2>
                  <p className="text-muted-foreground">{email}</p>
                  <div className="flex items-center gap-2 mt-2 justify-center sm:justify-start">
                    <Badge variant="secondary">Free Plan</Badge>
                    <Badge variant="outline">Member since {formatDate(createdAt)}</Badge>
                  </div>
                </div>
                <div className="sm:ml-auto">
                  <Button variant="gradient">Upgrade to Pro</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Settings Tabs */}
        <Tabs defaultValue="general" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="general">
              <User className="h-4 w-4 mr-2" />
              General
            </TabsTrigger>
            <TabsTrigger value="notifications">
              <Bell className="h-4 w-4 mr-2" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="appearance">
              <Palette className="h-4 w-4 mr-2" />
              Appearance
            </TabsTrigger>
            <TabsTrigger value="security">
              <Shield className="h-4 w-4 mr-2" />
              Security
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>General Information</CardTitle>
                  <CardDescription>
                    Update your personal details and preferences
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">First Name</label>
                      <Input
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Last Name</label>
                      <Input
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        value={email}
                        className="pl-10"
                        disabled
                        title="Email cannot be changed"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Bio</label>
                    <textarea
                      className="w-full h-24 p-3 rounded-lg bg-muted/50 border border-border resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="Tell us about yourself..."
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Language</label>
                    <div className="relative">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <select className="w-full h-10 pl-10 pr-4 rounded-lg bg-muted/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary">
                        <option>English</option>
                        <option>Spanish</option>
                        <option>French</option>
                        <option>German</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <Button variant="gradient">
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="notifications">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>Notification Preferences</CardTitle>
                  <CardDescription>
                    Choose how you want to be notified
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {[
                    {
                      title: "Quiz Completion",
                      description: "Get notified when your quiz is ready",
                      defaultChecked: true,
                    },
                    {
                      title: "Weekly Progress",
                      description: "Receive weekly learning progress reports",
                      defaultChecked: true,
                    },
                    {
                      title: "New Features",
                      description: "Be the first to know about new features",
                      defaultChecked: false,
                    },
                    {
                      title: "Tips & Tutorials",
                      description: "Helpful tips to improve your learning",
                      defaultChecked: true,
                    },
                  ].map((notification) => (
                    <label
                      key={notification.title}
                      className="flex items-center justify-between p-4 rounded-xl bg-muted/50 cursor-pointer hover:bg-muted transition-colors"
                    >
                      <div>
                        <p className="font-medium">{notification.title}</p>
                        <p className="text-sm text-muted-foreground">
                          {notification.description}
                        </p>
                      </div>
                      <Switch defaultChecked={notification.defaultChecked} />
                    </label>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="appearance">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>Appearance</CardTitle>
                  <CardDescription>
                    Customize how StudyOS looks for you
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <label className="text-sm font-medium">Theme</label>
                    <div className="grid grid-cols-3 gap-4">
                      {["light", "dark", "system"].map((theme) => (
                        <button
                          key={theme}
                          className="p-4 rounded-xl border-2 border-border hover:border-primary transition-colors text-center capitalize"
                        >
                          {theme}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-sm font-medium">Accent Color</label>
                    <div className="flex gap-3">
                      {[
                        "bg-violet-500",
                        "bg-blue-500",
                        "bg-emerald-500",
                        "bg-rose-500",
                        "bg-amber-500",
                      ].map((color) => (
                        <button
                          key={color}
                          className={`h-10 w-10 rounded-full ${color} ring-2 ring-offset-2 ring-offset-background ring-transparent hover:ring-primary transition-all`}
                        />
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="security">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>Security Settings</CardTitle>
                  <CardDescription>
                    Manage your account security
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Current Password</label>
                    <Input type="password" placeholder="••••••••" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">New Password</label>
                    <Input type="password" placeholder="••••••••" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Confirm New Password</label>
                    <Input type="password" placeholder="••••••••" />
                  </div>

                  <div className="flex justify-end">
                    <Button variant="gradient">Update Password</Button>
                  </div>

                  <div className="border-t border-border pt-6">
                    <h4 className="font-medium mb-4">Two-Factor Authentication</h4>
                    <label className="flex items-center justify-between p-4 rounded-xl bg-muted/50 cursor-pointer">
                      <div>
                        <p className="font-medium">Enable 2FA</p>
                        <p className="text-sm text-muted-foreground">
                          Add an extra layer of security to your account
                        </p>
                      </div>
                      <Switch />
                    </label>
                  </div>

                  <div className="border-t border-border pt-6">
                    <h4 className="font-medium text-destructive mb-4">Danger Zone</h4>
                    <Button variant="destructive" className="w-full">
                      Delete Account
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardShell>
  );
}
