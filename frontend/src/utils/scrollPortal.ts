export const PORTAL_PRELOAD_THRESHOLD = 0.15;
export const PORTAL_TRIGGER_RAW_THRESHOLD = 0.985;
export const PORTAL_TRIGGER_DISPLAY_THRESHOLD = 0.992;
export const PORTAL_ARM_RESET_THRESHOLD = 0.72;
export const PORTAL_INITIAL_DISARM_THRESHOLD = 0.45;

export interface PortalVisualState {
  eased: number;
  scale: number;
  translateY: number;
  borderRadius: number;
  surfaceOpacity: number;
  frameOpacity: number;
  vignetteOpacity: number;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/**
 * Computes normalized [0, 1] scroll progress through the footer portal runway.
 * 0 = bottom of the viewport touches the bottom of the footer (top of portal).
 * 1 = bottom of the portal runway reaches the bottom of the viewport.
 */
export function computePortalProgress(
  runwayTop: number,
  runwayHeight: number,
  viewportHeight: number,
): number {
  if (runwayHeight <= 1) return 0;
  const scrolledPastFooter = viewportHeight - runwayTop;
  return clamp01(scrolledPastFooter / runwayHeight);
}

/**
 * Smoothly interpolates visual transforms for the zooming Playground preview.
 * Begins rising, sharpening, and zooming closer as soon as the viewport bottom
 * touches the footer, landing 1:1 with /playground at progress = 1.
 */
export function computePortalVisuals(
  progress: number,
  initialScale = 0.78,
  initialOffsetY = 48,
  initialRadius = 22,
): PortalVisualState {
  const p = clamp01(progress);
  const smoothstep = p * p * (3 - 2 * p);
  // Responsive scroll feel with soft easing at entry and landing.
  const eased = 0.65 * p + 0.35 * smoothstep;

  const surfaceReveal = clamp01(p / 0.32);
  const frameFade = clamp01((p - 0.62) / 0.36);
  const vignetteFade = clamp01((p - 0.35) / 0.55);

  return {
    eased,
    scale: initialScale + (1 - initialScale) * eased,
    translateY: initialOffsetY * (1 - eased),
    borderRadius: initialRadius * (1 - eased),
    surfaceOpacity: 0.58 + 0.42 * surfaceReveal,
    frameOpacity: 1 - frameFade,
    vignetteOpacity: 1 - vignetteFade,
  };
}

/**
 * Re-arms the completion trigger once the user has scrolled clearly above the
 * handoff zone (prevents infinite loops after browser Back scroll restoration).
 */
export function nextArmedState(armed: boolean, rawProgress: number): boolean {
  if (armed) return true;
  return rawProgress <= PORTAL_ARM_RESET_THRESHOLD;
}

export function shouldTriggerPortalHandoff(params: {
  armed: boolean;
  hasNavigated: boolean;
  reducedMotion: boolean;
  rawProgress: number;
  displayProgress: number;
}): boolean {
  if (!params.armed || params.hasNavigated || params.reducedMotion) {
    return false;
  }
  return (
    params.rawProgress >= PORTAL_TRIGGER_RAW_THRESHOLD &&
    params.displayProgress >= PORTAL_TRIGGER_DISPLAY_THRESHOLD
  );
}