import { Pressable, Text } from "react-native";

import { useToast } from "@/components/ui/Toast";
import { tick } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

/** Joins or leaves a team's circle at once; the choice stays on this phone. */
export function JoinButton({ teamId, name }: { teamId: string; name: string }) {
  const { circles, toggleCircle } = useSession();
  const toast = useToast();
  const joined = circles.includes(teamId);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={joined ? `Leave ${name}` : `Join ${name}`}
      onPress={() => {
        tick();
        toggleCircle(teamId);
        toast.show({ message: joined ? `Left ${name}` : `Joined ${name}`, action: { label: "Undo", onPress: () => toggleCircle(teamId) } });
      }}
      className={cn("min-h-[44px] min-w-[84px] items-center justify-center rounded-full px-inset active:opacity-70", joined ? "bg-secondary" : "bg-primary")}
    >
      <Text className={cn("text-[15px] font-bold", joined ? "text-foreground" : "text-primary-foreground")}>{joined ? "Joined" : "Join"}</Text>
    </Pressable>
  );
}
