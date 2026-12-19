import { z } from "zod";

import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";

export const departmentRouter = createTRPCRouter({
  byAcronym: publicProcedure
    .input(z.object({ acronym: z.string(), type: z.string() }))
    .query(async ({ ctx, input }) => {
      const department = await ctx.db.query.departments.findFirst({
        where: (d, { and, eq }) =>
          and(
            eq(d.type, input.type),
            eq(d.acronym, input.acronym),
            eq(d.periodYear, 2024),
          ),
        with: {
          programs: true,
          departmentsToUsers: {
            with: {
              user: {
                with: {
                  socialMedias: true,
                  positionsToUsers: {
                    with: {
                      position: true,
                    },
                  },
                  periodsToUsers: {
                    with: {
                      period: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!department) return null;

      const { departmentsToUsers, ...departmentData } = department;

      return {
        ...departmentData,
        users: departmentsToUsers.map(
          ({ user: { positionsToUsers, periodsToUsers, ...userData } }) => ({
            ...userData,
            positions: positionsToUsers.map((pu) => pu.position),
            periods: periodsToUsers.map((pu) => pu.period),
          }),
        ),
      };
    }),
  byType: publicProcedure
    .input(z.enum(["BE", "DP"]))
    .query(async ({ ctx, input }) => {
      return await ctx.db.query.departments.findMany({
        where: (d, { and, eq }) =>
          and(eq(d.type, input), eq(d.periodYear, 2024)),
        orderBy: (d, { asc }) => [asc(d.acronym)],
        with: {
          programs: true,
        },
      });
    }),
});
