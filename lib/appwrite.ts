import { Account, Avatars, Client, Databases, ID, ImageGravity, Query, Storage } from 'react-native-appwrite'
import { User } from './modal'
import { ImageResult } from 'expo-image-manipulator'

//创建链接
const client = new Client().setEndpoint('https://cloud.appwrite.io/v1').setProject('6891c686002aa64bf763')  

const projectId='6891c686002aa64bf763'
const databaseId='6891c94a003094eeeaf0'
const collectionIdUser='6891ca43000a83b03fd9'
const collectionIdFollow='6892fa060016e74771a3'
const collectionIdPost='6892f8fd00065c40370f'
const collectionIdComment='6892f914002bf7ec78ad'
const collectionIdlikeCollection='6898b009000e083743fa'
const collectionIdotherComment='689b06df001d7e7160a7'
const collectionIdMessage='689c30ff002abd9adb7b'
const collectionSession='689c34850008720ddcde'
const bucketId='689318ae002bdaf1ece1'  //也就是类似于oss
const account=new Account(client)
const database=new Databases(client)
const avatars=new Avatars(client)
const storage=new Storage(client)


export const uploadFile = async (image_key: string, file: ImageResult) => {
  try {
    const res = await storage.createFile('689318ae002bdaf1ece1', image_key, {
      name: image_key,
      type: 'image/jpeg',
      size: file.height * file.width,
      uri: file.uri,
    });

    const fileId = res.$id;

    // ✅ 手动拼接图片 URL（可公开访问）
    const endpoint = 'https://cloud.appwrite.io/v1';
    const projectId = '6891c686002aa64bf763';
    const bucketId = '689318ae002bdaf1ece1';

    const fileUrl = `${endpoint}/storage/buckets/${bucketId}/files/${fileId}/view?project=${projectId}&mode=admin`;

    return {
      fileId,
      fileUrl,
    };
  } catch (error) {
    console.log('uploadFile error:', error);
    throw error;
  }
};
// 登录部分API

const createUser = async (email: string, name: string, user_id: string, avatar_url: string) => {
    try {
        const user = await database.createDocument(databaseId, collectionIdUser, ID.unique(), {
            email,
            name,
            user_id,
            avatar_url
        })
        return user.$id
    } catch (error) {
        console.log(error)
        throw error
    }
}

export const getUserByUserId = async (user_id: string) => {
    try {
        const user = await database.listDocuments(databaseId, collectionIdUser, [Query.equal('user_id', user_id)])
        return user.documents[0]
    } catch (error) {
        console.log('getUserByUserId error', error)
        throw error
    }
}

export const login = async (email: string, password: string) => {
    try {
        const res = await account.createEmailPasswordSession(email, password)
        return res
    } catch (error) {
        console.log(error)
        throw error
    }
}

export const logout = async () => {
    try {
        await account.deleteSession('current')
    } catch (error) {
        console.log(error)
        throw error
    }
}

export const register = async (email: string, password: string, name: string) => {
    try {
        // 1. 注册
        const user = await account.create(ID.unique(), email, password, name)
        const avatarUrl = avatars.getInitials(name)
        const res = await createUser(email, name, user.$id, avatarUrl.toString())
        // 2. 登录
        await login(email, password)
        return user.$id
    } catch (error) {
        console.log(error)
        throw error
    }
}

export const getCurrentUser = async () => {
    const res = await account.get()
    if (res.$id) {
        const user = await getUserByUserId(res.$id)
        return {
            userId: res.$id,
            name: user.name,
            email: user.email,
            avatarUrl: user.avatar_url
        } as User
    }

    return null
}

// 1. post
export const createPost = async (title: string, content: string, image_url: string, creator_id: string, creator_name: string, creator_avatar_url: string,like:number,collection:number) => {
    try {
        const post = await database.createDocument(databaseId, collectionIdPost, ID.unique(), {
            title,
            content,
            image_url,
            creator_id,
            creator_name,
            creator_avatar_url,
            like:0,
            collection:0
        })
        return post.$id
    } catch (error) {
        console.log(error)
        throw error
    }
}
export const getAllPostsByCreatorId = async (creator_id: string) => {
    try {
        // 查询条件：按 creator_id 筛选
        const query = [Query.equal('creator_id', creator_id)];

        // 获取所有符合条件的帖子，不分页
        const posts = await database.listDocuments(databaseId, collectionIdPost, query);
        
        // 返回查询结果中的文档数据
        return posts.documents;
    } catch (error) {
        console.log('getPostsByCreatorId error:', error);
        throw error;
    }
};
export const getPostById = async (post_id: string) => {
    try {
        const res = await database.getDocument(databaseId, collectionIdPost, post_id)
        return res
    } catch (error) {
        console.log(error)
        throw error
    }
}

