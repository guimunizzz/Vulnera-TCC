// Guarda a escolha de avatar por conta neste navegador e oferece as imagens
// padrão para a página de perfil e o cabeçalho autenticado.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import owl from "../assets/avatars/01-coruja-soc.webp";
import hackerCat from "../assets/avatars/02-gato-hacker.webp";
import samuraiCat from "../assets/avatars/03-gato-cyber-samurai.webp";
import raven from "../assets/avatars/04-corvo-servidores.webp";
import fox from "../assets/avatars/05-raposa-analista.webp";
import raccoon from "../assets/avatars/06-guaxinim-teclado.webp";
import hoodedCat from "../assets/avatars/07-gato-capuz.webp";
import hackerShiba from "../assets/avatars/08-shiba-hacker.webp";
import penguin from "../assets/avatars/09-pinguim-estudioso.webp";
import capybara from "../assets/avatars/10-capivara-headset.webp";
import securityCat from "../assets/avatars/11-gato-seguranca.webp";
import programmerRaccoon from "../assets/avatars/12-guaxinim-programador.webp";
import monitoringOwl from "../assets/avatars/13-coruja-monitoramento.webp";
import hackerFrog from "../assets/avatars/14-sapo-hacker.webp";
import infrastructureCat from "../assets/avatars/15-gato-infraestrutura.webp";
import otter from "../assets/avatars/16-lontra-bug-hunter.webp";

export const PROFILE_AVATARS = [
  { id: "coruja-soc", label: "Coruja SOC", src: owl },
  { id: "gato-hacker", label: "Gato hacker", src: hackerCat },
  { id: "gato-cyber-samurai", label: "Gato cyber samurai", src: samuraiCat },
  { id: "corvo-servidores", label: "Corvo dos servidores", src: raven },
  { id: "raposa-analista", label: "Raposa analista", src: fox },
  { id: "guaxinim-teclado", label: "Guaxinim do teclado", src: raccoon },
  { id: "gato-capuz", label: "Gato de capuz", src: hoodedCat },
  { id: "shiba-hacker", label: "Shiba hacker", src: hackerShiba },
  { id: "pinguim-estudioso", label: "Pinguim estudioso", src: penguin },
  { id: "capivara-headset", label: "Capivara com headset", src: capybara },
  { id: "gato-seguranca", label: "Gato de segurança", src: securityCat },
  { id: "guaxinim-programador", label: "Guaxinim programador", src: programmerRaccoon },
  { id: "coruja-monitoramento", label: "Coruja de monitoramento", src: monitoringOwl },
  { id: "sapo-hacker", label: "Sapo hacker", src: hackerFrog },
  { id: "gato-infraestrutura", label: "Gato de infraestrutura", src: infrastructureCat },
  { id: "lontra-bug-hunter", label: "Lontra caça-bugs", src: otter },
] as const;

type AvatarId = (typeof PROFILE_AVATARS)[number]["id"];

interface ProfileAvatarState {
  avatarByUser: Partial<Record<string, AvatarId>>;
  selectAvatar: (userId: string, avatarId: AvatarId) => void;
}

export const useProfileAvatarStore = create<ProfileAvatarState>()(
  persist(
    (set) => ({
      avatarByUser: {},
      selectAvatar: (userId, avatarId) => {
        set(({ avatarByUser }) => ({ avatarByUser: { ...avatarByUser, [userId]: avatarId } }));
      },
    }),
    { name: "vulnera-profile-avatars", partialize: ({ avatarByUser }) => ({ avatarByUser }) },
  ),
);

export function useProfileAvatar(userId: string | undefined) {
  const avatarId = useProfileAvatarStore((state) => userId ? state.avatarByUser[userId] : undefined);
  return PROFILE_AVATARS.find((avatar) => avatar.id === avatarId) ?? PROFILE_AVATARS[0];
}
