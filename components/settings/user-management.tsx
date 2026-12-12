"use client";

import { useDisplayFormatter } from "@/i18n/use-display-formatter";
import { getValidationMessage } from "@/lib/errors";
import { useTranslations } from "next-intl";
import { ShieldCheck, UserRoundCog, UsersRound } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createUserSchema, editUserSchema, type CreateUserValues, type EditUserValues } from "@/lib/settings/schema";
import type { AppRole } from "@/lib/auth/types";
import type { ManagedUser } from "@/lib/settings/types";

type PendingRoleChange = {
  user: ManagedUser;
  role: AppRole;
};

export function UserManagement({
  users,
  currentUserId,
  isPending,
  onRoleChange,
  onEdit,
  onCreate,
}: {
  users: ManagedUser[];
  currentUserId: string;
  isPending: boolean;
  onRoleChange: (userId: string, role: AppRole) => Promise<void>;
  onEdit: (values: EditUserValues) => Promise<void>;
  onCreate: (values: CreateUserValues) => Promise<void>;
}) {
  const t = useTranslations();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [pendingChange, setPendingChange] =
    useState<PendingRoleChange | null>(null);
  const counts = useMemo(
    () => ({
      admin: users.filter((user) => user.role === "admin").length,
      pharmacist: users.filter((user) => user.role === "pharmacist").length,
      cashier: users.filter((user) => user.role === "cashier").length,
    }),
    [users],
  );

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-start gap-3 border-b px-5 py-4">
          <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <UsersRound className="size-5" />
          </div>
          <div>
            <h2 className="font-semibold">{t("usersAndRoles")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("manageStaffAccounts")}
            </p>
          </div>
          <Button className="ms-auto" onClick={() => setCreating(true)}>{t("createAccount")}</Button>
        </div>
        <CardContent className="p-0">
          <div className="grid grid-cols-3 gap-2 border-b p-4">
            <RoleCount label={t("admins")} value={counts.admin} />
            <RoleCount label={t("pharmacists")} value={counts.pharmacist} />
            <RoleCount label={t("cashiers")} value={counts.cashier} />
          </div>

          {users.length === 0 ? (
            <div className="p-8 text-center">
              <UserRoundCog className="mx-auto size-8 text-muted-foreground" />
              <p className="mt-3 font-medium">{t("noStaffProfilesFound")}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("addStaffToGetStarted")}
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("user")}</TableHead>
                      <TableHead>{t("status")}</TableHead>
                      <TableHead className="w-52">{t("role")}</TableHead>
                      <TableHead className="w-px"><span className="sr-only">{t("actions")}</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <p className="font-medium">
                            {user.full_name.trim() || t("nameNotProvided")}
                            {user.id === currentUserId ? " (You)" : ""}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {user.email}
                          </p>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={user.is_active ? "secondary" : "outline"}
                          >
                            {user.is_active ? t("active") : t("inactive")}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <RoleSelect
                            user={user}
                            currentUserId={currentUserId}
                            onChange={(role) =>
                              setPendingChange({ user, role })
                            }
                          />
                        </TableCell>
                        <TableCell className="w-px"><Button variant="outline" size="sm" onClick={() => setEditing(user)}>{t("edit2")}</Button></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="divide-y md:hidden">
                {users.map((user) => (
                  <div key={user.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {user.full_name.trim() || t("nameNotProvided")}
                          {user.id === currentUserId ? " (You)" : ""}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {user.email}
                        </p>
                      </div>
                      <Badge
                        variant={user.is_active ? "secondary" : "outline"}
                      >
                        {user.is_active ? t("active") : t("inactive")}
                      </Badge>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setEditing(user)}>{t("editAccount")}</Button>
                    <RoleSelect
                      user={user}
                      currentUserId={currentUserId}
                      onChange={(role) => setPendingChange({ user, role })}
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {creating && <CreateUserDialog isPending={isPending} onClose={() => setCreating(false)} onCreate={onCreate} />}
      {editing && <EditUserDialog user={editing} currentUserId={currentUserId} isPending={isPending} onClose={() => setEditing(null)} onEdit={onEdit} />}

      <Dialog
        open={pendingChange !== null}
        onOpenChange={(open) => {
          if (!open && !isPending) setPendingChange(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("changeThisUserSRole")}</DialogTitle>
            <DialogDescription>
              {pendingChange
                ? t("roleChangeDescription", { name: pendingChange.user.full_name.trim() || pendingChange.user.email, role: t(pendingChange.role) })
                : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border bg-muted/40 p-4 text-sm">
            <div className="flex items-center gap-2 font-medium">
              <ShieldCheck className="size-4 text-primary" />
              {t("roleAccess")}
            </div>
            <p className="mt-2 text-muted-foreground">
              {t("adminHasFullAccessPharmacistManagesPharmacy")}
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              disabled={isPending}
              onClick={() => setPendingChange(null)}
            >
              {t("keepCurrentRole")}
            </Button>
            <Button
              disabled={isPending || !pendingChange}
              onClick={async () => {
                if (!pendingChange) return;
                try {
                  await onRoleChange(
                    pendingChange.user.id,
                    pendingChange.role,
                  );
                  setPendingChange(null);
                } catch {
                  // Mutation feedback is shown by the parent.
                }
              }}
            >
              {isPending ? t("changingRole") : t("changeRole")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function RoleSelect({
  user,
  currentUserId,
  onChange,
}: {
  user: ManagedUser;
  currentUserId: string;
  onChange: (role: AppRole) => void;
}) {
  const t = useTranslations();
  const isCurrentUser = user.id === currentUserId;
  return (
    <div>
      <Select
        value={user.role}
        disabled={isCurrentUser}
        onValueChange={(value: AppRole) => onChange(value)}
      >
        <SelectTrigger aria-label={t("roleFor", { v0: user.email })}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="admin">{t("admin")}</SelectItem>
          <SelectItem value="pharmacist">{t("pharmacist")}</SelectItem>
          <SelectItem value="cashier">{t("cashier")}</SelectItem>
        </SelectContent>
      </Select>
      {isCurrentUser ? (
        <p className="mt-1 text-xs text-muted-foreground">
          {t("youCannotChangeYourOwnRole")}
        </p>
      ) : null}
    </div>
  );
}

function RoleCount({ label, value }: { label: string; value: number }) {
  const f = useDisplayFormatter();
  return (
    <div className="rounded-lg bg-muted/50 p-3 text-center">
      <p className="text-xl font-semibold">{f.number(value)}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function EditUserDialog({ user, currentUserId, isPending, onClose, onEdit }: {
  user: ManagedUser; currentUserId: string; isPending: boolean;
  onClose: () => void; onEdit: (values: EditUserValues) => Promise<void>;
}) {
  const t = useTranslations();
  const [values, setValues] = useState<EditUserValues>({ userId: user.id, full_name: user.full_name, email: user.email, password: "", is_active: user.is_active });
  const [error, setError] = useState("");
  return <Dialog open onOpenChange={(open) => { if (!open && !isPending) onClose(); }}>
    <DialogContent>
      <DialogHeader><DialogTitle>{t("editAccount")}</DialogTitle><DialogDescription>{t("updateStaffDetailsAndAccessLeavePassword")}</DialogDescription></DialogHeader>
      <form className="space-y-4" onSubmit={async (event) => {
        event.preventDefault();
        const result = editUserSchema.safeParse(values);
        if (!result.success) { setError(getValidationMessage(t, result.error.issues[0]?.message)); return; }
        setError("");
        try { await onEdit(result.data); onClose(); } catch { /* Parent displays the error. */ }
      }}>
        <div className="space-y-2"><Label htmlFor="edit-user-name">{t("fullName")}</Label><Input id="edit-user-name" value={values.full_name} onChange={(event) => setValues({ ...values, full_name: event.target.value })} maxLength={120} required /></div>
        <div className="space-y-2"><Label htmlFor="edit-user-email">{t("email")}</Label><Input id="edit-user-email" type="email" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} required /></div>
        <div className="space-y-2"><Label htmlFor="edit-user-password">{t("newPassword")}</Label><Input id="edit-user-password" type="password" autoComplete="new-password" value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} /></div>
        <div className="space-y-2"><Label htmlFor="edit-user-status">{t("status")}</Label><Select value={values.is_active ? "active" : "inactive"} disabled={user.id === currentUserId} onValueChange={(value) => setValues({ ...values, is_active: value === "active" })}><SelectTrigger id="edit-user-status"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="active">{t("active")}</SelectItem><SelectItem value="inactive">{t("inactive")}</SelectItem></SelectContent></Select>{user.id === currentUserId && <p className="text-xs text-muted-foreground">{t("youCannotDeactivateYourOwnAccount")}</p>}</div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" disabled={isPending} onClick={onClose}>{t("cancel")}</Button><Button type="submit" disabled={isPending}>{isPending ? t("saving") : t("saveChanges")}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

function CreateUserDialog({ isPending, onClose, onCreate }: {
  isPending: boolean; onClose: () => void; onCreate: (values: CreateUserValues) => Promise<void>;
}) {
  const t = useTranslations();
  const [values, setValues] = useState<CreateUserValues>({ full_name: "", email: "", password: "", role: "cashier" });
  const [error, setError] = useState("");
  return <Dialog open onOpenChange={(open) => { if (!open && !isPending) onClose(); }}>
    <DialogContent>
      <DialogHeader><DialogTitle>{t("createAccount")}</DialogTitle><DialogDescription>{t("createStaffDescription")}</DialogDescription></DialogHeader>
      <form className="space-y-4" onSubmit={async (event) => {
        event.preventDefault();
        const result = createUserSchema.safeParse(values);
        if (!result.success) { setError(getValidationMessage(t, result.error.issues[0]?.message)); return; }
        setError("");
        try { await onCreate(result.data); onClose(); } catch { /* Parent displays the error. */ }
      }}>
        <div className="space-y-2"><Label htmlFor="create-user-name">{t("fullName")}</Label><Input id="create-user-name" value={values.full_name} onChange={(event) => setValues({ ...values, full_name: event.target.value })} maxLength={120} required /></div>
        <div className="space-y-2"><Label htmlFor="create-user-email">{t("email")}</Label><Input id="create-user-email" type="email" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} maxLength={254} required /></div>
        <div className="space-y-2"><Label htmlFor="create-user-password">{t("password")}</Label><Input id="create-user-password" type="password" autoComplete="new-password" minLength={8} value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} required /></div>
        <div className="space-y-2"><Label htmlFor="create-user-role">{t("role")}</Label><Select value={values.role} onValueChange={(role: AppRole) => setValues({ ...values, role })}><SelectTrigger id="create-user-role"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="admin">{t("admin")}</SelectItem><SelectItem value="pharmacist">{t("pharmacist")}</SelectItem><SelectItem value="cashier">{t("cashier")}</SelectItem></SelectContent></Select></div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" disabled={isPending} onClick={onClose}>{t("cancel")}</Button><Button type="submit" disabled={isPending}>{isPending ? t("creatingAccount") : t("createAccount")}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
