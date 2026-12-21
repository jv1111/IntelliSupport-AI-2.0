export interface ClientAuthInput {
  username: string;
  password: string;
}

export type ClientAuthActionResult =
  | {
      success: true;
    }
  | {
      success: false;
      message: string;
    };
