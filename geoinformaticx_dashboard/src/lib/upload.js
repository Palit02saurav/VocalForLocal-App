import { adminClient } from "./api";

// Uploads one picked image (from expo-image-picker) and returns its public URL.
export async function uploadImage(asset) {
  const form = new FormData();
  form.append("image", {
    uri: asset.uri,
    name: asset.fileName || "photo.jpg",
    type: asset.mimeType || "image/jpeg",
  });
  try {
    const res = await adminClient.post("/uploads", form, {
      headers: { "Content-Type": "multipart/form-data" },
      transformRequest: (data) => data,
    });
    return res.data.data.url;
  } catch (err) {
    throw new Error(
      err.response?.data?.message || err.message || "Image upload failed.",
    );
  }
}
