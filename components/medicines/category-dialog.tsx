"use client";

import { getValidationMessage } from "@/lib/errors";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  categorySchema,
  type CategoryFormValues,
} from "@/lib/medicines/schema";

type CategoryDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  onSubmit: (values: CategoryFormValues) => void;
};

export function CategoryDialog({
  open,
  onOpenChange,
  isPending,
  onSubmit,
}: CategoryDialogProps) {
  const t = useTranslations();
  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", description: "" },
  });

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) form.reset();
    onOpenChange(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("addCategory")}</DialogTitle>
          <DialogDescription>
            {t("categoriesMakeTheMedicineListEasierTo")}
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-5" onSubmit={form.handleSubmit(onSubmit)}>
          <div className="grid gap-2">
            <Label htmlFor="category-name">{t("categoryName")}</Label>
            <Input
              id="category-name"
              autoFocus
              placeholder={t("examplePainRelief")}
              {...form.register("name")}
            />
            {form.formState.errors.name ? (
              <p className="text-xs text-destructive">
                {getValidationMessage(t, form.formState.errors.name.message)}
              </p>
            ) : null}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="category-description">{t("description")}</Label>
            <Textarea
              id="category-description"
              placeholder={t("optionalShortDescription")}
              {...form.register("description")}
            />
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <LoaderCircle className="size-4 animate-spin" /> : null}
              {t("addCategory")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
