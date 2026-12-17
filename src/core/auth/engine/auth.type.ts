export enum AuthStateMap {
    NoAccount = "no_account",
    HasAccountNotAuthenticated = "has_account_not_authenticated",
    Authenticated = "authenticated",
    Authenticating = "authenticating",
    Unknown = "unknown",
}

export type Account = {
    username: string;
    password: string;
};

export type AuthState =
    | {
          status: AuthStateMap.NoAccount;
      }
    | {
          reason?: string;
          status: AuthStateMap.Authenticated | AuthStateMap.HasAccountNotAuthenticated | AuthStateMap.Authenticating;
          account: Account;
      }
    | {
          status: AuthStateMap.Unknown;
      };