export const getPosts = async (pageNumber: number, pageSize: number, userIds?: string[]) => {
    try {
        let queries = [Query.limit(pageSize), Query.offset(pageNumber * pageSize), Query.orderDesc('$createdAt')]
        if (userIds) {
            queries.push(Query.equal('creator_id', userIds))
        }
        const posts = await database.listDocuments(databaseId, collectionIdPost, queries)
        return posts.documents
    } catch (error) {
        console.log(error)
        return []
    }
}

export const updatePostLike = async (post_id: string, judge: boolean) => {
    try {
        // 先获取帖子的当前信息
        const post = await getPostById(post_id);

        // 根据 judge 值更新 like 字段
        let newLikeCount = post.like;
        if (judge) {
            newLikeCount += 1;
        } else {
            newLikeCount -= 1;
        }

        // 更新帖子的 like 字段
        const updatedPost = await database.updateDocument(
            databaseId,
            collectionIdPost,
            post_id,
            {
                like: newLikeCount
            }
        );

        return updatedPost;
    } catch (error) {
        console.log('updatePostLike error:', error);
        throw error;
    }
};
export const updatePostCollection = async (post_id: string, judge: boolean) => {
    try {
        // 先获取帖子的当前信息
        const post = await getPostById(post_id);

        
        // 根据 judge 值更新 collection 字段
        let newCollectionCount = post.collection;
        if (judge) {
            newCollectionCount += 1;
        } else {
            newCollectionCount -= 1;
        }

        // 更新帖子的 collection 字段
        const updatedPost = await database.updateDocument(
            databaseId,
            collectionIdPost,
            post_id,
            {
                collection: newCollectionCount
            }
        );

        return updatedPost;
    } catch (error) {
        console.log('updatePostCollection error:', error);
        throw error;
    }
};

// 查询所有帖子（无分页、不排序）
export const getAllPostsNoPagination = async () => {
  try {
       
        const posts = await database.listDocuments(databaseId, collectionIdPost)
        return posts.documents
    } catch (error) {
        console.log(error)
        return []
    }
};
// 2. comment
export const createComment = async (
  post_id: string,
  from_user_id: string,
  content: string,
  from_user_name: string,
  from_user_avatar_url: string,
  reply_to_comment_id?: string
) => {
  try {
    const now = new Date(); // 获取当前时间

    const res = await database.createDocument(
      databaseId,
      collectionIdComment,
      ID.unique(),
      {
        post_id,
        from_user_id,
        from_user_name,
        from_user_avatar_url,
        content,
        reply_to_comment_id, // 新增的字段
        like:0,
        time: now.toLocaleString("zh-CN", { // 存储当前时间，格式为年月日时分
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }),
      }
    );

    return res;
  } catch (error) {
    console.log('createComment error', error);
    throw error;
  }
};

export const getCommentsByPostId = async (post_id: string, judge: boolean) => {
    try {
        let query = [Query.equal('post_id', post_id)];
        
        // 如果 judge 为 true，按时间排序；否则按点赞数排序
        if (judge) {
            query.push(Query.orderDesc('time')); // 按时间降序（最新评论在前）
        } else {
            query.push(Query.orderDesc('like')); // 按点赞数降序（点赞多的在前）
        }

        const res = await database.listDocuments(databaseId, collectionIdComment, query);
        return res.documents;
    } catch (error) {
        console.log('getCommentsByPostId', error);
        throw error;
    }
};
export const updateCommentLike = async (
  comment_id: string,
  judge: boolean
) => {
  try {
    // 先获取评论的当前信息
    const comment = await getCommentById(comment_id);

    // 根据 judge 值更新 like 字段
    let newLikeCount = comment.like;
    if (judge) {
      newLikeCount += 1;
    } else {
      newLikeCount -= 1;
      // 确保点赞数不为负数
      if (newLikeCount < 0) {
        newLikeCount = 0;
      }
    }

    // 更新评论的 like 字段
    const updatedComment = await database.updateDocument(
      databaseId,
      collectionIdComment,
      comment_id,
      {
        like: newLikeCount,
      }
    );

    return updatedComment;
  } catch (error) {
    console.log("updateCommentLike error:", error);
    throw error;
  }
};

