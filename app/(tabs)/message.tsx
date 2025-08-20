import { View, Text, SafeAreaView, StyleSheet, Image, FlatList, Pressable,StatusBar } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { useGlobalContext } from "@/context/GlobalContext";
import { useEffect, useState } from "react";
import { getUserByUserId, getSessionsByUser2Id, getSessionsByUser1Id } from "@/lib/appwrite";

interface SessionType {
  session_id: string;
  user1_id: string;
  user2_id: string;
  last_message: string;
  last_time: string;
  oppositeUser?: any;
}

const Message = () => {
  const { user } = useGlobalContext();
  const [sessions, setSessions] = useState<SessionType[]>([]);

  useEffect(() => {
    if (!user?.userId) {
      console.log("User ID is not available");
      return;
    }

    const fetchSessions = async () => {
      try {
        const [sessionsByUser2, sessionsByUser1] = await Promise.all([
          getSessionsByUser2Id(user.userId),
          getSessionsByUser1Id(user.userId),
        ]);
        const combinedSessions = sessionsByUser2.concat(sessionsByUser1);

        const fetchSessionsWithOppositeUser = async (sessions: SessionType[]) => {
          const oppositeUserPromises = sessions.map(async (session) => {
            const isUser1 = user.userId === session.user1_id;
            const oppositeUserId = isUser1 ? session.user2_id : session.user1_id;

            const oppositeUser = await getUserByUserId(oppositeUserId);
            return oppositeUser;
          });

          const oppositeUsers = await Promise.all(oppositeUserPromises);
          return oppositeUsers;
        };

        const oppositeUsers = await fetchSessionsWithOppositeUser(combinedSessions);
        setSessions(combinedSessions.map((session, index) => ({
          ...session,
          oppositeUser: oppositeUsers[index]
        })));
      } catch (error) {
        console.error("Error fetching sessions:", error);
      }
    };
    fetchSessions();
  }, [user?.userId]);

  const renderSessionItem = ({ item }: { item: SessionType }) => {
    const oppositeUser = item.oppositeUser;
    return (
      <Pressable onPress={() => router.push(`/chat_info?session_id=${item.session_id}`)}>
        <View style={styles.sessionItem}>
          <Image source={{ uri: oppositeUser?.avatar_url }} style={styles.avatar} />
          <View style={styles.sessionInfo}>
            <Text style={styles.name}>{oppositeUser?.name}</Text>
            <View style={styles.messageInfo}>
              <Text style={styles.lastMessage}>{item.last_message}</Text>
              <Text style={styles.lastTime}>{item.last_time}</Text>
            </View>
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1 }} className="bg-myWhite">
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 50, backgroundColor: "#fff", paddingHorizontal: 15, borderBottomWidth: 1, borderBottomColor: "#eee" }}>
        <Text style={{ fontSize: 16, fontWeight: "500", color: "#000", marginLeft: 150, marginTop: 15 }}>消息</Text>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-around", paddingVertical: 20 }}>
        <Link href="/like_collection">
          <View style={{ alignItems: "center" }}>
            <View style={{ backgroundColor: "#ffe6e6", borderRadius: 20, padding: 15, marginBottom: 5, shadowColor: "#999", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.5, shadowRadius: 3 }}>
              <Ionicons name="heart" size={20} color="#ff3333" />
            </View>
            <Text style={{ marginTop: 5, fontSize: 14, color: "#333", fontWeight: "bold" }}>赞和收藏</Text>
          </View>
        </Link>
        <Link href="/follow_infor">
          <View style={{ alignItems: "center" }}>
            <View style={{ backgroundColor: "#e6eeff", borderRadius: 20, padding: 15, marginBottom: 5, shadowColor: "#999", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.5, shadowRadius: 3 }}>
              <Ionicons name="person" size={20} color="#4d7cff" />
            </View>
            <Text style={{ marginTop: 5, fontSize: 14, color: "#333", fontWeight: "bold" }}>新增关注</Text>
          </View>
        </Link>
        <Link href="/comment_other">
          <View style={{ alignItems: "center" }}>
            <View style={{ backgroundColor: "#e6ffee", borderRadius: 20, padding: 15, marginBottom: 5, shadowColor: "#999", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.5, shadowRadius: 3 }}>
              <Ionicons name="chatbubble-ellipses" size={20} color="#38c877" />
            </View>
            <Text style={{ marginTop: 5, fontSize: 14, color: "#333", fontWeight: "bold" }}>他人评论</Text>
          </View>
        </Link>
      </View>
      {sessions.length > 0 ? (
        <FlatList data={sessions} renderItem={renderSessionItem} keyExtractor={(item) => item.session_id} />
      ) : (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>暂无消息</Text>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  sessionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 15,
  },
  sessionInfo: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 5,
  },
  messageInfo: {
    flexDirection: "column",
    flex: 1,
  },
  lastMessage: {
    fontSize: 14,
    color: "#666",
    marginBottom: 3,
  },
  lastTime: {
    fontSize: 12,
    color: "#999",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    fontSize: 16,
    color: "#666",
  },
});

export default Message;