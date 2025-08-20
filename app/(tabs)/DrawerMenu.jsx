import React, { useState } from 'react';
import { View, Pressable, Text, Image, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGlobalContext } from '@/context/GlobalContext';
import { router } from 'expo-router';
import { logout } from '@/lib/appwrite';

const DrawerMenu = ({ isOpen, onClose, onMenuItemPress }) => {
    const { user, refreshUser } = useGlobalContext();
    const handleLogout = async () => {
        await logout();
        refreshUser();
        Alert.alert('退出登录成功！');
    };

    // 定义菜单项和对应的点击事件
    const menuItems = [
        { id: 'personal-center', icon: 'people-outline', label: '个人中心', onPress: () => router.push(`profile`)  },
        { id: 'home-follow', icon: 'star-outline', label: '首页关注', onPress: () => router.push(`index_all`) },
        { group: true, id: 'group-1', label: '', onPress: () => {} }, // 分组线
        { id: 'hot-posts', icon: 'flash-outline', label: '热门帖子', onPress: () => router.push(`hot`) },
        { id: 'new-post', icon: 'document-outline', label: '发布新帖', onPress: () => router.push(`add`) },
        { id: 'friend-messages', icon: 'chatbubble-outline', label: '好友消息', onPress: () => router.push(`message`) },
        { group: true, id: 'group-2', label: '', onPress: () => {} }, // 分组线
        { id: 'likes-collections', icon: 'heart-outline', label: '赞与收藏', onPress: () => router.push(`like_collection`) },
        { id: 'new-follows', icon: 'person-outline', label: '新增关注', onPress: () => router.push(`follow_infor`) },
        { id: 'others-comments', icon: 'chatbubble-ellipses-outline', label: '他人评论', onPress: () => router.push(`comment_other`) },
        { group: true, id: 'group-3', label: '', onPress: () => {} }, // 分组线
        { id: 'login', icon: 'log-in-outline', label: '登录', onPress: () => router.push(`/sign_in`) },
        { id: 'signup', icon: 'checkmark-circle-outline', label: '注册', onPress: () => router.push(`/sign_up`) },
        { id: 'logout', icon: 'log-out-outline', label: '退出登录', onPress: () => handleLogout() },
    ];

    return (
        <View
            style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: isOpen ? '50%' : '0%',
                backgroundColor: '#F5F5F5',
                borderRadius: 12,
                shadowColor: 'red',
                shadowOffset: { width: 2, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 10,
                zIndex: 100,
                marginLeft: 10,
                marginRight: 10,
                transition: 'width 0.3s ease',
                marginTop:20
            }}
        >
            <View className="p-4 flex-1 mt-10" >
                {menuItems.map((item, index) => {
                    if (item.group) {
                        return (
                            <View
                                key={item.id}
                                style={{
                                    height: 1,
                                    backgroundColor: '#E0E0E0',
                                    marginVertical: 4,
                                    marginTop: 3,
                                    marginBottom: 3,
                                }}
                            />
                        );
                    }
                    return (
                        <Pressable
                            key={item.id}
                            className="flex-row items-center p-3 mb-2 rounded-lg"
                            onPress={item.onPress}
                            style={({ pressed }) => ({
                                backgroundColor: pressed ? '#E0E0E0' : '#F5F5F5',
                            })}
                        >
                            <Ionicons name={item.icon} size={18} color="#999" />
                            <Text className="ml-3 text-gray-700">{item.label}</Text>
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
};

export default DrawerMenu;