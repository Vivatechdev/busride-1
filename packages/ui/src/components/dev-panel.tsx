"use client";

import React, { useState } from "react";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  KeyRound,
  Loader2,
  RotateCcw,
} from "lucide-react";
import {
  useResetMocks,
  useSimulatorTrigger,
  type SimulatorTriggerAction,
} from "@busride/api-client";
import { SUPPORTED_LOCALES, i18n, useTranslation } from "@busride/i18n";
import { useAuth, type ForcedScreenState } from "../auth/rbac";
import { cn } from "../lib/utils";
import { toast } from "./overlays";
import { Badge, Button } from "./primitives";
import { useTheme } from "./shells";

const FORCED_STATES: Array<{ value: ForcedScreenState; label: string }> = [
  { value: "normal", label: "Live" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
  { value: "no-permission", label: "403" },
];

export function DevPanel({
  onRoleNavigate,
  className,
}: {
  onRoleNavigate?: (role: string) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<SimulatorTriggerAction | null>(null);
  const [switchingRole, setSwitchingRole] = useState(false);
  const { t, i18n: activeI18n } = useTranslation();
  const { user, demoUsers, switchUser, forcedState, setForcedState } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const triggerSim = useSimulatorTrigger();
  const resetMocks = useResetMocks();

  const handleSimAction = async (action: SimulatorTriggerAction, label: string) => {
    setPendingAction(action);
    try {
      await triggerSim.mutateAsync({ action });
      toast.success(label);
    } finally {
      setPendingAction(null);
    }
  };

  const handleReset = async () => {
    await resetMocks.mutateAsync();
    setForcedState("normal");
    toast.success("Workspace data reset.");
  };

  return (
    <div className={cn("fixed bottom-4 right-4 z-50", className)}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 rounded-full border border-border bg-surface/95 px-2.5 py-1.5 text-[11px] font-semibold text-foreground shadow-elevated backdrop-blur transition hover:border-primary/50 sm:gap-2 sm:px-3.5 sm:py-2 sm:text-xs"
        >
          <span className="h-2 w-2 rounded-full bg-primary" />
          <span>
            {t("devPanel.accessLabel")}: {user?.role.replace("_", " ") ?? "guest"}
          </span>
          <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      ) : (
        <div className="w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="flex w-full items-center justify-between border-b border-border bg-surface-subtle px-4 py-2.5 text-xs font-semibold text-foreground"
          >
            <span className="flex items-center gap-2">
              <KeyRound className="h-3.5 w-3.5 text-primary" />
              {t("devPanel.title")}
            </span>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </button>

          <div className="max-h-[64vh] space-y-4 overflow-y-auto p-4 text-xs sm:max-h-[72vh]">
            {/* Workspace Access / Role Switcher */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-semibold text-foreground">
                <span className="flex items-center gap-1.5">
                  {t("devPanel.roleSwitcher")}
                  {switchingRole && <Loader2 className="h-3 w-3 animate-spin text-primary" />}
                </span>
                <Badge variant="soft">{demoUsers.length}</Badge>
              </div>
              <select
                aria-label={t("devPanel.roleSwitcher")}
                disabled={switchingRole}
                value={user?.id ?? ""}
                onChange={async (e) => {
                  const nextId = e.target.value;
                  setSwitchingRole(true);
                  try {
                    await switchUser(nextId);
                    const picked = demoUsers.find((u) => u.id === nextId);
                    if (picked) {
                      toast.success(`Access switched to ${picked.name} (${picked.role})`);
                      onRoleNavigate?.(picked.role);
                    }
                  } finally {
                    setSwitchingRole(false);
                  }
                }}
                className="w-full rounded-lg border border-input bg-surface px-2.5 py-2 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {demoUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} — {u.role} ({u.surface})
                  </option>
                ))}
              </select>
            </div>

            {/* UI State Testing */}
            <div className="space-y-1.5">
              <p className="font-semibold text-foreground">{t("devPanel.stateForcer")}</p>
              <div className="grid grid-cols-5 gap-1">
                {FORCED_STATES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setForcedState(item.value)}
                    className={cn(
                      "rounded-lg border px-1.5 py-1.5 text-[11px] font-semibold transition",
                      forcedState === item.value
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-surface-subtle text-foreground hover:border-primary/40",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Fleet Edge Cases */}
            <div className="space-y-1.5">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <Activity className="h-3.5 w-3.5 text-primary" />
                {t("devPanel.simulator")}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  size="sm"
                  variant="outline"
                  loading={pendingAction === "delay"}
                  disabled={triggerSim.isPending}
                  onClick={() => void handleSimAction("delay", "Bus 01 marked delayed")}
                >
                  {t("devPanel.triggerDelay")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  loading={pendingAction === "silent"}
                  disabled={triggerSim.isPending}
                  onClick={() => void handleSimAction("silent", "Bus 01 marked silent")}
                >
                  {t("devPanel.triggerSilent")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  loading={pendingAction === "stale"}
                  disabled={triggerSim.isPending}
                  onClick={() => void handleSimAction("stale", "Bus 01 GPS marked stale (>2m)")}
                >
                  {t("devPanel.triggerStale")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  loading={pendingAction === "early_end"}
                  disabled={triggerSim.isPending}
                  onClick={() => void handleSimAction("early_end", "Bus 01 trip ended")}
                >
                  {t("devPanel.triggerEarlyEnd")}
                </Button>
              </div>
              <Button
                size="sm"
                variant="soft"
                className="w-full"
                loading={pendingAction === "recover"}
                disabled={triggerSim.isPending}
                onClick={() => void handleSimAction("recover", "All buses on normal schedule")}
              >
                {t("devPanel.restoreFleet")}
              </Button>
            </div>

            {/* Theme, Locale, Reset */}
            <div className="flex items-center gap-2 border-t border-border pt-3">
              <Button size="sm" variant="outline" className="flex-1" onClick={toggleTheme}>
                {t("devPanel.themeLabel")}: {theme}
              </Button>
              <select
                aria-label="Switch language"
                value={activeI18n.language}
                onChange={(e) => void i18n.changeLanguage(e.target.value)}
                className="h-8 rounded-lg border border-border bg-surface px-2 text-xs font-medium text-foreground"
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.code.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={handleReset}
              loading={resetMocks.isPending}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t("devPanel.resetMocks")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
