import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect, afterEach } from "vitest";

interface D3MotionHook {
  duration: number;
  fps: number;
  width: number;
  height: number;
  renderAt: (t: number, canvas?: HTMLCanvasElement) => boolean;
}

declare global {
  interface Window {
    d3Motion?: D3MotionHook;
  }
}

function mountPromoHtml(): D3MotionHook {
  const htmlPath = resolve(process.cwd(), "public/vesper-promo.html");
  const html = readFileSync(htmlPath, "utf-8");

  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/i);
  if (!bodyMatch || !scriptMatch) {
    throw new Error("Could not extract body or inline script from public/vesper-promo.html");
  }

  document.body.className = "preview-mode";
  document.body.innerHTML = bodyMatch[1].replace(/<script>[\s\S]*?<\/script>/i, "");

  // Execute the standalone inline script in the jsdom window context
  const fn = new Function(scriptMatch[1]);
  fn.call(window);

  if (!window.d3Motion) {
    throw new Error("window.d3Motion was not registered");
  }
  return window.d3Motion;
}

function snapshotStageStyles(): Record<string, { opacity: string; transform: string; text: string }> {
  const ids = [
    "zenith-glow",
    "top-meta",
    "odo-hour",
    "odo-min",
    "odo-ampm",
    "scene-intro",
    "intro-emblem",
    "intro-wordmark",
    "intro-sub",
    "scene-room",
    "room-eyebrow",
    "room-card",
    "msg-1",
    "msg-2",
    "msg-3",
    "composer-bar",
    "typed-content",
    "composer-caret",
    "send-btn",
    "scene-outro",
    "outro-l1",
    "outro-l2",
    "outro-l3",
    "outro-lockup",
  ];
  const snap: Record<string, { opacity: string; transform: string; text: string }> = {};
  for (const id of ids) {
    const el = document.getElementById(id);
    snap[id] = {
      opacity: el?.style.opacity ?? "",
      transform: el?.style.transform ?? "",
      text: id === "typed-content" ? el?.textContent ?? "" : "",
    };
  }
  return snap;
}

afterEach(() => {
  delete window.d3Motion;
  document.body.innerHTML = "";
  document.body.className = "";
});

describe("public/vesper-promo.html (d3motion-pro deterministic contract)", () => {
  it("registers window.d3Motion with 9:16 60 FPS specs and renders zero NaNs across key frames", () => {
    const hook = mountPromoHtml();

    expect(hook.duration).toBe(8.0);
    expect(hook.fps).toBe(60);
    expect(hook.width).toBe(1080);
    expect(hook.height).toBe(1920);

    for (const t of [0, 0.5, 3.2, 4.8, 5.8, 8.0]) {
      const paintedCanvas = hook.renderAt(t);
      expect(paintedCanvas).toBe(false);
      expect(document.body.classList.contains("export-mode")).toBe(true);

      const allStyled = document.querySelectorAll<HTMLElement>("[style]");
      allStyled.forEach((el) => {
        expect(el.getAttribute("style")).not.toContain("NaN");
      });
    }

    // Spot check scene progression
    hook.renderAt(0);
    expect(Number(document.getElementById("scene-room")?.style.opacity)).toBe(0);
    expect(Number(document.getElementById("scene-outro")?.style.opacity)).toBe(0);

    hook.renderAt(4.8);
    expect(Number(document.getElementById("scene-room")?.style.opacity)).toBeGreaterThan(0.9);
    expect(document.getElementById("typed-content")?.textContent?.length).toBeGreaterThan(10);

    hook.renderAt(8.0);
    expect(Number(document.getElementById("scene-outro")?.style.opacity)).toBe(1);
    expect(Number(document.getElementById("outro-lockup")?.style.opacity)).toBe(1);
  });

  it("renders identically when scrubbed out of order (renderAt(3.2) then renderAt(0.4))", () => {
    const hook = mountPromoHtml();

    hook.renderAt(0.4);
    const firstPass = snapshotStageStyles();

    hook.renderAt(3.2);
    hook.renderAt(7.6);
    hook.renderAt(0.4);
    const secondPass = snapshotStageStyles();

    expect(secondPass).toEqual(firstPass);
  });
});
