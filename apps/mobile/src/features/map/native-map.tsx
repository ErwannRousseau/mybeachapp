import { useTranslation } from "react-i18next";
import { YStack } from "tamagui";
import type { NativeMapProps } from "@/src/features/map/native-map.types";
import { Text } from "@/ui/typography";

export function NativeMap(_props: NativeMapProps) {
  const { t } = useTranslation();
  return (
    <YStack bg="$background" flex={1} items="center" justify="center">
      <Text text="center">{t("activities.home.mapUnavailable")}</Text>
    </YStack>
  );
}
