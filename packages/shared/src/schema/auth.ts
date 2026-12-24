import z from "zod";

export const loginSchema = z.object({
  username: z.string({ error: "请输入用户名" })
    .trim()
    .min(1, "请输入用户名")
    .max(50, "用户名不能超过50个字符"),

  password: z.string({ error: "请输入密码" })
    .min(1, "请输入密码"),

  clientType: z.enum(["pos", "admin"], {
    error: "请选择客户端类型"
  })
});

export type LoginType = z.infer<typeof loginSchema>;