import { createElement } from 'react';
import {
  Calculator,
  Clapperboard,
  FileText,
  Gauge,
  HeartPulse,
  MapPin,
  Megaphone,
  MessageCircle,
  MousePointerClick,
  PenLine,
  Radar,
  Sparkles,
  Wrench,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react';
import { toolCategories, type FreeTool, type ToolIconName } from '../../data/tools';

// Icon names in data/tools.ts mapped to lucide icons, so the data file stays plain.
const ICONS: Record<ToolIconName, LucideIcon> = {
  radar: Radar,
  'file-text': FileText,
  gauge: Gauge,
  'map-pin': MapPin,
  'mouse-pointer': MousePointerClick,
  megaphone: Megaphone,
  clapperboard: Clapperboard,
  sparkles: Sparkles,
  calculator: Calculator,
  'message-circle': MessageCircle,
  'heart-pulse': HeartPulse,
  'pen-line': PenLine,
};

export function iconFor(name?: ToolIconName): LucideIcon {
  return (name && ICONS[name]) || Wrench;
}

/** A tool's icon = the icon of its home (first) category. */
export function toolIcon(t: FreeTool): LucideIcon {
  return iconFor(toolCategories.find((c) => c.id === t.cats[0])?.icon);
}

/** Renders a pack/category icon by name (a plain lookup, so no component is created during render). */
export function PackIcon({ name, ...props }: { name?: ToolIconName } & LucideProps) {
  return createElement(iconFor(name), { 'aria-hidden': true, ...props });
}

/** Renders a tool's icon (its home category's icon). */
export function ToolIcon({ tool, ...props }: { tool: FreeTool } & LucideProps) {
  return createElement(toolIcon(tool), { 'aria-hidden': true, ...props });
}
