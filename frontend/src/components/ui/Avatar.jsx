import { useState } from "react";
import { uploadUrl } from "../../utils/urls";

const SIZES = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-xs",
  lg: "h-24 w-24 text-2xl",
};

export default function Avatar({ user, size = "md" }) {
  const [failedPath, setFailedPath] = useState(null);
  const avatarPath = user?.avatar_path;
  const showImage = Boolean(avatarPath && failedPath !== avatarPath);
  const initials =
    (user?.name || "BZ")
      .split(" ")
      .filter(Boolean)
      .map((word) => word[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "BZ";

  if (showImage) {
    return (
      <img
        src={uploadUrl(avatarPath)}
        alt={`${user?.name || "User"} profile picture`}
        loading="lazy"
        decoding="async"
        onError={() => setFailedPath(avatarPath)}
        className={`shrink-0 rounded-full border border-slate-200 object-cover ${SIZES[size] || SIZES.md}`}
      />
    );
  }

  return (
    <div
      aria-label={`${user?.name || "User"} profile picture`}
      className={`flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700 ${SIZES[size] || SIZES.md}`}
    >
      {initials}
    </div>
  );
}
