import * as permissionsService from "../services/permissions.service.js";
import { asyncHandler } from "../lib/http.js";

export const list = asyncHandler(async (req, res) => {
  const permissions = await permissionsService.listPermissions(req.valid.query.userId);
  res.json({
    permissions: permissions.map((permission) => ({
      id: permission.id,
      userId: permission.userId,
      appId: permission.appId,
      grantedBy: permission.grantedBy,
      grantedAt: permission.grantedAt,
      app: permission.app,
    })),
  });
});

export const replace = asyncHandler(async (req, res) => {
  const permissions = await permissionsService.replacePermissions(
    req.user,
    req.valid.body.userId,
    req.valid.body.appIds,
  );
  res.json({
    permissions: permissions.map((permission) => ({
      id: permission.id,
      userId: permission.userId,
      appId: permission.appId,
      grantedAt: permission.grantedAt,
    })),
  });
});
