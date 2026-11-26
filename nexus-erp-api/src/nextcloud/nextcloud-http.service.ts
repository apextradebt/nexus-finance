import { HttpService } from '@nestjs/axios';
import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AxiosError, AxiosRequestConfig, AxiosResponse, Method } from 'axios';
import { firstValueFrom } from 'rxjs';
import { Readable } from 'stream';
import { DeckBoard, ProjectContextInfo, WebDavEntry } from './nextcloud.types';
import {
  encodeWebDavPath,
  normalizeFolderPath,
  parseWebDavPropfind,
  slugifyProjectName,
} from './nextcloud.utils';

@Injectable()
export class NextcloudHttpService {
  private readonly logger = new Logger(NextcloudHttpService.name);
  private readonly baseUrl: string;
  private readonly user: string;
  private readonly appPassword: string;
  private readonly rootFolder: string;
  private readonly companiesFolder: string;
  private readonly authHeader: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = (
      this.configService.get<string>('NEXTCLOUD_URL') ?? 'http://localhost:8080'
    ).replace(/\/+$/, '');
    this.user = this.configService.get<string>('NEXTCLOUD_USER') ?? 'nextcloud';
    this.appPassword =
      this.configService.get<string>('NEXTCLOUD_APP_PASSWORD') ?? '';
    this.rootFolder = normalizeFolderPath(
      this.configService.get<string>('NEXTCLOUD_ROOT_FOLDER') ??
      '/NEXUS-ERP/Projects',
    );
    const explicitCompaniesFolder = this.configService.get<string>(
      'NEXTCLOUD_COMPANIES_FOLDER',
    );
    if (explicitCompaniesFolder) {
      this.companiesFolder = normalizeFolderPath(explicitCompaniesFolder);
    } else if (/\/projects$/i.test(this.rootFolder)) {
      this.companiesFolder = this.rootFolder.replace(
        /\/projects$/i,
        '/Companies',
      );
    } else {
      this.companiesFolder = `${this.rootFolder}/Companies`;
    }

