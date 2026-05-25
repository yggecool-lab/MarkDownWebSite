import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

const ALLOWED_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'text/markdown',
]);

@Injectable()
export class StorageService {
  private readonly client: S3Client;

  constructor(private readonly config: ConfigService) {
    this.client = new S3Client({
      endpoint: config.get<string>('S3_ENDPOINT'),
      region: config.get<string>('S3_REGION') ?? 'us-east-1',
      forcePathStyle: true,
      credentials: {
        accessKeyId: config.get<string>('S3_ACCESS_KEY') ?? 'minioadmin',
        secretAccessKey: config.get<string>('S3_SECRET_KEY') ?? 'minioadmin',
      },
    });
  }

  async putObject(input: { key: string; body: Buffer; mimeType: string }) {
    if (!ALLOWED_MIME.has(input.mimeType)) {
      throw new BadRequestException('Unsupported file type');
    }
    if (input.body.byteLength > 10 * 1024 * 1024) {
      throw new BadRequestException('File is too large');
    }
    const bucket = this.config.get<string>('S3_BUCKET') ?? 'md-learning';
    await this.client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: input.key,
        Body: input.body,
        ContentType: input.mimeType,
      }),
    );
    return `${this.config.get<string>('S3_PUBLIC_URL') ?? ''}/${bucket}/${input.key}`;
  }
}
