export interface ClientAuthInput {
  username: string;
  password: string;
}

export interface CompleteGoogleClientOnboardingInput {
  username: string;
}

export type ClientAuthActionResult =
  | {
      success: true;
    }
  | {
      success: false;
      message: string;
    };

export type ClientGoogleAuthActionResult =
  | {
      success: true;
      requiresOnboarding: boolean;
    }
  | {
      success: false;
      message: string;
    };
