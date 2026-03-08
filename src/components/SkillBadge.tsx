import { getTierForLevel, getLevelProgress, getXPForNextLevel, type Tier } from "@/lib/skillSystem";
import { cn } from "@/lib/utils";

interface SkillBadgeProps {
  skillName: string;
  skillEmoji: string;
  skillColor: string;
  level: number;
  xp?: number;
  size?: "sm" | "md" | "lg";
  showProgress?: boolean;
  showPerks?: boolean;
}

export default function SkillBadge({
  skillName,
  skillEmoji,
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
    sm: "px-2 py-1 text-xs gap-1",
    md: "px-3 py-1.5 text-xs gap-1.5",
    lg: "px-4 py-2 text-sm gap-2",
  };

  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn(
          "inline-flex items-center rounded-full border font-ui font-medium transition-all duration-300",
          sizeClasses[size]
        )}
        style={{
          backgroundColor: `${skillColor}12`,
          borderColor: `${skillColor}35`,
          color: skillColor,
          boxShadow: `0 0 8px ${skillColor}20`,
        }}
      >
        <span>{skillEmoji}</span>
        <span>{skillName}</span>
        <span
          className="text-xs font-bold px-1.5 py-0.5 rounded-full"
          style={{ backgroundColor: `${tier.color}25`, color: tier.color }}
        >
          Lv.{level}
        </span>
        <span
          className="text-xs px-1.5 py-0.5 rounded-full border"
          style={{
            backgroundColor: `${tier.color}15`,
            borderColor: `${tier.color}40`,
            color: tier.color,
            boxShadow: `0 0 6px ${tier.glowColor}`,
          }}
        >
          {tier.badge} {tier.name}
        </span>
      </div>

      {showProgress && level < 20 && (
        <div className="space-y-1">
          <div className="flex justify-between font-ui text-xs text-muted-foreground">
            <span>Progress to {level + 1 <= 4 ? "Bachelor" : level + 1 <= 8 ? "Scholar" : level + 1 <= 12 ? "Master" : level + 1 <= 16 ? "Legend" : "Max"}</span>
            <span>{xp}/{xpNeeded} XP</span>
          </div>
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${progress}%`,
                background: `linear-gradient(90deg, ${skillColor}80, ${skillColor})`,
                boxShadow: `0 0 6px ${skillColor}50`,
              }}
            />
          </div>
        </div>
      )}

      {showPerks && (
        <div className="space-y-1">
          {tier.perks.map((perk) => (
            <div key={perk} className="flex items-center gap-2 font-ui text-xs text-muted-foreground">
              <div className="w-1 h-1 rounded-full" style={{ backgroundColor: tier.color }} />
              {perk}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
