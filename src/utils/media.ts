/**
 * Pure media URL helpers — safe URL checks, YouTube/Vimeo ID extraction,
 * embed conversion, and file validation for the CMS media library.
 */

export function isSafeMediaUrl(url: string): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (trimmed.length > 1200) return false;
  if (
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/api/media/') ||
    trimmed === '/favicon.png'
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?(?:.*&)?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match && match[1]) return match[1];
  }
  return null;
}

export function extractVimeoId(url: string): string | null {
  if (!url) return null;
  const match = url.trim().match(/vimeo\.com\/(?:video\/)?(\d{6,12})/);
  return match && match[1] ? match[1] : null;
}

export function getVideoEmbedInfo(url: string): {
  kind: 'youtube' | 'vimeo' | 'direct' | 'invalid';
  embedUrl: string;
  thumbnailUrl: string;
} {
  if (!isSafeMediaUrl(url) || !url.trim()) {
    return { kind: 'invalid', embedUrl: '', thumbnailUrl: '' };
  }
  const ytId = extractYouTubeId(url);
  if (ytId) {
    return {
      kind: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${ytId}?rel=0&autoplay=1`,
      thumbnailUrl: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
    };
  }
  const vimeoId = extractVimeoId(url);
  if (vimeoId) {
    return {
      kind: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?autoplay=1`,
      thumbnailUrl: '',
    };
  }
  return {
    kind: 'direct',
    embedUrl: url.trim(),
    thumbnailUrl: '',
  };
}

export function validateUploadFile(
  file: File,
  kind: 'image' | 'video'
): { valid: boolean; error?: string } {
  const imageTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
  const videoTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg'];

  if (kind === 'image') {
    if (!imageTypes.includes(file.type)) {
      return { valid: false, error: 'Please select a JPG, PNG, WebP, GIF, or AVIF image.' };
    }
    if (file.size > 10 * 1024 * 1024) {
      return { valid: false, error: 'Image file size must be 10 MB or less.' };
    }
    return { valid: true };
  }

  if (!videoTypes.includes(file.type)) {
    return { valid: false, error: 'Please select an MP4, WebM, MOV, or OGG video.' };
  }
  if (file.size > 80 * 1024 * 1024) {
    return { valid: false, error: 'Video file size must be 80 MB or less.' };
  }
  return { valid: true };
}

export function getGoogleMapsEmbedSrc(rawUrl?: string, address?: string): string {
  if (rawUrl && rawUrl.trim()) {
    const trimmed = rawUrl.trim();
    if (trimmed.includes('google.com/maps/embed') && isSafeMediaUrl(trimmed)) {
      return trimmed;
    }
  }
  if (address && address.trim()) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(address.trim())}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  }
  return '';
}
