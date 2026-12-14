import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import {
  createEntitySchema,
  listEntitiesQuerySchema,
  updateEntitySchema,
  type CreateEntityInput,
  type EntityOption,
  type ListEntitiesQuery,
  type ListEntitiesResponse,
  type UpdateEntityInput,
  type UserDto,
} from "@visit-flow/shared";
import { CurrentUser } from "../auth/current-user.decorator";
import { Roles } from "../auth/roles.decorator";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { EntitiesService } from "./entities.service";

@Controller("entities")
export class EntitiesController {
  constructor(private readonly entitiesService: EntitiesService) {}

  @Get()
  list(
    @Query(new ZodValidationPipe(listEntitiesQuerySchema))
    query: ListEntitiesQuery,
    @CurrentUser() user: UserDto,
  ): Promise<EntityOption[]> {
    return this.entitiesService.list(query, user);
  }

  @Get("master")
  listMaster(
    @Query(new ZodValidationPipe(listEntitiesQuerySchema))
    query: ListEntitiesQuery,
  ): Promise<ListEntitiesResponse> {
    return this.entitiesService.listMaster(query);
  }

  @Post()
  @Roles("ADMIN")
  create(
    @Body(new ZodValidationPipe(createEntitySchema)) body: CreateEntityInput,
  ): Promise<EntityOption> {
    return this.entitiesService.create(body);
  }

  @Patch(":id")
  @Roles("ADMIN")
  update(
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateEntitySchema)) body: UpdateEntityInput,
  ): Promise<EntityOption> {
    return this.entitiesService.update(id, body);
  }

  @Patch(":id/unarchive")
  @Roles("ADMIN")
  unarchive(@Param("id") id: string): Promise<EntityOption> {
    return this.entitiesService.unarchive(id);
  }

  @Delete(":id")
  @Roles("ADMIN")
  remove(@Param("id") id: string): Promise<{ message: string }> {
    return this.entitiesService.remove(id);
  }
}
