import { View, Text, TouchableOpacity, ScrollView, Alert, Image } from "react-native";
import React, { useEffect, useState } from 'react'
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useGlobalContext } from "@/context/GlobalContext";
import { getLikeOrCollectionByToUserId, getUserByUserId, getPostById } from "@/lib/appwrite";

const LikeCollectionScreen = () => {
    const { user } = useGlobalContext();
    const [likeCollectionList, setLikeCollection] = useState<any[]>([]);
    const [usersMap, setUsersMap] = useState<Record<string, any>>({});
    const [postsMap, setPostsMap] = useState<Record<string, any>>({});

    useEffect(() => {
        (async () => {
            try {
                const res = await getLikeOrCollectionByToUserId(user?.userId);
                setLikeCollection(res);

                if (!res) return;

                // 批量获取用户信息
                const userIds = res.map(item => item.from_user_id).filter(id => id);
                const usersPromises = userIds.map(id => getUserByUserId(id));
                const users = await Promise.all(usersPromises);
                const usersMap = users.reduce((acc, curr) => {
                    acc[curr.user_id] = curr;
                    return acc;
                }, {} as Record<string, any>);
                setUsersMap(usersMap);

                // 批量获取文章信息
                const postIds = res.map(item => item.post_id).filter(id => id);
                const postsPromises = postIds.map(id => getPostById(id));
                const posts = await Promise.all(postsPromises);
                const postsMap = posts.reduce((acc, curr) => {
                    acc[curr.$id] = curr;
                    return acc;
                }, {} as Record<string, any>);
                setPostsMap(postsMap);

            } catch (error) {
                console.error("获取信息失败:", error);
            }
        })();
    }, [user?.userId]);

    const renderLikeCollectionItem = (item: any) => {
        const fromUser = usersMap[item.from_user_id];
        const post = postsMap[item.post_id];

        if (!fromUser || !post) return null;

        return (
            <TouchableOpacity onPress={()=>router.push(`/detail/${item?.post_id}`)} key={item.$id} style={{ flexDirection: 'row', padding: 15, borderBottomWidth: 1, borderBottomColor: '#e0e0e0' }}>
                <Image
                    source={{ uri: fromUser.avatar_url || 'https://via.placeholder.com/50' }}
                    style={{ width: 50, height: 50, borderRadius: 25, marginRight: 15 }}
                />
                <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text style={{ fontWeight: '500', fontSize: 16 }}>{fromUser.name}</Text>
                        <Text style={{ color: '#888', fontSize: 12 }}>{item.time}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 5 }}>
                        {item.judgement === 1 && (
                            <Text style={{ fontSize: 14, color: '#333' }}>赞了你的文章</Text>
                        )}
                        {item.judgement === 2 && (
                            <Text style={{ fontSize: 14, color: '#333' }}>赞了你的评论</Text>
                        )}
                        {item.judgement === 3 && (
                            <Text style={{ fontSize: 14, color: '#333' }}>收藏了你的文章</Text>
                        )}
                    </View>
                    {item.judgement === 2 && item.content && (
                        <Text style={{ fontSize: 14, color: '#666', marginTop: 5, backgroundColor: '#f5f5f5', padding: 10, borderRadius: 5 }}>
                            {item.content}
                        </Text>
                    )}
                    <Image
                        source={{ uri: post.image_url || 'https://via.placeholder.com/300x200' }}
                        style={{ width: '100%', height: 200, borderRadius: 5, marginTop: 10 }}
                    />
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <ScrollView style={{ flex: 1, backgroundColor: '#fff' }}>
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
                        marginTop:15
                    }}
                >
                    赞和收藏
                </Text>

                {/* 右侧图标 */}
                <View style={{ width: 24 }} />
            </View>

            {/* 内容区域 */}
            {likeCollectionList.length === 0 ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
                    <Text style={{ fontSize: 16, color: '#888' }}>暂无赞和收藏</Text>
                </View>
            ) : (
                <View>
                    {likeCollectionList.map(item => renderLikeCollectionItem(item))}
                </View>
            )}
        </ScrollView>
    );
};

export default LikeCollectionScreen;