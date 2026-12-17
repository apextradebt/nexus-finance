import {
  Briefcase,
  Building2,
  Camera,
  Check,
  Clock,
  Edit3,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react'
import { DEFAULT_PROFILE } from './presets'
import { getCardClass, getSubtleText } from './StyleClass'
import ProfilForm from './ProfilForm'
import { useProfileEditor } from './useProfileEditor'
import { ProfilePasswordModal } from './ProfilePasswordModal'

interface TopProfilCardProps {
  theme: 'light' | 'dark'
  onLogout?: () => void
  setIsLoggedOut: (loggedOut: boolean) => void
}

export default function TopProfilCard({
  theme,
  onLogout,
  setIsLoggedOut,
}: TopProfilCardProps) {
  const isDark = theme === 'dark'
  const cardClass = getCardClass(isDark)
  const subtleText = getSubtleText(isDark)

  const {
    sessionUser,
    savedFeedback,
    assignedCompanyNames,
    computedProfile,
    nextcloudAvatarUrl,
    initials,
    isEditing,
    toggleEditing,
    draft,
    setDraft,
    savingProfile,
    profileError,
    handleSaveProfile,
    isChangingPassword,
    openPasswordModal,
    closePasswordModal,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    savingPassword,
    passwordError,
    handleChangePassword,
    uploadingAvatar,
    avatarError,
    avatarInputRef,
    handleAvatarFileChange,
    handleLogout,
  } = useProfileEditor({ onLogout, setIsLoggedOut })

  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative group">
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => void handleAvatarFileChange(e)}
              className="hidden"
            />
            {nextcloudAvatarUrl ? (
              <img
                src={nextcloudAvatarUrl}
                alt={computedProfile.fullName}
                className="h-20 w-20 rounded-full object-cover ring-4 ring-indigo-500/25"
              />
            ) : computedProfile.avatar && computedProfile.avatar !== DEFAULT_PROFILE.avatar ? (
              <img
                src={isEditing ? draft.avatar : computedProfile.avatar}
                alt={computedProfile.fullName}
                className="h-20 w-20 rounded-full object-cover ring-4 ring-indigo-500/25"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-500/15 text-xl font-bold text-indigo-500 ring-4 ring-indigo-500/20">
                {initials}
              </div>
            )}
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploadingAvatar}
              title="Importer une photo de profil (stockée sur Nextcloud)"
              className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/50 text-white opacity-0 transition-opacity group-hover:opacity-100 cursor-pointer disabled:opacity-70"
            >
              {uploadingAvatar ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <Camera size={20} />
              )}
            </button>
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploadingAvatar}
              title="Changer la photo de profil"
              className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-indigo-600 text-white shadow-md transition hover:bg-indigo-500 dark:border-slate-900 cursor-pointer"
            >
              {uploadingAvatar ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Camera size={12} />
              )}
            </button>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight">{computedProfile.fullName}</h1>
              {sessionUser?.sub && (
                <span className={`font-mono text-xs ${subtleText}`}>@{sessionUser.sub}</span>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  sessionUser?.admin
                    ? 'bg-rose-500/15 text-rose-500'
                    : 'bg-indigo-500/15 text-indigo-500'
                }`}
              >
                <ShieldCheck size={12} />
                {computedProfile.role}
              </span>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-500">
                Session active
              </span>
              {savedFeedback && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-semibold text-indigo-500">
                  <Check size={12} /> {savedFeedback}
                </span>
              )}
            </div>

            <div className={`mt-2 flex flex-wrap items-center gap-4 text-xs ${subtleText}`}>
              {computedProfile.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail size={13} /> {computedProfile.email}
                </span>
              )}
              {computedProfile.phone && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone size={13} /> {computedProfile.phone}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Briefcase size={13} /> {computedProfile.company}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={13} /> {computedProfile.heuresParSemaine}h/sem ·{' '}
                {computedProfile.horairesTravail}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Layers size={13} /> Max {computedProfile.maxTachesParalleles} tâches parallèles
              </span>
            </div>

            {assignedCompanyNames.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {assignedCompanyNames.map((name, idx) => (
                  <span
                    key={`${name}-${idx}`}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      isDark
                        ? 'border-slate-700 bg-slate-800/80 text-slate-200'
                        : 'border-slate-200 bg-slate-100 text-slate-700'
                    }`}
                  >
                    <Building2 size={11} className="text-indigo-500" />
                    {name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleEditing}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
              isDark
                ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
            }`}
          >
            {isEditing ? <X size={14} /> : <Edit3 size={14} />}
            {isEditing ? 'Annuler' : 'Modifier mes infos'}
          </button>

          <button
            type="button"
            onClick={openPasswordModal}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
              isDark
                ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
            }`}
          >
            <KeyRound size={14} />
            Mot de passe
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-2xl bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-500 transition hover:bg-rose-500 hover:text-white cursor-pointer"
          >
            <LogOut size={14} />
            Se déconnecter
          </button>
        </div>
      </div>

      {avatarError && (
        <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-500">
          {avatarError}
        </div>
      )}

      {!isEditing && computedProfile.bio && (
        <p className={`mt-4 text-sm ${subtleText}`}>{computedProfile.bio}</p>
      )}

      {isEditing && (
        <ProfilForm
          handleSaveProfile={(e) => void handleSaveProfile(e)}
          setDraft={setDraft}
          draft={draft}
          theme={theme}
          saving={savingProfile}
          error={profileError}
          onPickAvatar={() => avatarInputRef.current?.click()}
          uploadingAvatar={uploadingAvatar}
        />
      )}

      <ProfilePasswordModal
        isOpen={isChangingPassword}
        isDark={isDark}
        newPassword={newPassword}
        confirmPassword={confirmPassword}
        saving={savingPassword}
        error={passwordError}
        onNewPasswordChange={setNewPassword}
        onConfirmPasswordChange={setConfirmPassword}
        onClose={closePasswordModal}
        onSubmit={(e) => void handleChangePassword(e)}
      />
    </section>
  )
}
