export { storageService, StorageService } from "./storage.service";

export { BUCKETS, type BucketName } from "./config";

export type {
  IStorageAdapter,
  ObjectInfo,
  UploadResult,
  UploadOptions,
  PresignedUrlOptions,
} from "./types";

export { getStorageConfig, type StorageConfig } from "./config";

export { S3Adapter } from "./adapters/s3.adapter";
