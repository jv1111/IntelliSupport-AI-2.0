import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class UpdateStoreInput {
  @Field(() => String)
  name!: string;

  @Field(() => String)
  description!: string;
}
