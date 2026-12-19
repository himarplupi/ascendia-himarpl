import { sql } from "drizzle-orm";

import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { postsToPostTags, postTags } from "@/server/db/schema";

export const postRouter = createTRPCRouter({
  newest: publicProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.query.posts.findMany({
      where: (p, { and, eq, exists, isNotNull, like }) =>
        and(
          isNotNull(p.publishedAt),
          exists(
            ctx.db
              .select({ one: sql`1` })
              .from(postsToPostTags)
              .innerJoin(postTags, eq(postsToPostTags.tagId, postTags.id))
              .where(
                and(
                  eq(postsToPostTags.postId, p.id),
                  like(postTags.title, "%berita%"),
                ),
              ),
          ),
        ),
      orderBy: (p, { desc }) => [desc(p.publishedAt)],
      limit: 5,
      with: {
        author: {
          columns: {
            id: true,
            username: true,
            image: true,
            name: true,
          },
        },
        postsToPostTags: {
          with: {
            tag: {
              columns: {
                id: true,
                title: true,
                slug: true,
              },
            },
          },
        },
      },
    });

    const res = rows.map(({ postsToPostTags: postTagLinks, ...post }) => ({
      ...post,
      tags: postTagLinks.map((pt) => pt.tag),
    }));

    return res;
  }),
});
