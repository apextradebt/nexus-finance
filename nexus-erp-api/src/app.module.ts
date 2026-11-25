import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CompaniesModule } from './companies/companies.module';
import { FilesModule } from './files/files.module';
import { NextcloudModule } from './nextcloud/nextcloud.module';
import { NotesModule } from './notes/notes.module';
import { ProjectsModule } from './projects/projects.module';
import { TasksModule } from './tasks/tasks.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    NextcloudModule,
    ProjectsModule,
    TasksModule,
    FilesModule,
    NotesModule,
    CompaniesModule,
  ],
})
export class AppModule {}
