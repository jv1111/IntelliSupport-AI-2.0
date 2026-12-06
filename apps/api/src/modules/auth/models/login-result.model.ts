import { Field, ObjectType } from '@nestjs/graphql';
import { AuthUser } from './auth-user.model.js';

@ObjectType()
export class LoginResult {
  @Field(() => AuthUser)
  user!: AuthUser;

  @Field(() => Date)
  expiresAt!: Date;
}
