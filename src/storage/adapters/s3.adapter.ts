import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  HeadBucketCommand,
  CreateBucketCommand,
  DeleteBucketCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type { Readable } from "stream";
import type {
  IStorageAdapter,
  ObjectInfo,
  UploadResult,
  UploadOptions,
  PresignedUrlOptions,
} from "../types";
import { getStorageConfig, type StorageConfig } from "../config";

export class S3Adapter implements IStorageAdapter {
  private client: S3Client;
  private config: StorageConfig;

  constructor() {
    this.config = getStorageConfig();
    
    const endpoint = this.config.endpoint.startsWith("http")
      ? this.config.endpoint
      : `http${this.config.useSSL ? "s" : ""}://${this.config.endpoint}`;

    this.client = new S3Client({
      region: this.config.region,
      endpoint,
      credentials: {
        accessKeyId: this.config.accessKey,
        secretAccessKey: this.config.secretKey,
      },
      forcePathStyle: true,
    });
  }

  async upload(
    bucket: string,
    key: string,
    data: Buffer,
    options?: UploadOptions
  ): Promise<UploadResult> {
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: data,
      ContentType: options?.contentType,
      Metadata: options?.metadata,
    });

    const result = await this.client.send(command);

    return {
      key,
      bucket,
      size: data.length,
      etag: result.ETag?.replace(/"/g, ""),
    };
  }

  async uploadStream(
    bucket: string,
    key: string,
    stream: Readable,
    size: number,
    options?: UploadOptions
  ): Promise<UploadResult> {
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: stream,
      ContentLength: size,
      ContentType: options?.contentType,
      Metadata: options?.metadata,
    });

    const result = await this.client.send(command);

    return {
      key,
      bucket,
      size,
      etag: result.ETag?.replace(/"/g, ""),
    };
  }

  async download(bucket: string, key: string): Promise<Buffer> {
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    const result = await this.client.send(command);
    return this.streamToBuffer(result.Body as Readable);
  }

  async getStream(bucket: string, key: string): Promise<Readable> {
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    const result = await this.client.send(command);
    return result.Body as Readable;
  }

  async delete(bucket: string, key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    await this.client.send(command);
  }

  async deleteMany(bucket: string, keys: string[]): Promise<void> {
    const command = new DeleteObjectsCommand({
      Bucket: bucket,
      Delete: {
        Objects: keys.map((key) => ({ Key: key })),
      },
    });

    await this.client.send(command);
  }

  async exists(bucket: string, key: string): Promise<boolean> {
    try {
      await this.stat(bucket, key);
      return true;
    } catch {
      return false;
    }
  }

  async stat(bucket: string, key: string): Promise<ObjectInfo> {
    const command = new HeadObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    const result = await this.client.send(command);

    return {
      key,
      size: result.ContentLength ?? 0,
      lastModified: result.LastModified ?? new Date(),
      etag: result.ETag?.replace(/"/g, ""),
      contentType: result.ContentType,
    };
  }

  async list(bucket: string, prefix?: string): Promise<ObjectInfo[]> {
    const objects: ObjectInfo[] = [];
    let continuationToken: string | undefined;

    do {
      const command = new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      });

      const result = await this.client.send(command);

      if (result.Contents) {
        for (const obj of result.Contents) {
          if (obj.Key && obj.Size !== undefined && obj.LastModified) {
            objects.push({
              key: obj.Key,
              size: obj.Size,
              lastModified: obj.LastModified,
              etag: obj.ETag?.replace(/"/g, ""),
            });
          }
        }
      }

      continuationToken = result.NextContinuationToken;
    } while (continuationToken);

    return objects;
  }

  async getPresignedUrl(
    bucket: string,
    key: string,
    options?: PresignedUrlOptions
  ): Promise<string> {
    const expiresIn = options?.expiresIn ?? 3600;

    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    return getSignedUrl(this.client, command, { expiresIn });
  }

  async getPresignedUploadUrl(
    bucket: string,
    key: string,
    options?: PresignedUrlOptions
  ): Promise<string> {
    const expiresIn = options?.expiresIn ?? 3600;

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
    });

    return getSignedUrl(this.client, command, { expiresIn });
  }

  getPublicUrl(bucket: string, key: string): string {
    return `/api/files/${bucket}/${key}`;
  }

  async bucketExists(bucket: string): Promise<boolean> {
    try {
      const command = new HeadBucketCommand({ Bucket: bucket });
      await this.client.send(command);
      return true;
    } catch {
      return false;
    }
  }

  async createBucket(bucket: string): Promise<void> {
    const exists = await this.bucketExists(bucket);
    if (!exists) {
      const command = new CreateBucketCommand({
        Bucket: bucket,
        CreateBucketConfiguration:
          this.config.region !== "us-east-1"
            ? { LocationConstraint: this.config.region as never }
            : undefined,
      });
      await this.client.send(command);
    }
  }

  async deleteBucket(bucket: string): Promise<void> {
    const command = new DeleteBucketCommand({
      Bucket: bucket,
    });

    await this.client.send(command);
  }

  private streamToBuffer(stream: Readable): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      stream.on("data", (chunk) => chunks.push(chunk));
      stream.on("error", reject);
      stream.on("end", () => resolve(Buffer.concat(chunks)));
    });
  }
}
