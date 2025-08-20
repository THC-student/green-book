import React, { useEffect, useState } from "react";
import { View, Text, StatusBar, Pressable, Image } from "react-native";
import { MasonryFlashList } from "@shopify/flash-list";
import { getFollowingUsers, getPosts } from "@/lib/appwrite";
import { useGlobalContext } from "@/context/GlobalContext";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { RefreshControl } from 'react-native';
const Index_follow = () => {
  const { freshPostCnt } = useGlobalContext();

  const pageSize = 6;
  const [posts, setPosts] = useState<any[]>([]);
  const [pageNumber, setPageNumber] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { user } = useGlobalContext();

  const fetchPosts = async (isRefresh = false) => {
    if (loading || !user?.userId) return;
    setLoading(true);

    let page = pageNumber;

    if (isRefresh) {
      setRefreshing(true);
      setPageNumber(0);
      setHasMore(true);
      page = 0;
    }

    let followingUsers = await getFollowingUsers(user?.userId);
    if (followingUsers.length === 0) {
      followingUsers = ["0"];
    }

    try {
      const newPosts = await getPosts(page, pageSize, followingUsers);
      if (isRefresh) {
        setPosts(newPosts);
      } else {
        setPosts((prevPosts) => [...prevPosts, ...newPosts]);
      }
      setPageNumber(page + 1);
      setHasMore(newPosts.length === pageSize);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };
const refreshControl = (
 <RefreshControl
    refreshing={refreshing}
   onRefresh={() => fetchPosts(true)} 
    colors={['#FF2442']} // Android上显示的颜色
    progressBackgroundColor="white" // Android上进度条的背景色
    tintColor="#FF2442" // iOS上显示的颜色
  />
);
  useEffect(() => {
    fetchPosts(true);
  }, [freshPostCnt, user]);

  return (
    <MasonryFlashList
      data={posts}
      numColumns={2}
       refreshControl={refreshControl}
      onEndReached={() => {
        if (hasMore && pageNumber > 0) {
          fetchPosts();
        }
      }}
      refreshing={refreshing}
      onRefresh={() => {
        fetchPosts(true);
      }}
      onEndReachedThreshold={0.7}
      renderItem={({ item }) => (
        <Pressable
          className="flex-1 flex-col bg-myWhite rounded-sm m-1"
          onPress={() => {
            router.push(`/detail/${item?.$id}`);
          }}
        >
          <Image
            source={{ uri: item?.image_url }}
            style={{
              width: "100%",
              height: 200,
              maxHeight: 270,
            }}
            resizeMode="cover"
          />
          <View className="flex-col m-2">
            <Text className="font-bold mt-1 text-md mb-2">{item?.title}</Text>
            <View className="flex-row gap-2 items-center justify-between">
              <View className="flex-row gap-2 items-center">
                <Image
                  source={{ uri: item?.creator_avatar_url }}
                  className="w-5 h-5 rounded-full"
                />
                {/* 用户名部分 */}
                <Text
                  className="text-sm"
                  style={{ fontSize: 10, color: "##8a8e9e" }}
                >
                  {item?.creator_name}
                </Text>
              </View>

              {/* 爱心图标和点赞数部分，现在会在右侧 */}
              <View className="flex-row items-center gap-1">
                <Ionicons name="heart-outline" size={12} color="#9b9fb0" />
                <Text className="text-sm" style={{ fontSize: 10 }}>
                  {item?.like}
                </Text>
              </View>
            </View>
          </View>
        </Pressable>
      )}
      estimatedItemSize={200}
    />
  );
};

export default Index_follow;
