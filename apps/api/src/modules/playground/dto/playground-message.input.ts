import { Field, ID, InputType, registerEnumType } from '@nestjs/graphql';

export enum PlaygroundMessageSource {
  BOT_MANAGER = 'BOT_MANAGER',
}

registerEnumType(PlaygroundMessageSource, {
  name: 'PlaygroundMessageSource',
});

@InputType()
export class PlaygroundMessageInput {
  @Field(() => ID)
  productId!: string;

  @Field(() => ID, { nullable: true })
  conversationId?: string | null;

  @Field(() => PlaygroundMessageSource)
  source!: PlaygroundMessageSource;

  @Field(() => ID, { nullable: true })
  messageId?: string | null;

  @Field(() => ID, { nullable: true })
  followUpId?: string | null;
}
