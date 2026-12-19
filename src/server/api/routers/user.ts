import { sql } from "drizzle-orm";
import { z } from "zod";

import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { departments, departmentsToUsers } from "@/server/db/schema";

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
      const rows = await ctx.db.query.users.findMany({
        where: (u, { and, eq, exists }) =>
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
                  eq(departmentsToUsers.userId, u.id),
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
        columns: {
          id: true,
          username: true,
          image: true,
          name: true,
        },
        with: {
          periodsToUsers: {
            with: {
              period: true,
            },
          },
          positionsToUsers: {
            with: {
              position: true,
            },
          },
          socialMedias: true,
          departmentsToUsers: {
            with: {
              department: true,
            },
          },
        },
      });

      return rows.map(
        ({
          periodsToUsers,
          positionsToUsers,
          departmentsToUsers: userDepartments,
          ...user
        }) => ({
          ...user,
          periods: periodsToUsers.map((pu) => pu.period),
          positions: positionsToUsers.map((pu) => pu.position),
          departments: userDepartments.map((du) => du.department),
        }),
      );
    }),
});
