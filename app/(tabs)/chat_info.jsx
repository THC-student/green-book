import { View, Text, FlatList, TouchableOpacity, Image, TextInput, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState, useCallback, useRef } from "react";
import { useLocalSearchParams } from "expo-router";
import { useGlobalContext } from "@/context/GlobalContext";
import {
  getSessionBySessionId,
  getUserByUserId,
  getMessagesBySessionId,
  createMessage,
  updateLastMessageAndTime,
} from "@/lib/appwrite";
import {
  connectWebSocket,
  setOnMessageReceived,
  sendMessage,
  disconnectWebSocket,
} from "./WebSocketService";

const chat_info = () => {
  const { session_id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useGlobalContext();
  const [session, setSession] = useState(null);
  const [user1, setUser1] = useState(null);
  const [user2, setUser2] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const flatListRef = useRef(null);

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
    if (!oppositeUser) return;

    // 生成临时唯一 ID（时间戳 + 随机数）
    const tempId = Date.now() + Math.floor(Math.random() * 1000);
    
    const messageData = {
      id: tempId, // 添加临时 ID（用于前端渲染 key）
      from_user_id: user?.userId,
      to_user_id: oppositeUser.user_id,
      content: messageInput,
      session_id,
    };

    // 发送消息到 WebSocket
    sendMessage(messageData);

    // 数据库逻辑（保持不变）
    try {
      await createMessage(
        user?.userId,
        oppositeUser.user_id,
        messageInput,
        session_id
      );
      await updateLastMessageAndTime(session_id, messageInput);
      const updatedMessages = await getMessagesBySessionId(session_id);
      setMessages(updatedMessages);
      setMessageInput("");
      Alert.alert("发送消息成功");
    } catch (error) {
      console.error("Error sending message to database:", error);
    }

    flatListRef.current?.scrollToEnd({ animated: true });
  }, 300),
  [messageInput, oppositeUser]
);

  useEffect(() => {
    getData();

    // 连接 WebSocket，这里的 URL 替换为实际的 WebSocket 服务地址
    const webSocketUrl = "ws://192.168.3.3:4000";
    connectWebSocket(
      webSocketUrl,
      () => {
        console.log("WebSocket connected for chat");
        // 可发送连接成功后的标识等信息
        sendMessage({ type: "chat_connect", session_id });
      },
      (error) => {
        console.error("WebSocket error in chat:", error);
      },
      () => {
        console.log("WebSocket closed in chat");
      }
    );

    // 设置消息接收回调
    setOnMessageReceived((message) => {
      // 处理接收到的消息，判断是否是当前会话的消息
      if (message.session_id === session_id) {
        setMessages((prevMessages) => [...prevMessages, message]);
        flatListRef.current?.scrollToEnd({ animated: true });
      }
    });

    // 组件卸载时断开连接
    return () => {
      disconnectWebSocket();
    };
  }, []);

  const getOppositeUser = () => {
    if (!user || !user1 || !user2) return null;
    return user.userId === user1.user_id ? user2 : user1;
  };

  const oppositeUser = getOppositeUser();

  return (
    <View style={{ flex: 1, backgroundColor: "#fff" }}>
      {/* 顶部导航栏 */}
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

      {/* 消息列表（FlatList） */}
      <FlatList
        ref={flatListRef}
        data={messages}
         keyExtractor={(item) => item.id?.toString() || item.$id || Math.random().toString()}
        renderItem={({ item }) => {
          const isOwnMessage = item.from_user_id === user?.userId;

          return (
            <View
              key={item.$id || item.id}
              style={{
                flexDirection: isOwnMessage ? "row-reverse" : "row",
                justifyContent: isOwnMessage ? "" : "flex-start",
                marginVertical: 8,
                marginHorizontal: isOwnMessage ? 5 : 5,
              }}
            >
              <Image
                source={{
                  uri: isOwnMessage ? user2?.avatar_url : user1?.avatar_url,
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
                <Text style={{ color: isOwnMessage ? "white" : "black" }}>
                  {item.content}
                </Text>
              </View>
            </View>
          );
        }}
        style={{ flex: 1 }}
        onContentSizeChange={() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }}
      />

      {/* 发送栏（固定在底部） */}
      <View style={{ position: 'absolute', bottom: 0, width: '100%', flexDirection: 'row', padding: 10, alignItems: 'center', backgroundColor: '#fff' }}>
        <TextInput
          style={{
            flex: 1,
            height: 40,
            borderColor: "#e0e0e0",
            borderWidth: 1,
            borderRadius: 20,
            backgroundColor: "#f5f5f5",
            paddingHorizontal: 10,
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
  );
};

export default chat_info;