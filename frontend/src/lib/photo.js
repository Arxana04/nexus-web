/** Shrink a photo in the browser and return it as a WebP data URL. */
export async function preparePhoto(file, square) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw new Error("Unsupported photo");
  const photo = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const side = Math.min(photo.width, photo.height);
  const width = square ? side : photo.width;
  const height = square ? side : photo.height;
  const scale = Math.min(1, 1200 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas
    .getContext("2d")
    .drawImage(
      photo,
      (photo.width - width) / 2,
      (photo.height - height) / 2,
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
