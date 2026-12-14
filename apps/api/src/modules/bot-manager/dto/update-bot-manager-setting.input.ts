import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class UpdateBotManagerSettingInput {
  @Field(() => String)
  key!: string;

  @Field(() => Boolean)
  enabled!: boolean;
}
