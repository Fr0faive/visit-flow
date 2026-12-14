import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  type CreateUserInput,
  type ListUsersQuery,
  type SalesOption,
  type UpdateUserInput,
  type UserDto,
  type UserListItem,
} from "@visit-flow/shared";
import { CurrentUser } from "../auth/current-user.decorator";
import { Roles } from "../auth/roles.decorator";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { UsersService } from "./users.service";

const uuidPipe = new ParseUUIDPipe({
  exceptionFactory: () => new BadRequestException("ID pengguna tidak valid"),
});

@Controller("users")
@Roles("ADMIN")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("sales")
  listSales(@Query("search") search?: string): Promise<SalesOption[]> {
    return this.usersService.listSales(search);
  }

  @Get()
  listAll(
    @Query(new ZodValidationPipe(listUsersQuerySchema)) query: ListUsersQuery,
  ): Promise<UserListItem[]> {
    return this.usersService.listAll(query);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(createUserSchema)) body: CreateUserInput,
  ): Promise<UserListItem> {
    return this.usersService.create(body);
  }

  @Patch(":id")
  update(
    @Param("id", uuidPipe) id: string,
    @Body(new ZodValidationPipe(updateUserSchema)) body: UpdateUserInput,
    @CurrentUser() currentUser: UserDto,
  ): Promise<UserListItem> {
    return this.usersService.update(id, body, currentUser);
  }

  @Delete(":id")
  remove(
    @Param("id", uuidPipe) id: string,
    @CurrentUser() currentUser: UserDto,
  ): Promise<{ message: string }> {
    return this.usersService.remove(id, currentUser);
  }
}
