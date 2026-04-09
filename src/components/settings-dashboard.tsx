"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { SettingsTabSkeleton } from "@/components/ui/skeleton";
import { ToastStack, type ToastItem } from "@/components/ui/toast-stack";
import { SettingsHeroIntro } from "@/components/settings/settings-form-controls";
import { SettingsStickySaveBar } from "@/components/settings/settings-sticky-save-bar";
import { SettingsSystemHealthPanel } from "@/components/settings/settings-system-health-panel";
import { SettingsTabBar } from "@/components/settings/settings-tab-bar";
import { SettingsBrandingTab } from "@/components/settings/tabs/settings-branding-tab";
import { SettingsCostRulesTab } from "@/components/settings/tabs/settings-cost-rules-tab";
import { SettingsCrmTab } from "@/components/settings/tabs/settings-crm-tab";
import { SettingsDashboardDefaultsTab } from "@/components/settings/tabs/settings-dashboard-defaults-tab";
import { SettingsDataToolsTab } from "@/components/settings/tabs/settings-data-tools-tab";
import { SettingsGeneralTab } from "@/components/settings/tabs/settings-general-tab";
import { SettingsNotificationsTab } from "@/components/settings/tabs/settings-notifications-tab";
import { SettingsSecurityTab } from "@/components/settings/tabs/settings-security-tab";
import { SettingsSourceMappingTab } from "@/components/settings/tabs/settings-source-mapping-tab";
import { SettingsUsersTab } from "@/components/settings/tabs/settings-users-tab";
import {
  campaignRuleToForm,
  emptyCostRuleForm,
  formToCampaignRule,
  type CostRuleFormState,
} from "@/lib/settings-cost-rule-form";
import { saveFullPersistedSettings } from "@/lib/settings-persistence-boundaries";
import type { SettingsPersistedSnapshot } from "@/lib/settings-domain";
import {
  initialNotificationRules,
  settingsTabs,
  type CampaignCostRule,
  type CampaignCostRuleStatus,
  type NotificationGlobalDefaults,
  type NotificationRecipientGroupId,
  type NotificationRuleKey,
  type NotificationRuleState,
  type SettingsTabId,
  type SettingsUser,
} from "@/lib/settings-config";
import {
  SETTINGS_INITIAL_MAPPING_ROWS,
  SETTINGS_INITIAL_SNAPSHOT,
  validateSettingsSnapshot,
} from "@/lib/settings-page-baseline";

