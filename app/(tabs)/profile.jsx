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
  getPostById,
} from "@/lib/appwrite";
import { Link } from "expo-router";
import DrawerMenu from "./DrawerMenu";
import * as Location from 'expo-location';
import { ScrollView } from "react-native";

// 骨架屏组件
const Skeleton = ({ children }) => {
  return <View style={{ opacity: 0.7 }}>{children}</View>;
};

// 单个Post的骨架屏组件
const PostSkeleton = () => {
  return (
    <View style={styles.skeletonPost}>
      <View style={styles.skeletonImageContainer}>
        <View style={styles.skeletonImagePlaceholder} />
      </View>
      <View style={styles.skeletonTitleContainer}>
        <View style={styles.skeletonTitlePlaceholder} />
      </View>
    </View>
  );
};

// 收藏内容的骨架屏组件
const CollectionSkeleton = () => {
  return (
    <View style={styles.skeletonCollection}>
      <View style={styles.skeletonCollectionInfo}>
        <View style={styles.skeletonAvatarPlaceholder} />
        <View style={styles.skeletonNamePlaceholder} />
      </View>
      <View style={styles.skeletonTitlePlaceholder} />
      <View style={styles.skeletonTimePlaceholder} />
    </View>
  );
};

export default function Profile() {
  const { user, refreshUser } = useGlobalContext();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [follow, setFollow] = useState([]);
  const [followOn, setFollowOn] = useState([]);
  const [likeCollection, setLikeCollection] = useState([]);
  const [selectedTab, setSelectedTab] = useState("笔记");
  const [posts, setPosts] = useState([]);
  const [likeCollectionFromUser, setLikeColletionFromUser] = useState([]);
  const [collectionPosts, setCollectionPosts] = useState([]);
  const [likedPosts, setLikedPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true); // 加载状态

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true); // 开始加载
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
        setLikeColletionFromUser(res4);
        setPosts(postsData);
      } catch (error) {
        console.log(error);
      }
      setIsLoading(false); // 结束加载
    };
    fetchData();
  }, [user]);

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
                collectionTime: item.time,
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
                likeTime: item.time,
              });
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
      {isLoading ? (
        <Skeleton>
          <ScrollView>
            <View className="flex-1">
              <Image
                source={require("@/assets/images/16.png")}
                style={styles.skeletonBackground}
                resizeMode="cover"
              />
              <View className="flex-1 flex-col items-center p-4">
                <Pressable
                  onPress={toggleDrawer}
                  className="absolute top-12 left-4 px-4 py-2 rounded "
                  style={({ pressed }) => ({
                    opacity: pressed ? 0.8 : 1.0,
                    backgroundColor: "rgba(97, 94, 94, 0.3)",
                  })}
                >
                  <Ionicons name="menu-outline" size={24} color="white" />
                </Pressable>

                <View className="flex-row items-start w-full mt-20 ml-5">
                  <View className="relative w-20 h-20 mr-4">
                    <View className="w-20 h-20 rounded-full bg-gray-200" />
                    <View className="absolute bottom-0 right-0 bg-yellow-400 rounded-full w-6 h-6 justify-center items-center">
                      <Ionicons name="add-outline" size={12} color="white" />
                    </View>
                  </View>

                  <View className="flex-1 flex-col justify-center">
                    <View style={styles.skeletonName} />
                    <View style={styles.skeletonEmail} />
                  </View>
                </View>

                <View className="flex-row w-full mt-4 mr-10">
                  <View className="flex-1 flex-col items-center justify-center px-2 py-3 rounded-lg mr-2">
                    <View style={styles.skeletonNumber} />
                    <View style={styles.skeletonText} />
                  </View>
                  <View className="flex-1 flex-col items-center justify-center px-2 py-3 rounded-lg mx-1">
                    <View style={styles.skeletonNumber} />
                    <View style={styles.skeletonText} />
                  </View>
                  <View className="flex-1 flex-col items-center justify-center px-2 py-3 rounded-lg ml-2">
                    <View style={styles.skeletonNumber} />
                    <View style={styles.skeletonText} />
                  </View>
                </View>
              </View>
            </View>

            <View className="flex-1">
              <View className="flex-row mr-5 ml-5 mb-2 bg-gray-50">
                <View className="px-4 py-2">
                  <View style={styles.skeletonTab} />
                </View>
                <View className="px-4 py-2">
                  <View style={styles.skeletonTab} />
                </View>
                <View className="px-4 py-2">
                  <View style={styles.skeletonTab} />
                </View>
              </View>

              <View className="flex-1 p-4 bg-white rounded-t-lg">
                <View style={styles.skeletonContent}>
                  <PostSkeleton />
                  <PostSkeleton />
                  <PostSkeleton />
                  <PostSkeleton />
                </View>
              </View>
            </View>
          </ScrollView>
        </Skeleton>
      ) : (
        <TouchableWithoutFeedback onPress={handleBackgroundPress}>
          <View className="flex-1">
            <DrawerMenu
              isOpen={isDrawerOpen}
              onClose={() => setIsDrawerOpen(false)}
              onMenuItemPress={handleMenuItemPress}
              user={user}
            />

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
                <Pressable
                  onPress={toggleDrawer}
                  className="absolute top-12 left-4 px-4 py-2 rounded "
                  style={({ pressed }) => ({
                    opacity: pressed ? 0.8 : 1.0,
                    backgroundColor: "rgba(97, 94, 94, 0.3)",
                  })}
                >
                  <Ionicons name="menu-outline" size={24} color="white" />
                </Pressable>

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

                <View className="flex-row w-full mt-4 mr-10">
                  <Pressable className="flex-1 flex-col items-center justify-center px-2 py-3 rounded-lg mr-2 mr-10">
                    <Text className="text-lg font-bold text-gray-800">{follow.length}</Text>
                    <Text className="text-sm text-gray-600">关注</Text>
                  </Pressable>
                  <Pressable className="flex-1 flex-col items-center justify-center px-2 py-3 rounded-lg mx-1">
                    <Text className="text-lg font-bold text-gray-800">{followOn.length}</Text>
                    <Text className="text-sm text-gray-600">粉丝</Text>
                  </Pressable>
                  <Pressable className="flex-1 flex-col items-center justify-center px-2 py-3 rounded-lg ml-2">
                    <Text className="text-lg font-bold text-gray-800">{likeCollection.length}</Text>
                    <Text className="text-sm text-gray-600">获赞与收藏</Text>
                  </Pressable>
                </View>
              </View>
            </View>

            <View className="flex-1">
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
              </View>

              <View className="flex-1 p-4 bg-white rounded-t-lg">
                {selectedTab === "笔记" && posts.length > 0 ? (
                  <FlatList
                    data={posts}
                    renderItem={renderPostItem}
                    keyExtractor={(item) => item.$id}
                    numColumns={2}
                    contentContainerStyle={styles.listContainer}
                     key={`${selectedTab}-${posts.length}-${Date.now()}`}
                  />
                ) : selectedTab === "笔记" && posts.length === 0 ? (
                  <Text className="text-gray-700 text-center mt-20">暂无笔记内容</Text>
                ) : selectedTab === "收藏" ? (
                  collectionPosts.length > 0 ? (
                    <FlatList
                      data={collectionPosts}
                      renderItem={renderCollectionItem}
                      keyExtractor={(item) => item.$id}
                      numColumns={1}
                      contentContainerStyle={styles.listContainer}
                       key={`${selectedTab}-${posts.length}-${Date.now()}`}
                    />
                  ) : (
                    <Text className="text-gray-700 text-center mt-20">暂无收藏内容</Text>
                  )
                ) : selectedTab === "赞过" ? (
                  likedPosts.length > 0 ? (
                    <FlatList
                      data={likedPosts}
                      renderItem={renderCollectionItem}
                      keyExtractor={(item) => item.$id}
                      numColumns={1}
                      contentContainerStyle={styles.listContainer}
                       key={`${selectedTab}-${posts.length}-${Date.now()}`}
                    />
                  ) : (
                    <Text className="text-gray-700 text-center mt-20">暂无赞过内容</Text>
                  )
                ) : null}
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      )}
    </SafeAreaView>
  );
}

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
  skeletonBackground: {
    width: "100%",
    height:"100%", 
    backgroundColor: "#f0f0f0",
  },
  skeletonUserInfo: {
    position: "absolute",
    top: 200,
    left: 20,
    right: 20,
    flexDirection: "row",
  },
  skeletonAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#e0e0e0",
    marginRight: 20,
  },
  skeletonName: {
    height: 24,
    width: 150,
    backgroundColor: "#e0e0e0",
    marginBottom: 8,
  },
  skeletonEmail: {
    height: 16,
    width: 120,
    backgroundColor: "#e0e0e0",
  },
  skeletonStats: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 30,
  },
  skeletonNumber: {
    height: 20,
    width: 50,
    backgroundColor: "#e0e0e0",
    marginBottom: 4,
  },
  skeletonText: {
    height: 14,
    width: 30,
    backgroundColor: "#e0e0e0",
  },
  skeletonTabBar: {
    flexDirection: "row",
    height: 40,
    backgroundColor: "#f5f5f5",
    marginTop: 10,
  },
  skeletonTab: {
    height: 16,
    width: 50,
    backgroundColor: "#e0e0e0",
    marginHorizontal: 10,
  },
  skeletonContent: {
    height: 400,
    backgroundColor: "#fff",
    marginTop: 10,
  },
  skeletonPost: {
    height: 180,
    backgroundColor: "#f9f9f9",
    borderRadius: 8,
    margin: 8,
  },
  skeletonImageContainer: {
    height: 120,
  },
  skeletonImagePlaceholder: {
    height: 120,
    backgroundColor: "#e0e0e0",
    borderRadius: 8,
  },
  skeletonTitleContainer: {
    padding: 10,
  },
  skeletonTitlePlaceholder: {
    height: 16,
    backgroundColor: "#e0e0e0",
    borderRadius: 4,
  },
  skeletonCollection: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  skeletonCollectionInfo: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  skeletonAvatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#e0e0e0",
    marginRight: 8,
  },
  skeletonNamePlaceholder: {
    height: 16,
    width: 100,
    backgroundColor: "#e0e0e0",
    marginLeft: 8,
  },
  skeletonTimePlaceholder: {
    height: 14,
    width: 100,
    backgroundColor: "#e0e0e0",
    marginTop: 4,
  },
});