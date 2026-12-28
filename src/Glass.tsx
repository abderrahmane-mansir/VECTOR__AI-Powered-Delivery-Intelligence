import type { ComponentProps } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Search01Icon,
  Notification02Icon,
  ArrowDown01Icon,
  ArrowUpRight01Icon,
  Add01Icon,
  Remove01Icon,
  Cancel01Icon,
  MapsIcon,
  DeliveryTruck01Icon,
  Route01Icon,
  ChartLineData01Icon,
  PlayIcon,
  PauseIcon,
  RefreshIcon,
  Layers01Icon,
  Location01Icon,
  Target01Icon,
  Tick02Icon,
  Alert02Icon,
  Wifi01Icon,
  FilterHorizontalIcon,
  FlashIcon,
} from "./icons";
const icons = {
  search: Search01Icon,
  bell: Notification02Icon,
  down: ArrowDown01Icon,
  expand: ArrowUpRight01Icon,
  plus: Add01Icon,
  minus: Remove01Icon,
  close: Cancel01Icon,
  map: MapsIcon,
  truck: DeliveryTruck01Icon,
  route: Route01Icon,
  chart: ChartLineData01Icon,
  play: PlayIcon,
  pause: PauseIcon,
  reset: RefreshIcon,
  layers: Layers01Icon,
  pin: Location01Icon,
  target: Target01Icon,
  tick: Tick02Icon,
  alert: Alert02Icon,
  wifi: Wifi01Icon,
  filter: FilterHorizontalIcon,
  ai: FlashIcon,
};
export type Glyph = keyof typeof icons;
export function Icon({ name, size = 18 }: { name: Glyph; size?: number }) {
  return (
    <HugeiconsIcon
      icon={icons[name]}
      size={size}
      strokeWidth={1.5}
      aria-hidden
    />
  );
}
export function GlassPanel({ className, ...props }: ComponentProps<"section">) {
  return <section {...props} className={"glass " + (className || "")} />;
}
export function GlassButton({ className, ...props }: ComponentProps<"button">) {
  return <button {...props} className={"glass " + (className || "")} />;
}
