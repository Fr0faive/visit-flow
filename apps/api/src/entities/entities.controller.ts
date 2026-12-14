import { Controller, Get, Query } from "@nestjs/common";
import {
  listEntitiesQuerySchema,
  type EntityOption,
  type ListEntitiesQuery,
} from "@visit-flow/shared";
import { ZodValidationPipe } from "../common/zod-validation.pipe";
import { EntitiesService } from "./entities.service";

@Controller("entities")
export class EntitiesController {
  constructor(private readonly entitiesService: EntitiesService) {}

  @Get()
  list(
    @Query(new ZodValidationPipe(listEntitiesQuerySchema))
    query: ListEntitiesQuery,
  ): Promise<EntityOption[]> {
    return this.entitiesService.list(query);
  }
}
