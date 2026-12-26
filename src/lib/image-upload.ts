const MIME_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
} as const;

export type SupportedImageMimeType = keyof typeof MIME_EXTENSIONS;

function isSupportedImageMimeType(
  value: string,
): value is SupportedImageMimeType {
  return Object.hasOwn(MIME_EXTENSIONS, value);
}

function matchesImageSignature(
  mimeType: SupportedImageMimeType,
  bytes: Uint8Array,
) {
  if (mimeType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (mimeType === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  if (mimeType === "image/webp") {
    return (
      bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
    );
  }

  return (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(4, 8)) === "ftyp" &&
    ["avif", "avis"].includes(String.fromCharCode(...bytes.slice(8, 12)))
  );
}

export async function validateImageFile(
  file: File,
  allowedMimeTypes: readonly SupportedImageMimeType[],
  maxBytes: number,
) {
  if (
    file.size === 0 ||
    file.size > maxBytes ||
    !isSupportedImageMimeType(file.type) ||
    !allowedMimeTypes.includes(file.type)
  ) {
    return null;
  }

  const mimeType = file.type;
  const signature = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!matchesImageSignature(mimeType, signature)) {
    return null;
  }

  return {
    mimeType,
    extension: MIME_EXTENSIONS[mimeType],
  };
}
