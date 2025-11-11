import { Stack } from "expo-router";

export default function HomeLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="event/[id]"
        options={{
          title: "Event Details",
          headerBackTitle: "Back",
        }}
      />
      <Stack.Screen
        name="event/edit"
        options={{
          presentation: "modal",
          title: "Edit Event",
        }}
      />
      <Stack.Screen
        name="event/recurrence-config"
        options={{
          presentation: "modal",
          title: "Configure Recurrence",
        }}
      />
      <Stack.Screen
        name="create-event"
        options={{
          presentation: "modal",
          title: "Create Event",
        }}
      />
      <Stack.Screen
        name="add-members"
        options={{
          presentation: "modal",
          title: "Add Members",
        }}
      />
      <Stack.Screen
        name="edit-profile"
        options={{
          presentation: "modal",
          title: "Edit Profile",
        }}
      />
      <Stack.Screen
        name="settings"
        options={{
          presentation: "modal",
          title: "Settings",
        }}
      />
      <Stack.Screen
        name="create-bill"
        options={{
          presentation: "modal",
          title: "Create Bill",
        }}
      />
      <Stack.Screen
        name="bill/[id]"
        options={{
          title: "Bill Details",
          headerBackTitle: "Back",
        }}
      />
      <Stack.Screen
        name="bill/split-type-selection"
        options={{
          presentation: "modal",
          title: "Choose Split Type",
        }}
      />
      <Stack.Screen
        name="bill/custom-split"
        options={{
          presentation: "modal",
          title: "Custom Split",
        }}
      />
      <Stack.Screen
        name="bill/itemized-split"
        options={{
          presentation: "modal",
          title: "Itemized Split",
        }}
      />
    </Stack>
  );
}
