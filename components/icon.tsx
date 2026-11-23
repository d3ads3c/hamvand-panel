import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  Calendar03Icon,
  ChartLineData01Icon,
  DashboardSquare01Icon,
  FavouriteIcon,
  Megaphone01Icon,
  MoreHorizontalIcon,
  Notification01Icon,
  Package01Icon,
  Search01Icon,
  Settings01Icon,
  ShoppingBasket01Icon,
  UserGroupIcon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons";

export type IconName =
  | "grid"
  | "campaign"
  | "box"
  | "order"
  | "heart"
  | "wallet"
  | "users"
  | "settings"
  | "search"
  | "bell"
  | "chevron"
  | "arrow"
  | "calendar"
  | "dots"
  | "trend";

const icons: Record<IconName, IconSvgElement> = {
  grid: DashboardSquare01Icon,
  campaign: Megaphone01Icon,
  box: Package01Icon,
  order: ShoppingBasket01Icon,
  heart: FavouriteIcon,
  wallet: Wallet01Icon,
  users: UserGroupIcon,
  settings: Settings01Icon,
  search: Search01Icon,
  bell: Notification01Icon,
  chevron: ArrowRight01Icon,
  arrow: ArrowRight01Icon,
  calendar: Calendar03Icon,
  dots: MoreHorizontalIcon,
  trend: ChartLineData01Icon,
};

export function Icon({
  name,
  size = 20,
}: {
  name: IconName;
  size?: number;
}) {
  return (
    <HugeiconsIcon
      aria-hidden="true"
      icon={icons[name]}
      size={size}
      strokeWidth={1.8}
    />
  );
}
