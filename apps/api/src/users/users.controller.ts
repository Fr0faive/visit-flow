import { Controller, Get } from "@nestjs/common";
import type { SalesOption } from "@visit-flow/shared";
import { Roles } from "../auth/roles.decorator";
import { UsersService } from "./users.service";

@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("sales")
  @Roles("ADMIN")
  listSales(): Promise<SalesOption[]> {
    return this.usersService.listSales();
  }
}
