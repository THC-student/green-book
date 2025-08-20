import { View, Text, Image, FlatList, Pressable } from 'react-native';
import React, { useEffect, useState } from 'react';
import { getPosts ,getAllPostsNoPagination} from '@/lib/appwrite';
import { router } from "expo-router";
import AsyncStorage from '@react-native-async-storage/async-storage';

// 定义 Post 类型
type Post = {
  $id: string;
  title: string;
  content: string;
  image_url: string;
  creator_name: string;
  creator_id: string;
  creator_avatar_url: string;
  like: number;
  collection: number;
  score:number
};

const Hot = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
 

useEffect(() => {
  const fetchHotPosts = async () => {
    try {
      // 尝试从缓存加载数据
      const data = await AsyncStorage.getItem('hotPostsCache');
      let cache = {};
      try {
        cache = JSON.parse(data || '{}');
      } catch (e) {
        console.error("Cache Parsing Error:", e);
      }
      
      if (cache && cache.posts && Date.now() < cache.expiry) {
        setPosts(cache.posts);
        setLoading(false);
        console.log( '获取缓存数据');
        return; // 如果缓存有效，直接退出
      }

      // 如果缓存无效，调用接口获取数据
      const rawPosts = await getAllPostsNoPagination();
      const updatedPosts = rawPosts.map(post => ({
        ...post,
        score: (Number(post.like) * 10) || 10
      }));
      const sortedPosts = updatedPosts.sort((a, b) => b.score - a.score);

      // 更新状态
      setPosts(sortedPosts.slice(0, 20));
      const currentTime = Date.now();
      const expiry = currentTime + 24 * 60 * 60 * 1000; // 24小时过期

      // 写入缓存
      await AsyncStorage.setItem('hotPostsCache', JSON.stringify({
        posts: sortedPosts.slice(0, 20),
        expiry
      }));
    } catch (error) {
      console.error("Error fetching or caching hot posts:", error);
    } finally {
      setLoading(false);
    }
  };

  fetchHotPosts();
}, []);

  const renderHotItem = ({ item, index }: { item: Post; index: number }) => {
    const rank = index + 1;
    let imageSource;
    
    if (rank === 1) {
      imageSource = require('@/assets/images/hot1.png');
    } else if (rank === 2) {
      imageSource = require('@/assets/images/hot2.png');
    } else if (rank === 3) {
      imageSource = require('@/assets/images/hot3.png');
    } else {
      imageSource = require('@/assets/images/hot4.png');
    }

    return (
      <Pressable
        onPress={() => {
          router.push(`/detail/${item?.$id}`); 
        }}
        style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#333' }}
      >
        {/* 排名部分 */}
        <View style={{ width: 30, height: 30, justifyContent: 'center', alignItems: 'center', marginRight: 12 }}>
          <Image
            source={imageSource}
            style={{ width: 30, height: 30 }}
            resizeMode="contain"
          />
          <Text style={{ 
            position: 'absolute', 
            color: 'black', 
            fontWeight: 'bold', 
            fontSize: 16,
            textAlign: 'center',
            width: 30,
            height: 30,
            top:4.5,
            left: 0
          }}>
            {rank}
          </Text>
        </View>
        
        {/* 内容部分 */}
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{  fontSize: 20}} className='text-myBlack'>
            {item.title}
          </Text>
          <Text style={{ fontSize: 14, color: '#666',paddingRight: 20,paddingTop:10 }}>
            热度: {item.score}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, padding: 16}}>
      {/* 热搜榜头部图片 */}
      <Image
        source={require('@/assets/images/hotBackGround.png')}
        style={{ width: '100%', height: 100, marginBottom: 16 }}
        resizeMode="contain"
      />

      {/* 热搜榜标题 */}
      <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 16, color: 'black' }}>热搜榜</Text>

      {/* 加载中状态 */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 16 }}>加载中...</Text>
        </View>
      ) : (
        // 热搜列表
        <FlatList
          data={posts}
          renderItem={renderHotItem}
          keyExtractor={(item: Post) => item.$id}
          ListEmptyComponent={
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', height: 200 }}>
              <Text style={{ color: '#999', fontSize: 16 }}>暂无热搜数据</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

export default Hot;