export const getCommentById = async (comment_id: string) => {
  try {
    const comment = await database.getDocument(
      databaseId,
      collectionIdComment,
      comment_id
    );
    return comment;
  } catch (error) {
    console.log("getCommentById error", error);
    throw error;
  }
};
// 3. follow
export const followUser = async (from_user_id: string, to_user_id: string) => {
    try {
        // 获取当前时间
        const now = new Date();
        // 格式化为“月日”格式
        const month = String(now.getMonth() + 1).padStart(2, '0'); // 月份从 0 开始，所以加 1
        const day = String(now.getDate()).padStart(2, '0');
        const time = `${month}月${day}日`;

        // 创建关注记录，包含 time 字段
        const res = await database.createDocument(
            databaseId,
            collectionIdFollow,
            ID.unique(),
            {
                from_user_id,
                to_user_id,
                time, // 新增时间字段
            }
        );
        return res;
    } catch (error) {
        console.log(error);
        throw error;
    }
};

export const unFollowUser = async (from_user_id: string, to_user_id: string) => {
    try {
        const res = await database.listDocuments(databaseId, collectionIdFollow,
            [Query.equal('from_user_id', from_user_id), Query.equal('to_user_id', to_user_id)])
        if (res && res.documents) {
            const deleteRes = await database.deleteDocument(databaseId, collectionIdFollow, res.documents[0].$id)
            return deleteRes
        }
        return null

    } catch (error) {
        console.log(error)
        throw error
    }
}
//关注者
export const getFollowingUsers = async (user_id: string) => {
    try {
        const res = await database.listDocuments(databaseId, collectionIdFollow,
            [Query.equal('from_user_id', user_id)]
        )
        return res.documents.map((item) => item.to_user_id)
    } catch (error) {
        console.log(error)
        throw error
    }
}
// 被关注者
export const getFollowingOnUsers = async (user_id: string) => {
    try {
        const res = await database.listDocuments(databaseId, collectionIdFollow,
            [Query.equal('to_user_id', user_id)]
        )
        return res.documents.map((item) => item.to_user_id)
    } catch (error) {
        console.log(error)
        throw error
    }
}
// 3. follow 新增：检测是否已关注
export const isFollowing = async (
  from_user_id: string,
  to_user_id: string
): Promise<boolean> => {
  // 参数校验（避免无效参数）
  if (!from_user_id || !to_user_id) {
    console.error('无效参数：from_user_id 或 to_user_id 为空');
    return false;
  }

  try {
    // 获取当前用户的关注列表（所有 to_user_id）
    const followingList = await getFollowingUsers(from_user_id);
    
    // 检查目标用户是否在关注列表中
    return followingList.includes(to_user_id);
  } catch (error) {
    console.error(`检测关注状态失败（from: ${from_user_id}, to: ${to_user_id}）:`, error);
    return false; // 查询失败时默认返回未关注（可根据业务需求调整）
  }
};
export const getFollowDetails = async (user_id: string) => {
  try {
    const res = await database.listDocuments(databaseId, collectionIdFollow, [Query.equal('from_user_id', user_id)]);
    return res.documents;
  } catch (error) {
    console.log('getFollowDetails error', error);
    throw error;
  }
};

