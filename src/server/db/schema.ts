import { relations, sql } from "drizzle-orm";
import {
  customType,
  foreignKey,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

import { createId } from "@paralleldrive/cuid2";

const timestamp = customType<{
  data: Date;
  driverData: string | number;
}>({
  dataType() {
    return "integer";
  },
  toDriver(value: Date): number {
    return Math.floor(value.getTime() / 1000);
  },
  fromDriver(value: string | number): Date {
    if (typeof value === "number") {
      return new Date(value < 1e11 ? value * 1000 : value);
    }
    if (/^\d+$/.test(value)) {
      const num = Number(value);
      return new Date(num < 1e11 ? num * 1000 : num);
    }
    if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(value)) {
      return new Date(`${value.replace(" ", "T")}Z`);
    }
    return new Date(value);
  },
});

export const users = sqliteTable(
  "users",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    name: text("name"),
    email: text("email"),
    emailVerified: timestamp("email_verified"),
    image: text("image"),
    username: text("username"),
    bio: text("bio"),
    role: text("role").notNull().default("member"),
    lastLoginAt: timestamp("last_login_at"),
    createdAt: timestamp("created_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    updatedAt: timestamp("updated_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`)
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex("users_email_key").on(t.email),
    uniqueIndex("users_username_key").on(t.username),
  ],
);

export const periods = sqliteTable(
  "periods",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    logo: text("logo").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    year: integer("year").notNull(),
    createdAt: timestamp("created_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    updatedAt: timestamp("updated_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`)
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex("periods_name_key").on(t.name),
    uniqueIndex("periods_year_key").on(t.year),
  ],
);

export const departments = sqliteTable(
  "departments",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    name: text("name").notNull(),
    acronym: text("acronym").notNull(),
    image: text("image"),
    description: text("description"),
    type: text("type").notNull().default("BE"),
    createdAt: timestamp("created_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    updatedAt: timestamp("updated_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`)
      .$onUpdate(() => new Date()),
    periodYear: integer("period_year")
      .notNull()
      .references(() => periods.year, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
  },
  (t) => [uniqueIndex("departments_type_acronym_key").on(t.type, t.acronym)],
);

export const programs = sqliteTable("programs", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  content: text("content").notNull(),
  departmentId: text("department_id")
    .notNull()
    .references(() => departments.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
});

export const positions = sqliteTable("positions", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => createId()),
  name: text("name").notNull(),
  createdAt: timestamp("created_at")
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`),
  updatedAt: timestamp("updated_at")
    .notNull()
    .default(sql`(CURRENT_TIMESTAMP)`)
    .$onUpdate(() => new Date()),
  departmentId: text("department_id").references(() => departments.id, {
    onDelete: "cascade",
    onUpdate: "cascade",
  }),
});

export const postTags = sqliteTable(
  "post_tags",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    createdAt: timestamp("created_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`),
    updatedAt: timestamp("updated_at")
      .notNull()
      .default(sql`(CURRENT_TIMESTAMP)`)
      .$onUpdate(() => new Date()),
    parentId: text("parent_id"),
  },
  (t) => [
    uniqueIndex("post_tags_title_key").on(t.title),
    uniqueIndex("post_tags_slug_key").on(t.slug),
    foreignKey({
      columns: [t.parentId],
      foreignColumns: [t.id],
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
  ],
);

export const posts = sqliteTable(
  "posts",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    title: text("title").notNull(),
    metaTitle: text("meta_title").notNull(),
    slug: text("slug").notNull(),
    content: text("content").notNull(),
    rawHtml: text("rawHtml").notNull(),
    image: text("image"),
    createdAt: timestamp("created_at")
      .notNull()
      .default(sql`(strftime('%s','now'))`),
    updatedAt: timestamp("updated_at")
      .notNull()
      .default(sql`(strftime('%s','now'))`)
      .$onUpdate(() => new Date()),
    publishedAt: timestamp("published_at"),
    link: text("link").notNull().default(""),
  },
  (t) => [uniqueIndex("posts_author_id_slug_key").on(t.authorId, t.slug)],
);

export const socialMedias = sqliteTable(
  "social_medias",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    name: text("name").notNull(),
    username: text("username").notNull(),
    url: text("url").notNull(),
  },
  (t) => [
    uniqueIndex("social_medias_user_id_name_username_key").on(
      t.userId,
      t.name,
      t.username,
    ),
  ],
);

export const accounts = sqliteTable(
  "accounts",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [
    uniqueIndex("accounts_provider_provider_account_id_key").on(
      t.provider,
      t.providerAccountId,
    ),
  ],
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => createId()),
    sessionToken: text("sessionToken").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    expires: timestamp("expires").notNull(),
  },
  (t) => [uniqueIndex("sessions_sessionToken_key").on(t.sessionToken)],
);

