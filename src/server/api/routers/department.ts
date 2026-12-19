import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import {
  departments,
  departmentsToUsers,
  periods,
  periodsToUsers,
  positions,
  positionsToUsers,
  programs,
  socialMedias,
  users,
} from "@/server/db/schema";

export const departmentRouter = createTRPCRouter({
  byAcronym: publicProcedure
    .input(z.object({ acronym: z.string(), type: z.string() }))
    .query(async ({ ctx, input }) => {
      const [department] = await ctx.db
        .select()
        .from(departments)
        .where(
          and(
            eq(departments.type, input.type),
            eq(departments.acronym, input.acronym),
            eq(departments.periodYear, 2024),
          ),
        )
        .limit(1);

      if (!department) return null;

      const [deptPrograms, deptUserRows] = await Promise.all([
        ctx.db
          .select()
          .from(programs)
          .where(eq(programs.departmentId, department.id)),
        ctx.db
          .select({ user: users })
          .from(departmentsToUsers)
          .innerJoin(users, eq(departmentsToUsers.userId, users.id))
          .where(eq(departmentsToUsers.departmentId, department.id)),
      ]);

      const deptUsers = deptUserRows.map((r) => r.user);
      const userIds = deptUsers.map((u) => u.id);

      const [socialRows, posRows, periodRows] =
        userIds.length > 0
          ? await Promise.all([
              ctx.db
                .select()
                .from(socialMedias)
                .where(inArray(socialMedias.userId, userIds)),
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
                .select({
                  userId: periodsToUsers.userId,
                  period: periods,
                })
                .from(periodsToUsers)
                .innerJoin(periods, eq(periodsToUsers.periodId, periods.id))
                .where(inArray(periodsToUsers.userId, userIds)),
            ])
          : [[], [], []];

      const socialsByUser = new Map<
        string,
        Array<(typeof socialMedias)["$inferSelect"]>
      >();
      for (const sm of socialRows) {
        const list = socialsByUser.get(sm.userId) ?? [];
        list.push(sm);
        socialsByUser.set(sm.userId, list);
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

      const periodsByUser = new Map<
        string,
        Array<(typeof periods)["$inferSelect"]>
      >();
      for (const row of periodRows) {
        const list = periodsByUser.get(row.userId) ?? [];
        list.push(row.period);
        periodsByUser.set(row.userId, list);
      }

      return {
        ...department,
        programs: deptPrograms,
        users: deptUsers.map((u) => ({
          ...u,
          socialMedias: socialsByUser.get(u.id) ?? [],
          positions: positionsByUser.get(u.id) ?? [],
          periods: periodsByUser.get(u.id) ?? [],
        })),
      };
    }),
  byType: publicProcedure
    .input(z.enum(["BE", "DP"]))
    .query(async ({ ctx, input }) => {
      const deptRows = await ctx.db
        .select()
        .from(departments)
        .where(
          and(eq(departments.type, input), eq(departments.periodYear, 2024)),
        )
        .orderBy(asc(departments.acronym));

      const deptIds = deptRows.map((d) => d.id);

      const programRows =
        deptIds.length > 0
          ? await ctx.db
              .select()
              .from(programs)
              .where(inArray(programs.departmentId, deptIds))
          : [];

      const programsByDeptId = new Map<
        string,
        Array<(typeof programs)["$inferSelect"]>
      >();
      for (const prog of programRows) {
        const list = programsByDeptId.get(prog.departmentId) ?? [];
        list.push(prog);
        programsByDeptId.set(prog.departmentId, list);
      }

      return deptRows.map((dept) => ({
        ...dept,
        programs: programsByDeptId.get(dept.id) ?? [],
      }));
    }),
});
