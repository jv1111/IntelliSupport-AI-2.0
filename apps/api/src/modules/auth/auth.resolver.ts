import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthUser } from './models/auth-user.model.js';
import { AuthService } from './auth.service.js';
import { RegisterInput } from './dto/register.input.js';

@Resolver(() => AuthUser)
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => AuthUser)
  register(@Args('input') input: RegisterInput): Promise<AuthUser> {
    return this.authService.register(input);
  }
}