export const verificationTokens = sqliteTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires").notNull(),
  },
  (t) => [
    uniqueIndex("verification_tokens_token_key").on(t.token),
    uniqueIndex("verification_tokens_identifier_token_key").on(
      t.identifier,
      t.token,
    ),
  ],
);

export const postsToPostTags = sqliteTable(
  "_PostToPostTag",
  {
    postId: text("post_id")
      .notNull()
      .references(() => posts.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    tagId: text("post_tag_id")
      .notNull()
      .references(() => postTags.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
  },
  (t) => [
    uniqueIndex("_PostToPostTag_AB_unique").on(t.postId, t.tagId),
    index("_PostToPostTag_B_index").on(t.tagId),
  ],
);

export const positionsToUsers = sqliteTable(
  "_PositionToUser",
  {
    positionId: text("position_id")
      .notNull()
      .references(() => positions.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
  },
  (t) => [
    uniqueIndex("_PositionToUser_AB_unique").on(t.positionId, t.userId),
    index("_PositionToUser_B_index").on(t.userId),
  ],
);

export const departmentsToUsers = sqliteTable(
  "_DepartmentToUser",
  {
    departmentId: text("department_id")
      .notNull()
      .references(() => departments.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
  },
  (t) => [
    uniqueIndex("_DepartmentToUser_AB_unique").on(t.departmentId, t.userId),
    index("_DepartmentToUser_B_index").on(t.userId),
  ],
);

export const periodsToUsers = sqliteTable(
  "_PeriodToUser",
  {
    periodId: text("period_id")
      .notNull()
      .references(() => periods.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
  },
  (t) => [
    uniqueIndex("_PeriodToUser_AB_unique").on(t.periodId, t.userId),
    index("_PeriodToUser_B_index").on(t.userId),
  ],
);

// Relations

export const usersRelations = relations(users, ({ many }) => ({
  posts: many(posts),
  socialMedias: many(socialMedias),
  accounts: many(accounts),
  sessions: many(sessions),
  departmentsToUsers: many(departmentsToUsers),
  periodsToUsers: many(periodsToUsers),
  positionsToUsers: many(positionsToUsers),
}));

export const periodsRelations = relations(periods, ({ many }) => ({
  departments: many(departments),
  periodsToUsers: many(periodsToUsers),
}));

export const departmentsRelations = relations(departments, ({ many, one }) => ({
  period: one(periods, {
    fields: [departments.periodYear],
    references: [periods.year],
  }),
  programs: many(programs),
  positions: many(positions),
  departmentsToUsers: many(departmentsToUsers),
}));

export const programsRelations = relations(programs, ({ one }) => ({
  department: one(departments, {
    fields: [programs.departmentId],
    references: [departments.id],
  }),
}));

export const positionsRelations = relations(positions, ({ many, one }) => ({
  department: one(departments, {
    fields: [positions.departmentId],
    references: [departments.id],
  }),
  positionsToUsers: many(positionsToUsers),
}));

export const postTagsRelations = relations(postTags, ({ many, one }) => ({
  parent: one(postTags, {
    fields: [postTags.parentId],
    references: [postTags.id],
    relationName: "ParentChildren",
  }),
  children: many(postTags, {
    relationName: "ParentChildren",
  }),
  postsToPostTags: many(postsToPostTags),
}));

export const postsRelations = relations(posts, ({ many, one }) => ({
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  }),
  postsToPostTags: many(postsToPostTags),
}));

export const socialMediasRelations = relations(socialMedias, ({ one }) => ({
  user: one(users, {
    fields: [socialMedias.userId],
    references: [users.id],
  }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const postsToPostTagsRelations = relations(
  postsToPostTags,
  ({ one }) => ({
    post: one(posts, {
      fields: [postsToPostTags.postId],
      references: [posts.id],
    }),
    tag: one(postTags, {
      fields: [postsToPostTags.tagId],
      references: [postTags.id],
    }),
  }),
);

export const positionsToUsersRelations = relations(
  positionsToUsers,
  ({ one }) => ({
    position: one(positions, {
      fields: [positionsToUsers.positionId],
      references: [positions.id],
    }),
    user: one(users, {
      fields: [positionsToUsers.userId],
      references: [users.id],
    }),
  }),
);

export const departmentsToUsersRelations = relations(
  departmentsToUsers,
  ({ one }) => ({
    department: one(departments, {
      fields: [departmentsToUsers.departmentId],
      references: [departments.id],
    }),
    user: one(users, {
      fields: [departmentsToUsers.userId],
      references: [users.id],
    }),
  }),
);

export const periodsToUsersRelations = relations(periodsToUsers, ({ one }) => ({
  period: one(periods, {
    fields: [periodsToUsers.periodId],
    references: [periods.id],
  }),
  user: one(users, {
    fields: [periodsToUsers.userId],
    references: [users.id],
  }),
}));
