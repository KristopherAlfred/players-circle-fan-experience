import { Text } from "react-native";
import { Pressable } from "@/components/fc/Press";

import { useToast } from "@/components/ui/Toast";
import { tick } from "@/lib/haptics";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/utils";

import { glass, Icon } from "./parts";

/** Joins or leaves a team's circle at once; the choice stays on this phone. `solid` is the red "Join Circle" of featured cards. */
export function JoinButton({ teamId, name, solid }: { teamId: string; name: string; solid?: boolean }) {
  const { circles, toggleCircle } = useSession();
  const toast = useToast();
  const joined = circles.includes(teamId);
  return (
    <Pressable dark={solid && !joined}
      accessibilityRole="button"
      accessibilityLabel={joined ? `Leave ${name}` : `Join ${name}`}
      onPress={() => {
        tick();
        toggleCircle(teamId);
        toast.show({ message: joined ? `Left ${name}` : `Joined ${name}`, action: { label: "Undo", onPress: () => toggleCircle(teamId) } });
      }}
      className={cn("min-h-[44px] min-w-[72px] flex-row items-center justify-center gap-stack self-start rounded-full px-inset active:opacity-70", solid && !joined ? "bg-primary" : glass)}
    >
      {solid ? <Icon sf="person.2" md="group" size={16} /> : null}
      <Text className="font-bodys text-[13px] text-foreground">{joined ? "Joined" : solid ? "Join Circle" : "Join"}</Text>
    </Pressable>
  );
}
