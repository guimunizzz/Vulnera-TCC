/** Área de segurança com exposição e Threat Intel; consumida pelas abas autenticadas. */
import { View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useLocalSearchParams, useRouter } from "expo-router";
import ExposureScreen from "./home/exposure";
import { ThreatIntelScreen } from "../../src/components/threat-intel-screen";
import { FilterChip } from "../../src/components/workspace-ui";
import { useWorkspaceReducedMotion } from "../../src/components/workspace-motion";

export default function SecurityScreen() {
  const { section: requested } = useLocalSearchParams<{ section?: string }>();
  const router = useRouter();
  const reduced = useWorkspaceReducedMotion();
  const section = requested === "intel" ? "intel" : "exposure";
  const navigation = <View style={{ flexDirection: "row", gap: 8 }}><FilterChip tab label="Exposição" selected={section === "exposure"} onPress={() => router.setParams({ section: "exposure" })} /><FilterChip tab label="Threat Intel" selected={section === "intel"} onPress={() => router.setParams({ section: "intel" })} /></View>;
  const screen = section === "exposure" ? <ExposureScreen root navigation={navigation} /> : <ThreatIntelScreen navigation={navigation} />;
  // Exposição e Threat Intel se dissolvem uma na outra, em vez de trocar de tela de uma vez.
  return reduced ? screen : <Animated.View key={section} entering={FadeIn.duration(260)} exiting={FadeOut.duration(200)} style={{ flex: 1 }}>{screen}</Animated.View>;
}
