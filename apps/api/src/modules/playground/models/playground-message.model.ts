import { Field, ID, ObjectType } from '@nestjs/graphql';
import { PlaygroundMessageSource } from '../dto/playground-message.input.js';
import { PlaygroundFollowUpOptionModel } from './playground-follow-up-option.model.js';

@ObjectType()
export class PlaygroundMessageModel {
  @Field(() => String)
  question!: string;

  @Field(() => String)
  answer!: string;

  @Field(() => ID)
  conversationId!: string;

  @Field(() => PlaygroundMessageSource)
  source!: PlaygroundMessageSource;

  @Field(() => [PlaygroundFollowUpOptionModel])
  nextFollowUps!: PlaygroundFollowUpOptionModel[];
}
