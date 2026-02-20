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

export { MinioAdapter } from "./adapters/minio.adapter";
