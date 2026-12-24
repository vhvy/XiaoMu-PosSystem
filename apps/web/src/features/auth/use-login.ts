import { createRpcClient } from "#libs/rpc.ts";
import { useMutation } from "@tanstack/react-query";
import type { LoginType } from "@repo/shared/schema";

export function useLogin() {
  
  return useMutation({
    mutationKey: ["auth", "login"],
    mutationFn: async (data: LoginType) => {
      const rpc = createRpcClient();
      const res = await rpc.auth.login.$post({
        json: data
      });

      if (res.status === 401) {
        const body = await res.json();
        throw new Error(body.message);
      }

      if (res.status !== 200) {
        throw new Error("登录失败");
      }

      return res.json();
    },

    retry: false
  });
}