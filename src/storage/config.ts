export interface StorageConfig {
  endpoint: string;
  region: string;
  useSSL: boolean;
  accessKey: string;
  secretKey: string;
  itemsBucket: string;
  documentsBucket: string;
  publicUrl: string;
}

export const getStorageConfig = (): StorageConfig => {
  const endpoint = process.env.S3_ENDPOINT;
  const accessKey = process.env.S3_ACCESS_KEY;
  const secretKey = process.env.S3_SECRET_KEY;

  if (!endpoint || !accessKey || !secretKey) {
    throw new Error(
      "Storage config missing. Required: S3_ENDPOINT, S3_ACCESS_KEY, S3_SECRET_KEY"
    );
  }

  return {
    endpoint,
    region: process.env.S3_REGION ?? "us-east-1",
    useSSL: process.env.S3_USE_SSL === "true",
    accessKey,
    secretKey,
    itemsBucket: process.env.S3_ITEMS_BUCKET ?? "items",
    documentsBucket: process.env.S3_DOCUMENTS_BUCKET ?? "documents",
    publicUrl: process.env.S3_PUBLIC_URL ?? `http://${endpoint}`,
  };
};

export const BUCKETS = {
  ITEMS: "items",
  DOCUMENTS: "documents",
  ASSETS: "assets",
} as const;

export type BucketName = (typeof BUCKETS)[keyof typeof BUCKETS];