    const token = Buffer.from(`${this.user}:${this.appPassword}`).toString(
      'base64',
    );
    this.authHeader = `Basic ${token}`;
  }

  getRootFolder(): string {
    return this.rootFolder;
  }

  getCompaniesFolder(): string {
    return this.companiesFolder;
  }

  getUser(): string {
    return this.user;
  }

  getUsername(): string {
    return this.user;
  }

  private buildHeaders(
    extraHeaders?: Record<string, string>,
  ): Record<string, string> {
    return {
      Authorization: this.authHeader,
      'OCS-APIRequest': 'true',
      ...extraHeaders,
    };
  }

  private buildDeckUrl(path: string): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.baseUrl}/index.php/apps/deck/api/v1.0${normalizedPath}`;
  }

  private buildDavUrl(davPath: string): string {
    const encoded = encodeWebDavPath(davPath);
    const encodedUser = encodeURIComponent(this.user);
    return encoded
      ? `${this.baseUrl}/remote.php/dav/files/${encodedUser}/${encoded}`
      : `${this.baseUrl}/remote.php/dav/files/${encodedUser}`;
  }

  async deckGet<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
    try {
      const response = await firstValueFrom(
        this.httpService.get<T>(this.buildDeckUrl(path), {
          ...config,
          headers: this.buildHeaders(
            config?.headers as Record<string, string> | undefined,
          ),
        }),
      );
      return response.data;
    } catch (error) {
      throw this.mapAxiosError(error, `Deck GET ${path}`);
    }
  }

  async deckPost<T>(
    path: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    try {
      const response = await firstValueFrom(
        this.httpService.post<T>(this.buildDeckUrl(path), data, {
          ...config,
          headers: this.buildHeaders({
            'Content-Type': 'application/json',
            ...(config?.headers as Record<string, string> | undefined),
          }),
        }),
      );
      return response.data;
    } catch (error) {
      throw this.mapAxiosError(error, `Deck POST ${path}`);
    }
  }

  async deckPut<T>(
    path: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    try {
      const response = await firstValueFrom(
        this.httpService.put<T>(this.buildDeckUrl(path), data, {
          ...config,
          headers: this.buildHeaders({
            'Content-Type': 'application/json',
            ...(config?.headers as Record<string, string> | undefined),
          }),
        }),
      );
      return response.data;
    } catch (error) {
      throw this.mapAxiosError(error, `Deck PUT ${path}`);
    }
  }

  async deckDelete<T = void>(
    path: string,
    config?: AxiosRequestConfig,
  ): Promise<T> {
    try {
      const response = await firstValueFrom(
        this.httpService.delete<T>(this.buildDeckUrl(path), {
          ...config,
          headers: this.buildHeaders(
            config?.headers as Record<string, string> | undefined,
          ),
        }),
      );
      return response.data;
    } catch (error) {
      throw this.mapAxiosError(error, `Deck DELETE ${path}`);
    }
  }

  async davRequest<T = unknown>(
    method: Method | 'PROPFIND' | 'MKCOL',
    davPath: string,
    config?: AxiosRequestConfig,
  ): Promise<AxiosResponse<T>> {
    const url = this.buildDavUrl(davPath);
    try {
      return await firstValueFrom(
        this.httpService.request<T>({
          method: method as Method,
          url,
          ...config,
          headers: this.buildHeaders(
            config?.headers as Record<string, string> | undefined,
          ),
        }),
      );
    } catch (error) {
      throw this.mapAxiosError(error, `WebDAV ${method} ${davPath}`);
    }
  }

  async ensureFolderExists(folderPath: string): Promise<string> {
    const normalized = normalizeFolderPath(folderPath);
    const segments = normalized.split('/').filter(Boolean);
    let currentPath = '';

    for (const segment of segments) {
      currentPath += `/${segment}`;
      try {
        await firstValueFrom(
          this.httpService.request({
            method: 'MKCOL' as Method,
            url: this.buildDavUrl(currentPath),
            headers: this.buildHeaders(),
          }),
        );
      } catch (error) {
        const axiosErr = error as AxiosError;
        const status = axiosErr?.response?.status;
        // 405 Method Not Allowed = folder already exists in WebDAV
        if (status === 405) {
          continue;
        }
        throw this.mapAxiosError(error, `WebDAV MKCOL ${currentPath}`);
      }
    }

    return normalized;
  }

  async propfind(folderPath: string, depth = '1'): Promise<WebDavEntry[]> {
    const normalized = normalizeFolderPath(folderPath);
    const propfindBody = `<?xml version="1.0" encoding="utf-8" ?>
<d:propfind xmlns:d="DAV:">
  <d:prop>
    <d:displayname/>
    <d:getcontentlength/>
    <d:getcontenttype/>
    <d:getlastmodified/>
    <d:resourcetype/>
  </d:prop>
