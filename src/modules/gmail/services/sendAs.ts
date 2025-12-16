import { google } from 'googleapis';
import {
  ManageSendAsParams,
  SendAsAddress,
  GetSendAsResponse,
  GmailError
} from '../types.js';

export class SendAsService {
  constructor(
    private gmailClient?: ReturnType<typeof google.gmail>
  ) {}

  /**
   * Updates the Gmail client instance
   * @param client - New Gmail client instance
   */
  updateClient(client: ReturnType<typeof google.gmail>) {
    this.gmailClient = client;
  }

  private ensureClient(): ReturnType<typeof google.gmail> {
    if (!this.gmailClient) {
      throw new GmailError(
        'Gmail client not initialized',
        'CLIENT_ERROR',
        'Please ensure the service is initialized'
      );
    }
    return this.gmailClient;
  }

  /**
   * Manage send-as addresses with CRUD operations
   */
  async manageSendAs(params: ManageSendAsParams): Promise<SendAsAddress | GetSendAsResponse | void> {
    const { action, sendAsEmail, data } = params;
    const client = this.ensureClient();

    try {
      switch (action) {
        case 'list':
          return await this.listSendAs(client);

        case 'get':
          if (!sendAsEmail) {
            throw new GmailError(
              'sendAsEmail is required for get action',
              'INVALID_PARAMS'
            );
          }
          return await this.getSendAs(client, sendAsEmail);

        case 'create':
          if (!sendAsEmail) {
            throw new GmailError(
              'sendAsEmail is required for create action',
              'INVALID_PARAMS'
            );
          }
          return await this.createSendAs(client, sendAsEmail, data);

        case 'update':
          if (!sendAsEmail) {
            throw new GmailError(
              'sendAsEmail is required for update action',
              'INVALID_PARAMS'
            );
          }
          return await this.updateSendAs(client, sendAsEmail, data);

        case 'delete':
          if (!sendAsEmail) {
            throw new GmailError(
              'sendAsEmail is required for delete action',
              'INVALID_PARAMS'
            );
          }
          await this.deleteSendAs(client, sendAsEmail);
          return;

        case 'verify':
          if (!sendAsEmail) {
            throw new GmailError(
              'sendAsEmail is required for verify action',
              'INVALID_PARAMS'
            );
          }
          await this.verifySendAs(client, sendAsEmail);
          return;

        default:
          throw new GmailError(
            `Invalid action: ${action}`,
            'INVALID_PARAMS',
            'Supported actions: list, get, create, update, delete, verify'
          );
      }
    } catch (error) {
      if (error instanceof GmailError) {
        throw error;
      }
      throw new GmailError(
        'Failed to manage send-as address',
        'SEND_AS_ERROR',
        `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * List all send-as addresses
   */
  private async listSendAs(client: ReturnType<typeof google.gmail>): Promise<GetSendAsResponse> {
    const { data } = await client.users.settings.sendAs.list({
      userId: 'me'
    });

    const sendAs: SendAsAddress[] = (data.sendAs ?? []).map(item => ({
      sendAsEmail: item.sendAsEmail ?? '',
      displayName: item.displayName ?? undefined,
      replyToAddress: item.replyToAddress ?? undefined,
      signature: item.signature ?? undefined,
      isPrimary: item.isPrimary ?? false,
      isDefault: item.isDefault ?? false,
      treatAsAlias: item.treatAsAlias ?? undefined,
      verificationStatus: item.verificationStatus as SendAsAddress['verificationStatus'],
      smtpMsa: item.smtpMsa ? {
        host: item.smtpMsa.host ?? '',
        port: item.smtpMsa.port ?? 587,
        username: item.smtpMsa.username ?? undefined,
        password: undefined, // Never expose password
        securityMode: item.smtpMsa.securityMode as SendAsAddress['smtpMsa'] extends { securityMode?: infer T } ? T : never
      } : undefined
    }));

    return { sendAs };
  }

  /**
   * Get a specific send-as address
   */
  private async getSendAs(
    client: ReturnType<typeof google.gmail>,
    sendAsEmail: string
  ): Promise<SendAsAddress> {
    const { data } = await client.users.settings.sendAs.get({
      userId: 'me',
      sendAsEmail
    });

    return {
      sendAsEmail: data.sendAsEmail ?? sendAsEmail,
      displayName: data.displayName ?? undefined,
      replyToAddress: data.replyToAddress ?? undefined,
      signature: data.signature ?? undefined,
      isPrimary: data.isPrimary ?? false,
      isDefault: data.isDefault ?? false,
      treatAsAlias: data.treatAsAlias ?? undefined,
      verificationStatus: data.verificationStatus as SendAsAddress['verificationStatus'],
      smtpMsa: data.smtpMsa ? {
        host: data.smtpMsa.host ?? '',
        port: data.smtpMsa.port ?? 587,
        username: data.smtpMsa.username ?? undefined,
        password: undefined,
        securityMode: data.smtpMsa.securityMode as SendAsAddress['smtpMsa'] extends { securityMode?: infer T } ? T : never
      } : undefined
    };
  }

  /**
   * Create a new send-as address
   */
  private async createSendAs(
    client: ReturnType<typeof google.gmail>,
    sendAsEmail: string,
    data?: ManageSendAsParams['data']
  ): Promise<SendAsAddress> {
    const requestBody: {
      sendAsEmail: string;
      displayName?: string;
      replyToAddress?: string;
      signature?: string;
      treatAsAlias?: boolean;
      isDefault?: boolean;
      smtpMsa?: {
        host: string;
        port: number;
        username?: string;
        password?: string;
        securityMode?: string;
      };
    } = {
      sendAsEmail,
      ...(data?.displayName && { displayName: data.displayName }),
      ...(data?.replyToAddress && { replyToAddress: data.replyToAddress }),
      ...(data?.signature && { signature: data.signature }),
      ...(data?.treatAsAlias !== undefined && { treatAsAlias: data.treatAsAlias }),
      ...(data?.smtpMsa && {
        smtpMsa: {
          host: data.smtpMsa.host,
          port: data.smtpMsa.port,
          ...(data.smtpMsa.username && { username: data.smtpMsa.username }),
          ...(data.smtpMsa.password && { password: data.smtpMsa.password }),
          ...(data.smtpMsa.securityMode && { securityMode: data.smtpMsa.securityMode })
        }
      })
    };

    const { data: response } = await client.users.settings.sendAs.create({
      userId: 'me',
      requestBody
    });

    return {
      sendAsEmail: response.sendAsEmail ?? sendAsEmail,
      displayName: response.displayName ?? undefined,
      replyToAddress: response.replyToAddress ?? undefined,
      signature: response.signature ?? undefined,
      isPrimary: response.isPrimary ?? false,
      isDefault: response.isDefault ?? false,
      treatAsAlias: response.treatAsAlias ?? undefined,
      verificationStatus: response.verificationStatus as SendAsAddress['verificationStatus'],
      smtpMsa: response.smtpMsa ? {
        host: response.smtpMsa.host ?? '',
        port: response.smtpMsa.port ?? 587,
        username: response.smtpMsa.username ?? undefined,
        password: undefined,
        securityMode: response.smtpMsa.securityMode as SendAsAddress['smtpMsa'] extends { securityMode?: infer T } ? T : never
      } : undefined
    };
  }

  /**
   * Update an existing send-as address
   */
  private async updateSendAs(
    client: ReturnType<typeof google.gmail>,
    sendAsEmail: string,
    data?: ManageSendAsParams['data']
  ): Promise<SendAsAddress> {
    const requestBody: {
      displayName?: string;
      replyToAddress?: string;
      signature?: string;
      isDefault?: boolean;
      smtpMsa?: {
        host: string;
        port: number;
        username?: string;
        password?: string;
        securityMode?: string;
      };
    } = {
      ...(data?.displayName !== undefined && { displayName: data.displayName }),
      ...(data?.replyToAddress !== undefined && { replyToAddress: data.replyToAddress }),
      ...(data?.signature !== undefined && { signature: data.signature }),
      ...(data?.isDefault !== undefined && { isDefault: data.isDefault }),
      ...(data?.smtpMsa && {
        smtpMsa: {
          host: data.smtpMsa.host,
          port: data.smtpMsa.port,
          ...(data.smtpMsa.username && { username: data.smtpMsa.username }),
          ...(data.smtpMsa.password && { password: data.smtpMsa.password }),
          ...(data.smtpMsa.securityMode && { securityMode: data.smtpMsa.securityMode })
        }
      })
    };

    const { data: response } = await client.users.settings.sendAs.update({
      userId: 'me',
      sendAsEmail,
      requestBody
    });

    return {
      sendAsEmail: response.sendAsEmail ?? sendAsEmail,
      displayName: response.displayName ?? undefined,
      replyToAddress: response.replyToAddress ?? undefined,
      signature: response.signature ?? undefined,
      isPrimary: response.isPrimary ?? false,
      isDefault: response.isDefault ?? false,
      treatAsAlias: response.treatAsAlias ?? undefined,
      verificationStatus: response.verificationStatus as SendAsAddress['verificationStatus'],
      smtpMsa: response.smtpMsa ? {
        host: response.smtpMsa.host ?? '',
        port: response.smtpMsa.port ?? 587,
        username: response.smtpMsa.username ?? undefined,
        password: undefined,
        securityMode: response.smtpMsa.securityMode as SendAsAddress['smtpMsa'] extends { securityMode?: infer T } ? T : never
      } : undefined
    };
  }

  /**
   * Delete a send-as address
   */
  private async deleteSendAs(
    client: ReturnType<typeof google.gmail>,
    sendAsEmail: string
  ): Promise<void> {
    await client.users.settings.sendAs.delete({
      userId: 'me',
      sendAsEmail
    });
  }

  /**
   * Send verification email for a send-as address
   */
  private async verifySendAs(
    client: ReturnType<typeof google.gmail>,
    sendAsEmail: string
  ): Promise<void> {
    await client.users.settings.sendAs.verify({
      userId: 'me',
      sendAsEmail
    });
  }
}
