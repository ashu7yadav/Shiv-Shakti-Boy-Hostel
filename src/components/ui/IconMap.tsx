import {
  AirVent,
  BedDouble,
  BookOpen,
  Building2,
  Car,
  Clock,
  Coffee,
  Droplets,
  Lock,
  PlugZap,
  ShieldCheck,
  Smile,
  Sparkles,
  Sun,
  Tv,
  Users,
  Utensils,
  WashingMachine,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react';

const ICON_REGISTRY: Record<string, LucideIcon> = {
  Wifi,
  ShieldCheck,
  Utensils,
  Droplets,
  WashingMachine,
  Sparkles,
  Zap,
  Car,
  BedDouble,
  BookOpen,
  AirVent,
  Tv,
  Clock,
  Building2,
  PlugZap,
  Users,
  Smile,
  Lock,
  Sun,
  Coffee,
};

export function HostelIcon({
  name,
  className = 'w-5 h-5',
}: {
  name: string;
  className?: string;
}) {
  const Icon = ICON_REGISTRY[name] || Sparkles;
  return <Icon className={className} aria-hidden="true" />;
}