// likeCollection
// 点赞收藏更新方法
export const updateLikeOrCollection = async (
    from_user_id: string,
    post_id: string,
    judgement: number,
    to_user_id: string,
    judge: boolean,
    content?:string
) => {
    try {
        // 获取当前日期的月日格式
        const now = new Date();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const time = `${month}月${day}日`;

        // 检查是否已经存在相同的点赞/收藏记录
        const existingRecord = await database.listDocuments(
            databaseId,
            collectionIdlikeCollection,
            [
                Query.equal('from_user_id', from_user_id),
                Query.equal('post_id', post_id),
                Query.equal('judgement', judgement),
                Query.equal('to_user_id', to_user_id)
            ]
        );

        if (existingRecord.documents.length > 0) {
            // 如果记录存在且 judge 为 true，说明重复点赞/收藏，可根据需求处理（如更新时间等）
            if (judge) {
                // 更新现有记录的时间（可选）
                await database.updateDocument(
                    databaseId,
                    collectionIdlikeCollection,
                    existingRecord.documents[0].$id,
                    {
                        time
                    }
                );
                return { message: "已存在相同记录，已更新时间" };
            } else {
                // 如果 judge 为 false，删除记录
                await database.deleteDocument(
                    databaseId,
                    collectionIdlikeCollection,
                    existingRecord.documents[0].$id
                );
                return { message: "记录已删除" };
            }
        } else {
             if (judge) {
                // 使用展开运算符 + 条件判断处理可选参数
                const data = {
                    from_user_id,
                    post_id,
                    time,
                    judgement,
                    to_user_id,
                    ...(content !== undefined && { content }) // 仅在 content 存在时添加
                };

                const res = await database.createDocument(
                    databaseId,
                    collectionIdlikeCollection,
                    ID.unique(),
                    data
                );
                return res;
            } else {
                return { message: "无记录可删除" };
            }
        }
    } catch (error) {
        console.log('updateLikeOrCollection error:', error);
        throw error;
    }
};

// 获取点赞收藏数据方法
export const getLikeOrCollectionByToUserId = async (to_user_id: string) => {
    try {
        const res = await database.listDocuments(
            databaseId,
            collectionIdlikeCollection,
            [
                Query.equal('to_user_id', to_user_id)
            ]
        );
        return res.documents;
    } catch (error) {
        console.log('getLikeOrCollectionByToUserId error:', error);
        throw error;
    }
};
// 获取点赞收藏数据方法
export const getLikeOrCollectionByFromUserId = async (from_user_id: string) => {
    try {
        const res = await database.listDocuments(
            databaseId,
            collectionIdlikeCollection,
            [
                Query.equal('from_user_id', from_user_id)
            ]
        );
        return res.documents;
    } catch (error) {
        console.log('getLikeOrCollectionByToUserId error:', error);
        throw error;
    }
};




// 新增 other_comment 数据
export const createOtherComment = async (
  form_user_id: string,
  to_user_id: string,
  post_id: string,
  other_comment: string,
  judge: number,
  post_image_url: string,
  your_comment?: string // 可选参数
) => {
  try {
    // 获取当前日期的月日格式
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, '0'); // 月份从 0 开始，所以加 1
    const day = String(now.getDate()).padStart(2, '0');
    const time = `${month}月${day}日`;

    // 创建 other_comment 数据
    const res = await database.createDocument(
      databaseId,
      collectionIdotherComment, // 使用 other_comment 的集合 ID
      ID.unique(),
      {
        form_user_id,
        to_user_id,
        post_id,
        other_comment,
        ...(your_comment !== undefined && { your_comment }), // 如果 your_comment 存在则添加
        judge,
        time,
        post_image_url
      }
    );

    return res;
  } catch (error) {
    console.log('createOtherComment error:', error);
    throw error;
  }
};
export const getOtherCommentsByToUserId = async (to_user_id: string) => {
    try {
        // 构建查询条件：按 to_user_id 筛选
        const query = Query.equal('to_user_id', to_user_id);

        // 执行查询
        const res = await database.listDocuments(
            databaseId, // 数据库 ID
            collectionIdotherComment, // other_comment 集合 ID
            [query]
        );
        // 返回查询结果中的文档数据
        return res.documents;
    } catch (error) {
        console.log('getOtherCommentsByToUserId error:', error);
        throw error;
    }
};

