import {
  and,
  desc,
  eq,
  exists,
  inArray,
  isNotNull,
  like,
  sql,
} from "drizzle-orm";

import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import {
  posts,
  postsToPostTags,
  postTags,
  users,
} from "@/server/db/schema";

export const postRouter = createTRPCRouter({
  newest: publicProcedure.query(async ({ ctx }) => {
    const postRows = await ctx.db
      .select({
        post: posts,
        author: {
          id: users.id,
          username: users.username,
          image: users.image,
          name: users.name,
        },
      })
      .from(posts)
      .innerJoin(users, eq(posts.authorId, users.id))
      .where(
        and(
          isNotNull(posts.publishedAt),
          exists(
            ctx.db
              .select({ one: sql`1` })
              .from(postsToPostTags)
              .innerJoin(postTags, eq(postsToPostTags.tagId, postTags.id))
              .where(
                and(
                  eq(postsToPostTags.postId, posts.id),
                  like(postTags.title, "%berita%"),
                ),
              ),
          ),
        ),
      )
      .orderBy(desc(posts.publishedAt))
      .limit(5);

    const postIds = postRows.map((r) => r.post.id);

    const tagRows =
      postIds.length > 0
        ? await ctx.db
            .select({
              postId: postsToPostTags.postId,
              tag: {
                id: postTags.id,
                title: postTags.title,
                slug: postTags.slug,
              },
            })
            .from(postsToPostTags)
            .innerJoin(postTags, eq(postsToPostTags.tagId, postTags.id))
            .where(inArray(postsToPostTags.postId, postIds))
        : [];

    const tagsByPostId = new Map<
      string,
      Array<{ id: string; title: string; slug: string }>
    >();
    for (const row of tagRows) {
      const list = tagsByPostId.get(row.postId) ?? [];
      list.push(row.tag);
      tagsByPostId.set(row.postId, list);
    }

    return postRows.map(({ post, author }) => ({
      ...post,
      author,
      tags: tagsByPostId.get(post.id) ?? [],
    }));
  }),
});