</d:propfind>`;

    const response = await this.davRequest<string>('PROPFIND', normalized, {
      data: propfindBody,
      responseType: 'text',
      headers: {
        Depth: depth,
        'Content-Type': 'application/xml; charset=utf-8',
      },
    });

    return parseWebDavPropfind(response.data, this.user, normalized);
  }

  async putFile(
    filePath: string,
    body: Buffer | string,
    contentType = 'application/octet-stream',
  ): Promise<void> {
    const normalized = normalizeFolderPath(filePath);
    await this.davRequest('PUT', normalized, {
      data: body,
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      headers: {
        'Content-Type': contentType,
      },
    });
  }

  async getFileStream(filePath: string): Promise<{
    stream: Readable;
    contentType: string;
    contentLength?: string;
  }> {
    const normalized = normalizeFolderPath(filePath);
    const response = await this.davRequest<Readable>('GET', normalized, {
      responseType: 'stream',
    });

    return {
      stream: response.data,
      contentType:
        (response.headers['content-type'] as string) ??
        'application/octet-stream',
      contentLength: response.headers['content-length'] as string | undefined,
    };
  }

  async getFileText(filePath: string): Promise<string | null> {
    const normalized = normalizeFolderPath(filePath);
    try {
      const response = await firstValueFrom(
        this.httpService.request<string>({
          method: 'GET',
          url: this.buildDavUrl(normalized),
          responseType: 'text',
          headers: this.buildHeaders(),
        }),
      );
      return typeof response.data === 'string'
        ? response.data
        : JSON.stringify(response.data);
    } catch (error) {
      const axiosErr = error as AxiosError;
      if (axiosErr?.response?.status === 404) {
        return null;
      }
      throw this.mapAxiosError(error, `WebDAV GET ${normalized}`);
    }
  }

  async deleteResource(resourcePath: string): Promise<void> {
    const normalized = normalizeFolderPath(resourcePath);
    await this.davRequest('DELETE', normalized);
  }

  async getProjectContext(projectId: number): Promise<ProjectContextInfo> {
    const board = await this.deckGet<DeckBoard>(`/boards/${projectId}`);
    const slug = slugifyProjectName(board.title);
    const folderPath = `${this.rootFolder}/${slug}`;
    return { board, slug, folderPath };
  }

  /**
   * Ajoute un utilisateur Nextcloud à l'ACL d'un tableau Deck (type 0 = User).
   * Ignore silencieusement si l'utilisateur est déjà membre ou propriétaire.
   */
  async ensureBoardAclMember(boardId: number, userId: string): Promise<void> {
    const uid = userId.trim();
    if (!uid) return;

    try {
      await this.deckPost(`/boards/${boardId}/acl`, {
        type: 0,
        participant: uid,
        permissionEdit: true,
        permissionShare: false,
        permissionManage: false,
      });
    } catch (error) {
      const status =
        error instanceof HttpException ? error.getStatus() : undefined;
      if (status === 400 || status === 403 || status === 409) {
        this.logger.debug(
          `ACL déjà présente ou ignorée pour "${uid}" sur le board ${boardId} (${status})`,
        );
        return;
      }
      this.logger.warn(
        `Impossible d'ajouter "${uid}" à l'ACL du board ${boardId}: ${(error as Error).message}`,
      );
    }
  }

  private mapAxiosError(error: unknown, context: string): HttpException {
    if (error instanceof HttpException) {
      return error;
    }

    const axiosError = error as AxiosError<unknown>;
    const status = axiosError?.response?.status;
    const responseData = axiosError?.response?.data;
    const messageProp =
      typeof responseData === 'object' &&
        responseData !== null &&
        'message' in responseData &&
        typeof (responseData as { message?: unknown }).message === 'string'
        ? (responseData as { message: string }).message.trim()
        : '';
    const detail = messageProp
      ? messageProp
      : typeof responseData === 'string' && responseData.trim()
        ? responseData.trim()
        : responseData !== undefined &&
          responseData !== null &&
          responseData !== '' &&
          !(
            typeof responseData === 'object' &&
            Object.keys(responseData).length === 0
          )
          ? JSON.stringify(responseData)
          : (axiosError?.message ?? 'Erreur inconnue');

    this.logger.error(
      `[${context}] Erreur Nextcloud (${status ?? axiosError?.code ?? 'NETWORK'}): ${detail}`,
    );

    if (!status) {
      return new BadGatewayException(
        `Impossible de joindre Nextcloud (${this.baseUrl}) lors de ${context}: ${detail}`,
      );
    }

    switch (status) {
      case 400:
      case 422:
        return new BadRequestException(`Nextcloud a rejeté la requête (${context}): ${detail}`);
      case 401:
        return new UnauthorizedException(
          `Authentification Nextcloud échouée (${context}). Vérifiez NEXTCLOUD_USER et NEXTCLOUD_APP_PASSWORD.`,
        );
      case 403:
        return new ForbiddenException(`Accès refusé par Nextcloud (${context}): ${detail}`);
      case 404:
        return new NotFoundException(`Ressource introuvable sur Nextcloud (${context})`);
      case 409:
        return new ConflictException(`Conflit sur Nextcloud (${context}): ${detail}`);
      default:
        return new HttpException(
          `Erreur Nextcloud (${status}) lors de ${context}: ${detail}`,
          status >= 400 && status < 600 ? status : HttpStatus.BAD_GATEWAY,
        );
    }
  }
}
