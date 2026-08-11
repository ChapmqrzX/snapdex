export type OnboardingStackParamList = {
  Hook: undefined;
  Mechanic: undefined;
  Rarity: undefined;
  Paywall: undefined;
};

export type MainTabParamList = {
  Map: undefined;
  Collection: undefined;
  Camera: undefined;
  Upgrade: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Main:
    | {
        screen?: keyof MainTabParamList;
        params?: undefined;
      }
    | undefined;
  Profile: undefined;
  PublicProfile: {accountKey: string};
  Trade: {tradeId: string};
};
