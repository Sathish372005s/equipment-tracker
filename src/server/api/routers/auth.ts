import {
  appendAuthCookiesToHeaders,
  clearAuthCookiesOnHeaders,
} from "@/lib/auth/cookies";
import {
  loginUser,
  logoutUser,
  refreshUserTokens,
  registerUser,
  resendUserOtp,
  verifyUserOtp,
} from "@/lib/auth/service";
import {
  loginSchema,
  registerSchema,
  resendOtpSchema,
  verifyOtpSchema,
} from "@/lib/auth/validation";
import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "@/server/api/trpc";

export const authRouter = createTRPCRouter({
  register: publicProcedure
    .input(registerSchema)
    .mutation(async ({ input }) => {
      return registerUser(input);
    }),

  verifyOTP: publicProcedure
    .input(verifyOtpSchema)
    .mutation(async ({ input }) => {
      return verifyUserOtp(input);
    }),

  resendOTP: publicProcedure
    .input(resendOtpSchema)
    .mutation(async ({ input }) => {
      return resendUserOtp(input);
    }),

  login: publicProcedure
    .input(loginSchema)
    .mutation(async ({ ctx, input }) => {
      const { user, tokens } = await loginUser(input);
      appendAuthCookiesToHeaders(
        ctx.resHeaders,
        tokens.accessToken,
        tokens.refreshToken,
      );
      return {
        user,
        accessTokenExpiresAt: tokens.accessTokenExpiresAt,
      };
    }),

  refreshToken: publicProcedure.mutation(async ({ ctx }) => {
    try {
      const { user, tokens } = await refreshUserTokens(
        ctx.cookies.refreshToken,
      );
      appendAuthCookiesToHeaders(
        ctx.resHeaders,
        tokens.accessToken,
        tokens.refreshToken,
      );
      return {
        user,
        accessTokenExpiresAt: tokens.accessTokenExpiresAt,
      };
    } catch (error) {
      clearAuthCookiesOnHeaders(ctx.resHeaders);
      throw error;
    }
  }),

  logout: protectedProcedure.mutation(async ({ ctx }) => {
    const result = await logoutUser(ctx.cookies.refreshToken);
    clearAuthCookiesOnHeaders(ctx.resHeaders);
    return result;
  }),

  me: protectedProcedure.query(({ ctx }) => {
    return ctx.user;
  }),
});

