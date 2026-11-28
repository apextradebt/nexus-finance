import React from 'react'

interface UserAvatarBadgeProps {
  src?: string
  alt?: string
  isActive?: boolean
  onClick?: () => void
}

/**
 * UserAvatarBadge — circular user avatar with a subtle ring.
 */
export const UserAvatarBadge: React.FC<UserAvatarBadgeProps> = ({
  src = 'https://i.pravatar.cc/80?img=47',
  alt = 'User avatar',
  isActive = false,
  onClick,
}) => {
  return (
    <button
      type="button"
      aria-label="Profil utilisateur"
      title="Mon profil"
      onClick={onClick}
      className={`relative flex items-center justify-center w-10 h-10 rounded-full
                 overflow-hidden cursor-pointer
                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E293B]/40 focus-visible:ring-offset-2
                 transition-all duration-200
                 motion-reduce:transition-none ${
                   isActive
                     ? 'ring-2 ring-indigo-500 scale-105 shadow-[0_0_12px_rgba(99,102,241,0.45)]'
                     : 'ring-2 ring-white/60 hover:ring-white'
                 }`}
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
