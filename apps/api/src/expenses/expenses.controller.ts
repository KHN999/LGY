import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import type { AuthenticatedUser } from "../auth/jwt-payload";
import { ExpensesService } from "./expenses.service";
import { CreateExpenseDto, ExpenseMethodDto, VoidExpenseDto } from "./dto/create-expense.dto";
import { ListExpensesQueryDto } from "./dto/list-expenses.query.dto";

@Controller("expenses")
@UseGuards(JwtAuthGuard)
export class ExpensesController {
  constructor(private readonly service: ExpensesService) {}

  @Get()
  list(@Query() q: ListExpensesQueryDto) {
    return this.service.list(q);
  }

  @Get("categories")
  categories() {
    return this.service.listCategories();
  }

  /** Staff record the day's expenses too; only an admin may add a new category
   *  or write onto a day that is already closed. */
  @Post()
  create(@Body() dto: CreateExpenseDto, @CurrentUser() user: AuthenticatedUser) {
    return this.service.create(dto, user.sub, user.roles.includes("admin"));
  }

  @Post(":id/method")
  @UseGuards(RolesGuard)
  @Roles("admin")
  setMethod(@Param("id", ParseIntPipe) id: number, @Body() dto: ExpenseMethodDto) {
    return this.service.setMethod(id, dto);
  }

  @Post(":id/void")
  @UseGuards(RolesGuard)
  @Roles("admin")
  void(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: VoidExpenseDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.service.void(id, dto.reason, user.sub);
  }
}
