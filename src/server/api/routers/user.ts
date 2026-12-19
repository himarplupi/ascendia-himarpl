import { and, eq, exists, inArray, sql } from "drizzle-orm";
import { z } from "zod";

import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import {
  departments,
  departmentsToUsers,
  periods,
  periodsToUsers,
  positions,
  positionsToUsers,
  socialMedias,
  users,
} from "@/server/db/schema";

export const userRouter = createTRPCRouter({
  byDepartment: publicProcedure
    .input(
      z.object({
        acronym: z.string(),
        type: z.string().optional(),
        periodYear: z.number().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const userRows = await ctx.db
        .select({
          id: users.id,
          username: users.username,
          image: users.image,
          name: users.name,
        })
        .from(users)
        .where(
          exists(
            ctx.db
              .select({ one: sql`1` })
              .from(departmentsToUsers)
              .innerJoin(
                departments,
                eq(departmentsToUsers.departmentId, departments.id),
              )
              .where(
                and(
                  eq(departmentsToUsers.userId, users.id),
                  eq(departments.acronym, input.acronym),
                  input.type !== undefined
                    ? eq(departments.type, input.type)
                    : undefined,
                  input.periodYear !== undefined
                    ? eq(departments.periodYear, input.periodYear)
                    : undefined,
                ),
              ),
          ),
        );

      const userIds = userRows.map((u) => u.id);

      const [periodRows, posRows, socialRows, deptRows] =
        userIds.length > 0
          ? await Promise.all([
              ctx.db
                .select({
                  userId: periodsToUsers.userId,
                  period: periods,
                })
                .from(periodsToUsers)
                .innerJoin(periods, eq(periodsToUsers.periodId, periods.id))
                .where(inArray(periodsToUsers.userId, userIds)),
              ctx.db
                .select({
                  userId: positionsToUsers.userId,
                  position: positions,
                })
                .from(positionsToUsers)
                .innerJoin(
                  positions,
                  eq(positionsToUsers.positionId, positions.id),
                )
                .where(inArray(positionsToUsers.userId, userIds)),
              ctx.db
                .select()
                .from(socialMedias)
                .where(inArray(socialMedias.userId, userIds)),
              ctx.db
                .select({
                  userId: departmentsToUsers.userId,
                  department: departments,
                })
                .from(departmentsToUsers)
                .innerJoin(
                  departments,
                  eq(departmentsToUsers.departmentId, departments.id),
                )
                .where(inArray(departmentsToUsers.userId, userIds)),
            ])
          : [[], [], [], []];

      const periodsByUser = new Map<
        string,
        Array<(typeof periods)["$inferSelect"]>
      >();
      for (const row of periodRows) {
        const list = periodsByUser.get(row.userId) ?? [];
        list.push(row.period);
        periodsByUser.set(row.userId, list);
      }

      const positionsByUser = new Map<
        string,
        Array<(typeof positions)["$inferSelect"]>
      >();
      for (const row of posRows) {
        const list = positionsByUser.get(row.userId) ?? [];
        list.push(row.position);
        positionsByUser.set(row.userId, list);
      }

      const socialsByUser = new Map<
        string,
        Array<(typeof socialMedias)["$inferSelect"]>
      >();
      for (const sm of socialRows) {
        const list = socialsByUser.get(sm.userId) ?? [];
        list.push(sm);
        socialsByUser.set(sm.userId, list);
      }

      const deptsByUser = new Map<
        string,
        Array<(typeof departments)["$inferSelect"]>
      >();
      for (const row of deptRows) {
        const list = deptsByUser.get(row.userId) ?? [];
        list.push(row.department);
        deptsByUser.set(row.userId, list);
      }

      return userRows.map((u) => ({
        ...u,
        periods: periodsByUser.get(u.id) ?? [],
        positions: positionsByUser.get(u.id) ?? [],
        socialMedias: socialsByUser.get(u.id) ?? [],
        departments: deptsByUser.get(u.id) ?? [],
      }));
    }),
});
