import { Image } from 'expo-image';
import { Platform, SafeAreaView, StyleSheet } from 'react-native';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import index_all from './index_all';
import index_follow from './index_follow';
import Index_all from './index_all';
import Index_follow from './index_follow';
import Hot from './hot';
import Message from './message';
const Tab = createMaterialTopTabNavigator();


export default function HomeScreen() {
  return (
   <SafeAreaView className='flex-1 bg-myBackGround mt-7
   '>
    <Tab.Navigator
        screenOptions={{
          tabBarIndicatorStyle: {
            backgroundColor: '#FF2442',
          },
        }}
      >
      <Tab.Screen name="发现" component={Index_all} />
      <Tab.Screen name="关注" component={Index_follow} />

    </Tab.Navigator>
   </SafeAreaView>
  );
}
