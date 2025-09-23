import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Image,
  Pressable,
  TextInput,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Animated,
} from "react-native";
import React, { memo, useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { useGlobalContext } from "@/context/GlobalContext";
import {
  createComment,
  followUser,
  getCommentsByPostId,
  getFollowingUsers,
  getPostById,
  getUserByUserId,
  unFollowUser,
  updatePostCollection,
  updatePostLike,
  updateCommentLike,
  updateLikeOrCollection,
  createOtherComment,
  getCommentById,
  hasMessageBetweenUsers,
  createMessage,
  createSession
} from "@/lib/appwrite";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

// 骨架屏组件
// 修改 Skeleton 组件
const Skeleton = memo(({ children }) => {
  return (
    <View style={{ opacity: 0.7 }}>
      {children}
      <Animated.View style={[StyleSheet.absoluteFill, styles.shimmer]} />
    </View>
  );
})


// 在全局样式中添加关键帧
const globalStyles = StyleSheet.create({
  '@keyframes shimmer': {
    '0%': { transform: ['translateX(-100%)'] },
    '100%': { transform: ['translateX(100%)'] },
  }
});

// 评论骨架屏组件
const CommentSkeleton = memo(() => {
  return (
    <View className="mb-3 pt-3 pb-3 border-b border-gray-200">
      {/* 右上角互动区域 */}
      <View className="absolute top-2 right-2">
        <View className="w-6 h-6 rounded-full bg-gray-300" />
        <View className="w-12 h-5 bg-gray-300 rounded ml-1" />
      </View>
      
      {/* 用户信息 */}
      <View className="flex-row items-center mb-2">
        <View className="w-9 h-9 rounded-full bg-gray-300 mr-3" />
        <View>
          <View className="h-4 bg-gray-300 w-24 rounded-full mb-1" />
          <View className="h-3 bg-gray-300 w-16 rounded-full" />
        </View>
      </View>
      
      {/* 评论内容 */}
      <View className="ml-10">
        <View className="h-4 bg-gray-300 rounded w-4/5 mb-2" />
        <View className="h-4 bg-gray-300 rounded w-3/4" />
      </View>
      
      {/* 回复区域 */}
      <View className="flex-row items-center ml-10 mt-2">
        <View className="h-3 bg-gray-300 rounded w-20 mr-2" />
        <View className="h-3 bg-gray-300 rounded w-30" />
      </View>
    </View>
  );
})
const Detail = () => {
  const { post_id } = useLocalSearchParams();
  const [post, setPost] = useState<any>(null);
  const [creatorId, setCreatorId] = useState<any>(null);
  const [creatorName, setCreatorName] = useState<any>(null);
  const [creatorAvatar, setCreatorAvatar] = useState<any>(null);
  const [isFollowed, setIsFollowed] = useState<any>(false);
  const [comment, setComment] = useState<any>("");
  const [comments, setComments] = useState<any>([]);
  const [likeChange, setLikeChange] = useState<boolean>(false);
  const [collectionChange, setCollectionChange] = useState<boolean>(false);
  const { user } = useGlobalContext();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true); // 加载状态

  const getData = async () => {
    try {
      const post = await getPostById(post_id as string);
      const creator = await getUserByUserId(post.creator_id);
      const followingUsers = await getFollowingUsers(user?.userId);
      const comments = await getCommentsByPostId(post_id as string, true);

      const isFollowed = followingUsers.some(
        (followingUser: any) => followingUser === creator.user_id
      );

      setPost(post);
      setCreatorId(creator?.user_id);
      setCreatorName(creator?.name);
      setCreatorAvatar(creator?.avatar_url);
      setIsFollowed(isFollowed);
      setComments(comments);
      setIsLoading(false); // 数据加载完成，隐藏骨架屏
    } catch (error) {
      console.log("getData error", error);
      setIsLoading(false); // 错误情况下也隐藏骨架屏
    }
  };

  const handleFollow = async () => {
    try {
      if (isFollowed) {
        await unFollowUser(user?.userId, creatorId);
      } else {
        if(user?.userId === creatorId){
          console.log('不能对自己进行关注');
          return Alert.alert('不可以对自己进行关注')
        }
       const res = await hasMessageBetweenUsers(creatorId, user?.userId)
       if(!res){
        let session_id = (creatorId + user?.userId).toString()
        let content = '已成为好友，现在开始聊天吧！'
        await createMessage(user?.userId, creatorId, content, session_id)
        await createSession(session_id, creatorId, user?.userId, content)
       }
        await followUser(user?.userId, creatorId);
         console.log('关注成功');
      }
      setIsFollowed(!isFollowed);
    } catch (error) {
      console.log("handleFollow error", error);
    }
  };

  const handleSubmitComment = async () => {
    if (!comment.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const res = await createComment(
        post_id as string,
        user?.userId,
        comment,
        user?.name,
        user?.avatarUrl
      );
      if(creatorId !== user?.userId){
        console.log('othercomment存储数据')
        await createOtherComment(
          user?.userId,
          creatorId,
          post_id as string,
          comment,
          1,
          post?.image_url,
        )
      }
      setComment("");
      setComments([res, ...comments]);

    } catch (error) {
      console.log("handleComment error", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleComment = async () => {
    try {
      const res = await createComment(
        post_id as string,
        user?.userId,
        comment,
        user?.name,
        user?.avatarUrl
      );
      setComment("");
      getData();
    } catch (error) {
      console.log("handleComment error", error);
    }
  };

  useEffect(() => {
    getData();
  }, []);

  // 点赞图标点击事件
  const handleHeartPress = async () => {
    try {
      // 更新数据库中的点赞状态
      const currentLike = post?.like || 0;
      const newValue = !likeChange;

      // 调用 updateLikeOrCollection 方法更新 likeCollection
      await updateLikeOrCollection(
        user?.userId, // from_user_id
        post_id as string, // post_id
        1, // judgement: 1 表示文章点赞
        post?.creator_id, // to_user_id
        newValue // judge: true 表示添加点赞，false 表示取消点赞
      );

      // 更新页面上的点赞数量
      setLikeChange(newValue);
      await updatePostLike(post_id.toString(), newValue)
      // 更新 post 状态中的点赞数量
      setPost((prevPost: any) => ({
        ...prevPost,
        like: newValue ? currentLike + 1 : currentLike - 1,
      }));
    } catch (error) {
      console.log("handleHeartPress error", error);
    }
  };

  // 收藏图标点击事件
  const handleStarPress = async () => {
    try {
      console.log("star-outline图标被点击了");

      // 更新数据库中的收藏状态
      const currentCollection = post?.collection || 0;
      const newValue = !collectionChange;

      // 调用 updateLikeOrCollection 方法更新 likeCollection
      await updateLikeOrCollection(
        user?.userId, // from_user_id
        post_id as string, // post_id
        3, // judgement: 3 表示收藏文章
        post?.creator_id, // to_user_id
        newValue // judge: true 表示添加收藏，false 表示取消收藏
      );

      // 更新页面上的收藏状态
      setCollectionChange(newValue);

      // 更新 post 状态中的收藏数量
      setPost((prevPost: any) => ({
        ...prevPost,
        collection: newValue ? currentCollection + 1 : currentCollection - 1,
      }));
    } catch (error) {
      console.log("handleStarPress error", error);
    }
  };

  const [isReplying, setIsReplying] = useState<string>("");
  const [replyComment, setReplyComment] = useState<string>("");

  const handleReply = async (commentId: string) => {
    // 如果当前正在回复这个评论，则关闭回复框
    if (isReplying === commentId) {
      setIsReplying("");
    } else {
      // 否则，打开回复框
      setIsReplying(commentId);
    }
  };

  const handleSubmitReply = async (replyToCommentId: string) => {
    if (!replyComment.trim() || isSubmitting) return;
    let res = await getCommentById(replyToCommentId)
    console.log('res.content=', res.content)
    setIsSubmitting(true);
    try {
      const res = await createComment(
        post_id as string,
        user?.userId,
        replyComment,
        user?.name,
        user?.avatarUrl,
        replyToCommentId // 将 replyToCommentId 传递给 createComment 方法
      );
       await createOtherComment(
        user?.userId,
        creatorId,
        post_id as string,
        replyComment,
        2,
        post?.image_url,
        res.content,
      )
      setReplyComment("");
      setIsReplying("");
      getData();
    } catch (error) {
      console.log("handleSubmitReply error", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 辅助函数，用于从评论列表中获取用户名
  const getUserNameFromComments = (comments: any[], commentId: string) => {
    const comment = comments.find((c) => c.$id === commentId);
    return comment ? comment.from_user_name : "未知用户";
  };

  // 评论点赞处理函数
  const handleCommentLike = async (commentId: string, content: any) => {
    try {
      // 调用 updateLikeOrCollection 方法更新 likeCollection
      const comment = comments.find((c: { $id: string }) => c.$id === commentId);
      const isLiked = comment?.like || false;
      const newValue = !isLiked;
      
      await updateLikeOrCollection(
        user?.userId, // from_user_id
        post_id as string, // post_id 实际上这里是 comment_id
        2, // judgement: 2 表示评论点赞
        comment?.from_user_id, // to_user_id，即评论的作者
        newValue, // judge: true 表示添加点赞，false 表示取消点赞
        content
      );

      // 更新评论数据
      setComments((prevComments: any[]) =>
        prevComments.map((comment: {
          like: number; $id: string 
}) =>
          comment.$id === commentId
            ? {
                ...comment,
                like: newValue ? (comment.like + 1) : (comment.like - 1),
                liked_by_me: newValue, // 如果有这个字段的话
              }
            : comment
        )
      );
    } catch (error) {
      console.log("handleCommentLike error", error);
    }
  };

  // 添加状态变量
  const [showSortModal, setShowSortModal] = useState(false);
  const [sortType, setSortType] = useState<"time" | "hot">("time"); // 默认按时间排序

  // 添加排序处理函数
  const handleSort = async (type: "time" | "hot") => {
    setShowSortModal(false);
    setSortType(type);
    try {
      // 重新获取评论数据
      const newComments = await getCommentsByPostId(
        post_id as string,
        type === "time"
      );
      setComments(newComments);
    } catch (error) {
      console.log("handleSort error", error);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-myWhite flex-col mt-5">
      {isLoading ? (
        <Skeleton>
          <ScrollView>
            <View className="flex-row items-center   my-4">
              <View className="flex-row items-center gap-2 mr-102">
                <View className="w-10 h-10 rounded-full bg-gray-300" />
                <Text className="font-semibold text-lg mr-10">加载中...</Text>
              </View>
              <View className="rounded-full px-5 py-1.5 shadow-sm active:opacity-80 border border-[#FF2422]">
                <Text className="text-sm font-medium " style={{ color: "#FF2422" }}>
                  加载中...
                </Text>
              </View>
            </View>
            <View className="flex-1">
              <View className="w-full h-[500px] bg-gray-300" />
              <Text className="text-lg font-semibold mt-3 ml-4">加载中...</Text>
              <Text className="text-sm text-gray-500 mt-3 ml-4">加载中...</Text>
            </View>
            <View className="px-4 pb-6">
              <View className="flex-row items-center justify-between my-3">
                <Text className="text-lg font-bold">全部评论 (0)</Text>
                <Pressable className="p-1 bg-gray-100 rounded">
                  <Ionicons name="chevron-down-outline" size={18} color="black" />
                </Pressable>
              </View>
              <Modal visible={showSortModal} transparent={true} animationType="slide" onRequestClose={() => setShowSortModal(false)}>
                <TouchableOpacity style={styles.modalBackground} onPress={() => setShowSortModal(false)}>
                  <View style={styles.modalContainer}>
                    <Pressable style={[styles.sortOption, sortType === "time" && styles.selectedOption]}>
                      <Text style={styles.sortText}>按时间排序</Text>
                      {sortType === "time" && (
                        <Ionicons name="checkmark" size={20} color="red" />
                      )}
                    </Pressable>
                    <Pressable style={[styles.sortOption, sortType === "hot" && styles.selectedOption]}>
                      <Text style={styles.sortText}>按热度排序</Text>
                      {sortType === "hot" && (
                        <Ionicons name="checkmark" size={20} color="red" />
                      )}
                    </Pressable>
                  </View>
                </TouchableOpacity>
              </Modal>
              <View className="flex-row items-center justify-between  my-3 gap-2">
                <View className="w-10 h-10 rounded-full bg-gray-300" />
                <TextInput placeholder="爱评论的人运气都不差" className="flex-1 border border-gray-300 rounded-full p-2" />
                <Pressable className="bg-myGreen rounded-full p-2 px-4">
                  <Text className="text-myWhite">发送</Text>
                </Pressable>
              </View>
              <CommentSkeleton />
              <CommentSkeleton />
              <CommentSkeleton />
            </View>
          </ScrollView>
          <View className="border-t border-gray-200 px-4 py-2 flex-row items-center">
            <View className="flex-row items-center w-8/12">
              <View className="flex-1">
                <TextInput placeholder="说点什么..." className="border border-gray-300 rounded-full p-2 flex-1" style={{ backgroundColor: "#F5F5F5" }} />
              </View>
              <Pressable className="bg-myGreen rounded-full px-4 py-2 ml-2">
                <Text className="text-myWhite">发送</Text>
              </Pressable>
            </View>
            <View className="flex-row items-center ml-auto">
              <View className="flex-row items-center mr-4">
                <Ionicons name="heart-outline" size={28} color="black" />
                <Text className="text-xs black ml-1" style={{ fontWeight: "800" }}>0</Text>
              </View>
              <View className="flex-row items-center">
                <Ionicons name="star-outline" size={28} color="black" />
                <Text className="text-xs black ml-1" style={{ fontWeight: "800" }}>0</Text>
              </View>
            </View>
          </View>
        </Skeleton>
      ) : (
        <>
          <ScrollView>
            {/* 第一行 */}
            <View className="flex-row items-center   my-4">
              <Pressable onPress={() => router.back()}>
                <Ionicons
                  name="chevron-back-outline"
                  size={24}
                  color="black"
                  style={{ marginLeft: 10, marginRight: 10 }}
                />
              </Pressable>
              <View className="flex-row items-center gap-2 mr-102">
                <Image
                  source={{ uri: creatorAvatar }}
                  className="w-10 h-10 rounded-full"
                />
                <Text className="font-semibold text-lg mr-10">{creatorName}</Text>
              </View>
              <Pressable
                onPress={handleFollow}
                className=" rounded-full px-5 py-1.5 shadow-sm active:opacity-80 border border-[#FF2422]"
                style={{ backgroundColor: "white" }}
              >
                <Text
                  className=" text-sm font-medium "
                  style={{ color: "#FF2422" }}
                >
                  {isFollowed ? "已关注" : "关注"}
                </Text>
              </Pressable>
            </View>

            {/* 第二行 */}
            <View className="flex-1">
              <Image
                source={{ uri: post?.image_url }}
                className="w-full h-[500px]"
              />
              <Text className="text-lg font-semibold mt-3 ml-4">{post?.title}</Text>
              <Text className="text-sm text-gray-500 mt-3 ml-4">
                {post?.content}
              </Text>
            </View>

            {/* 第三行 */}
            <View className="px-4 pb-6">
              <View className="flex-row items-center justify-between my-3">
                <Text className="text-lg font-bold">
                  全部评论 ({comments.length})
                </Text>

                {/* 添加排序图标 */}
                <Pressable
                  onPress={() => setShowSortModal(true)}
                  className="p-1 bg-gray-100 rounded"
                >
                  <Ionicons name="chevron-down-outline" size={18} color="black" />
                </Pressable>
              </View>
              {/* 添加排序模态框 */}
              <Modal
                visible={showSortModal}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setShowSortModal(false)}
              >
                <TouchableOpacity
                  style={styles.modalBackground}
                  onPress={() => setShowSortModal(false)}
                >
                  <View style={styles.modalContainer}>
                    <Pressable
                      style={[styles.sortOption, sortType === "time" && styles.selectedOption]}
                      onPress={() => handleSort("time")}
                    >
                      <Text style={styles.sortText}>按时间排序</Text>
                      {sortType === "time" && (
                        <Ionicons name="checkmark" size={20} color="red" />
                      )}
                    </Pressable>
                    <Pressable
                      style={[styles.sortOption, sortType === "hot" && styles.selectedOption]}
                      onPress={() => handleSort("hot")}
                    >
                      <Text style={styles.sortText}>按热度排序</Text>
                      {sortType === "hot" && (
                        <Ionicons name="checkmark" size={20} color="red" />
                      )}
                    </Pressable>
                  </View>
                </TouchableOpacity>
              </Modal>

              <View className="flex-row items-center justify-between  my-3 gap-2">
                <Image
                  source={{ uri: user?.avatarUrl }}
                  className="w-10 h-10 rounded-full"
                />
                <TextInput
                  placeholder="爱评论的人运气都不差"
                  className="flex-1 border border-gray-300 rounded-full p-2"
                  value={comment}
                  onChangeText={(text) => setComment(text)}
                />
                <Pressable
                  onPress={handleComment}
                  className="bg-myGreen rounded-full p-2 px-4"
                >
                  <Text className="text-myWhite">发送</Text>
                </Pressable>
              </View>

              {comments.map((comment: any, index: number) => (
                <View
                  className="mb-2 pb-2 border-b border-myGray relative"
                  key={comment.$id}
                >
                  {/* 添加评论点赞显示在右上角 */}
                  <View className="absolute top-0 right-0 flex-row items-center">
                    <Pressable
                      onPress={() => handleCommentLike(comment.$id, comment.content)}
                    >
                      <Ionicons
                        name={comment.like ? "heart" : "heart-outline"}
                        size={18}
                        color={comment.like ? "red" : "black"}
                      />
                    </Pressable>
                    <Text
                      className="text-xs text-black ml-1"
                      style={{ fontWeight: "800" }}
                    >
                      {comment.like}
                    </Text>
                  </View>

                  <View className="flex-row items-center mb-2">
                    <Image
                      source={{ uri: comment.from_user_avatar_url }}
                      className="w-8 h-8 rounded-full mr-2"
                    />
                    <View>
                      <Text className="font-medium">{comment.from_user_name}</Text>
                    </View>
                  </View>
                  {/* 评论内容 */}
                  <View className="ml-10">
                    {comment.reply_to_comment_id ? (
                      <Text className="text-gray-400">
                        <Text className="text-myBlack">回复</Text> @
                        {getUserNameFromComments(comments, comment.reply_to_comment_id)}
                        <Text className="text-myBlack">:</Text>{" "}
                        <Text className="text-myBlack"> {comment.content}</Text>
                      </Text>
                    ) : (
                      <Text className="text-myBlack">{comment.content}</Text>
                    )}
                  </View>
                  {/* 显示评论时间 */}
                  <View className="flex-row items-center ml-10">
                    <Text className="text-xs text-gray-400 mr-2">
                      {comment.time}
                    </Text>
                    <Pressable onPress={() => handleReply(comment.$id)}>
                      <Text className="text-blue-500">回复</Text>
                    </Pressable>
                  </View>
                  {isReplying === comment.$id && (
                    <View className="flex-row items-center mt-2">
                      <TextInput
                        placeholder="回复评论..."
                        className="flex-1 border border-gray-300 rounded-full p-2"
                        value={replyComment}
                        onChangeText={(text) => setReplyComment(text)}
                      />
                      <Pressable
                        onPress={() => handleSubmitReply(comment.$id)}
                        className="bg-myGreen rounded-full p-2 px-4 ml-2 "
                      >
                        <Text className="text-myWhite">回复</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </ScrollView>
          {/* 固定底部栏 */}
          <View className="border-t border-gray-200 px-4 py-2 flex-row items-center">
            {/* 左侧 - 输入框和发送按钮 */}
            <View className="flex-row items-center w-8/12">
              <View className="flex-1">
                <TextInput
                  placeholder="说点什么..."
                  className="border border-gray-300 rounded-full p-2 flex-1"
                  value={comment}
                  onChangeText={(text) => setComment(text)}
                  style={{ backgroundColor: "#F5F5F5" }}
                />
              </View>
              <Pressable
                onPress={handleSubmitComment}
                className="bg-myGreen rounded-full px-4 py-2 ml-2"
                disabled={isSubmitting || !comment.trim()}
                style={{ width: "30%" }}
              >
                <Text
                  className="text-myWhite "
                  style={{ justifyContent: "center", alignItems: "center" }}
                >
                  发送
                </Text>
              </Pressable>
            </View>

            <View className="flex-row items-center ml-auto">
              <View className="flex-row items-center mr-4">
                <Ionicons
                  name={likeChange ? "heart" : "heart-outline"}
                  size={28}
                  color={likeChange ? "red" : "black"}
                  onPress={() => handleHeartPress()}
                />
                <Text className="text-xs black ml-1" style={{ fontWeight: "800" }}>
                  {post?.like}
                </Text>
              </View>

              {/* 收藏图标 + 加粗文本 */}
              <View className="flex-row items-center">
                <Ionicons
                  name={collectionChange ? "star" : "star-outline"}
                  size={28}
                  color={collectionChange ? "#FCBD54" : "black"}
                  onPress={() => handleStarPress()}
                />
                <Text className="text-xs black ml-1" style={{ fontWeight: "800" }}>
                  {post?.collection}
                </Text>
              </View>
            </View>
          </View>
        </>
      )}
    </SafeAreaView>
  );
};

export default Detail;
const styles = StyleSheet.create({
  modalBackground: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "white",
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    padding: 15,
  },
  sortOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  selectedOption: {
    backgroundColor: "#f9f9f9",
  },
  sortText: {
    fontSize: 16,
    color: "#333",
  },
    shimmer: {
    backgroundColor: '#ffffff',
    opacity: 0.5,
    animation: 'shimmer 1.5s infinite',
  }
});