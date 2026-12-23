export interface AuthUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

export interface AccessTokenPayload extends AuthUser {
  sub: string;
  tokenType: "access";
  iat: number;
  exp: number;
  iss: string;
  aud: string;
}

export interface IssuedTokenPair {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
  refreshTokenExpiresAt: Date;
  familyId: string;
}

export interface AuthCookies {
  accessToken: string | undefined;
  refreshToken: string | undefined;
}

export interface AuthActionResult {
  success: boolean;
  message: string;
}
