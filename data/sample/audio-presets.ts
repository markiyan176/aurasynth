// AuraSynth Soundscape Presets & Stream Endpoint Normalizer (with IPv6 support from Lab 4 ufo fix)
export const ALLOWED_REDIRECT_HOSTS = ['aurasynth.internal', 'api.aurasynth.internal', '[::1]'] as const;
export const AURASYNTH_BINAURAL_FREQUENCIES_HZ = {
  alpha_deep_focus: 10,
  theta_kyoto_zen: 6,
  beta_cyber_lounge: 18,
  delta_starlit_campfire: 2.5,
} as const;

export interface ParsedEndpoint {
  protocol: string;
  host: string;
  port: string;
  pathname: string;
  isIPv6: boolean;
}

export function parseEndpointUrl(rawUrl: string): ParsedEndpoint {
  const ipv6Match = rawUrl.match(/^(https?:)\/\/(\[[^\]]+\])(?::(\d+))?(\/.*)?$/i);
  if (ipv6Match) {
    return {
      protocol: ipv6Match[1].toLowerCase(),
      host: ipv6Match[2].toLowerCase(),
      port: ipv6Match[3] ?? '',
      pathname: ipv6Match[4] ?? '/',
      isIPv6: true,
    };
  }
  const stdMatch = rawUrl.match(/^(https?:)\/\/([^/:]+)(?::(\d+))?(\/.*)?$/i);
  if (!stdMatch) {
    throw new Error('INVALID_ENDPOINT_URL');
  }
  return {
    protocol: stdMatch[1].toLowerCase(),
    host: stdMatch[2].toLowerCase(),
    port: stdMatch[3] ?? '',
    pathname: stdMatch[4] ?? '/',
    isIPv6: false,
  };
}
