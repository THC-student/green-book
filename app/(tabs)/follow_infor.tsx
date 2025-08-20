import { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useGlobalContext } from "@/context/GlobalContext";
import { 
  getFollowingUsers, 
  getUserByUserId, 
  isFollowing, 
  followUser,
  unFollowUser,
  getFollowDetails
} from "@/lib/appwrite";
import { Image } from "expo-image";

const FollowInfo = () => {
  const { user } = useGlobalContext();
  const [followUserList, setFollowUserList] = useState<any[]>([]);
  const [userDetails, setUserDetails] = useState<{ [key: string]: any }>({});

  // 新增状态：存储当前用户对每个被关注用户的关注状态
  const [followStatus, setFollowStatus] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    (async () => {
      try {
        const res = await getFollowingUsers(user?.userId);
        setFollowUserList(res);

        if (!res) return;

        // 获取关注用户的详细信息
        const followDetails = await getFollowDetails(user?.userId);
        const detailsPromises = res.map(async (userId) => {
          return await getUserByUserId(userId);
        });
        const details = await Promise.all(detailsPromises);
        const detailsMap = details.reduce(
          (acc, detail, index) => {
            acc[detail.user_id] = {
              ...detail,
              time: followDetails[index].time || "刚刚"
            };
            return acc;
          },
          {} as { [key: string]: any }
        );
        setUserDetails(detailsMap);

        // 初始化关注状态
        const statusMap: { [key: string]: boolean } = {};
        for (const userId of res) {
          statusMap[userId] = await isFollowing(user?.userId || "", userId);
        }
        setFollowStatus(statusMap);
      } catch (error) {
        console.error("获取关注用户失败:", error);
      }
    })();
  }, [user?.userId]);

  const handleFollowToggle = async (targetUserId: string) => {
    try {
      if (!user?.userId) return;

      // 如果当前已关注，则取消关注
      if (followStatus[targetUserId]) {
        Alert.alert(
          "取消关注",
          "你确定要取消关注这个用户吗？",
          [
            { text: "取消", style: "cancel" },
            { 
              text: "确认", 
              style: "destructive",
              onPress: async () => {
                await unFollowUser(user.userId, targetUserId);
                setFollowStatus(prev => ({
                  ...prev,
                  [targetUserId]: false
                }));
              }
            }
          ]
        );
      } 
      // 如果当前未关注，则关注
      else {
        await followUser(user.userId, targetUserId);
        setFollowStatus(prev => ({
          ...prev,
          [targetUserId]: true
        }));
      }
    } catch (error) {
      console.error("关注操作失败:", error);
    }
  };

  return (
    <View style={{ flex: 1, marginTop: 15 }} className="bg-myWhite">
      {/* 顶部导航栏 */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          padding: 16,
          borderBottomWidth: 1,
          borderBottomColor: "#e0e0e0",
        }}
      >
        {/* 左侧返回按钮 */}
        <TouchableOpacity onPress={() => router.push("/message")}>
          <Ionicons name="chevron-back-outline" size={24} color="#333" />
        </TouchableOpacity>

        {/* 中间标题 */}
        <Text
          style={{
            flex: 1,
            textAlign: "center",
            fontWeight: "500",
            fontSize: 16,
          }}
        >
          新增关注
        </Text>

        {/* 右侧可以放置其他图标，暂时留空 */}
        <View style={{ width: 24 }} />
      </View>

      {/* 内容区域 */}
      <ScrollView style={{ flex: 1, marginLeft:10 }}>
        {followUserList.map((followingUserId) => {
          const userDetail = userDetails[followingUserId];
          if (!userDetail) return null;

          return (
            <View
              key={followingUserId}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: "#f0f0f0",
              }}
            >
              {/* 用户头像 */}
              <View style={{ marginRight: 15 }}>
                <Image
                  source={userDetail.avatar_url}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    borderColor: "#e0e0e0",
                    borderWidth: 1,
                  }}
                />
              </View>

              {/* 用户信息 */}
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: "500" }}>
                  {userDetail.name}
                </Text>
                <Text style={{ fontSize: 14, color: "#666" }}>
                  于 {userDetail.time} 开始关注你了
                </Text>
              </View>

              {/* 关注按钮 */}
              <TouchableOpacity
                style={[
                  {
                    padding: 8,
                    borderRadius: 20,
                    borderWidth: 1,
                  },
                  followStatus[followingUserId]
                    ? { backgroundColor: "#f0f0f0", borderColor: "#ccc" }
                    : { backgroundColor: "#fff", borderColor: "#ff6b81" }
                ]}
                className="rounded-full px-5 py-1.5 mr-5"
                onPress={() => handleFollowToggle(followingUserId)}
              >
                <Text style={{ 
                  fontSize: 14,
                  color: followStatus[followingUserId] 
                    ? "#666" 
                    : "#ff6b81" 
                }}>
                  {followStatus[followingUserId] ? "已关注" : "回关"}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};
export default FollowInfo;