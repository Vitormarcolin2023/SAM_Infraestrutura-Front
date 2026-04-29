export interface TokenInterface {
  sub: string;
  email: string;
  name: string;
  exp: number;
  resource_access?: {
    [clientId: string]: {
      roles: string[];
    };
  };
}