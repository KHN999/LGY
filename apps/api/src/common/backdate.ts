import { BadRequestException } from "@nestjs/common";
import type { PrismaService } from "../prisma/prisma.service";
import { toYangonYmd, ymdToYangonStart } from "./yangon-time";

/**
 * Backdating guard. A backdated write (one that carries an explicit date) must
 * not land on a day that has ALREADY been closed — that day's drawer was
 * reconciled and its numbers are frozen, so injecting a transaction would make
 * the close wrong. We check the EXACT day, not "before the latest close": a day
 * that was never closed (even one earlier than a later close) is fair game,
 * since its own close hasn't happened yet and will include the entry.
 *
 * Live writes (no explicit date → "now") skip this. Uses the shop-scoped
 * client, so each shop's own close history governs its writes.
 */
export async function assertDateNotClosed(
  prisma: PrismaService,
  date: Date | null | undefined,
  /** An admin confirmed recording on the closed day anyway (the saved close keeps its figures). */
  allowClosed = false,
): Promise<void> {
  if (!date || allowClosed) return;
  const writeDay = toYangonYmd(date);
  const closed = await prisma.dailyClose.findUnique({
    where: { closeDate: ymdToYangonStart(writeDay) },
    select: { id: true },
  });
  if (closed) {
    // `code` lets a screen offer an admin "record it anyway" instead of a dead end.
    throw new BadRequestException({
      statusCode: 400,
      error: "Bad Request",
      code: "DAY_CLOSED",
      day: writeDay,
      message: `${writeDay} is already closed. Reopen (delete) that day's close to record on it.`,
    });
  }
}
