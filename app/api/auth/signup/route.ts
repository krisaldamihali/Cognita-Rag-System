import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, signToken, setSessionCookie } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8),
  accountType: z.enum(["INDIVIDUAL", "ORGANIZATION"]),
  organizationName: z.string().trim().optional(),
});

export async function POST(req: Request) {
  try {
    const body = schema.parse(await req.json());
    const exists = await prisma.user.findUnique({ where: { email: body.email } });
    if (exists) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        passwordHash: await hashPassword(body.password),
        accountType: body.accountType,
      },
    });

    if (body.accountType === "ORGANIZATION" && body.organizationName) {
      const slug = body.organizationName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const org = await prisma.organization.create({
        data: { name: body.organizationName, slug: `${slug}-${user.id.slice(0, 6)}`, ownerId: user.id },
      });
      await prisma.membership.create({
        data: { userId: user.id, organizationId: org.id, role: "OWNER" },
      });
    }

    const token = signToken({ userId: user.id, email: user.email, accountType: body.accountType });
    await setSessionCookie(token);
    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? "Bad request" }, { status: 400 });
  }
}
