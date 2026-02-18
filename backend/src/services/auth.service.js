import { prisma } from "../lib/prisma.js";
import { signJwt } from "../lib/jwt.js";

const normalizeTarget = (target) => target.trim().toLowerCase();

export const resolvePrincipal = async ({ role, channel, target }) => {
  const normalizedTarget = normalizeTarget(target);

  if (role === "admin") {
    if (channel === "email") {
      let admin = await prisma.admin.findUnique({
        where: { email: normalizedTarget },
      });
      if (!admin) {
        admin = await prisma.admin.create({
          data: { email: normalizedTarget },
        });
      }
      return { id: admin.id, role: "admin" };
    }

    let admin = await prisma.admin.findUnique({
      where: { phone: normalizedTarget },
    });
    if (!admin) {
      admin = await prisma.admin.create({
        data: {
          email: `${normalizedTarget}@admin.local`,
          phone: normalizedTarget,
        },
      });
    }
    return { id: admin.id, role: "admin" };
  }

  const authKey = `${channel}:${normalizedTarget}`;
  const user = await prisma.user.upsert({
    where: { authKey },
    update: {}, // no changes for existing user
    create: {
      authKey,
      ...(channel === "email"
        ? { email: normalizedTarget }
        : { phone: normalizedTarget }),
    },
  });

  return { id: user.id, role: "user" };
};

export const issueToken = (principal) =>
  signJwt({ sub: principal.id, role: principal.role });
