// Exibe os dados da própria conta e o avatar com iniciais enquanto as fotos não chegam.
// App.tsx carrega esta página pela rota autenticada /perfil.
import { Avatar, Card } from "../components/ui";
import { formatAccountRole } from "../lib/account-role";
import { useAuthStore } from "../store/auth.store";

export function ProfilePage() {
  const user = useAuthStore((state) => state.user);

  if (!user) return null;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold text-fg sm:text-3xl">Meu Perfil</h1>

      <Card semPadding className="overflow-hidden">
        <div className="flex items-center gap-4 bg-inset p-5 sm:gap-5 sm:p-8">
          <div aria-hidden="true">
            <Avatar nome={user.name} tamanho="lg" className="h-16 w-16 text-xl sm:h-20 sm:w-20 sm:text-2xl" />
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
    </div>
  );
}
