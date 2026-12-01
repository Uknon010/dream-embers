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
        className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-md border bg-secondary px-2 py-0.5 font-ui text-xs"
        style={{
          borderColor: `color-mix(in srgb, ${tier.color} 45%, transparent)`,
          color: tier.color,
        }}
      >
        <span className="font-semibold">{tier.numeral}</span>
        <span>{tier.name}</span>
      </span>
    );
  }

  return (
    <div
      className="flex w-full min-w-0 max-w-full items-start gap-3 rounded-lg border bg-secondary px-4 py-2 font-ui text-sm sm:w-fit sm:items-center"
      style={{
        borderColor: `color-mix(in srgb, ${tier.color} 45%, transparent)`,
        color: tier.color,
      }}
    >
      <span className="shrink-0 text-lg font-semibold leading-none">{tier.numeral}</span>
      <div className="min-w-0">
        <div className="font-semibold">{tier.name}</div>
        <div className="min-w-0 break-words text-xs text-muted-foreground">
          Level {highestLevel} · <span className="[overflow-wrap:anywhere]">{username}</span>
        </div>
      </div>
    </div>
  );
}
