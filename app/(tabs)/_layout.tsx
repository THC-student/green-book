import { Tabs } from "expo-router";
import React from "react";
import { Platform, View, Text } from "react-native";

import { HapticTab } from "@/components/HapticTab";
import { Ionicons } from "@expo/vector-icons"; // Expo 项目
import TabBarBackground from "@/components/ui/TabBarBackground";
import { Colors } from "@/constants/Colors";
import { useColorScheme } from "@/hooks/useColorScheme";

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? "light"].tint,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarBackground: TabBarBackground,
        tabBarStyle: Platform.select({
          ios: {
            // Use a transparent background on iOS to show the blur effect
            position: "absolute",
          },
          default: {},
        }),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "首页",
          tabBarIcon: ({ color }) => (
            <Ionicons size={28} name="home-outline" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="index_all"
        options={{
          title: "All",
          tabBarItemStyle: {
            display: "none",
          },
        }}
      />
      <Tabs.Screen
        name="index_follow"
        options={{
          title: "Follow",
          tabBarItemStyle: {
            display: "none",
          },
        }}
      />
      <Tabs.Screen
        name="follow_infor"
        options={{
          title: "follow_infor",
          tabBarItemStyle: {
            display: "none",
          },
        }}
      />
      <Tabs.Screen
        name="like_collection"
        options={{
          title: "like_collection",
          tabBarItemStyle: {
            display: "none",
          },
        }}
      />
      <Tabs.Screen
        name="comment_other"
        options={{
          title: "comment_other",
          tabBarItemStyle: {
            display: "none",
          },
        }}
      />

      <Tabs.Screen
        name="DrawerMenu"
        options={{
          title: "DrawerMenu",
          tabBarItemStyle: {
            display: "none",
          },
        }}
      />
      <Tabs.Screen
        name="chat_info"
        options={{
          title: "chat_info",
          tabBarItemStyle: {
            display: "none",
          },
          tabBarStyle: {
            display: "none",
          },
        }}
      />
      <Tabs.Screen
        name="hot"
        options={{
          title: "热门",
          tabBarIcon: ({ color }) => (
            <Ionicons size={28} name="flame-outline" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="add"
        options={{
          title: "Add",
          tabBarIcon: ({ color }) => (
            <View className="w-12 h-10 mt-3 bg-myGreen rounded-xl flex items-center justify-center">
              <Text className="text-myWhite text-4xl">+</Text>
            </View>
          ),
          tabBarLabelStyle: {
            display: "none",
          },
        }}
      />
      <Tabs.Screen
        name="message"
        options={{
          title: "消息",
          tabBarIcon: ({ color }) => (
            <Ionicons size={28} name="chatbox-ellipses-outline" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "我",
          tabBarIcon: ({ color }) => (
            <Ionicons size={28} name="accessibility-outline" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
