import { z } from "zod";

const username = z
  .string()
  .trim()
  .min(3)
  .max(32)
  .regex(/^[a-zA-Z0-9._-]+$/, "Usa letras, números, punto, guion o guion bajo");

const password = z.string().min(8).max(72);
const slug = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "El slug solo admite minúsculas, números y guiones");

const query = z.object({}).passthrough();

export const loginSchema = z.object({
  body: z.object({
    username: z.string().trim().min(1),
    password: z.string().min(1),
  }),
  query,
  params: z.object({}),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1),
    newPassword: password,
  }),
  query,
  params: z.object({}),
});

export const createUserSchema = z.object({
  body: z.object({
    username,
    displayName: z.string().trim().min(2).max(80),
    password,
    role: z.enum(["admin", "user"]).default("user"),
  }),
  query,
  params: z.object({}),
});

export const updateUserSchema = z.object({
  body: z
    .object({
      username: username.optional(),
      displayName: z.string().trim().min(2).max(80).optional(),
      role: z.enum(["admin", "user"]).optional(),
      isActive: z.boolean().optional(),
    })
    .refine((body) => Object.keys(body).length > 0, "No hay cambios"),
  query,
  params: z.object({ id: z.string().min(1) }),
});

export const userIdSchema = z.object({
  body: z.object({}).optional().default({}),
  query,
  params: z.object({ id: z.string().min(1) }),
});

export const resetPasswordSchema = z.object({
  body: z.object({ password }),
  query,
  params: z.object({ id: z.string().min(1) }),
});

const appFields = {
  name: z.string().trim().min(2).max(80),
  slug,
  description: z.string().trim().max(400).optional().default(""),
  icon: z.string().trim().max(4).optional().default(""),
  launchType: z.enum(["internal", "external"]),
  externalUrl: z.union([z.string().trim().url(), z.literal("")]).optional(),
  isActive: z.boolean().optional().default(true),
};

function requireExternalUrl(value, ctx) {
  if (value.launchType === "external" && !value.externalUrl) {
    ctx.addIssue({
      code: "custom",
      message: "Indica la URL del programa",
      path: ["externalUrl"],
    });
  }
}

export const createAppSchema = z.object({
  body: z.object(appFields).superRefine(requireExternalUrl),
  query,
  params: z.object({}),
});

export const updateAppSchema = z.object({
  body: z
    .object({
      name: appFields.name.optional(),
      slug: slug.optional(),
      description: z.string().trim().max(400).optional(),
      icon: z.string().trim().max(4).optional(),
      launchType: z.enum(["internal", "external"]).optional(),
      externalUrl: z.union([z.string().trim().url(), z.literal("")]).optional(),
      isActive: z.boolean().optional(),
    })
    .refine((body) => Object.keys(body).length > 0, "No hay cambios"),
  query,
  params: z.object({ id: z.string().min(1) }),
});

export const replacePermissionsSchema = z.object({
  body: z.object({
    userId: z.string().min(1),
    appIds: z.array(z.string().min(1)),
  }),
  query,
  params: z.object({}),
});

export const listPermissionsSchema = z.object({
  body: z.object({}).optional().default({}),
  query: z.object({ userId: z.string().min(1) }),
  params: z.object({}),
});

export const openSessionSchema = z.object({
  body: z.object({ appId: z.string().min(1) }),
  query,
  params: z.object({}),
});

export const heartbeatSchema = z.object({
  body: z
    .object({
      source: z.enum(["app", "portal", "tracker"]).default("app"),
      state: z.enum(["active", "idle"]).optional(),
    })
    .superRefine((value, ctx) => {
      if (value.source !== "portal" && !value.state) {
        ctx.addIssue({
          code: "custom",
          message: "Indica si la sesión sigue activa o en pausa",
          path: ["state"],
        });
      }
    }),
  query,
  params: z.object({ id: z.string().min(1) }),
});

export const closeSessionSchema = z.object({
  body: z.object({
    reason: z.enum(["user_close", "idle_timeout", "logout", "tab_close"]).default("user_close"),
  }),
  query,
  params: z.object({ id: z.string().min(1) }),
});

export const usageReportSchema = z.object({
  body: z.object({}).optional().default({}),
  query: z.object({
    userId: z.string().min(1).optional(),
    appId: z.string().min(1).optional(),
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  }),
  params: z.object({}),
});
