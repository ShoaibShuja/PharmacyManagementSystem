"use client";

import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PharmacySettingsForm } from "@/components/settings/pharmacy-settings-form";
import { UserManagement } from "@/components/settings/user-management";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import type { AppRole } from "@/lib/auth/types";
import { getUserErrorMessage } from "@/lib/errors";
import {
  changeUserRole,
  getSettingsPageData,
  updatePharmacySettings,
} from "@/lib/settings/api";
import { createUser, editUser } from "@/lib/settings/user-actions";
import type { CreateUserValues, EditUserValues } from "@/lib/settings/schema";
import type { PharmacySettingsFormValues } from "@/lib/settings/schema";

const queryKey = ["settings"] as const;

export function SettingsManagement({
  role,
  currentUserId,
}: {
  role: AppRole;
  currentUserId: string;
}) {
  const t = useTranslations();
  const isAdmin = role === "admin";
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({
    queryKey: [...queryKey, role],
    queryFn: () => getSettingsPageData(role),
  });

  const settingsMutation = useMutation({
    mutationFn: (values: PharmacySettingsFormValues) =>
      updatePharmacySettings(values, currentUserId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["medicine-catalog"] }),
        queryClient.invalidateQueries({ queryKey: ["sales-page"] }),
        queryClient.invalidateQueries({ queryKey: ["reports"] }),
      ]);
      toast.success(t("pharmacySettingsSaved"));
    },
    onError: (error) =>
      toast.error(
        getUserErrorMessage(
          t,
          error,
          t("pharmacySettingsCouldNotBeSaved"),
        ),
      ),
  });

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: AppRole }) =>
      changeUserRole(userId, role),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey });
      toast.success(t("userRoleChanged"));
    },
    onError: (error) =>
      toast.error(
        getUserErrorMessage(
          t,
          error,
          t("theUserRoleCouldNotBeChanged"),
        ),
      ),
  });

  const userMutation = useMutation({
    mutationFn: async (values: EditUserValues) => {
      const result = await editUser(values);
      if (result.error) throw new Error(result.error);
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey }); toast.success(t("accountSaved")); },
    onError: async (error) => { await queryClient.invalidateQueries({ queryKey }); toast.error(getUserErrorMessage(t, error, t("accountCouldNotBeSaved"))); },
  });

  const createUserMutation = useMutation({
    mutationFn: async (values: CreateUserValues) => {
      const result = await createUser(values);
      if (result.error) throw new Error(result.error);
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey }); toast.success(t("accountCreated")); },
    onError: async (error) => { await queryClient.invalidateQueries({ queryKey }); toast.error(getUserErrorMessage(t, error, t("accountCouldNotBeCreated"))); },
  });

  if (settingsQuery.isLoading) return <LoadingState />;
  if (settingsQuery.isError || !settingsQuery.data) {
    return (
      <ErrorState
        title={t("settingsCouldNotBeLoaded")}
        message={getUserErrorMessage(
          t,
          settingsQuery.error,
          t("theSettingsPageIsUnavailable"),
        )}
        onRetry={() => settingsQuery.refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("settings")}
        description={
          isAdmin
            ? t("managePharmacyDetailsAndStaffRoles")
            : t("reviewThePharmacyDetailsUsedAcrossThe")
        }
      />

      <PharmacySettingsForm
        settings={settingsQuery.data.settings}
        canEdit={isAdmin}
        isPending={settingsMutation.isPending}
        onSubmit={(values) => settingsMutation.mutate(values)}
      />

      {isAdmin ? (
        <UserManagement
          users={settingsQuery.data.users}
          currentUserId={currentUserId}
          isPending={roleMutation.isPending || userMutation.isPending || createUserMutation.isPending}
          onCreate={(values) => createUserMutation.mutateAsync(values)}
          onEdit={(values) => userMutation.mutateAsync(values)}
          onRoleChange={async (userId, nextRole) => {
            await roleMutation.mutateAsync({ userId, role: nextRole });
          }}
        />
      ) : null}
    </div>
  );
}
