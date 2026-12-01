// Exibe os dados da conta e permite editar o nome e escolher um avatar padrão.
// App.tsx carrega esta página pela rota autenticada /perfil.
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { Alert, Avatar, Button, Card, Field, Input } from "../components/ui";
import { useApiError } from "../hooks/use-api-error";
import { formatAccountRole } from "../lib/account-role";
import { usersApi } from "../lib/api/users.api";
import { useAuthStore } from "../store/auth.store";
import { PROFILE_AVATARS, useProfileAvatar, useProfileAvatarStore } from "../store/profile-avatar.store";
import type { User } from "../types/auth.types";

const MAX_NAME_LENGTH = 191;

export function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const avatar = useProfileAvatar(user?.id);
  const selectAvatar = useProfileAvatarStore((state) => state.selectAvatar);
  const [draftName, setDraftName] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const getError = useApiError();
  const saveName = useMutation({
    mutationFn: ({ name, sessionUser }: { name: string; sessionUser: User }) => usersApi.updateName(sessionUser.id, name),
    onSuccess: (profile, { sessionUser }) => {
      if (useAuthStore.getState().updateUser(profile, sessionUser)) setDraftName(null);
    },
  });

  if (!user) return null;
  const displayName = draftName ?? user.name;

  function submitName(event: FormEvent<HTMLFormElement>, sessionUser: User) {
    event.preventDefault();
    if (saveName.isPending) return;
    const name = displayName.trim();
    if (!name || name.length > MAX_NAME_LENGTH) {
      setNameError(`Informe um nome de até ${MAX_NAME_LENGTH} caracteres.`);
      return;
    }
    if (name !== sessionUser.name) saveName.mutate({ name, sessionUser });
  }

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

        <form className="space-y-3 border-t border-subtle p-5 sm:p-8" onSubmit={(event) => submitName(event, user)}>
          <div className="flex flex-col items-start gap-3 sm:flex-row">
            <Field rotulo="Nome de visualização" obrigatorio erro={nameError} className="w-full sm:flex-1">
              {(attributes) => (
                <Input
                  {...attributes}
                  autoComplete="nickname"
                  maxLength={MAX_NAME_LENGTH}
                  value={displayName}
                  disabled={saveName.isPending}
                  onChange={(event) => {
                    setDraftName(event.target.value);
                    setNameError(null);
                    if (!saveName.isIdle) saveName.reset();
                  }}
                />
              )}
            </Field>
            <Button type="submit" carregando={saveName.isPending} disabled={displayName.trim() === user.name} className="sm:mt-[1.75rem]">
              Salvar nome
            </Button>
          </div>
          {saveName.isSuccess && draftName === null && <Alert tom="sucesso">Nome atualizado.</Alert>}
          {saveName.isError && <Alert tom="perigo">{getError(saveName.error)}</Alert>}
        </form>
      </Card>

      <Card>
        <fieldset aria-describedby="perfil-avatar-ajuda">
          <legend className="text-base font-semibold text-fg">Foto de perfil</legend>
          <p id="perfil-avatar-ajuda" className="mt-1 text-sm text-fg-muted">Sua escolha é salva neste navegador.</p>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
            {PROFILE_AVATARS.map((option) => (
              <label key={option.id} className="min-w-0 cursor-pointer">
                <input
                  type="radio"
                  name="profile-avatar"
                  aria-label={option.label}
                  className="peer sr-only"
                  checked={avatar.id === option.id}
                  onChange={() => selectAvatar(user.id, option.id)}
                />
                <span className="relative block overflow-hidden rounded-control border-2 border-subtle hover:border-accent-ink peer-checked:border-accent-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">
                  <img src={option.src} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                  {avatar.id === option.id && (
                    <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-surface text-accent-ink shadow-raised" aria-hidden="true">
                      <Check className="h-4 w-4" />
                    </span>
                  )}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </Card>
    </div>
  );
}
