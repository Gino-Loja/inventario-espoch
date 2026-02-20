import { Client, ItemBucketMetadata } from "minio";
import type { Readable } from "stream";
import type {
  IStorageAdapter,
  ObjectInfo,
  UploadResult,
  UploadOptions,
  PresignedUrlOptions,
} from "../types";
import { getStorageConfig, type StorageConfig } from "../config";

export class MinioAdapter implements IStorageAdapter {
  private client: Client;
  private config: StorageConfig;

  constructor() {
    this.config = getStorageConfig();
    this.client = new Client({
      endPoint: this.parseEndpoint(this.config.endpoint),
      port: this.parsePort(this.config.endpoint),
      useSSL: this.config.useSSL,
      accessKey: this.config.accessKey,
      secretKey: this.config.secretKey,
      region: this.config.region,
    });
  }

  private parseEndpoint(endpoint: string): string {
    const url = new URL(
      endpoint.startsWith("http") ? endpoint : `http://${endpoint}`
    );
    return url.hostname;
  }

  private parsePort(endpoint: string): number {
    const url = new URL(
      endpoint.startsWith("http") ? endpoint : `http://${endpoint}`
    );
    return url.port ? parseInt(url.port, 10) : this.config.useSSL ? 443 : 80;
  }

  async upload(
    bucket: string,
    key: string,
    data: Buffer,
    options?: UploadOptions
  ): Promise<UploadResult> {
    const metadata: ItemBucketMetadata = {};
    if (options?.contentType) {
      metadata["Content-Type"] = options.contentType;
    }
    if (options?.metadata) {
      Object.assign(metadata, options.metadata);
    }

    const result = await this.client.putObject(
      bucket,
      key,
      data,
      data.length,
      Object.keys(metadata).length > 0 ? metadata : undefined
    );

    return {
      key,
      bucket,
      size: data.length,
      etag: result.etag,
    };
  }

  async uploadStream(
    bucket: string,
    key: string,
    stream: Readable,
    size: number,
    options?: UploadOptions
  ): Promise<UploadResult> {
    const metadata: ItemBucketMetadata = {};
    if (options?.contentType) {
      metadata["Content-Type"] = options.contentType;
    }

    const result = await this.client.putObject(
      bucket,
      key,
      stream,
      size,
      Object.keys(metadata).length > 0 ? metadata : undefined
    );

    return {
      key,
      bucket,
      size,
      etag: result.etag,
    };
  }

  async download(bucket: string, key: string): Promise<Buffer> {
    const stream = await this.client.getObject(bucket, key);
    return this.streamToBuffer(stream);
  }

  async getStream(bucket: string, key: string): Promise<Readable> {
    return this.client.getObject(bucket, key);
  }

  async delete(bucket: string, key: string): Promise<void> {
    await this.client.removeObject(bucket, key);
  }

  async deleteMany(bucket: string, keys: string[]): Promise<void> {
    await this.client.removeObjects(bucket, keys);
  }

  async exists(bucket: string, key: string): Promise<boolean> {
    try {
      await this.client.statObject(bucket, key);
      return true;
    } catch {
      return false;
    }
  }

  async stat(bucket: string, key: string): Promise<ObjectInfo> {
    const stat = await this.client.statObject(bucket, key);
    return {
      key,
      size: stat.size,
      lastModified: new Date(stat.lastModified),
      etag: stat.etag,
      contentType: stat.metaData?.["content-type"],
    };
  }

  async list(bucket: string, prefix?: string): Promise<ObjectInfo[]> {
    const objects: ObjectInfo[] = [];
    const stream = this.client.listObjects(bucket, prefix, true);

    return new Promise((resolve, reject) => {
      stream.on("data", (obj) => {
        if (obj.name && obj.size !== undefined && obj.lastModified) {
          objects.push({
            key: obj.name,
            size: obj.size,
            lastModified: new Date(obj.lastModified),
            etag: obj.etag,
          });
        }
      });
      stream.on("error", reject);
      stream.on("end", () => resolve(objects));
    });
  }

  async getPresignedUrl(
    bucket: string,
    key: string,
    options?: PresignedUrlOptions
  ): Promise<string> {
    const expiresIn = options?.expiresIn ?? 3600;
    return this.client.presignedGetObject(bucket, key, expiresIn);
  }

  async getPresignedUploadUrl(
    bucket: string,
    key: string,
    options?: PresignedUrlOptions
  ): Promise<string> {
    const expiresIn = options?.expiresIn ?? 3600;
    return this.client.presignedPutObject(bucket, key, expiresIn);
  }

  getPublicUrl(bucket: string, key: string): string {
    return `${this.config.publicUrl}/${bucket}/${key}`;
  }

  async bucketExists(bucket: string): Promise<boolean> {
    return this.client.bucketExists(bucket);
  }

  async createBucket(bucket: string): Promise<void> {
    const exists = await this.bucketExists(bucket);
    if (!exists) {
      await this.client.makeBucket(bucket, this.config.region);
    }
  }

  async deleteBucket(bucket: string): Promise<void> {
    await this.client.removeBucket(bucket);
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
