// Exibe os dados da própria conta e permite escolher um avatar padrão.
// App.tsx carrega esta página pela rota autenticada /perfil.
import { Check } from "lucide-react";
import { Avatar, Card } from "../components/ui";
import { formatAccountRole } from "../lib/account-role";
import { useAuthStore } from "../store/auth.store";
import { PROFILE_AVATARS, useProfileAvatar, useProfileAvatarStore } from "../store/profile-avatar.store";

export function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const avatar = useProfileAvatar(user?.id);
  const selectAvatar = useProfileAvatarStore((state) => state.selectAvatar);

  if (!user) return null;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold text-fg sm:text-3xl">Meu Perfil</h1>

      <Card semPadding className="overflow-hidden">
        <div className="flex items-center gap-4 bg-inset p-5 sm:gap-5 sm:p-8">
          <div aria-hidden="true">
            <Avatar key={avatar.id} nome={user.name} src={avatar.src} tamanho="lg" className="h-16 w-16 text-xl sm:h-20 sm:w-20 sm:text-2xl" />
          </div>
          <h2 className="min-w-0 break-words text-lg font-semibold text-fg sm:text-xl">{user.name}</h2>
        </div>

        <dl className="grid gap-5 border-t border-subtle p-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] sm:p-8">
          <div className="min-w-0 space-y-1">
            <dt className="text-sm text-fg-muted">E-mail</dt>
            <dd className="break-words text-sm font-medium text-fg">{user.email}</dd>
          </div>
          <div className="space-y-1">
            <dt className="text-sm text-fg-muted">Tipo de acesso</dt>
            <dd className="text-sm font-medium text-fg">{formatAccountRole(user)}</dd>
          </div>
        </dl>
      </Card>

      <Card>
        <fieldset aria-describedby="perfil-avatar-ajuda">
          <legend className="text-base font-semibold text-fg">Foto de perfil</legend>
          <p id="perfil-avatar-ajuda" className="mt-1 text-sm text-fg-muted">Sua escolha é salva neste navegador.</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {PROFILE_AVATARS.map((option) => (
              <label key={option.id} className="min-w-0 cursor-pointer">
                <input
                  type="radio"
                  name="profile-avatar"
                  className="peer sr-only"
                  checked={avatar.id === option.id}
                  onChange={() => selectAvatar(user.id, option.id)}
                />
                <span className="relative flex h-full flex-col items-center gap-2 rounded-control border border-subtle px-2 py-3 text-center text-xs font-medium text-fg hover:bg-inset peer-checked:border-accent-ink peer-checked:bg-accent-surface peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">
                  {avatar.id === option.id && <Check className="absolute right-2 top-2 h-4 w-4 text-accent-ink" aria-hidden="true" />}
                  <img src={option.src} alt="" className="h-12 w-12 rounded-full object-cover" />
                  {option.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </Card>
    </div>
  );
}
