import type { Dispatch, SetStateAction } from "react";
import {
  SettingsInlineEmpty,
  SettingsInlineError,
} from "@/components/settings/settings-inline-feedback";
import { SettingsTableShell } from "@/components/settings/settings-table-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { rolePermissionSummary } from "@/lib/settings-mock-data";
import {
  settingsAccessScopeOptions,
  settingsRoleOptions,
  SETTINGS_FIELD_INPUT_CLASS,
} from "@/lib/settings-ui-constants";
import type { SettingsUser } from "@/lib/settings-config";
import { Eye, KeyRound, UserPlus, UserX } from "lucide-react";

export function SettingsUsersTab({
  usersError,
  onRetry,
  users,
  showInvitePanel,
  setShowInvitePanel,
  inviteDraft,
  setInviteDraft,
  onInviteUser,
  updateUserRole,
  deactivationTargetId,
  setDeactivationTargetId,
  onConfirmDeactivate,
}: {
  usersError: boolean;
  onRetry: () => void;
  users: SettingsUser[];
  showInvitePanel: boolean;
  setShowInvitePanel: Dispatch<SetStateAction<boolean>>;
  inviteDraft: {
    name: string;
    email: string;
    role: SettingsUser["role"];
    accessScope: SettingsUser["accessScope"];
  };
  setInviteDraft: Dispatch<
    SetStateAction<{
      name: string;
      email: string;
      role: SettingsUser["role"];
      accessScope: SettingsUser["accessScope"];
    }>
  >;
  onInviteUser: () => void;
  updateUserRole: (userId: string, role: SettingsUser["role"]) => void;
  deactivationTargetId: string | null;
  setDeactivationTargetId: (id: string | null) => void;
  onConfirmDeactivate: (userId: string) => void;
}) {
  if (usersError) {
    return <SettingsInlineError onRetry={onRetry} />;
  }
  if (users.length === 0) {
    return <SettingsInlineEmpty text="No users configured yet." />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-lg border border-white/[0.06] bg-zinc-950/30 px-3 py-2.5">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-zinc-100">Directory</p>
          <p className="text-[11px] leading-snug text-zinc-500">
            Roles control reporting scope; changes apply on next sign-in where noted.
          </p>
        </div>
        <Button size="sm" className="h-8 gap-1.5 text-[12px]" onClick={() => setShowInvitePanel((prev) => !prev)}>
          <UserPlus className="h-3.5 w-3.5" />
          {showInvitePanel ? "Close" : "Invite user"}
        </Button>
      </div>

      {showInvitePanel && (
        <div className="rounded-lg border border-white/[0.08] bg-zinc-900/40 p-3.5">
          <p className="text-[13px] font-semibold text-zinc-100">Invite user</p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Sends a secure link to the address below. They choose a password on first sign-in.
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <input
              value={inviteDraft.name}
              onChange={(e) => setInviteDraft((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Full name"
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
            <input
              value={inviteDraft.email}
              onChange={(e) => setInviteDraft((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="email@saultnissan.ca"
              className={SETTINGS_FIELD_INPUT_CLASS}
            />
            <Select
              options={[...settingsRoleOptions]}
              value={inviteDraft.role}
              onChange={(e) =>
                setInviteDraft((prev) => ({ ...prev, role: e.target.value as SettingsUser["role"] }))
              }
            />
            <Select
              options={[...settingsAccessScopeOptions]}
              value={inviteDraft.accessScope}
              onChange={(e) =>
                setInviteDraft((prev) => ({
                  ...prev,
                  accessScope: e.target.value as SettingsUser["accessScope"],
                }))
              }
            />
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setShowInvitePanel(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={onInviteUser}>
              Send Invite
            </Button>
          </div>
        </div>
      )}

      <SettingsTableShell>
        <thead className="border-b border-white/[0.06] bg-zinc-950/60 text-[10px] font-semibold uppercase tracking-[0.08em] text-zinc-500">
          <tr>
            <th className="px-3 py-2.5 text-left font-semibold">Name</th>
            <th className="px-3 py-2.5 text-left font-semibold">Email</th>
            <th className="px-3 py-2.5 text-left font-semibold">Role</th>
            <th className="px-3 py-2.5 text-left font-semibold">Status</th>
            <th className="px-3 py-2.5 text-left font-semibold">Last sign-in</th>
            <th className="px-3 py-2.5 text-left font-semibold">Data scope</th>
            <th className="px-3 py-2.5 text-left font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr
              key={user.id}
              className="border-t border-white/[0.04] align-top transition-colors hover:bg-white/[0.02]"
            >
              <td className="px-3 py-2.5">
                <p className="text-[13px] font-medium text-zinc-100">{user.name}</p>
              </td>
              <td className="px-3 py-2.5 text-[12px] text-zinc-400">{user.email}</td>
              <td className="min-w-[168px] px-3 py-2">
                <Select
                  options={[...settingsRoleOptions]}
                  value={user.role}
                  onChange={(e) => updateUserRole(user.id, e.target.value as SettingsUser["role"])}
                  className="h-9 text-[12px]"
                />
              </td>
              <td className="px-3 py-2.5">
                <Badge
                  variant={
                    user.status === "Active" ? "success" : user.status === "Invited" ? "warning" : "danger"
                  }
                >
                  {user.status}
                </Badge>
              </td>
              <td className="px-3 py-2.5 text-[12px] text-zinc-500">{user.lastLogin}</td>
              <td className="max-w-[140px] px-3 py-2.5 text-[12px] leading-snug text-zinc-400">
                {user.accessScope}
              </td>
              <td className="min-w-[240px] px-3 py-2.5">
                <div className="flex flex-wrap gap-1">
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px] text-zinc-400 hover:text-zinc-100">
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" className="h-7 gap-1 px-2 text-[11px] text-zinc-400 hover:text-zinc-100">
                    <Eye className="h-3 w-3 opacity-70" />
                    Scope
                  </Button>
                  <Button size="sm" variant="ghost" className="h-7 gap-1 px-2 text-[11px] text-zinc-400 hover:text-zinc-100">
                    <KeyRound className="h-3 w-3 opacity-70" />
                    Reset
                  </Button>
                  {user.status === "Invited" ? (
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-[11px] text-zinc-400 hover:text-zinc-100">
                      Resend
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 gap-1 px-2 text-[11px] text-rose-400/90 hover:text-rose-200"
                      onClick={() => setDeactivationTargetId(user.id)}
                    >
                      <UserX className="h-3 w-3" />
                      Deactivate
                    </Button>
                  )}
                </div>
                {deactivationTargetId === user.id && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-rose-500/25 bg-rose-950/40 px-2 py-1.5 text-[11px]">
                    <span className="text-rose-200/95">Remove access for this user?</span>
                    <Button
                      size="sm"
                      variant="danger"
                      className="h-7 rounded-md px-2 py-0 text-xs"
                      onClick={() => onConfirmDeactivate(user.id)}
                    >
                      Confirm
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 rounded-md px-2 py-0 text-xs"
                      onClick={() => setDeactivationTargetId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </SettingsTableShell>

      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {rolePermissionSummary.map((roleCard) => (
          <div key={roleCard.role} className="rounded-lg border border-white/[0.06] bg-zinc-950/25 px-3 py-2.5">
            <p className="text-[12px] font-semibold text-zinc-200">{roleCard.role}</p>
            <div className="mt-2 space-y-1">
              {roleCard.permissions.map((permission) => (
                <p key={permission} className="text-[11px] leading-snug text-zinc-500">
                  {permission}
                </p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
