import { Controller, Get, NotFoundException, Param, ParseUUIDPipe, Patch, Query, Req } from '@nestjs/common';
import { Database } from './database';
import { AuthRequest, Require } from './security';
import { PageQuery } from './business-common';
@Controller('notifications')
export class NotificationsController {
  constructor(private db: Database) {}
  @Require('notifications.list') @Get()
  list(@Req() req: AuthRequest, @Query() page: PageQuery) {
    return this.db.notification.findMany({ where: { userId: req.actor!.id }, skip: (page.page - 1) * page.limit, take: page.limit, orderBy: [{ createdAt: 'desc' },{id:'desc'}], select: { id: true, type: true, title: true, body: true, applicationId: true, readAt: true, createdAt: true } });
  }
  @Require('notifications.mark_read') @Patch(':id/read')
  async read(@Req() req: AuthRequest, @Param('id', ParseUUIDPipe) id: string) {
    const result = await this.db.notification.updateMany({ where: { id, userId: req.actor!.id,readAt:null }, data: { readAt: new Date() } });
    if (!result.count && !await this.db.notification.count({where:{id,userId:req.actor!.id}})) throw new NotFoundException(); return { success: true };
  }
}
