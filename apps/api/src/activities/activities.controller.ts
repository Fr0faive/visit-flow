import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import {
  createActivitySchema,
  listActivitiesQuerySchema,
  updateActivitySchema,
  type ActivityDto,
  type ActivityStatsResponse,
  type CreateActivityInput,
  type ListActivitiesQuery,
  type ListActivitiesResponse,
  type UpdateActivityInput,
  type UserDto,
} from "@visit-flow/shared";
import { CurrentUser } from "../auth/current-user.decorator";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { ActivitiesService } from "./activities.service";

@Controller("activities")
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  @Get()
  list(
    @Query(new ZodValidationPipe(listActivitiesQuerySchema))
    query: ListActivitiesQuery,
    @CurrentUser() user: UserDto,
  ): Promise<ListActivitiesResponse> {
    return this.activitiesService.list(query, user);
  }

  @Get("stats")
  stats(
    @Query(new ZodValidationPipe(listActivitiesQuerySchema))
    query: ListActivitiesQuery,
    @CurrentUser() user: UserDto,
  ): Promise<ActivityStatsResponse> {
    return this.activitiesService.getStats(query, user);
  }

  @Post()
  create(
    @Body(new ZodValidationPipe(createActivitySchema)) body: CreateActivityInput,
    @CurrentUser() user: UserDto,
  ): Promise<ActivityDto> {
    return this.activitiesService.create(body, user);
  }

  @Patch(":id")
  updateStatus(
    @Param(
      "id",
      new ParseUUIDPipe({
        exceptionFactory: () =>
          new BadRequestException("ID aktivitas tidak valid"),
      }),
    )
    id: string,
    @Body(new ZodValidationPipe(updateActivitySchema)) body: UpdateActivityInput,
    @CurrentUser() user: UserDto,
  ): Promise<ActivityDto> {
    return this.activitiesService.updateStatus(id, body, user);
  }
}
