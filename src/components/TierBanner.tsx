import { cn } from "@/lib/utils";
import { getTierForLevel } from "@/lib/skillSystem";

interface TierBannerProps {
  highestLevel: number;
  username: string;
  size?: "sm" | "lg";
}

export default function TierBanner({ highestLevel, username, size = "lg" }: TierBannerProps) {
  const tier = getTierForLevel(highestLevel);

  if (size === "sm") {
    return (
      <span
        className="inline-flex items-center gap-1 font-ui text-xs px-2 py-0.5 rounded-full border"
        style={{
          backgroundColor: `${tier.color}15`,
          borderColor: `${tier.color}40`,
          color: tier.color,
          boxShadow: `0 0 6px ${tier.glowColor}`,
        }}
      >
        {tier.badge} {tier.name}
      </span>
    );
  }

  return (
    <div
      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border font-ui text-sm"
      style={{
        background: `linear-gradient(135deg, ${tier.color}10, ${tier.color}05)`,
        borderColor: `${tier.color}40`,
        color: tier.color,
        boxShadow: `0 0 20px ${tier.glowColor}`,
      }}
    >
      <span className="text-lg">{tier.badge}</span>
      <div>
        <div className="font-semibold">{tier.name}</div>
        <div className="text-xs opacity-70">Level {highestLevel} · {username}</div>
      </div>
    </div>
  );
}