//message
// 创建消息的方法
export const createMessage = async (
  from_user_id: string,
  to_user_id: string,
  content: string,
  session_id: string
) => {
  try {
    // 获取当前时间并格式化为年月日时分秒
    const now = new Date();
     const time = now.toISOString().replace("T", " ").split(".")[0];

    const res = await database.createDocument(
      databaseId,
      collectionIdMessage,
      ID.unique(),
      {
        from_user_id,
        to_user_id,
        content,
        time,
        session_id,
      }
    );

    return res;
  } catch (error) {
    console.log("createMessage error:", error);
    throw error;
  }
};
export const getMessagesBySessionId = async (session_id: string) => {
  try {
    // 查询条件：按 session_id 筛选，并按 time 升序排序（从早到晚）
    const queries = [
      Query.equal("session_id", session_id),
      Query.orderAsc("time"), // 按时间升序排序
    ];

    const res = await database.listDocuments(
      databaseId,
      collectionIdMessage,
      queries
    );

    return res.documents;
  } catch (error) {
    console.log("getMessagesBySessionId error:", error);
    throw error;
  }
};
// 判断是否已存在指定 from_user_id 和 to_user_id 的消息记录
export const hasMessageBetweenUsers = async (
    from_user_id: string,
    to_user_id: string
) => {
    try {
        const queries = [
            Query.equal("from_user_id", from_user_id), // 按 from_user_id 筛选
            Query.equal("to_user_id", to_user_id)      // 按 to_user_id 筛选
        ];

        const res = await database.listDocuments(
            databaseId,
            collectionIdMessage,
            queries
        );

        // 如果查询到的文档数量大于 0，说明存在记录，返回 true
        return res.documents.length > 0;
    } catch (error) {
        console.log("hasMessageBetweenUsers error:", error);
        throw error;
    }
};

//session表
export const createSession = async (
    session_id: string,
    user1_id: string,
    user2_id: string,
    last_message: string // 新增参数
) => {
    try {
        // 获取当前时间并格式化
        const now = new Date();
        const last_time = now.toISOString().replace("T", " ").split(".")[0];

        const res = await database.createDocument(
            databaseId,
            collectionSession,
            ID.unique(),
            {
                session_id,
                user1_id,
                user2_id,
                last_message, // 使用传入的 last_message 参数
                last_time     // 使用生成的当前时间
            }
        );

        return res;
    } catch (error) {
        console.log("createSession error:", error);
        throw error;
    }
};
export const getSessionsByUser2Id = async (user2_id: string) => {
    try {
        const queries = [
            Query.equal("user2_id", user2_id) // 按 user2_id 筛选
        ];

        const res = await database.listDocuments(
            databaseId,
            collectionSession,
            queries
        );

        return res.documents;
    } catch (error) {
        console.log("getSessionsByUser2Id error:", error);
        throw error;
    }
};
export const getSessionsByUser1Id = async (user1_id: string) => {
    try {
        const queries = [
            Query.equal("user1_id", user1_id) // 按 user2_id 筛选
        ];

        const res = await database.listDocuments(
            databaseId,
            collectionSession,
            queries
        );

        return res.documents;
    } catch (error) {
        console.log("getSessionsByUser1Id error:", error);
        throw error;
    }
};


export const updateLastMessageAndTime = async (
    session_id: string,
    last_message: string
) => {
    try {
        // 先通过 session_id 查询获取文档的 $id
        const sessionDoc = await getSessionBySessionId(session_id);
        if (!sessionDoc) {
            throw new Error("Session document not found");
        }

        // 获取当前时间并格式化为年月日时分秒
        const now = new Date();
        const last_time = now.toISOString().replace("T", " ").split(".")[0];

        // 使用查询到的 $id 来更新 session 的 last_message 和 last_time
        const res = await database.updateDocument(
            databaseId,
            collectionSession,
            sessionDoc.$id, // 使用文档的 $id
            {
                last_message,
                last_time
            }
        );

        return res;
    } catch (error) {
        console.log("updateLastMessageAndTime error:", error);
        throw error;
    }
};
// 通过 session_id 获取 session
export const getSessionBySessionId = async (session_id: string) => {
    try {
        const queries = [
            Query.equal("session_id", session_id) // 按 session_id 筛选
        ];

        const res = await database.listDocuments(
            databaseId,
            collectionSession,
            queries
        );

        // 只取第一条结果（因为 session_id 是唯一标识）
        return res.documents[0];
    } catch (error) {
        console.log("getSessionBySessionId error:", error);
        throw error;
    }
};