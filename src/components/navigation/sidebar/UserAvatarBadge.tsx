import React from 'react'

interface UserAvatarBadgeProps {
  src?: string
  alt?: string
}

/**
 * UserAvatarBadge — circular user avatar with a subtle ring.
 */
export const UserAvatarBadge: React.FC<UserAvatarBadgeProps> = ({
  src = 'https://i.pravatar.cc/80?img=47',
  alt = 'User avatar',
}) => {
  return (
    <button
      type="button"
      aria-label="User profile"
      className="relative flex items-center justify-center w-10 h-10 rounded-full
                 ring-2 ring-white/60 overflow-hidden cursor-pointer
                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E293B]/40 focus-visible:ring-offset-2
                 hover:ring-white transition-all duration-200
                 motion-reduce:transition-none"
    >
      <img
        src={src}
        alt={alt}
        className="w-full h-full object-cover"
        loading="lazy"
      />
    </button>
  )
}
