import {
  View,
  Text,
  SafeAreaView,
  Pressable,
  Image,
  Alert,
  TouchableWithoutFeedback,
  FlatList,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { useGlobalContext } from "@/context/GlobalContext";
import {
  logout,
  getFollowingOnUsers,
  getFollowingUsers,
  getLikeOrCollectionByToUserId,
  getAllPostsByCreatorId,
  getLikeOrCollectionByFromUserId,
  getPostById, // 导入获取单个post的函数
} from "@/lib/appwrite";
import { Link } from "expo-router";
import DrawerMenu from "./DrawerMenu";
import * as Location from 'expo-location';
export default function Profile() {
  const { user, refreshUser } = useGlobalContext();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [follow, setFollow] = useState([]);
  const [followOn, setFollowOn] = useState([]);
  const [likeCollection, setLikeCollection] = useState([]);
  const [selectedTab, setSelectedTab] = useState("笔记"); // 默认选中'笔记'标签
  const [posts, setPosts] = useState([]);
  const [likeCollectionFromUser, setLikeColletionFromUser] = useState([]);
  const [collectionPosts, setCollectionPosts] = useState([]); // 收藏内容数组
  const [likedPosts, setLikedPosts] = useState([]); // 赞过内容数组


async function requestLocationPermission() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.log('定位权限被拒绝');
      return;
    }
    console.log('定位权限已获取');
    const location = await Location.getCurrentPositionAsync({}); // 获取位置
    console.log('当前位置：', location);
  } catch (error) {
    console.error('获取位置失败：', error); // 捕获并打印错误信息
  }
}
  useEffect(() => {
    const fetchData = async () => {
      try {
        // 获取关注和粉丝数据
        let res1 = await getFollowingUsers(user?.userId);
        setFollow(res1);
        let res2 = await getFollowingOnUsers(user?.userId);
        setFollowOn(res2);
        let res3 = await getLikeOrCollectionByToUserId(user?.userId);
        setLikeCollection(res3);
        // 获取posts数据
        const postsData = await getAllPostsByCreatorId(user?.userId);
        const res4 = await getLikeOrCollectionByFromUserId(user?.userId);
        console.log('likeCollectionFromUser.length=', res4.length);
        setLikeColletionFromUser(res4);
        setPosts(postsData);
      } catch (error) {
        console.log(error);
      }
    };
    fetchData();
  }, [user]);

  // 获取收藏内容
// 获取收藏内容
useEffect(() => {
  const handleGetCollectionContent = async () => {
    if (likeCollectionFromUser.length > 0) {
      const collectionContent = [];
      for (const item of likeCollectionFromUser) {
        if (item.post_id && item.judgement === 3) { // 判断是否为收藏
          try {
            const post = await getPostById(item.post_id);
            collectionContent.push({
              ...post,
              collectionTime: item.time, // 确保添加到 collectionTime 字段
            });
          } catch (error) {
            console.error("获取收藏内容失败：", error);
          }
        }
      }
      setCollectionPosts(collectionContent);
    }
  };
  handleGetCollectionContent();
}, [likeCollectionFromUser]);

// 获取赞过内容
useEffect(() => {
  const handleGetLikedContent = async () => {
    if (likeCollectionFromUser.length > 0) {
      const likedContent = [];
      for (const item of likeCollectionFromUser) {
        if (item.post_id && item.judgement === 1) { // 判断是否为赞
          try {
            const post = await getPostById(item.post_id);
            likedContent.push({
              ...post,
              likeTime: item.time, // 确保添加到 likeTime 字段
            });
            console.log('item.time,=',item.time,)
          } catch (error) {
            console.error("获取赞过内容失败：", error);
          }
        }
      }
      setLikedPosts(likedContent);
    }
  };
  handleGetLikedContent();
}, [likeCollectionFromUser]);

  const handleLogout = async () => {
    await logout();
    refreshUser();
    Alert.alert("退出登录成功！");
  };

  const toggleDrawer = () => {
    setIsDrawerOpen(!isDrawerOpen);
  };

  const handleMenuItemPress = (menuItem) => {
    Alert.alert(`${menuItem} 被点击了`);
    setIsDrawerOpen(false); // 点击菜单项后关闭抽屉
  };

  const handleBackgroundPress = () => {
    if (isDrawerOpen) {
      setIsDrawerOpen(false);
    }
  };

  // 渲染单个post的组件
  const renderPostItem = ({ item }) => (
    <View style={styles.postContainer}>
      <View style={styles.postImageContainer}>
        {item.image_url ? (
          <Image
            source={{ uri: item.image_url }}
            style={styles.postImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.placeholderImage}>
            <Ionicons name="image-outline" size={40} color="#ccc" />
          </View>
        )}
      </View>
      <View style={styles.postTitleContainer}>
        <Text style={styles.postTitle}>{item.title || "无标题"}</Text>
      </View>
    </View>
  );