export function SettingsDashboard() {
  const [activeTab, setActiveTab] = useState<SettingsTabId>("general");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("All changes are saved.");
  const [usersError, setUsersError] = useState(false);
  const [sourceMappingsError, setSourceMappingsError] = useState(false);
  const [users, setUsers] = useState(SETTINGS_INITIAL_SNAPSHOT.users);
  const [costRules, setCostRules] = useState(SETTINGS_INITIAL_SNAPSHOT.costRules);
  const [costRuleSearch, setCostRuleSearch] = useState("");
  const [costRuleStatusFilter, setCostRuleStatusFilter] = useState<"All" | CampaignCostRuleStatus>("All");
  const [costRuleEditorOpen, setCostRuleEditorOpen] = useState(false);
  const [costRuleEditingId, setCostRuleEditingId] = useState<string | null>(null);
  const [costRuleForm, setCostRuleForm] = useState<CostRuleFormState>(() => emptyCostRuleForm());
  const [dataToolsBusy, setDataToolsBusy] = useState<string | null>(null);
  const [dataToolsResyncStart, setDataToolsResyncStart] = useState("2025-01-01");
  const [dataToolsResyncEnd, setDataToolsResyncEnd] = useState("2025-03-31");
  const [dataToolsLastRebuild, setDataToolsLastRebuild] = useState("Today, 2:14 AM · success · 42s");
  const [dataToolsLastResync, setDataToolsLastResync] = useState("Yesterday, 11:58 PM · job rsync-441");
  const [dataToolsLastCacheClear, setDataToolsLastCacheClear] = useState("Mar 12, 2026 · cleared 14 keys");
  const csvImportRef = useRef<HTMLInputElement>(null);
  const [confirmForceLogout, setConfirmForceLogout] = useState(false);
  const [showInvitePanel, setShowInvitePanel] = useState(false);
  const [inviteDraft, setInviteDraft] = useState({
    name: "",
    email: "",
    role: "Salesperson" as SettingsUser["role"],
    accessScope: "Own Performance Only" as SettingsUser["accessScope"],
  });
  const [deactivationTargetId, setDeactivationTargetId] = useState<string | null>(null);
  const [mappingRows, setMappingRows] = useState(SETTINGS_INITIAL_MAPPING_ROWS);
  const [mappingSearch, setMappingSearch] = useState("");
  const [mappingStatusFilter, setMappingStatusFilter] = useState<"All" | "Mapped" | "Unmapped" | "Needs Review">("All");
  const [editingMapId, setEditingMapId] = useState<string | null>(null);
  const [showNewRule, setShowNewRule] = useState(false);
  const [selectedMergeIds, setSelectedMergeIds] = useState<string[]>([]);
  const [newRule, setNewRule] = useState({
    rawSource: "",
    normalizedSource: "Unknown",
    campaignBucket: "Unassigned",
    channelType: "Unknown",
  });
  const [generalSettings, setGeneralSettings] = useState(() => ({ ...SETTINGS_INITIAL_SNAPSHOT.general }));
  const [brandingSettings, setBrandingSettings] = useState(() => ({ ...SETTINGS_INITIAL_SNAPSHOT.branding }));
  const [dashboardDefaults, setDashboardDefaults] = useState(() => ({
    ...SETTINGS_INITIAL_SNAPSHOT.dashboardDefaults,
  }));
  const [securityPolicy, setSecurityPolicy] = useState(() => ({ ...SETTINGS_INITIAL_SNAPSHOT.securityPolicy }));
  const [crmIntegration, setCrmIntegration] = useState(() => ({ ...SETTINGS_INITIAL_SNAPSHOT.crmIntegration }));
  const [crmSecretsClientView, setCrmSecretsClientView] = useState(() => ({
    ...SETTINGS_INITIAL_SNAPSHOT.crmSecretsClientView,
  }));
  const [savedSnapshotJson, setSavedSnapshotJson] = useState(() => JSON.stringify(SETTINGS_INITIAL_SNAPSHOT));
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<null | {
    title: string;
    description: string;
    confirmLabel: string;
    variant?: "danger" | "default";
    onConfirm: () => void;
  }>(null);
  const [settingsContentReady, setSettingsContentReady] = useState(false);
  const [inlineFieldErrors, setInlineFieldErrors] = useState<{
    website?: string;
    supportEmail?: string;
    accentColor?: string;
  }>({});
  const [notificationRules, setNotificationRules] = useState<Record<NotificationRuleKey, NotificationRuleState>>(
    SETTINGS_INITIAL_SNAPSHOT.notificationRules,
  );
  const [notificationGlobalDefaults, setNotificationGlobalDefaults] = useState<NotificationGlobalDefaults>(
    SETTINGS_INITIAL_SNAPSHOT.notificationGlobalDefaults,
  );
  const [notificationTestFeedback, setNotificationTestFeedback] = useState<string | null>(null);

  const activeTabMeta = useMemo(
    () => settingsTabs.find((tab) => tab.id === activeTab) ?? settingsTabs[0],
    [activeTab],
  );

  const filteredMappings = useMemo(() => {
    const query = mappingSearch.trim().toLowerCase();
    return mappingRows.filter((row) => {
      const searchMatch =
        !query ||
        row.rawSource.toLowerCase().includes(query) ||
        row.normalizedSource.toLowerCase().includes(query) ||
        row.campaignBucket.toLowerCase().includes(query) ||
        row.channelType.toLowerCase().includes(query);
      const statusMatch = mappingStatusFilter === "All" || row.status === mappingStatusFilter;
      return searchMatch && statusMatch;
    });
  }, [mappingRows, mappingSearch, mappingStatusFilter]);

  const filteredCostRules = useMemo(() => {
    const query = costRuleSearch.trim().toLowerCase();
    return costRules.filter((rule) => {
      const statusOk = costRuleStatusFilter === "All" || rule.status === costRuleStatusFilter;
      const searchOk =
        !query ||
        rule.campaignLabel.toLowerCase().includes(query) ||
        rule.assignedSource.toLowerCase().includes(query) ||
        rule.costModel.toLowerCase().includes(query) ||
        rule.variableSpendSummary.toLowerCase().includes(query) ||
        rule.notes.toLowerCase().includes(query);
      return statusOk && searchOk;
    });
  }, [costRules, costRuleSearch, costRuleStatusFilter]);

  const snapshotNow = useMemo(() => {
    try {
      return JSON.stringify({
        general: generalSettings,
        branding: brandingSettings,
        dashboardDefaults,
        securityPolicy,
        crmIntegration,
        crmSecretsClientView,
        users,
        mappingRows,
        costRules,
        notificationRules,
        notificationGlobalDefaults,
      } satisfies SettingsPersistedSnapshot);
    } catch (e) {
      console.error("[Settings] snapshot serialize failed", e);
      return "";
    }
  }, [
    generalSettings,
    brandingSettings,
    dashboardDefaults,
    securityPolicy,
    crmIntegration,
    crmSecretsClientView,
    users,
    mappingRows,
    costRules,
    notificationRules,
    notificationGlobalDefaults,
  ]);

  const isDirty = snapshotNow !== savedSnapshotJson;

  const pushToast = useCallback((type: ToastItem["type"], message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => setSettingsContentReady(true), 420);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  function clearInlineErrors() {
    setInlineFieldErrors({});
  }

  function applyValidationErrors(err: string) {
    const lower = err.toLowerCase();
    if (lower.includes("website") || lower.includes("url")) setInlineFieldErrors({ website: err });
    else if (lower.includes("support email")) setInlineFieldErrors({ supportEmail: err });
    else if (lower.includes("accent")) setInlineFieldErrors({ accentColor: err });
    else setInlineFieldErrors({});
  }

  async function handleSaveAll() {
    const snapshot: SettingsPersistedSnapshot = {
      general: generalSettings,
      branding: brandingSettings,
      dashboardDefaults,
      securityPolicy,
      crmIntegration,
      crmSecretsClientView,
      users,
      mappingRows,
      costRules,
      notificationRules,
      notificationGlobalDefaults,
    };
    const err = validateSettingsSnapshot(snapshot);
    if (err) {
      applyValidationErrors(err);
      pushToast("error", err);
      return;
    }
    clearInlineErrors();
    setSaving(true);
    setSaveMessage("Saving…");
    try {
      // Future: replace with transactional Edge call; see settings-repository.ts
      await saveFullPersistedSettings(snapshot);
      setSavedSnapshotJson(JSON.stringify(snapshot));
      setSaveMessage("All changes saved.");
      pushToast("success", "Settings saved successfully.");
    } catch (e) {
      console.error("[Settings] save failed", e);
      pushToast("error", "Could not save settings.");
      setSaveMessage("Save failed.");
    } finally {
      setSaving(false);
    }
  }

  function handleDiscard() {
    try {
      const p = JSON.parse(savedSnapshotJson) as SettingsPersistedSnapshot;
      setGeneralSettings({ ...p.general });
      setBrandingSettings({ ...p.branding });
      setDashboardDefaults({ ...p.dashboardDefaults });
      setSecurityPolicy({ ...p.securityPolicy });
      setCrmIntegration({ ...p.crmIntegration });
      setCrmSecretsClientView({ ...p.crmSecretsClientView });
      setUsers([...p.users]);
      setMappingRows([...p.mappingRows]);
      setCostRules([...p.costRules]);
      setNotificationRules({ ...p.notificationRules });
      setNotificationGlobalDefaults({ ...p.notificationGlobalDefaults });
      clearInlineErrors();
      pushToast("success", "Unsaved changes discarded.");
    } catch {
      pushToast("error", "Could not restore saved settings.");
    }
  }

  function updateUserRole(userId: string, role: SettingsUser["role"]) {
    setUsers((prev) =>
      prev.map((user) => (user.id === userId ? { ...user, role } : user)),
    );
  }

  function inviteUser() {
    if (!inviteDraft.name.trim() || !inviteDraft.email.trim()) return;
    setUsers((prev) => [
      {
        id: `u-${Date.now()}`,
        name: inviteDraft.name.trim(),
        email: inviteDraft.email.trim(),
        role: inviteDraft.role,
        status: "Invited",
        lastLogin: "Pending first login",
        accessScope: inviteDraft.accessScope,
      },
      ...prev,
    ]);
    setInviteDraft({
      name: "",
      email: "",
      role: "Salesperson",
      accessScope: "Own Performance Only",
    });
    setShowInvitePanel(false);
    pushToast("success", "Invitation sent.");
  }

  function openNewCostRule() {
    setCostRuleEditingId(null);
    setCostRuleForm(emptyCostRuleForm());
    setCostRuleEditorOpen(true);
  }

  function openEditCostRule(rule: CampaignCostRule) {
    setCostRuleEditingId(rule.id);
    setCostRuleForm(campaignRuleToForm(rule));
    setCostRuleEditorOpen(true);
  }

  function saveCostRule() {
    if (!costRuleForm.campaignLabel.trim()) return;
    const wasEdit = Boolean(costRuleEditingId);
    const id = costRuleEditingId ?? `cr-${Date.now()}`;
    const next = formToCampaignRule(id, costRuleForm);
    setCostRules((prev) => {
      if (costRuleEditingId) return prev.map((r) => (r.id === costRuleEditingId ? next : r));
      return [next, ...prev];
    });
    setCostRuleEditorOpen(false);
    setCostRuleEditingId(null);
    pushToast("success", wasEdit ? "Cost rule updated." : "Cost rule created.");
  }

  function cancelCostRuleEditor() {
    setCostRuleEditorOpen(false);
    setCostRuleEditingId(null);
  }

  function patchNotificationRule(key: NotificationRuleKey, patch: Partial<NotificationRuleState>) {
    setNotificationRules((prev) => {
      const base = prev[key] ?? initialNotificationRules[key];
      return {
        ...prev,
        [key]: { ...base, ...patch },
      };
    });
  }

  function toggleNotificationGroup(key: NotificationRuleKey, gid: NotificationRecipientGroupId) {
    setNotificationRules((prev) => {
      const base = prev[key] ?? initialNotificationRules[key];
      return {
        ...prev,
        [key]: {
          ...base,
          recipientGroups: {
            ...base.recipientGroups,
            [gid]: !base.recipientGroups[gid],
          },
        },
      };
    });
  }

  function toggleGlobalDefaultGroup(gid: NotificationRecipientGroupId) {
    setNotificationGlobalDefaults((prev) => ({
      ...prev,
      defaultRecipientGroups: {
        ...prev.defaultRecipientGroups,
        [gid]: !prev.defaultRecipientGroups[gid],
      },
    }));
  }

  function applyGlobalGroupsToAllRules() {
    const g = notificationGlobalDefaults.defaultRecipientGroups;
    setNotificationRules((prev) => {
      const next = { ...prev };
      (Object.keys(initialNotificationRules) as NotificationRuleKey[]).forEach((k) => {
        const base = prev[k] ?? initialNotificationRules[k];
        next[k] = {
          ...base,
          recipientGroups: { ...g },
        };
      });
      return next;
    });
  }

  function sendTestNotification() {
    const sample = notificationGlobalDefaults.customEmails
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
    const dest = sample.length ? sample.join(", ") : "your default leadership inboxes";
    setNotificationTestFeedback(`Test email queued via SMTP · ${dest}`);
    window.setTimeout(() => setNotificationTestFeedback(null), 7500);
  }

  function runDataToolJob(label: string, durationMs = 2000) {
    setDataToolsBusy(label);
    window.setTimeout(() => setDataToolsBusy(null), durationMs);
  }

  function confirmDeactivate(userId: string) {
    setUsers((prev) =>
      prev.map((user) => (user.id === userId ? { ...user, status: "Disabled" } : user)),
    );
    setDeactivationTargetId(null);
  }

  function saveMappingEdit(
    id: string,
    updates: Partial<{
      normalizedSource: string;
      campaignBucket: string;
      channelType: string;
      status: "Mapped" | "Unmapped" | "Needs Review";
    }>,
  ) {
    setMappingRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...updates } : row)));
    setEditingMapId(null);
  }

  function addNewMappingRule() {
    if (!newRule.rawSource.trim()) return;
    setMappingRows((prev) => [
      {
        id: `lm-${Date.now()}`,
        rawSource: newRule.rawSource.trim(),
        normalizedSource: newRule.normalizedSource,
        campaignBucket: newRule.campaignBucket,
        channelType: newRule.channelType,
        status: newRule.normalizedSource === "Unknown" ? "Unmapped" : "Mapped",
        lastSeen: "Just now",
      },
      ...prev,
    ]);
    setNewRule({
      rawSource: "",
      normalizedSource: "Unknown",
      campaignBucket: "Unassigned",
      channelType: "Unknown",
    });
    setShowNewRule(false);
  }

  function mergeSelectedMappings() {
    if (selectedMergeIds.length < 2) return;
    const primary = mappingRows.find((row) => row.id === selectedMergeIds[0]);
    if (!primary) return;
    setMappingRows((prev) =>
      prev
        .filter((row) => !selectedMergeIds.slice(1).includes(row.id))
        .map((row) =>
          selectedMergeIds.includes(row.id)
            ? { ...row, normalizedSource: primary.normalizedSource, status: "Mapped" as const }
            : row,
        ),
    );
    setSelectedMergeIds([]);
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-4 pb-24">
      <SettingsHeroIntro
        kicker="Administration"
        title="Workspace settings"
        description="Organization profile, access, integrations, and data controls for this dealership. Saved changes apply to reporting, exports, and the signed-in experience across iLead."
      />

      <SettingsSystemHealthPanel />

      <SettingsTabBar activeTab={activeTab} onTabChange={setActiveTab} />

      <Card className="border-white/[0.06] bg-zinc-950/35 shadow-sm shadow-black/20">
        <CardHeader className="flex flex-col gap-1 border-b border-white/[0.06] pb-3 pt-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <CardTitle className="text-[15px] font-semibold tracking-tight text-zinc-100">{activeTabMeta.label}</CardTitle>
            <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-zinc-500">{activeTabMeta.description}</p>
            <p className="mt-2.5 text-[11px] text-zinc-600" aria-live="polite">
              {saveMessage}
              {isDirty && (
                <span className="ml-2 inline-flex items-center rounded border border-amber-500/25 bg-amber-500/[0.08] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-200/90">
                  Draft
                </span>
              )}
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          {!settingsContentReady ? (
            <SettingsTabSkeleton />
          ) : (
            <>
              {activeTab === "general" && (
                <SettingsGeneralTab
                  generalSettings={generalSettings}
                  onGeneralChange={(patch) => setGeneralSettings((prev) => ({ ...prev, ...patch }))}
                  inlineFieldErrors={inlineFieldErrors}
                  onClearWebsiteError={() => setInlineFieldErrors((f) => ({ ...f, website: undefined }))}
                />
              )}
              {activeTab === "branding" && (
                <SettingsBrandingTab
                  brandingSettings={brandingSettings}
                  onBrandingChange={(patch) => setBrandingSettings((prev) => ({ ...prev, ...patch }))}
                  inlineFieldErrors={inlineFieldErrors}
                  onClearSupportEmailError={() => setInlineFieldErrors((f) => ({ ...f, supportEmail: undefined }))}
                  onClearAccentError={() => setInlineFieldErrors((f) => ({ ...f, accentColor: undefined }))}
                />
              )}
              {activeTab === "users" && (
                <SettingsUsersTab
                  usersError={usersError}
                  onRetry={() => {
                    setUsersError(false);
                    pushToast("success", "Users section refreshed.");
                  }}
                  users={users}
                  showInvitePanel={showInvitePanel}
                  setShowInvitePanel={setShowInvitePanel}
                  inviteDraft={inviteDraft}
                  setInviteDraft={setInviteDraft}
                  onInviteUser={inviteUser}
                  updateUserRole={updateUserRole}
                  deactivationTargetId={deactivationTargetId}
                  setDeactivationTargetId={setDeactivationTargetId}
                  onConfirmDeactivate={confirmDeactivate}
                />
              )}
              {activeTab === "security" && (
                <SettingsSecurityTab
                  securityPolicy={securityPolicy}
                  onSecurityPolicyChange={(patch) => setSecurityPolicy((prev) => ({ ...prev, ...patch }))}
                  confirmForceLogout={confirmForceLogout}
                  setConfirmForceLogout={setConfirmForceLogout}
                />
              )}
              {activeTab === "crm" && (
                <SettingsCrmTab
                  crmIntegration={crmIntegration}
                  onCrmIntegrationChange={(patch) => setCrmIntegration((prev) => ({ ...prev, ...patch }))}
                  crmSecretsClientView={crmSecretsClientView}
                  onCrmSecretsClientChange={(patch) =>
                    setCrmSecretsClientView((prev) => ({ ...prev, ...patch }))
                  }
                />
              )}
              {activeTab === "sourceMapping" && (
                <SettingsSourceMappingTab
                  sourceMappingsError={sourceMappingsError}
                  onRetry={() => {
                    setSourceMappingsError(false);
                    pushToast("success", "Mapping rules reloaded.");
                  }}
                  filteredMappings={filteredMappings}
                  mappingSearch={mappingSearch}
                  setMappingSearch={setMappingSearch}
                  mappingStatusFilter={mappingStatusFilter}
                  setMappingStatusFilter={setMappingStatusFilter}
                  showNewRule={showNewRule}
                  setShowNewRule={setShowNewRule}
                  newRule={newRule}
                  setNewRule={setNewRule}
                  addNewMappingRule={addNewMappingRule}
                  selectedMergeIds={selectedMergeIds}
                  setSelectedMergeIds={setSelectedMergeIds}
                  mergeSelectedMappings={mergeSelectedMappings}
                  editingMapId={editingMapId}
                  setEditingMapId={setEditingMapId}
                  saveMappingEdit={saveMappingEdit}
                />
              )}
              {activeTab === "costRules" && (
                <SettingsCostRulesTab
                  costRuleSearch={costRuleSearch}
                  setCostRuleSearch={setCostRuleSearch}
                  costRuleStatusFilter={costRuleStatusFilter}
                  setCostRuleStatusFilter={setCostRuleStatusFilter}
                  filteredCostRules={filteredCostRules}
                  costRules={costRules}
                  costRuleEditorOpen={costRuleEditorOpen}
                  costRuleEditingId={costRuleEditingId}
                  costRuleForm={costRuleForm}
                  setCostRuleForm={setCostRuleForm}
                  openNewCostRule={openNewCostRule}
                  openEditCostRule={openEditCostRule}
                  saveCostRule={saveCostRule}
                  cancelCostRuleEditor={cancelCostRuleEditor}
                />
              )}
              {activeTab === "notifications" && (
                <SettingsNotificationsTab
                  notificationRules={notificationRules}
                  notificationGlobalDefaults={notificationGlobalDefaults}
                  setNotificationGlobalDefaults={setNotificationGlobalDefaults}
                  notificationTestFeedback={notificationTestFeedback}
                  patchNotificationRule={patchNotificationRule}
                  toggleNotificationGroup={toggleNotificationGroup}
                  toggleGlobalDefaultGroup={toggleGlobalDefaultGroup}
                  applyGlobalGroupsToAllRules={applyGlobalGroupsToAllRules}
                  sendTestNotification={sendTestNotification}
                />
              )}
              {activeTab === "dashboardDefaults" && (
                <SettingsDashboardDefaultsTab
                  dashboardDefaults={dashboardDefaults}
                  onDashboardDefaultsChange={(patch) =>
                    setDashboardDefaults((prev) => ({ ...prev, ...patch }))
                  }
                />
              )}
              {activeTab === "dataTools" && (
                <SettingsDataToolsTab
                  dataToolsBusy={dataToolsBusy}
                  csvImportRef={csvImportRef}
                  dataToolsResyncStart={dataToolsResyncStart}
                  setDataToolsResyncStart={setDataToolsResyncStart}
                  dataToolsResyncEnd={dataToolsResyncEnd}
                  setDataToolsResyncEnd={setDataToolsResyncEnd}
                  dataToolsLastRebuild={dataToolsLastRebuild}
                  setDataToolsLastRebuild={setDataToolsLastRebuild}
                  dataToolsLastResync={dataToolsLastResync}
                  setDataToolsLastResync={setDataToolsLastResync}
                  dataToolsLastCacheClear={dataToolsLastCacheClear}
                  setDataToolsLastCacheClear={setDataToolsLastCacheClear}
                  runDataToolJob={runDataToolJob}
                  setConfirmDialog={setConfirmDialog}
                  pushToast={pushToast}
                  onNavigateTab={setActiveTab}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />

      <ConfirmDialog
        open={confirmDialog !== null}
        onOpenChange={(o) => !o && setConfirmDialog(null)}
        title={confirmDialog?.title ?? ""}
        description={confirmDialog?.description ?? ""}
        confirmLabel={confirmDialog?.confirmLabel ?? "Confirm"}
        variant={confirmDialog?.variant ?? "default"}
        onConfirm={() => confirmDialog?.onConfirm()}
      />

      <SettingsStickySaveBar
        visible={isDirty}
        saving={saving}
        onSave={handleSaveAll}
        onDiscard={handleDiscard}
      />
    </div>
  );
}
