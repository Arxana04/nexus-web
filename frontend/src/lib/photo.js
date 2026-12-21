/**
 * Shrink a photo in the browser and return it as a WebP data URL. Portraits are
 * cropped to 4:5, keeping more of the top because that is where faces are.
 */
export async function preparePhoto(file, portrait) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw new Error("Unsupported photo");
  const photo = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const width = portrait
    ? Math.min(photo.width, photo.height * 0.8)
    : photo.width;
  const height = portrait ? Math.min(photo.height, width / 0.8) : photo.height;
  const scale = Math.min(1, 1200 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas
    .getContext("2d")
    .drawImage(
      photo,
      (photo.width - width) / 2,
      (photo.height - height) * (portrait ? 0.2 : 0.5),
      width,
      height,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  photo.close();
  const data = canvas.toDataURL("image/webp", 0.86);
  if (data.length > 1500000) throw new Error("Photo too large");
  return data;
}

/** Built-in posters live in the site bundle. Upload them on first publish. */
export async function uploadable(photo) {
  if (typeof photo !== "string" || photo.startsWith("data:")) return photo;
  const response = await fetch(photo);
  if (!response.ok) throw new Error("Cannot read the built-in photo");
  return preparePhoto(await response.blob(), false);
}
