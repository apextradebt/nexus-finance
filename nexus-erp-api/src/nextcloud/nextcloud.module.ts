import { HttpModule } from '@nestjs/axios';
import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NextcloudHttpService } from './nextcloud-http.service';

@Global()
@Module({
  imports: [
    ConfigModule,
    HttpModule.register({
      timeout: 30000,
      maxRedirects: 5,
    }),
  ],
  providers: [NextcloudHttpService],
  exports: [NextcloudHttpService],
})
export class NextcloudModule {}
