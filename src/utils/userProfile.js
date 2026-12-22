"use strict";

const ALLOWED_GENDERS = new Set(["", "Male", "Female", "Other", "Prefer not to say"]);
const ALLOWED_BLOOD_TYPES = new Set(["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"]);
const PRESET_AVATAR_REGEX = /^preset:[a-z0-9-]{2,30}$/;
const BASE64_IMAGE_REGEX = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const GOOGLE_URL_REGEX = /^https:\/\/lh3\.googleusercontent\.com\/[A-Za-z0-9_\-./=?&]+$/;

/**
 * Compute integer age in years from a valid Date or YYYY-MM-DD string.
 */
function computeAgeFromDob(dobValue) {
  if (!dobValue) return null;
  const dob = dobValue instanceof Date ? dobValue : new Date(dobValue);
  if (Number.isNaN(dob.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  if (age < 0 || age > 130) return null;
  return age;
}

/**
 * Validate and normalize an avatar value (empty, preset key, Google CDN URL, or safe compressed base64 image).
 */
function validateAvatarValue(value) {
  if (typeof value !== "string") return { valid: false, message: "Invalid avatar format." };
  const trimmed = value.trim();
  if (!trimmed) return { valid: true, value: "" };

  if (PRESET_AVATAR_REGEX.test(trimmed)) {
    return { valid: true, value: trimmed };
  }
  if (GOOGLE_URL_REGEX.test(trimmed) && trimmed.length <= 512) {
    return { valid: true, value: trimmed };
  }
  if (BASE64_IMAGE_REGEX.test(trimmed)) {
    if (trimmed.length > 350000) {
      return { valid: false, message: "Profile picture is too large after compression. Please pick a smaller image." };
    }
    return { valid: true, value: trimmed };
  }

  return { valid: false, message: "Unsupported avatar format. Upload a JPG, PNG, or WebP photo or select a preset icon." };
}

/**
 * Format a Mongoose User document into a safe client-facing profile object.
 */
function formatUserProfile(user) {
  if (!user) return null;
  const dobStr =
    user.dateOfBirth instanceof Date && !Number.isNaN(user.dateOfBirth.getTime())
      ? user.dateOfBirth.toISOString().slice(0, 10)
      : "";

  const computedAge =
    typeof user.age === "number" && !Number.isNaN(user.age)
      ? user.age
      : computeAgeFromDob(user.dateOfBirth);

  return {
    id: user._id,
    _id: user._id,
    fullName: user.fullName || "",
    email: user.email || "",
    role: user.role || "Patient",
    phone: user.phone || "",
    avatar: user.avatar || "",
    googlePicture: user.googlePicture || "",
    isGoogleLinked: Boolean(user.googleId),
    age: computedAge ?? null,
    dateOfBirth: dobStr,
    gender: user.gender || "",
    address: user.address || "",
    bloodType: user.bloodType || "",
    emergencyContactName: user.emergencyContactName || "",
    emergencyContactPhone: user.emergencyContactPhone || "",
    specialization: user.specialization || "",
    bio: user.bio || "",
    isActive: user.isActive !== false,
    createdAt: user.createdAt || null
  };
}

module.exports = {
  ALLOWED_GENDERS,
  ALLOWED_BLOOD_TYPES,
  computeAgeFromDob,
  validateAvatarValue,
  formatUserProfile
};
