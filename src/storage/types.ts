import type { Readable } from "stream";

export interface ObjectInfo {
  key: string;
  size: number;
  lastModified: Date;
  etag?: string;
  contentType?: string;
}

export interface UploadResult {
  key: string;
  bucket: string;
  size: number;
  etag?: string;
}

export interface UploadOptions {
  contentType?: string;
  metadata?: Record<string, string>;
}

export interface PresignedUrlOptions {
  expiresIn?: number;
}

export interface IStorageAdapter {
  upload(
    bucket: string,
    key: string,
    data: Buffer,
    options?: UploadOptions
  ): Promise<UploadResult>;

  uploadStream(
    bucket: string,
    key: string,
    stream: Readable,
    size: number,
    options?: UploadOptions
  ): Promise<UploadResult>;

  download(bucket: string, key: string): Promise<Buffer>;

  getStream(bucket: string, key: string): Promise<Readable>;

  delete(bucket: string, key: string): Promise<void>;

  deleteMany(bucket: string, keys: string[]): Promise<void>;

  exists(bucket: string, key: string): Promise<boolean>;

  stat(bucket: string, key: string): Promise<ObjectInfo>;

  list(bucket: string, prefix?: string): Promise<ObjectInfo[]>;

  getPresignedUrl(
    bucket: string,
    key: string,
    options?: PresignedUrlOptions
  ): Promise<string>;

  getPresignedUploadUrl(
    bucket: string,
    key: string,
    options?: PresignedUrlOptions
  ): Promise<string>;

  getPublicUrl(bucket: string, key: string): string;

  bucketExists(bucket: string): Promise<boolean>;

  createBucket(bucket: string): Promise<void>;

  deleteBucket(bucket: string): Promise<void>;
}
