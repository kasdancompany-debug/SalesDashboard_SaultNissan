import { SettingsField } from "@/components/settings/settings-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  NOTIFICATION_CATEGORY_META,
  NOTIFICATION_CATEGORY_ORDER,
} from "@/lib/settings-mock-data";
import {
  notificationCatalog,
  notificationRecipientGroups,
  type NotificationGlobalDefaults,
  type NotificationRecipientGroupId,
  type NotificationRuleKey,
  type NotificationRuleState,
} from "@/lib/settings-config";
import { SETTINGS_FIELD_INPUT_CLASS } from "@/lib/settings-ui-constants";
import type { Dispatch, SetStateAction } from "react";
import { Bell, Mail, Send } from "lucide-react";

export function SettingsNotificationsTab({
  notificationRules,
  notificationGlobalDefaults,
  setNotificationGlobalDefaults,
  notificationTestFeedback,
  patchNotificationRule,
  toggleNotificationGroup,
  toggleGlobalDefaultGroup,
  applyGlobalGroupsToAllRules,
  sendTestNotification,
}: {
  notificationRules: Record<NotificationRuleKey, NotificationRuleState>;
  notificationGlobalDefaults: NotificationGlobalDefaults;
  setNotificationGlobalDefaults: Dispatch<SetStateAction<NotificationGlobalDefaults>>;
  notificationTestFeedback: string | null;
  patchNotificationRule: (key: NotificationRuleKey, patch: Partial<NotificationRuleState>) => void;
  toggleNotificationGroup: (key: NotificationRuleKey, gid: NotificationRecipientGroupId) => void;
  toggleGlobalDefaultGroup: (gid: NotificationRecipientGroupId) => void;
  applyGlobalGroupsToAllRules: () => void;
  sendTestNotification: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-white/[0.06] bg-zinc-950/35 px-3.5 py-3">
        <div className="flex gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/[0.08] bg-zinc-900/60">
            <Bell className="h-4 w-4 text-zinc-400" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-zinc-100">Email alerts</p>
            <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-zinc-500">
              Operational and performance notifications are delivered as HTML email via your SMTP relay. Branding and
              reply-to addresses come from the Branding tab. Additional channels are planned; only email is active today.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {notificationTestFeedback && (
            <span className="rounded-md border border-emerald-500/20 bg-emerald-500/[0.06] px-2.5 py-1 text-[11px] text-emerald-200/95">
              {notificationTestFeedback}
            </span>
          )}
          <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-[12px]" onClick={sendTestNotification}>
            <Send className="h-3.5 w-3.5" />
            Send test
          </Button>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-lg border border-white/[0.06] bg-zinc-950/25 px-3.5 py-3">
          <div className="flex items-start gap-2">
            <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
            <div>
              <p className="text-[13px] font-medium text-zinc-100">Delivery</p>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
                From address:{" "}
                <span className="font-mono text-[11px] text-zinc-400">noreply@saultnissan.ca</span>
                . Reply-to uses the support address configured under Branding.
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-zinc-950/25 px-3.5 py-3">
          <p className="text-[13px] font-medium text-zinc-100">CC list (global)</p>
          <p className="mt-1 text-[11px] text-zinc-500">
            Appended to every enabled rule; duplicates with per-rule lists are removed at send time.
          </p>
          <input
            value={notificationGlobalDefaults.customEmails}
            onChange={(e) =>
              setNotificationGlobalDefaults((prev) => ({ ...prev, customEmails: e.target.value }))
            }
            className={`${SETTINGS_FIELD_INPUT_CLASS} mt-2.5 font-mono text-[12px]`}
            placeholder="ops@group.ca, analyst@vendor.com"
            aria-label="Global custom email recipients"
          />
        </div>
      </div>

      <div className="rounded-lg border border-white/[0.06] bg-zinc-950/30 px-3.5 py-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[13px] font-medium text-zinc-100">Default groups</p>
            <p className="mt-1 max-w-3xl text-[11px] leading-relaxed text-zinc-500">
              Role-based lists from your directory. Set the usual audience here, then tune individual alerts below. Use
              sync to align all rules with these defaults.
            </p>
          </div>
          <Button size="sm" variant="ghost" className="h-8 shrink-0 text-[12px] text-zinc-400 hover:text-zinc-100" onClick={applyGlobalGroupsToAllRules}>
            Sync all rules
          </Button>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {notificationRecipientGroups.map((g) => (
            <label
              key={g.id}
              className="flex cursor-pointer gap-2.5 rounded-lg border border-white/[0.06] bg-zinc-950/40 px-3 py-2.5 transition-colors hover:border-white/[0.1]"
            >
              <input
                type="checkbox"
                checked={notificationGlobalDefaults.defaultRecipientGroups[g.id]}
                onChange={() => toggleGlobalDefaultGroup(g.id)}
                className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-zinc-600 bg-zinc-950 accent-zinc-400"
              />
              <span>
                <span className="text-[13px] font-medium text-zinc-200">{g.label}</span>
                <span className="mt-0.5 block text-[11px] text-zinc-500">{g.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      {NOTIFICATION_CATEGORY_ORDER.map((cat) => {
        const meta = NOTIFICATION_CATEGORY_META[cat];
        const items = notificationCatalog.filter((c) => c.category === cat);
        return (
          <div
            key={cat}
            className="overflow-hidden rounded-lg border border-white/[0.06] bg-zinc-950/20"
          >
            <div className="flex flex-wrap items-center gap-2.5 border-b border-white/[0.06] bg-zinc-950/40 px-3.5 py-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.06] bg-zinc-900/60">
                <meta.Icon className="h-3.5 w-3.5 text-zinc-400" strokeWidth={2} />
              </div>
              <div>
                <p className="text-[13px] font-medium text-zinc-100">{meta.title}</p>
                <p className="text-[11px] text-zinc-500">{meta.subtitle}</p>
              </div>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {items.map((item) => {
                const rule = notificationRules[item.key];
                if (!rule?.recipientGroups) {
                  return null;
                }
                return (
                  <div key={item.key} className="p-3.5 transition-colors hover:bg-white/[0.02]">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 gap-2.5">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={() => patchNotificationRule(item.key, { enabled: !rule.enabled })}
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-zinc-600 bg-zinc-950 accent-zinc-400"
                          aria-label={`Enable ${item.title}`}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[13px] font-medium text-zinc-100">{item.title}</p>
                            <Badge variant="neutral" className="font-mono text-[9px] uppercase tracking-wide">
                              Email
                            </Badge>
                          </div>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">{item.description}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 grid gap-3 pl-6 md:grid-cols-2 xl:grid-cols-3">
                      <SettingsField
                        label="Frequency"
                        hint={
                          item.frequencyOptions.length <= 1
                            ? "Fixed cadence for this alert type."
                            : "Evaluation interval for this alert."
                        }
                      >
                        {item.frequencyOptions.length <= 1 ? (
                          <div
                            className={`flex h-10 items-center rounded-lg border border-white/[0.08] bg-zinc-950/50 px-2.5 text-[12px] text-zinc-400 ${!rule.enabled ? "opacity-50" : ""}`}
                          >
                            {rule.frequency}
                          </div>
                        ) : (
                          <Select
                            options={item.frequencyOptions}
                            value={rule.frequency}
                            onChange={(e) => patchNotificationRule(item.key, { frequency: e.target.value })}
                            className="h-10"
                            disabled={!rule.enabled}
                          />
                        )}
                      </SettingsField>
                      <div className="md:col-span-2 xl:col-span-2">
                        <p className="text-[13px] font-medium text-zinc-100">Recipients</p>
                        <p className="mt-0.5 text-[11px] text-zinc-500">
                          Groups resolve to directory users by role. Add ad-hoc addresses for vendors or consultants.
                        </p>
                        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                          {notificationRecipientGroups.map((g) => (
                            <label
                              key={`${item.key}-${g.id}`}
                              className={`flex gap-2 rounded-md border px-2 py-1.5 text-[11px] transition-colors ${
                                rule.enabled
                                  ? "cursor-pointer border-white/[0.06] bg-zinc-950/40 hover:border-white/[0.1]"
                                  : "cursor-not-allowed border-white/[0.04] opacity-50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={rule.recipientGroups[g.id]}
                                disabled={!rule.enabled}
                                onChange={() => toggleNotificationGroup(item.key, g.id)}
                                className="mt-0.5 h-3 w-3 rounded border-zinc-600 bg-zinc-950 accent-zinc-400"
                              />
                              <span className="text-zinc-400">{g.label}</span>
                            </label>
                          ))}
                        </div>
                        <input
                          value={rule.extraEmails}
                          onChange={(e) => patchNotificationRule(item.key, { extraEmails: e.target.value })}
                          disabled={!rule.enabled}
                          className={`${SETTINGS_FIELD_INPUT_CLASS} mt-2 font-mono text-[11px]`}
                          placeholder="Additional addresses, comma-separated"
                          aria-label={`Extra emails for ${item.title}`}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
