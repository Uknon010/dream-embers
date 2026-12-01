import type { LucideIcon } from "lucide-react";
import { getTierForLevel, getLevelProgress, getXPForNextLevel } from "@/lib/skillSystem";
import { cn } from "@/lib/utils";

interface SkillBadgeProps {
  skillName: string;
  skillIcon: LucideIcon;
  skillColor: string;
  level: number;
  xp?: number;
  size?: "sm" | "md" | "lg";
  showProgress?: boolean;
  showPerks?: boolean;
}

export default function SkillBadge({
  skillName,
  skillIcon: SkillIcon,
  skillColor,
  level,
  xp = 0,
  size = "md",
  showProgress = false,
  showPerks = false,
}: SkillBadgeProps) {
  const tier = getTierForLevel(level);
  const progress = getLevelProgress(xp, level);
  const xpNeeded = getXPForNextLevel(level);

  const sizeClasses = {
    sm: "px-2 py-1 text-xs gap-1.5",
    md: "px-3 py-1.5 text-xs gap-1.5",
    lg: "px-4 py-2 text-sm gap-2",
  };

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-2">
      <div
        className={cn(
          "inline-flex w-fit min-w-0 max-w-full flex-wrap items-center rounded-md border bg-secondary font-ui font-medium",
          sizeClasses[size]
        )}
        style={{
          borderColor: `color-mix(in srgb, ${skillColor} 45%, transparent)`,
          color: skillColor,
        }}
      >
        <SkillIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span className="min-w-0 break-words">{skillName}</span>
        <span className="shrink-0 text-xs font-semibold text-muted-foreground">Lv.{level}</span>
        <span
          className="inline-flex items-center gap-1 whitespace-nowrap border-l border-border pl-1.5 text-xs"
          style={{ color: tier.color }}
        >
          <span className="font-semibold">{tier.numeral}</span>
          <span>{tier.name}</span>
        </span>
      </div>

      {showProgress && level < 20 && (
        <div className="min-w-0 max-w-full space-y-1">
          <div className="flex min-w-0 flex-wrap justify-between gap-x-2 gap-y-1 font-ui text-xs text-muted-foreground">
            <span className="min-w-0 break-words">Progress to {level + 1 <= 4 ? "Bachelor" : level + 1 <= 8 ? "Scholar" : level + 1 <= 12 ? "Master" : level + 1 <= 16 ? "Legend" : "Max"}</span>
            <span className="shrink-0">{xp}/{xpNeeded} XP</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-sm bg-muted">
            <div
              className="h-full rounded-sm transition-[width] duration-700"
              style={{
                width: `${progress}%`,
                backgroundColor: skillColor,
              }}
            />
          </div>
        </div>
      )}

      {showPerks && (
        <div className="min-w-0 max-w-full space-y-1">
          {tier.perks.map((perk) => (
            <div key={perk} className="flex min-w-0 items-start gap-2 font-ui text-xs text-muted-foreground">
              <div className="mt-1.5 h-1 w-1 shrink-0 rounded-full" style={{ backgroundColor: tier.color }} />
              <span className="min-w-0 break-words">{perk}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
