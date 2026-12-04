import {
  ChartNoAxesCombined,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Truck,
  type LucideIcon,
} from "lucide-react";
import type { AppRole } from "@/lib/auth/types";

export type NavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: readonly AppRole[];
  primary?: boolean;
};

export const navigationItems: NavigationItem[] = [
  {
    label: "dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["admin", "pharmacist", "cashier"],
  },
  {
    label: "medicines",
    href: "/medicines",
    icon: Package,
    roles: ["admin", "pharmacist", "cashier"],
  },
  {
    label: "sales",
    href: "/sales",
    icon: ShoppingCart,
    roles: ["admin", "pharmacist", "cashier"],
  },
  {
    label: "suppliers",
    href: "/suppliers",
    icon: Truck,
    roles: ["admin", "pharmacist"],
  },
  {
    label: "purchases",
    href: "/purchases",
    icon: ReceiptText,
    roles: ["admin", "pharmacist"],
  },
  {
    label: "reports",
    href: "/reports",
    icon: ChartNoAxesCombined,
    roles: ["admin", "pharmacist"],
  },
  {
    label: "settings",
    href: "/settings",
    icon: Settings,
    roles: ["admin", "pharmacist"],
  },
];

export function getNavigationItems(role: AppRole) {
  const availableItems = navigationItems.filter((item) =>
    item.roles.includes(role),
  );

  if (role !== "cashier") return availableItems;

  const cashierOrder = ["/sales", "/medicines", "/dashboard"];
  return availableItems
    .map((item) =>
      item.href === "/sales"
        ? { ...item, label: "newSale", primary: true }
        : item,
    )
    .sort(
      (a, b) =>
        cashierOrder.indexOf(a.href) - cashierOrder.indexOf(b.href),
    );
}