// 渲染收藏内容的组件
const renderCollectionItem = ({ item }) => (
  <View style={styles.collectionItem}>
    <View style={styles.creatorInfo}>
      <Image
        source={{ uri: item.creator_avatar_url }}
        style={styles.creatorAvatar}
        resizeMode="cover"
      />
      <Text style={styles.creatorName}>{item.creator_name}</Text>
    </View>
    <Text style={styles.postTitle}>{item.title || "无标题"}</Text>
    {selectedTab === "赞过" ? (
      <Text style={styles.collectionTime}>
        点赞时间: {item.likeTime ? item.likeTime : "时间未知"}
      </Text>
    ) : (
      <Text style={styles.collectionTime}>
        收藏时间: {item.collectionTime ? item.collectionTime : "时间未知"}
      </Text>
    )}
  </View>
);


  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* 使用封装后的抽屉组件 */}
      <DrawerMenu
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onMenuItemPress={handleMenuItemPress}
        user={user}
      />

      <TouchableWithoutFeedback onPress={handleBackgroundPress}>
        <View className="flex-1">
          {/* 上半部分 - 透明背景 + 图片背景 */}
          <View className="flex-1">
            <Image
              source={require("@/assets/images/16.png")}
              style={{
                width: "100%",
                height: "100%",
                position: "absolute",
                opacity: 0.5,
              }}
              resizeMode="cover"
            />
            <View className="flex-1 flex-col items-center p-4">
              {/* 左上角菜单按钮 */}
              <Pressable
                onPress={toggleDrawer}
                className="absolute top-12 left-4 px-4 py-2  rounded "
                style={({ pressed }) => ({
                  opacity: pressed ? 0.8 : 1.0,
                  backgroundColor: "rgba(97, 94, 94, 0.3)", // 半透明背景
                })}
              >
                <Ionicons name="menu-outline" size={24} color="white" />
              </Pressable>

              {/* 用户信息 */}
              <View className="flex-row items-start w-full mt-20 ml-5">
                <View className="relative w-20 h-20 mr-4">
                  {user.avatarUrl ? (
                    <Image
                      source={{ uri: user.avatarUrl }}
                      className="w-full h-full rounded-full"
                      resizeMode="cover"
                    />
                  ) : (
                    <View className="w-full h-full rounded-full bg-gray-200 justify-center items-center">
                      <Ionicons name="person-outline" size={24} />
                    </View>
                  )}

                  {/* 右下角 + 图标 */}
                  <View className="absolute bottom-0 right-0 bg-yellow-400 rounded-full w-6 h-6 justify-center items-center">
                    <Ionicons name="add-outline" size={12} color="white" />
                  </View>
                </View>

                <View className="flex-1 flex-col justify-center">
                  <Text className="text-xl font-bold text-black mb-1">
                    {user?.name || "未登录用户"}
                  </Text>
                  <Text className="text-sm text-gray-500">
                    {user?.email || "未绑定邮箱"}
                  </Text>
                </View>
              </View>

              {/* 关注、粉丝、获赞与收藏 */}
              <View className="flex-row w-full mt-4 mr-10">
                <Pressable className="flex-1 flex-col items-center justify-center px-2 py-3 rounded-lg mr-2 mr-10">
                  <Text className="text-lg font-bold text-gray-800">{follow.length}</Text>
                  <Text className="text-sm text-gray-600">关注</Text>
                </Pressable>
                <Pressable className="flex-1 flex-col items-center justify-center px-2 py-3  rounded-lg mx-1">
                  <Text className="text-lg font-bold text-gray-800">{followOn.length}</Text>
                  <Text className="text-sm text-gray-600">粉丝</Text>
                </Pressable>
                <Pressable className="flex-1 flex-col items-center justify-center px-2 py-3  rounded-lg ml-2">
                  <Text className="text-lg font-bold text-gray-800">{likeCollection.length}</Text>
                  <Text className="text-sm text-gray-600">获赞与收藏</Text>
                </Pressable>
              </View>
            </View>
          </View>

          {/* 下半部分 - 新增标签栏与内容切换 */}
          <View className="flex-1">
            {/* 标签栏 */}
            <View className="flex-row mr-5 ml-5 mb-2 bg-gray-50">
              <Pressable
                onPress={() => setSelectedTab("笔记")}
                className={`px-4 py-2 ${selectedTab === "笔记" ? "border-b-2 border-red-500" : ""}`}
              >
                <Text className="text-gray-600">笔记</Text>
              </Pressable>
              <Pressable
                onPress={() => setSelectedTab("收藏")}
                className={`px-4 py-2 ${selectedTab === "收藏" ? "border-b-2 border-red-500" : ""}`}
              >
                <Text className="text-gray-600">收藏</Text>
              </Pressable>
              <Pressable
                onPress={() => setSelectedTab("赞过")}
                className={`px-4 py-2 ${selectedTab === "赞过" ? "border-b-2 border-red-500" : ""}`}
              >
                <Text className="text-gray-600">赞过</Text>
              </Pressable>
                <Pressable
                onPress={() => requestLocationPermission("获取定位")}
                className={`px-4 py-2 ${selectedTab === "赞过" ? "border-b-2 border-red-500" : ""}`}
              >
                <Text className="text-gray-600">获取定位</Text>
              </Pressable>
            </View>

            {/* 内容区域 */}
            <View className="flex-1 p-4 bg-white rounded-t-lg">
              {selectedTab === "笔记" && posts.length > 0 ? (
                // 使用FlatList展示posts
                <FlatList
                  data={posts}
                  renderItem={renderPostItem}
                  keyExtractor={(item) => item.$id}
                  numColumns={2} // 明确指定列数为2
                  contentContainerStyle={styles.listContainer}
                />
              ) : selectedTab === "笔记" && posts.length === 0 ? (
                <Text className="text-gray-700 text-center mt-20">暂无笔记内容</Text>
              ) : selectedTab === "收藏" ? (
                collectionPosts.length > 0 ? (
                  <FlatList
                    data={collectionPosts}
                    renderItem={(item) => renderCollectionItem(item, false)}
                    keyExtractor={(item) => item.$id}
                    numColumns={2} // 明确指定列数为2
                    contentContainerStyle={styles.listContainer}
                  />
                ) : (
                  <Text className="text-gray-700 text-center mt-20">暂无收藏内容</Text>
                )
              ) : selectedTab === "赞过" ? (
                likedPosts.length > 0 ? (
                  <FlatList
                    data={likedPosts}
                    renderItem={(item) => renderCollectionItem(item, true)}
                    keyExtractor={(item) => item.$id}
                    numColumns={2} // 明确指定列数为2
                    contentContainerStyle={styles.listContainer}
                  />
                ) : (
                  <Text className="text-gray-700 text-center mt-20">暂无赞过内容</Text>
                )
              ) : null}
            </View>
          </View>
        </View>
      </TouchableWithoutFeedback>
    </SafeAreaView>
  );
}

// 样式定义
const styles = StyleSheet.create({
  postContainer: {
    flex: 1,
    margin: 8,
    backgroundColor: "white",
    borderRadius: 8,
    overflow: "hidden",
    elevation: 1,
  },
  postImageContainer: {
    flex: 2,
  },
  postImage: {
    width: "100%",
    height: undefined,
    aspectRatio: 1,
  },
  placeholderImage: {
    width: "100%",
    height: undefined,
    aspectRatio: 1,
    backgroundColor: "#f0f0f0",
    justifyContent: "center",
    alignItems: "center",
  },
  postTitleContainer: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 8,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  postTitle: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
  },
  listContainer: {
    flexGrow: 1,
  },
  collectionItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  creatorInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  creatorAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  creatorName: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
  },
  collectionTime: {
    fontSize: 12,
    color: "#888",
    marginTop: 4,
  },
});

