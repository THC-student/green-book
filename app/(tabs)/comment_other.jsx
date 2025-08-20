import { View, Text, TouchableOpacity, Image, FlatList } from 'react-native';
import React, { useEffect, useState } from 'react';
import { useGlobalContext } from '@/context/GlobalContext';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getUserByUserId, getOtherCommentsByToUserId } from "@/lib/appwrite";

const comment_other = () => {
  const { user } = useGlobalContext();
  const [comments, setComments] = useState([]);
  const [users, setUsers] = useState({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        const userComments = await getOtherCommentsByToUserId(user?.userId);
        setComments(userComments);
        
        const userIds = userComments.map(comment => comment.form_user_id);
        const uniqueUserIds = [...new Set(userIds)];
        
        const userPromises = uniqueUserIds.map(userId => getUserByUserId(userId));
        const userResults = await Promise.all(userPromises);
        
        const userMap = userResults.reduce((acc, currentUser, index) => {
          return {
            ...acc,
            [uniqueUserIds[index]]: currentUser
          };
        }, {});
        
        setUsers(userMap);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchData();
  }, [user?.userId]);

  const renderCommentItem = ({ item, index }) => { 
    const userInfo = users[item.form_user_id];
    
    if (!userInfo) return null;

    return (
      <TouchableOpacity 
        style={{ 
          padding: 16, 
          borderBottomWidth: 1, 
          borderBottomColor: '#f0f0f0' 
        }} 
        onPress={()=>router.push(`/detail/${item?.post_id}`)}
         key={index}
      > 
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
          <Image 
            source={{ uri: userInfo.avatar_url }} 
            style={{ width: 60, height: 60, borderRadius: 20, marginRight: 10 }} 
            resizeMode="cover"
          />
          <Text style={{ fontSize: 15, fontWeight: '500', color: '#333', marginRight: 5 }}>{userInfo.name}</Text>
        </View>
        
        {item.post_image_url && (
          <Image 
            source={{ uri: item.post_image_url }} 
            style={{ width: '100%', height: 150, borderRadius: 8, marginBottom: 10 }} 
            resizeMode="cover"
          />
        )}
          <Text style={{ fontSize: 12, color: '#888' }}>{item.time}</Text>
        {item.judge === 1 && (
          <Text style={{ fontSize: 14, color: '#ff6b6b', marginBottom: 8 }}>评论了你的帖子</Text>
        )}
        {item.judge === 2 && (
          <Text style={{ fontSize: 14, color: '#ff6b6b', marginBottom: 8 }}>回复了你的评论</Text>
        )}

        <Text style={{ fontSize: 15, color: '#333', marginBottom: 10 }}>{item.other_comment || '无评论内容'}</Text>

        {item.judge === 2 && (
          <View style={{ backgroundColor: '#f8f8f8', padding: 10, borderRadius: 8, marginTop: 5 }}>
            <Text style={{ fontSize: 14, color: '#666', marginBottom: 5 }}>你：</Text>
            <Text style={{ fontSize: 15, color: '#333' }}>{item.your_comment || '无回复内容'}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <View
        style={{ 
          flexDirection: "row", 
          alignItems: "center", 
          justifyContent: "space-between", 
          padding: 16, 
          borderBottomWidth: 1, 
          borderBottomColor: "#e0e0e0",
          backgroundColor: '#fff',
        }}
      >
        <TouchableOpacity onPress={() => router.push("/message")}>
          <Ionicons name="chevron-back-outline" size={24} color="#333" />
        </TouchableOpacity>

        <Text
          style={{ 
            flex: 1, 
            textAlign: "center", 
            fontWeight: "500", 
            fontSize: 16, 
            color: '#333',
          }}
        >
          他人评论
        </Text>

        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={comments}
        renderItem={renderCommentItem}
        keyExtractor={(item) => item._id} 
        contentContainerStyle={{ flexGrow: 1 }}
      />

      {!comments.length && (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ fontSize: 16, color: '#999' }}>暂无评论</Text>
        </View>
      )}
    </View>
  );
};

export default comment_other;