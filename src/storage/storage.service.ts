import "server-only";

import type { Readable } from "stream";
import type {
  IStorageAdapter,
  ObjectInfo,
  UploadOptions,
  PresignedUrlOptions,
  UploadResult,
} from "./types";
import { MinioAdapter } from "./adapters";
import { BUCKETS, getStorageConfig, type BucketName } from "./config";

class StorageService {
  private adapter: IStorageAdapter;
  private config: ReturnType<typeof getStorageConfig>;

  constructor(adapter: IStorageAdapter = new MinioAdapter()) {
    this.adapter = adapter;
    this.config = getStorageConfig();
  }

  async upload(
    bucket: BucketName | string,
    key: string,
    data: Buffer,
    options?: UploadOptions
  ): Promise<UploadResult> {
    return this.adapter.upload(bucket, key, data, options);
  }

  async uploadFile(
    bucket: BucketName | string,
    key: string,
    filePath: string,
    options?: UploadOptions
  ): Promise<UploadResult> {
    const fs = await import("fs");
    const stream = fs.createReadStream(filePath);
    const stats = await fs.promises.stat(filePath);
    return this.adapter.uploadStream(bucket, key, stream as Readable, stats.size, options);
  }

  async download(bucket: BucketName | string, key: string): Promise<Buffer> {
    return this.adapter.download(bucket, key);
  }

  async getStream(bucket: BucketName | string, key: string): Promise<Readable> {
    return this.adapter.getStream(bucket, key);
  }

  async delete(bucket: BucketName | string, key: string): Promise<void> {
    return this.adapter.delete(bucket, key);
  }

  async deleteMany(
    bucket: BucketName | string,
    keys: string[]
  ): Promise<void> {
    return this.adapter.deleteMany(bucket, keys);
  }

  async exists(bucket: BucketName | string, key: string): Promise<boolean> {
    return this.adapter.exists(bucket, key);
  }

  async stat(bucket: BucketName | string, key: string): Promise<ObjectInfo> {
    return this.adapter.stat(bucket, key);
  }

  async list(
    bucket: BucketName | string,
    prefix?: string
  ): Promise<ObjectInfo[]> {
    return this.adapter.list(bucket, prefix);
  }

  async getPresignedUrl(
    bucket: BucketName | string,
    key: string,
    options?: PresignedUrlOptions
  ): Promise<string> {
    return this.adapter.getPresignedUrl(bucket, key, options);
  }

  async getPresignedUploadUrl(
    bucket: BucketName | string,
    key: string,
    options?: PresignedUrlOptions
  ): Promise<string> {
    return this.adapter.getPresignedUploadUrl(bucket, key, options);
  }

  getPublicUrl(bucket: BucketName | string, key: string): string {
    return this.adapter.getPublicUrl(bucket, key);
  }

  async bucketExists(bucket: BucketName | string): Promise<boolean> {
    return this.adapter.bucketExists(bucket);
  }

  async ensureBucket(bucket: BucketName | string): Promise<void> {
    const exists = await this.adapter.bucketExists(bucket);
    if (!exists) {
      await this.adapter.createBucket(bucket);
    }
  }

  async ensureBuckets(): Promise<void> {
    await this.ensureBucket(BUCKETS.ITEMS);
    await this.ensureBucket(BUCKETS.DOCUMENTS);
    await this.ensureBucket(BUCKETS.ASSETS);
  }

  async deleteBucket(bucket: BucketName | string): Promise<void> {
    return this.adapter.deleteBucket(bucket);
  }

  getConfig() {
    return { ...this.config };
  }

  get buckets() {
    return BUCKETS;
  }
}

const storageService = new StorageService();

export { storageService, StorageService };
