import { Field, ObjectType } from '@nestjs/graphql';
import { ClientAuthUser } from './client-auth-user.model.js';

@ObjectType()
export class ClientLoginResult {
  @Field(() => ClientAuthUser)
  user!: ClientAuthUser;

  @Field(() => Date)
  expiresAt!: Date;
}
