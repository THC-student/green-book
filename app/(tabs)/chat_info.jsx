import { View, Text, ScrollView, TouchableOpacity, Image, TextInput, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState ,useCallback} from "react";
import { useLocalSearchParams } from "expo-router";
import { useGlobalContext } from "@/context/GlobalContext";
import {
  getSessionBySessionId,
  getUserByUserId,
  getMessagesBySessionId,
  createMessage,
  updateLastMessageAndTime
} from "@/lib/appwrite";

const chat_info = () => {
  const { session_id } = useLocalSearchParams(); 
  const router = useRouter();
  const { user } = useGlobalContext(); // 获取当前登录用户信息

  const [session, setSession] = useState(null);
  const [user1, setUser1] = useState(null);
  const [user2, setUser2] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
const debounce = (func, delay) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => {
      func.apply(this, args);
    }, delay);
  };
};
  const getData = async () => {
    try {
      const res = await getSessionBySessionId(session_id);
      if (!res) return;

      setSession(res);

      const resUse1 = await getUserByUserId(res.user1_id);
      setUser1(resUse1);

      const resUse2 = await getUserByUserId(res.user2_id);
      setUser2(resUse2);

      const resMessga = await getMessagesBySessionId(session_id);
      setMessages(resMessga);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

const handleSendMessage = useCallback(
  debounce(async () => {
    console.log("发送消息：", messageInput);
    await createMessage(
      user?.userId,
      user2.user_id,
      messageInput,
      session_id
    );
    await updateLastMessageAndTime(session_id, messageInput);
    const updatedMessages = await getMessagesBySessionId(session_id);
    setMessages(updatedMessages); 
    setMessageInput("");
    Alert.alert("发送消息成功");
  }, 300),
  [messageInput]
);

  useEffect(() => {
    getData();
    messages.forEach((message) => {
      console.log(
        `时间：${message.time}，消息内容：${message.content}，发送者：${message.from_user_id},接收者：${message.to_user_id}`
      );
    });
  }, []);
const getOppositeUser = () => {
  if (!user || !user1 || !user2) return null;
  
  // 比较当前用户ID与会话中的两个用户ID，返回对面的用户
  return user.userId === user1.user_id ? user2 : user1;
};

const oppositeUser = getOppositeUser();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#fff", marginTop: 8 }}>
 <View
      style={{
        flexDirection: "row",
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#e0e0e0",
      }}
    >
      <TouchableOpacity onPress={() => router.push("/message")}>
        <Ionicons
          name="chevron-back-outline"
          size={24}
          color="#333"
          style={{ marginTop: 5, marginRight: 5 }}
        />
      </TouchableOpacity>

      {oppositeUser ? (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Image
            source={{ uri: oppositeUser.avatar_url }}
            style={{
              width: 30,
              height: 30,
              borderRadius: 15,
              marginRight: 10,
            }}
          />
          <Text style={{ fontWeight: "500", fontSize: 16, marginTop: 5 }}>
            {oppositeUser.name}
          </Text>
        </View>
      ) : (
        <Text>加载中...</Text>
      )}
    </View>

      {messages.map((msg) => {
        const isOwnMessage = msg.from_user_id === user?.userId; // 判断是否是当前用户发送的消息

        return (
          <View
            key={msg.$id}
            style={{
              flexDirection: isOwnMessage ? "row-reverse" : "row",
              justifyContent: isOwnMessage ? "" : "flex-start",
              marginVertical: 8,
              marginHorizontal: isOwnMessage ? 5 : 5,
            }}
          >
            <Image
              source={{
                uri: isOwnMessage ? user2.avatar_url : user1.avatar_url,
              }}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                marginRight: isOwnMessage ? 10 : 0,
                marginLeft: isOwnMessage ? 0 : 10,
              }}
            />

            <View
              style={{
                backgroundColor: isOwnMessage ? "#0084ff" : "#f0f0f0",
                padding: 10,
                borderRadius: 16,
                maxWidth: "75%",
                alignSelf: isOwnMessage ? "flex-end" : "flex-start",
              }}
            >
              <Text
                style={{
                  color: isOwnMessage ? "white" : "black",
                }}
              >
                {msg.content}
              </Text>
            </View>
          </View>
        );
      })}

      <View style={{ position: "absolute", top: 570, width: "100%", backgroundColor: "#fff" }}>
        <View style={{ flexDirection: "row", padding: 10, alignItems: "center" }}>
          <TextInput
            style={{
              flex: 1,
              height: 40,
              borderColor: "#e0e0e0",
              borderWidth: 1,
              borderRadius: 20,
              backgroundColor: "#f5f5f5",
            }}
            placeholder="说点什么..."
            value={messageInput}
            onChangeText={setMessageInput}
          />
          <TouchableOpacity style={{ marginLeft: 10 }} onPress={handleSendMessage}>
            <Text style={{ color: "red", fontWeight: "bold" }}>发送</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
};

export default chat_info;