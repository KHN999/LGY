import { Body, Controller, Post, Put, UseGuards } from "@nestjs/common";
import { ArrayUnique, IsArray, IsIn, IsOptional, IsString, Matches, MaxLength } from "class-validator";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import type { AuthenticatedUser } from "../auth/jwt-payload";
import { PrismaService } from "../prisma/prisma.service";
import { PUSH_TOPICS, PushService } from "./push.service";

const TOKEN = /^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]+\]$/;

class RegisterDeviceDto {
  @IsString()
  @MaxLength(200)
  @Matches(TOKEN)
  token!: string;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(PUSH_TOPICS, { each: true })
  topics?: string[];
}

class RemoveDeviceDto {
  @IsString()
  @MaxLength(200)
  token!: string;
}

@Controller("push")
@UseGuards(JwtAuthGuard, RolesGuard)
export class PushController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushService,
  ) {}

  /** Register this phone (or change which kinds it gets). Admins only — staff
   *  phones don't receive notifications. Returns the phone's current kinds. */
  @Put("devices")
  @Roles("admin")
  async register(@Body() dto: RegisterDeviceDto, @CurrentUser() user: AuthenticatedUser) {
    const d = await this.prisma.main.pushDevice.upsert({
      where: { token: dto.token },
      create: { token: dto.token, userId: user.sub, ...(dto.topics ? { topics: dto.topics } : {}) },
      update: { userId: user.sub, ...(dto.topics ? { topics: dto.topics } : {}) },
    });
    return { topics: d.topics };
  }

  /** Stop notifications to this phone (logout). Anyone may remove their own. */
  @Post("devices/remove")
  async remove(@Body() dto: RemoveDeviceDto, @CurrentUser() user: AuthenticatedUser) {
    const r = await this.prisma.main.pushDevice.deleteMany({ where: { token: dto.token, userId: user.sub } });
    return { removed: r.count };
  }

  @Post("test")
  @Roles("admin")
  test(@CurrentUser() user: AuthenticatedUser) {
    return this.push.test(user.sub);
  }
}
